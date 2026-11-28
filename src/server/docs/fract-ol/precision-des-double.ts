// Page « Précision des double » : matiere dans docs/ressources/fract-ol-carte.md, concept 7, §2.3 (lignes precision, limite du zoom, long double), §5.
// Les sorties sont celles de l'image amd64 du banc so_long, partage (gcc 11.4, glibc 2.35, mawk 1.3.4) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// `long double` depend de la plateforme : le banc est x86-64 (80 bits x87, 16 octets, 57 divisions). Sur un Mac a puce Apple (macOS arm64, Apple clang),
// le meme trois.c affiche « long double  8 octets ... 46 divisions » : releve hors banc, sur l'hote, et dit comme tel dans la page.
// Regle anti-corrige (carte §5) : page de culture numerique. Aucun programme ne calcule de fractale ni ne zoome ; les programmes mesurent le pas entre
// deux double (nextafter), placent deux pixels voisins a partir d'UN point (-0.75), et comparent float, double, long double sur ce meme point.
// Aucune strategie de zoom profond, aucun code de zoom, aucune bibliotheque multiprecision recommandee.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const exacte = (sortie: string) => `(?<![\\s\\S])${sortie.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(?![\\s\\S])`

// Les constantes de <float.h> et le pas jusqu'au double voisin, en trois endroits.
const PAS = `cd "$(mktemp -d)" && cat > pas.c <<'EOF'
#include <float.h>
#include <math.h>
#include <stdio.h>

int	main(void)
{
	printf("DBL_MANT_DIG %d, DBL_DIG %d\\n", DBL_MANT_DIG, DBL_DIG);
	printf("DBL_EPSILON %g\\n", DBL_EPSILON);
	printf("pas a 1     : %g\\n", nextafter(1.0, 2.0) - 1.0);
	printf("pas a -0.75 : %g\\n", nextafter(-0.75, 0.0) + 0.75);
	printf("pas a 0.001 : %g\\n", nextafter(0.001, 1.0) - 0.001);
	return (0);
}
EOF
cc -Wall -Wextra -Werror pas.c -o pas -lm && ./pas`

const PAS_SORTIE = `DBL_MANT_DIG 53, DBL_DIG 15
DBL_EPSILON 2.22045e-16
pas a 1     : 2.22045e-16
pas a -0.75 : 1.11022e-16
pas a 0.001 : 2.1684e-19`

// Un nombre trop petit pour changer 1.
const UN = `awk 'BEGIN { print (1 + 1e-16 == 1), (1 + 1e-15 == 1) }'`

const UN_SORTIE = '1 0'

// Deux pixels voisins a partir de -0.75, pour une largeur de 3 sur 800 divisee par 2^44, 2^45, 2^46.
const VOISINS = `cd "$(mktemp -d)" && cat > voisins.c <<'EOF'
#include <math.h>
#include <stdio.h>

int	main(void)
{
	double	w;
	int		k;

	k = 43;
	while (++k <= 46)
	{
		w = ldexp(3.0 / 800, -k);
		printf("2^%d : pixel %.3g ; %.17g %.17g\\n", k, w, -0.75, -0.75 + w);
	}
	return (0);
}
EOF
cc -Wall -Wextra -Werror voisins.c -o voisins -lm && ./voisins`

const VOISINS_SORTIE = `2^44 : pixel 2.13e-16 ; -0.75 -0.74999999999999978
2^45 : pixel 1.07e-16 ; -0.75 -0.74999999999999989
2^46 : pixel 5.33e-17 ; -0.75 -0.75`

// Le meme point, -0.75, dans les trois types : combien de fois diviser la largeur d'un pixel par 2 avant qu'elle ne compte plus.
const TROIS = `cd "$(mktemp -d)" && cat > trois.c <<'EOF'
#include <stdio.h>

static int	en_float(void)
{
	float	w;
	int		k;

	w = 3.0f / 800;
	k = 0;
	while (-0.75f + w != -0.75f)
	{
		w /= 2;
		k++;
	}
	return (k);
}

static int	en_double(void)
{
	double	w;
	int		k;

	w = 3.0 / 800;
	k = 0;
	while (-0.75 + w != -0.75)
	{
		w /= 2;
		k++;
	}
	return (k);
}

static int	en_long_double(void)
{
	long double	w;
	int			k;

	w = 3.0L / 800;
	k = 0;
	while (-0.75L + w != -0.75L)
	{
		w /= 2;
		k++;
	}
	return (k);
}

int	main(void)
{
	printf("float       %2zu octets : %d divisions\\n", sizeof(float), en_float());
	printf("double      %2zu octets : %d divisions\\n", sizeof(double), en_double());
	printf("long double %2zu octets : %d divisions\\n", sizeof(long double), en_long_double());
	return (0);
}
EOF
cc -Wall -Wextra -Werror trois.c -o trois && ./trois`

const TROIS_SORTIE = `float        4 octets : 17 divisions
double       8 octets : 46 divisions
long double 16 octets : 57 divisions`

// 0.1 + 0.2, en double (mawk calcule en double).
const SOMME = `awk 'BEGIN { printf "%.17g %d\\n", 0.1 + 0.2, (0.1 + 0.2 == 0.3) }'`

const SOMME_SORTIE = '0.30000000000000004 0'

// La puissance de 2 a laquelle un pixel de 0.00375 passe sous le pas, pres de -0.75 puis pres de 0.001.
const PUISSANCE = `awk 'BEGIN { printf "%.2f %.2f\\n", log(0.00375 / 1.11022e-16) / log(2), log(0.00375 / 2.1684e-19) / log(2) }'`

const PUISSANCE_SORTIE = '44.94 53.94'

// Combien de crans de 10 % pour un facteur 2^45.
const CRANS = `awk 'BEGIN { printf "%.1f\\n", log(2 ^ 45) / log(1 / 0.9) }'`

const CRANS_SORTIE = '296.0'

export const precisionDesDouble: DocsPage = {
  projet: 'fract-ol',
  slug: 'precision-des-double',
  titre: 'Précision des double',
  intro: `Après cette page, tu sauras ce que veut dire «${N}within the computer's limits${N}» pour le zoom de fract-ol${N}: combien de chiffres garde un \`double\`, pourquoi l'écart entre deux \`double\` voisins dépend de l'endroit où l'on se trouve, à quel facteur de zoom un pixel devient plus petit que cet écart, ce qu'on voit alors à l'écran, et pourquoi ni \`float\` ni \`long double\` ne sont la bonne réponse. Rien à coder ici${N}: c'est une question de soutenance.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'du-pixel-au-plan', titre: 'Du pixel au plan complexe' },
  mans: ['man 3 nextafter', 'man 3 ldexp'],
  comprendre: [
    { type: 'titre', id: 'limites', texte: 'Les limites de l\'ordinateur' },
    {
      type: 'texte',
      texte: `Le sujet, en VI.1${N}: «${N}The mouse wheel allows zooming in and out almost infinitely (within the computer's limits). This is the very principle of fractals.${N}» Mathématiquement, le bord d'une fractale se laisse agrandir sans fin. Ton programme, lui, calcule avec des \`double\`, et un \`double\` ne peut pas représenter n'importe quel nombre${N}: entre deux \`double\` voisins, il n'y a rien. Cette page mesure où se trouve cette limite, et ce qu'elle produit à l'écran.`,
    },

    { type: 'titre', id: 'cinquante-trois', texte: '53 bits, environ 15 chiffres' },
    {
      type: 'texte',
      texte: `Un \`double\` occupe 64 bits, découpés par la norme **IEEE 754** ([format double précision](https://en.wikipedia.org/wiki/Double-precision_floating-point_format))${N}: 1 bit de signe, 11 bits d'**exposant** (une puissance de 2), et 52 bits de **mantisse** (significand), auxquels s'ajoute un 1 implicite devant la virgule. Un \`double\` vaut donc «${N}1,xxx…x en binaire, 53 chiffres binaires, multiplié par 2 puissance l'exposant${N}». 53 bits, c'est un peu moins de 16 chiffres décimaux${N}: \`DBL_DIG\` vaut 15 pour un \`double\` IEEE 754 (la norme C, elle, n'impose qu'un minimum de 10).`,
    },
    {
      type: 'texte',
      texte: `Conséquence directe${N}: entre 1 et 2, l'exposant est fixe, et les 52 bits de mantisse découpent l'intervalle en 2⁵² marches égales. Une marche vaut 2⁻⁵² ≈ 2.22 × 10⁻¹⁶${N}: c'est \`DBL_EPSILON\`, l'écart entre 1 et le \`double\` qui le suit. Entre 0.5 et 1, l'exposant baisse de un, et les mêmes 2⁵² marches couvrent un intervalle deux fois plus court${N}: chaque marche vaut 2⁻⁵³. Plus on s'approche de 0, plus les marches sont fines. La précision **relative** reste à peu près la même partout${N}; la précision **absolue** dépend de l'endroit.`,
    },
    {
      type: 'texte',
      texte: `\`nextafter(x, y)\` rend le \`double\` voisin de \`x\` dans la direction de \`y\`${N}: la différence entre les deux, c'est la marche à cet endroit. Avant de lancer, prédis les trois marches, à 1, à -0.75 et à 0.001 (indice${N}: 0.001 est entre 2⁻¹⁰ et 2⁻⁹). Comme ailleurs dans ces pages, \`printf\` sert ici à **observer**${N}; il n'est pas autorisé dans ton projet.`,
    },
    {
      type: 'prediction',
      id: 'pas',
      terminal: 'bash',
      commande: PAS,
      placeholder: 'DBL_MANT_DIG, DBL_DIG, DBL_EPSILON, puis la marche à 1, à -0.75 et à 0.001',
      sortie: PAS_SORTIE,
      surligner: ['53', '2.22045e-16', '1.11022e-16', '2.1684e-19'],
      explication: `\`DBL_MANT_DIG\` compte le 1 implicite${N}: 53. La marche à 1 est \`DBL_EPSILON\`, 2⁻⁵². À -0.75 (entre 0.5 et 1 en valeur absolue), la moitié${N}: 2⁻⁵³ ≈ 1.11 × 10⁻¹⁶. À 0.001, entre 2⁻¹⁰ et 2⁻⁹, l'exposant a baissé de dix par rapport à 1${N}: 2⁻⁶² ≈ 2.17 × 10⁻¹⁹, 2⁹ ≈ 500 fois plus fin qu'à -0.75. Retiens le chiffre de -0.75${N}: c'est celui qui sert dans la suite de la page, pour un point du bord de l'ensemble de Mandelbrot, sur l'axe réel.`,
      verif: { commande: PAS, attendu: exacte(PAS_SORTIE) },
    },
    {
      type: 'texte',
      texte: `Un nombre plus petit que la moitié de la marche ne change rien quand on l'ajoute${N}: le résultat est arrondi au \`double\` le plus proche, qui est le point de départ. \`awk\` calcule en \`double\`, comme ton C. Prédis les deux réponses (1 pour vrai, 0 pour faux).`,
    },
    {
      type: 'prediction',
      id: 'un',
      terminal: 'bash',
      commande: UN,
      placeholder: `1 + 1e-16 == 1${N}? et 1 + 1e-15 == 1${N}?`,
      sortie: UN_SORTIE,
      surligner: ['1 0'],
      explication: `Au-dessus de 1, la marche vaut 2.22 × 10⁻¹⁶. 10⁻¹⁶ en est moins de la moitié${N}: 1 + 10⁻¹⁶ s'arrondit à 1, l'égalité est vraie. 10⁻¹⁵ fait plus de quatre marches${N}: le résultat est un autre \`double\`, l'égalité est fausse. Le petit nombre n'a pas «${N}disparu${N}» par erreur${N}: il n'existe aucun \`double\` pour le recevoir.`,
      verif: { commande: UN, attendu: exacte(UN_SORTIE) },
    },

    { type: 'titre', id: 'facteur', texte: 'À quel zoom un pixel passe sous la marche' },
    {
      type: 'texte',
      texte: `À la page [Du pixel au plan complexe](/comprendre/fract-ol/du-pixel-au-plan), la vue de départ faisait 3 de large sur 800 pixels${N}: un pixel valait 0.00375. Zoomer d'un facteur Z divise cette largeur par Z. Tant qu'un pixel est bien plus large que la marche des \`double\`, chaque pixel tombe sur un nombre à lui. La question est de savoir quand ce n'est plus vrai. Fais le calcul à la main, pour la zone de -0.75${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Le pixel égale la marche', texte: `0.00375 / Z = 1.11 × 10⁻¹⁶ donne Z = 0.00375 / (1.11 × 10⁻¹⁶) ≈ 3.4 × 10¹³.` },
        { titre: 'En puissance de 2', texte: `2⁴⁴ ≈ 1.76 × 10¹³ (trop petit), 2⁴⁵ ≈ 3.52 × 10¹³ (assez)${N}: au facteur **2⁴⁵**, un pixel (1.07 × 10⁻¹⁶) devient plus étroit qu'une marche.` },
        { titre: 'Le pixel égale la moitié de la marche', texte: `Z deux fois plus grand, **2⁴⁶** ≈ 7 × 10¹³${N}: un pixel ne vaut plus qu'une demi-marche, et deux pixels voisins s'arrondissent au même \`double\`.` },
      ],
    },
    {
      type: 'texte',
      texte: `Pour le voir, un programme place **deux pixels voisins**, -0.75 et le pixel d'à côté, pour une largeur de départ divisée par 2⁴⁴, 2⁴⁵ et 2⁴⁶ (\`ldexp(x, -k)\` divise x par 2ᵏ, exactement). Ce n'est pas un zoom${N}: c'est un seul point, et son voisin. Prédis la ligne où les deux valeurs deviennent identiques.`,
    },
    {
      type: 'prediction',
      id: 'voisins',
      terminal: 'bash',
      commande: VOISINS,
      placeholder: `Pour 2^44, 2^45, 2^46${N}: la largeur d'un pixel et les deux premiers pixels à partir de -0.75`,
      sortie: VOISINS_SORTIE,
      surligner: ['-0.74999999999999989', '-0.75 -0.75'],
      explication: `À 2⁴⁴, le pixel vaut environ deux marches${N}: deux nombres distincts, à deux marches l'un de l'autre (0.75 - 0.74999999999999978 ≈ 2.2 × 10⁻¹⁶). À 2⁴⁵, le pixel (1.07 × 10⁻¹⁶) est un peu plus étroit qu'une marche (1.11 × 10⁻¹⁶)${N}: le second pixel s'arrondit à la marche la plus proche, exactement une marche plus loin. Les deux restent distincts, mais le second n'est plus à sa place${N}: sa position est déjà fausse d'une fraction de pixel. À 2⁴⁶, le pixel n'est plus qu'une demi-marche${N}: le second pixel s'arrondit à -0.75, comme le premier. Deux pixels, un seul nombre, donc une seule couleur.`,
      verif: { commande: VOISINS, attendu: exacte(VOISINS_SORTIE) },
    },
    {
      type: 'texte',
      texte: `À l'écran, ça donne des **blocs**${N}: des groupes de pixels qui reçoivent tous le même nombre, donc la même couleur, d'abord par deux, puis par quatre si tu continues, et l'image cesse de gagner du détail. Ce n'est pas un bug de ton programme, et il n'y a rien à corriger pour le sujet${N}: c'est exactement la limite qu'il annonce. Ce qui compte, c'est de savoir l'expliquer en soutenance, et de reconnaître les blocs quand tu les vois.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Ces chiffres valent pour une vue de 3 sur 800 pixels, près de -0.75. Une fenêtre plus large, une autre zone de départ, ou un zoom près de 0, et la puissance change (tu la calcules dans Essaie pour 0.001). L'ordre de grandeur, lui, reste${N}: quelque part autour de 10¹³ à 10¹⁶. Autre limite, non mesurée ici${N}: chaque zoom recalcule la zone à partir de la précédente, et chaque calcul ajoute un arrondi${N}; ces petites erreurs s'accumulent en route.`,
    },

    { type: 'titre', id: 'trois-types', texte: 'float, double, long double' },
    {
      type: 'texte',
      texte: `Le C a trois types à virgule. \`float\` tient sur 32 bits, avec 24 bits de mantisse (\`FLT_EPSILON\` ≈ 1.19 × 10⁻⁷, environ 6 chiffres). \`long double\` dépend de la plateforme${N}: la norme demande seulement qu'il soit au moins aussi précis que \`double\`. Le programme suivant refait, pour le même point -0.75, une seule mesure dans les trois types${N}: combien de fois diviser par 2 la largeur d'un pixel (0.00375) avant que «${N}-0.75 + pixel${N}» redonne -0.75. Prédis la ligne \`float\` (indice${N}: 24 bits au lieu de 53).`,
    },
    {
      type: 'prediction',
      id: 'trois',
      terminal: 'bash',
      commande: TROIS,
      placeholder: 'Taille et nombre de divisions par 2 pour float, double et long double, sur le banc x86-64',
      sortie: TROIS_SORTIE,
      surligner: ['17 divisions', '46 divisions', '16 octets', '57 divisions'],
      explication: `\`double\`${N}: 46, le 2⁴⁶ du calcul à la main. \`float\`${N}: 29 bits de mantisse en moins, 29 divisions en moins, 17. Un zoom d'un facteur 2¹⁷ ≈ 130 000 seulement, une centaine de crans de molette${N}: \`float\` est un mauvais choix pour fract-ol. \`long double\`${N}: le banc est un processeur **x86-64**, où \`long double\` est le format 80 bits du coprocesseur x87 (64 bits de mantisse, rangé dans 16 octets)${N}: 11 divisions de plus, 57. Ces chiffres sont ceux du banc${N}; sur une autre machine, la dernière ligne peut changer.`,
      verif: { commande: TROIS, attendu: exacte(TROIS_SORTIE) },
    },
    {
      type: 'texte',
      texte: `Sur un Mac à puce Apple (ARM), \`long double\` est un \`double\`${N}: 8 octets, 53 bits, et le même programme y affiche 46 divisions pour \`long double\` comme pour \`double\` (relevé hors du banc, avec Apple clang). Sur Linux ARM 64 bits, c'est encore autre chose${N}: 128 bits, calculés en logiciel (donnée de la carte de ce projet, non remesurée ici). Passer ton fract-ol en \`long double\` repousse donc la limite d'un facteur 2¹¹ ≈ 2 000 sur une machine x86-64, et de rien du tout sur un Mac à puce Apple (relevé hors banc). Si tu le fais, sache dire pourquoi, et sur quelle machine ça change quelque chose.`,
    },
    {
      type: 'texte',
      texte: `Les zooms vertigineux que tu as peut-être vus en vidéo vont bien au-delà de 10¹³${N}: ils ne calculent plus avec un simple \`double\`. C'est hors du sujet, qui parle justement des limites de l'ordinateur, et cette page s'arrête là.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'somme', texte: '0.1 + 0.2' },
    {
      type: 'texte',
      texte: `0.1 n'a pas d'écriture finie en binaire, comme 1/3 n'en a pas en décimal${N}: le \`double\` le plus proche vaut un peu plus. Tu as vu le même effet avec \`strtod\` («${N}0.285${N}» devient 0.28499999999999998) à la page [Arguments et message d'aide](/comprendre/fract-ol/arguments-et-aide). Prédis ce que vaut \`0.1 + 0.2\` avec 17 chiffres, et si l'égalité avec \`0.3\` est vraie.`,
    },
    {
      type: 'prediction',
      id: 'somme-calcul',
      terminal: 'bash',
      commande: SOMME,
      placeholder: '0.1 + 0.2 avec 17 chiffres, puis 0.1 + 0.2 == 0.3 (1 ou 0)',
      sortie: SOMME_SORTIE,
      surligner: ['0.30000000000000004', ' 0'],
      explication: `Les arrondis de 0.1 et de 0.2 s'additionnent et le résultat tombe sur le \`double\` qui suit celui de 0.3${N}: l'égalité est fausse. Le même calcul en C donne la même chose. Comparer deux \`double\` avec \`==\` est rarement une bonne idée${N}; [The Floating-Point Guide](https://floating-point-gui.de/) explique pourquoi en une page. Dans fract-ol, tu compares surtout avec \`>\` (le module avec 2), et ce problème ne se pose pas.`,
      verif: { commande: SOMME, attendu: exacte(SOMME_SORTIE) },
    },

    { type: 'titre', id: 'ailleurs', texte: 'Plus près de 0' },
    {
      type: 'texte',
      texte: `Refais le calcul de la section «${N}À quel zoom${N}», mais pour un zoom près de 0.001, où la marche vaut 2.17 × 10⁻¹⁹. Sur ta feuille${N}: à quelle puissance de 2 un pixel de 0.00375 passe-t-il sous la marche${N}? Puis contrôle les deux puissances, -0.75 et 0.001, avec un logarithme en base 2.`,
    },
    {
      type: 'prediction',
      id: 'ailleurs-calcul',
      terminal: 'bash',
      commande: PUISSANCE,
      placeholder: 'log2(0.00375 / marche) près de -0.75, puis près de 0.001',
      sortie: PUISSANCE_SORTIE,
      surligner: ['44.94', '53.94'],
      explication: `44.94${N}: la première puissance entière au-dessus est 45, le 2⁴⁵ de la section. 53.94${N}: près de 0.001, un pixel ne passe sous la marche qu'à 2⁵⁴, neuf divisions par 2 plus loin (la marche y est environ 2⁹ ≈ 500 fois plus fine). La limite du zoom n'est donc pas un nombre fixe${N}: elle dépend de la **grandeur** des coordonnées de la zone que tu regardes.`,
      verif: { commande: PUISSANCE, attendu: exacte(PUISSANCE_SORTIE) },
    },

    { type: 'titre', id: 'crans', texte: 'Combien de crans de molette' },
    {
      type: 'texte',
      texte: `Suppose que chaque cran de molette agrandisse la vue de 10 % (la largeur multipliée par 0.9, une valeur d'exemple). Combien de crans pour atteindre un facteur 2⁴⁵${N}? Il s'agit de trouver n tel que (1 / 0.9)ⁿ = 2⁴⁵, donc n = log(2⁴⁵) / log(1 / 0.9).`,
    },
    {
      type: 'prediction',
      id: 'crans-calcul',
      terminal: 'bash',
      commande: CRANS,
      placeholder: 'Le nombre de crans de 10 % pour un facteur 2^45',
      sortie: CRANS_SORTIE,
      surligner: ['296.0'],
      explication: `Environ 300 crans${N}: une ou deux minutes de molette, pas des heures. Un correcteur patient atteint les blocs pendant la soutenance${N}; mieux vaut qu'il t'entende les expliquer avant de te les montrer. En \`float\`, 17 divisions par 2 au lieu de 46${N}: 17 × log(2) / log(1 / 0.9), soit un peu plus de 110 crans.`,
      verif: { commande: CRANS, attendu: exacte(CRANS_SORTIE) },
    },

    { type: 'titre', id: 'ton-poste', texte: 'Sur ton poste' },
    {
      type: 'texte',
      texte: `Compile \`trois.c\` (le programme de la section «${N}float, double, long double${N}») sur ta machine et sur un poste du cluster, et compare la dernière ligne avec celle du banc. Sur quelle machine \`long double\` est-il plus précis que \`double\`, et de combien de divisions${N}? Note la réponse${N}: c'est une bonne question de correcteur.`,
    },
  ],
  verifie: [
    {
      question: `En C, \`0.1 + 0.2 == 0.3\` vaut${N}:`,
      options: ['1 (vrai)', '0 (faux)', 'Ça dépend du compilateur', 'Une erreur de compilation'],
      bonne: 1,
      explication: `0.1 + 0.2 donne 0.30000000000000004, le \`double\` qui suit celui de 0.3. Ni 0.1, ni 0.2, ni 0.3 ne sont représentables exactement en binaire.`,
      revoir: 'cinquante-trois',
    },
    {
      question: `Combien de chiffres décimaux un \`double\` IEEE 754 conserve-t-il sûrement (\`DBL_DIG\`)${N}?`,
      options: ['6', '15', '53', '64'],
      bonne: 1,
      explication: `53 bits de mantisse font un peu moins de 16 chiffres décimaux${N}; \`DBL_DIG\` vaut 15 pour le format IEEE 754 (la norme C n'en impose que 10 au minimum). 6, c'est \`float\`${N}; 53 et 64, ce sont des bits.`,
      revoir: 'cinquante-trois',
    },
    {
      question: `L'écart entre un \`double\` et son voisin est-il le même partout${N}?`,
      options: [
        `Oui, c'est toujours \`DBL_EPSILON\``,
        `Non${N}: il suit la grandeur du nombre, 2.22 × 10⁻¹⁶ juste après 1, environ 2.17 × 10⁻¹⁹ près de 0.001`,
        `Non${N}: il est plus grand près de 0`,
      ],
      bonne: 1,
      explication: `\`DBL_EPSILON\` est la marche juste après 1. La mantisse a toujours 53 bits${N}; c'est l'exposant qui change, et la marche avec lui${N}: plus le nombre est petit, plus elle est fine.`,
      revoir: 'cinquante-trois',
    },
    {
      question: `Que voit-on à l'écran quand la largeur d'un pixel passe sous la moitié de la marche des \`double\`${N}?`,
      options: [
        `Un écran noir`,
        `Un plantage (segmentation fault)`,
        `Des blocs${N}: plusieurs pixels voisins tombent sur le même nombre et prennent la même couleur`,
        `Rien de particulier, le \`double\` s'adapte`,
      ],
      bonne: 2,
      explication: `À 2⁴⁶ pour la vue de départ près de -0.75, deux pixels voisins s'arrondissent au même \`double\`${N}: même nombre, même suite, même couleur. Plus on zoome, plus les blocs grandissent.`,
      revoir: 'facteur',
    },
    {
      question: `Sur un Mac à puce Apple, que gagne-t-on à remplacer \`double\` par \`long double\`${N}?`,
      options: [`Rien${N}: \`long double\` y est un \`double\`, 8 octets`, `Onze divisions par 2, comme sur x86-64`, `Le zoom devient infini`],
      bonne: 0,
      explication: `Sur x86-64 (le banc), \`long double\` est le format 80 bits du x87${N}: 57 divisions au lieu de 46. Sur un Mac ARM, c'est le même type que \`double\`${N}: 46 dans les deux cas. Le gain n'est pas portable.`,
      revoir: 'trois-types',
    },
    {
      question: `Pourquoi \`float\` est-il un mauvais choix pour fract-ol${N}?`,
      options: [
        `Parce que la MiniLibX ne l'accepte pas`,
        `Parce qu'avec 24 bits de mantisse, les blocs apparaissent dès un facteur 2¹⁷ environ, après une centaine de crans de molette`,
        `Parce qu'il est interdit par le sujet`,
      ],
      bonne: 1,
      explication: `17 divisions par 2 au lieu de 46 pour le même point. Le sujet n'interdit pas \`float\`, mais le zoom «${N}almost infinitely${N}» s'arrêterait très vite.`,
      revoir: 'trois-types',
    },
  ],
  defi: `Ton correcteur te demande d'afficher dans le terminal le facteur de zoom courant à chaque cran de molette, ou de bloquer le zoom avant quand la largeur de la zone passe sous 10⁻¹³. Fais l'une des deux dans ton fract-ol, sans IA${N}: combien d'endroits as-tu touchés, et, pour le blocage, pourquoi 10⁻¹³ plutôt que \`DBL_EPSILON\`${N}?`,
  precedent: { slug: 'iterations-et-couleurs', titre: 'Des itérations aux couleurs' },
  suivant: { slug: 'souris-et-molette', titre: 'La souris et la molette' },
}
