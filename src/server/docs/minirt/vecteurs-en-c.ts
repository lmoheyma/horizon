// Page « Vecteurs » : matiere dans docs/ressources/minirt-carte.md, concept 3, §2.3 (vecteur nul, nan, camera selon y) et §5.B.1, 5.B.5.
// Les sorties sont celles de l'image amd64 du banc so_long, partage (gcc 11.4, glibc 2.35, mawk 1.3.4) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Regle anti-corrige (carte §5) : page de maths. Chaque operation est faite a la main sur un exemple, puis verifiee par un awk d'UN seul calcul
// aux nombres en dur (sans -v, sans boucle, sans fonction). Aucune bibliotheque de vecteurs : ni type a trois `double` avec ses fonctions,
// ni pseudo-code equivalent ; la facon de ranger un vecteur en C et de le passer a une fonction reste posee en question.
// nan.c fait UN calcul (0/0) puis compare : mawk repond 1 a `x == x` pour nan, le C 0 ; le signe de nan imprime depend de la machine (regex -?nan).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const SOMME = `awk 'BEGIN { print 1 + 4, 2 + (-1), 3 + 0.5 }'
awk 'BEGIN { print -40 - 0, 50 - 0, 0 - 20 }'`

const NORME = `awk 'BEGIN { print sqrt(2*2 + 3*3 + 6*6) }'
awk 'BEGIN { printf "%.6f\\n", sqrt((-40)*(-40) + 50*50 + (-20)*(-20)) }'`

const NORMALISER = `awk 'BEGIN { printf "%.6f %.6f %.6f\\n", 2/7, 3/7, 6/7 }'
awk 'BEGIN { printf "%.6f\\n", sqrt((2/7)*(2/7) + (3/7)*(3/7) + (6/7)*(6/7)) }'`

const VECTEUR_NUL = `awk 'BEGIN { n = sqrt(0*0 + 0*0 + 0*0); print n, 0 / n }'; echo "code $?"`

// Un seul calcul (0/0), puis ce que valent les comparaisons en C ; mawk, lui, repond 1 a x == x.
const NAN_C = `cd "$(mktemp -d)" && cat > nan.c <<'EOF'
#include <math.h>
#include <stdio.h>

int	main(void)
{
	double	x;

	x = 0.0 / sqrt(0.0 * 0.0 + 0.0 * 0.0 + 0.0 * 0.0);
	printf("x = %f, x * 0 = %f\\n", x, x * 0);
	printf("x < 1 : %d, x > 1 : %d, x == x : %d, isnan : %d\\n", x < 1, x > 1, x == x, isnan(x) != 0);
	return (0);
}
EOF
cc -Wall -Wextra -Werror nan.c -o nan -lm && ./nan`

const SCALAIRE = `awk 'BEGIN { print 1*4 + 2*(-5) + 3*6 }'`

const SIGNES = `awk 'BEGIN { print 0*0.6 + 0*0 + (-1)*(-0.8) }'
awk 'BEGIN { print 1*0 + 0*1 + 0*0 }'
awk 'BEGIN { print 0*0 + 0*0 + (-1)*1 }'`

const VECTORIEL = `awk 'BEGIN { print 2*6 - 3*(-5), 3*4 - 1*6, 1*(-5) - 2*4 }'
awk 'BEGIN { print 27*1 + 6*2 + (-13)*3 }'
awk 'BEGIN { print 27*4 + 6*(-5) + (-13)*6 }'`

const ORDRE = `awk 'BEGIN { print 0*0 - 1*1, 1*0 - 0*0, 0*1 - 0*0 }'
awk 'BEGIN { print 1*1 - 0*0, 0*0 - 0*1, 0*0 - 1*0 }'`

const PARALLELES = `awk 'BEGIN { print 2*6 - 3*4, 3*2 - 1*6, 1*4 - 2*2 }'
awk 'BEGIN { print (-1)*0 - 0*1, 0*0 - 0*0, 0*1 - (-1)*0 }'`

const ARRONDI = `awk 'BEGIN { printf "%.17g\\n", cos(atan2(1, 0)) }'
awk 'BEGIN { print (cos(atan2(1, 0)) == 0) }'`

export const vecteursEnC: DocsPage = {
  projet: 'minirt',
  slug: 'vecteurs-en-c',
  titre: 'Vecteurs',
  intro: `Après cette page, tu sauras additionner deux vecteurs, calculer une norme, normaliser, et faire à la main un produit scalaire et un produit vectoriel, chacun sur un exemple vérifié en une ligne. Tu sauras lire le **signe** d'un produit scalaire et pourquoi un produit vectoriel peut valoir **zéro**, ce que devient un vecteur nul qu'on normalise (\`nan\`), et quelles questions te poser avant de choisir comment ranger un vecteur en C. Elle ne te donne pas de bibliothèque de vecteurs${N}: c'est la première chose que tu écris toi-même.`,
  duree: '25 min avec les calculs à la main',
  prerequis: { slug: 'lire-une-scene-rt', titre: 'Lire une scène .rt' },
  mans: ['man 3 sqrt', 'man 3 isnan'],
  comprendre: [
    { type: 'titre', id: 'trois-nombres', texte: `Un point, une direction${N}: trois nombres` },
    {
      type: 'texte',
      texte: `Le sujet écrit des triplets partout${N}: «${N}x, y, z coordinates of the viewpoint${N}», «${N}3D normalized orientation vector${N}». Les premiers sont des **points** (une position dans la scène), les seconds des **directions** (un sens, sans position). Les deux s'écrivent pareil${N}: trois \`double\`, x, y et z. Le chapitre I promet que tu n'as pas besoin d'être mathématicien${N}: «${N}you can implement any mathematical or physical formulas without being a mathematician${N}». Pour les vecteurs, quatre opérations suffisent, et elles tiennent sur une feuille.`,
    },
    {
      type: 'texte',
      texte: `Avec deux points, une différence donne une direction${N}: de la caméra vers un objet, d'un point vers la lumière. Une direction, sa longueur ne compte souvent pas${N}; c'est pour ça que le sujet les veut «${N}normalized${N}», de longueur 1. La page [Lire une scène .rt](/comprendre/minirt/lire-une-scene-rt) a montré que \`1,1,0\` passe la plage [-1, 1] sans être normalisé${N}; ici, tu calcules ce que «${N}longueur${N}» veut dire.`,
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Prends une feuille et un crayon. Chaque calcul de cette page se fait d'abord à la main, ensuite seulement avec la ligne \`awk\`. Un écart entre les deux, c'est presque toujours un signe oublié${N}: le même que tu oublieras dans ton code.`,
    },

    { type: 'titre', id: 'somme', texte: 'Somme et différence, composante par composante' },
    {
      type: 'texte',
      texte: `Additionner deux vecteurs, c'est additionner les x entre eux, les y entre eux, les z entre eux. (1, 2, 3) + (4, -1, 0.5) = (1 + 4, 2 - 1, 3 + 0.5) = (5, 1, 3.5)${N}: partir du point (1, 2, 3) et avancer de (4, -1, 0.5). La différence se fait de même, et donne la flèche qui va du second point au premier${N}: de P = (0, 0, 20) vers la lumière L = (-40, 50, 0), c'est L - P = (-40 - 0, 50 - 0, 0 - 20) = (-40, 50, -20). Multiplier par un nombre, c'est multiplier chaque composante${N}: 2.5 × (0, 0, 1) = (0, 0, 2.5), trois fois plus loin dans le même sens.`,
    },
    {
      type: 'prediction',
      id: 'somme-difference',
      terminal: 'bash',
      commande: SOMME,
      placeholder: 'Les trois composantes de la somme, puis de la différence',
      sortie: '5 1 3.5\n-40 50 -20',
      surligner: ['-40 50 -20'],
      explication: `Chaque ligne fait **un** calcul, avec ses nombres écrits en dur. L'ordre de la différence compte${N}: P - L donnerait (40, -50, 20), la même flèche dans l'autre sens, de la lumière vers le point. Quand tu écris une différence, dis-toi à chaque fois «${N}de qui vers qui${N}»${N}; un signe inversé ici ne plante rien, il éclaire la mauvaise face.`,
      verif: { commande: SOMME, attendu: '(?<![\\s\\S])5 1 3\\.5\\n-40 50 -20\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'norme', texte: 'Norme et normalisation' },
    {
      type: 'texte',
      texte: `La **norme** d'un vecteur, sa longueur, c'est Pythagore en trois dimensions${N}: |v| = √(x² + y² + z²). Pour (2, 3, 6)${N}: 4 + 9 + 36 = 49, et √49 = **7**. Pour la flèche vers la lumière (-40, 50, -20)${N}: 1600 + 2500 + 400 = 4500, dont la racine ne tombe pas juste. Les carrés effacent les signes${N}: (-40)² et 40² valent tous deux 1600.`,
    },
    {
      type: 'prediction',
      id: 'normes',
      terminal: 'bash',
      commande: NORME,
      placeholder: 'La norme de (2, 3, 6), puis celle de (-40, 50, -20) à six décimales',
      sortie: '7\n67.082039',
      surligner: ['7', '67.082039'],
      explication: `\`sqrt\` est dans la bibliothèque mathématique, que le sujet autorise en entier («${N}All functions of the math library${N}», avec «${N}Don't forget to compile with the -lm flag${N}»). Un point de méthode${N}: \`awk\` calcule en \`double\`, comme ton C, mais n'est pas ton C (la suite de la page le montre). Il sert ici de calculatrice, pas de modèle.`,
      verif: { commande: NORME, attendu: '(?<![\\s\\S])7\\n67\\.082039\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `**Normaliser**, c'est diviser chaque composante par la norme${N}: même sens, longueur 1. (2, 3, 6) devient (2/7, 3/7, 6/7). Fais la division à la main avant de lancer la ligne${N}: 2/7 vaut un peu moins de 0,3, 6/7 un peu moins de 0,86.`,
    },
    {
      type: 'prediction',
      id: 'normaliser',
      terminal: 'bash',
      commande: NORMALISER,
      placeholder: 'Les trois composantes normalisées, puis leur norme',
      sortie: '0.285714 0.428571 0.857143\n1.000000',
      surligner: ['1.000000'],
      explication: `La seconde ligne recalcule la norme du résultat${N}: 1. C'est ce que «${N}normalized${N}» exige, et c'est la vérification la plus simple qui soit. Un vecteur déjà normalisé reste le même une fois normalisé${N}; un vecteur de norme 1,414 (\`1,1,0\`) change. Que ta lecture refuse ou corrige les vecteurs mal normalisés de la scène, c'est ton choix (la [page précédente](/comprendre/minirt/lire-une-scene-rt) en pose les termes)${N}; ici, tu sais au moins le calculer.`,
      verif: { commande: NORMALISER, attendu: '(?<![\\s\\S])0\\.285714 0\\.428571 0\\.857143\\n1\\.000000\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'nan', texte: 'Le vecteur nul et nan' },
    {
      type: 'texte',
      texte: `Un vecteur reste impossible à normaliser${N}: (0, 0, 0). Sa norme vaut 0, et normaliser demande de diviser 0 par 0. La scène d'exemple de la v8 du sujet écrivait d'ailleurs une caméra \`C -50,0,20 0,0,0 70\`${N}: une orientation nulle, qui passe la plage [-1, 1]. Que rend la division${N}?`,
    },
    {
      type: 'prediction',
      id: 'vecteur-nul',
      terminal: 'bash',
      commande: VECTEUR_NUL,
      placeholder: `La norme, le résultat de 0 / norme, et le code de sortie d'awk`,
      sortie: '0 nan\ncode 0',
      surligner: ['nan', 'code 0'],
      explication: `\`nan\`, «${N}not a number${N}», et aucune erreur${N}: le code de sortie vaut 0. En \`double\`, 0/0 ne plante pas, il fabrique une valeur spéciale (selon la machine, elle s'affiche \`nan\` ou \`-nan\`). Ton C fait pareil${N}: pas de signal, pas de message. Le programme continue, avec un vecteur qui n'a plus de sens.`,
      verif: { commande: VECTEUR_NUL, attendu: '(?<![\\s\\S])0 -?nan\\ncode 0\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'nan-compare',
      terminal: 'bash',
      commande: NAN_C,
      placeholder: `Que vaut nan multiplié par 0, et que répondent les comparaisons${N}?`,
      sortie: 'x = nan, x * 0 = nan\nx < 1 : 0, x > 1 : 0, x == x : 0, isnan : 1',
      surligner: ['x == x : 0'],
      explication: `\`nan\` **se propage**${N}: même multiplié par 0, il reste \`nan\`. Tout calcul qui le touche devient \`nan\`, et ainsi de suite. Et il **ne se compare à rien**${N}: ni plus petit que 1, ni plus grand, ni même égal à lui-même. Une distance à \`nan\` n'est ni plus courte ni plus longue qu'une autre${N}: toute comparaison qui la teste répond faux, et l'objet disparaît de l'image, sans erreur. Seul \`isnan\` le reconnaît. Remarque${N}: lancé dans \`awk\`, \`x == x\` répond 1, une particularité de mawk${N}; pour savoir ce que fait ton C, c'est ton C qu'il faut tester.`,
      verif: { commande: NAN_C, attendu: '(?<![\\s\\S])x = -?nan, x \\* 0 = -?nan\\nx < 1 : 0, x > 1 : 0, x == x : 0, isnan : 1\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Un vecteur nul accepté à la lecture de la scène, c'est un \`nan\` qui naît au premier calcul et contamine tout ce qui suit${N}: image noire ou vide, sans message. Où le refuses-tu, et que se passe-t-il si un calcul de ton programme, et pas la scène, en fabrique un${N}?`,
    },

    { type: 'titre', id: 'scalaire', texte: 'Le produit scalaire, et ce que dit son signe' },
    {
      type: 'texte',
      texte: `Le **produit scalaire** de deux vecteurs donne un nombre${N}: a·b = ax·bx + ay·by + az·bz. Pour (1, 2, 3) et (4, -5, 6)${N}: 1 × 4 + 2 × (-5) + 3 × 6 = 4 - 10 + 18 = **12**. Ce nombre a un sens géométrique${N}: a·b = |a| |b| cos θ, où θ est l'angle entre les deux flèches. Un cas particulier${N}: v·v = x² + y² + z² = |v|², le carré de la norme, sans racine.`,
    },
    {
      type: 'prediction',
      id: 'scalaire-exemple',
      terminal: 'bash',
      commande: SCALAIRE,
      placeholder: '(1, 2, 3)·(4, -5, 6)',
      sortie: '12',
      surligner: ['12'],
      explication: `Positif${N}: les deux flèches font un angle de moins de 90°, elles vont «${N}plutôt dans le même sens${N}». Les normes valent √14 et √77${N}: le cosinus vaut 12 / √(14 × 77), environ 0,37, soit un angle d'environ 69°. Le signe, lui, se lit sans rien calculer d'autre.`,
      verif: { commande: SCALAIRE, attendu: '(?<![\\s\\S])12\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Pourquoi le signe${N}? Les normes sont toujours positives${N}; le signe de a·b est donc celui de cos θ. Moins de 90° entre les flèches${N}: positif. Exactement 90°${N}: zéro. Plus de 90°${N}: négatif, les flèches se tournent le dos. Pour deux vecteurs **normalisés**, le produit scalaire **est** le cosinus${N}: 1 s'ils vont dans le même sens, 0 s'ils sont perpendiculaires, -1 s'ils sont opposés. Calcule à la main ces trois-là avant de lancer${N}: (0, 0, -1)·(0.6, 0, -0.8), puis (1, 0, 0)·(0, 1, 0), puis (0, 0, -1)·(0, 0, 1).`,
    },
    {
      type: 'prediction',
      id: 'signes',
      terminal: 'bash',
      commande: SIGNES,
      placeholder: 'Les trois produits scalaires, dans l\'ordre',
      sortie: '0.8\n0\n-1',
      surligner: ['0.8', '0', '-1'],
      explication: `Trois vecteurs normalisés, trois cas. **0,8**${N}: un angle d'environ 37°, même côté. **0**${N}: l'axe x et l'axe y sont perpendiculaires. **-1**${N}: deux sens opposés. Ce signe répond à des questions que miniRT pose sans cesse${N}: une surface est-elle tournée vers la lumière, un point est-il devant ou derrière, une flèche rase-t-elle une surface${N}? Les pages qui suivent t'y ramènent${N}; ici, retiens qu'un signe se lit avant tout calcul d'angle.`,
      verif: { commande: SIGNES, attendu: '(?<![\\s\\S])0\\.8\\n0\\n-1\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'vectoriel', texte: 'Le produit vectoriel, et quand il vaut zéro' },
    {
      type: 'texte',
      texte: `Le **produit vectoriel** de deux vecteurs donne un vecteur${N}: a × b = (ay·bz - az·by, az·bx - ax·bz, ax·by - ay·bx). Chaque composante oublie un axe et croise les deux autres. Pour (1, 2, 3) × (4, -5, 6)${N}: x = 2 × 6 - 3 × (-5) = 12 + 15 = 27${N}; y = 3 × 4 - 1 × 6 = 6${N}; z = 1 × (-5) - 2 × 4 = -13. Résultat${N}: **(27, 6, -13)**. Ce vecteur est **perpendiculaire** aux deux autres, et un produit scalaire nul le prouve.`,
    },
    {
      type: 'prediction',
      id: 'vectoriel-exemple',
      terminal: 'bash',
      commande: VECTORIEL,
      placeholder: 'Le produit vectoriel, puis son produit scalaire avec chacun des deux vecteurs',
      sortie: '27 6 -13\n0\n0',
      surligner: ['27 6 -13', '0\n0'],
      explication: `(27, 6, -13)·(1, 2, 3) = 27 + 12 - 39 = 0, et (27, 6, -13)·(4, -5, 6) = 108 - 30 - 78 = 0${N}: perpendiculaire aux deux, comme annoncé. C'est le contrôle à faire sur chaque produit vectoriel calculé à la main${N}: un signe faux dans une composante, et l'un des deux produits scalaires n'est plus nul.`,
      verif: { commande: VECTORIEL, attendu: '(?<![\\s\\S])27 6 -13\\n0\\n0\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Deux vecteurs ont deux perpendiculaires communes, opposées. Laquelle donne a × b${N}? Celle de la «${N}règle de la main droite${N}», et elle dépend de l'**ordre**${N}: b × a = -(a × b). Calcule (0, 0, 1) × (0, 1, 0), puis (0, 1, 0) × (0, 0, 1).`,
    },
    {
      type: 'prediction',
      id: 'ordre',
      terminal: 'bash',
      commande: ORDRE,
      placeholder: 'Les deux produits vectoriels',
      sortie: '-1 0 0\n1 0 0',
      surligner: ['-1 0 0', '1 0 0'],
      explication: `Mêmes vecteurs, ordre inversé, résultat opposé. Dans ton programme, l'ordre d'un produit vectoriel décide si une direction pointe à gauche ou à droite${N}: une image inversée en miroir est souvent un ordre échangé (ou une convention d'axes différente de la tienne, que le sujet ne fixe pas). [BetterExplained](https://betterexplained.com/articles/cross-product/) dessine la règle de la main droite.`,
      verif: { commande: ORDRE, attendu: '(?<![\\s\\S])-1 0 0\\n1 0 0\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `La longueur du produit vectoriel a, elle aussi, un sens${N}: |a × b| = |a| |b| sin θ, l'aire du parallélogramme que forment les deux flèches. Quand elles sont **parallèles**, θ vaut 0° ou 180°, sin θ vaut 0, le parallélogramme est aplati${N}: le produit vectoriel est le **vecteur nul**. Il n'existe plus une seule perpendiculaire, il y en a une infinité, et le calcul n'en choisit aucune. Vérifie-le sur (1, 2, 3) × (2, 4, 6), où le second est le double du premier, puis sur (0, -1, 0) × (0, 1, 0), deux sens opposés.`,
    },
    {
      type: 'prediction',
      id: 'paralleles',
      terminal: 'bash',
      commande: PARALLELES,
      placeholder: 'Les deux produits vectoriels de vecteurs parallèles',
      sortie: '0 0 0\n0 0 0',
      surligner: ['0 0 0'],
      explication: `Deux fois (0, 0, 0). Et un vecteur nul, tu sais ce qu'il devient si tu le normalises${N}: \`nan\`. La fiche de correction fait placer la caméra «${N}along the y axis${N}»${N}: si ta caméra fabrique ses directions par un produit vectoriel avec un vecteur fixe, demande-toi ce qui arrive quand ce vecteur et la direction de visée sont parallèles. [La caméra${N}: du pixel au rayon](/comprendre/minirt/camera-et-rayons) pose le problème${N}; la solution est à toi.`,
      verif: { commande: PARALLELES, attendu: '(?<![\\s\\S])0 0 0\\n0 0 0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ranger', texte: `Ranger un vecteur en C${N}: tes choix` },
    {
      type: 'texte',
      texte: `Le sujet n'impose rien. Trois \`double\` peuvent vivre dans une \`struct\` aux champs nommés, dans un tableau de trois cases, ou rester trois variables séparées${N}; un point et une direction peuvent partager un type ou non. Une fonction peut recevoir un vecteur par valeur (une copie) ou par pointeur, et rendre son résultat en le renvoyant ou en l'écrivant à une adresse. Chaque choix se défend, aucun n'est gratuit${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'La Norme', texte: `Une fonction prend au plus quatre paramètres et tient en 25 lignes. Avec trois \`double\` séparés, combien de paramètres pour une fonction qui reçoit deux vecteurs${N}? Et pour une qui en reçoit trois${N}?` },
        { titre: 'La lisibilité', texte: `\`v.x\`, \`v[0]\`, \`v->x\`${N}: lequel relis-tu sans erreur à minuit, et lequel permet de parcourir les trois composantes par un indice${N}?` },
        { titre: 'La copie', texte: `Passer ou renvoyer trois \`double\` par valeur copie 24 octets. Est-ce un problème, dans un programme qui appelle ces fonctions très souvent${N}? Et un pointeur, que se passe-t-il si le résultat s'écrit à l'adresse d'une des entrées${N}?` },
        { titre: 'La mémoire', texte: `Un vecteur a-t-il besoin de \`malloc\`${N}? Si oui, qui le libère, et à chaque appel${N}?` },
        { titre: 'La soutenance', texte: `Ton correcteur demande pourquoi ce choix. Une phrase suffit, à condition qu'elle soit la tienne.` },
      ],
    },
    {
      type: 'texte',
      texte: `Une fois le choix fait, les opérations de cette page deviennent tes premières fonctions${N}: écris-les toi-même, et teste chacune sur les exemples ci-dessus, dont tu connais déjà les résultats.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'arrondis', texte: 'Zéro qui ne vaut pas zéro' },
    {
      type: 'texte',
      texte: `Un dernier piège, avant de coder. \`atan2(1, 0)\` vaut π/2, un angle droit${N}; son cosinus devrait valoir 0 exactement.`,
    },
    {
      type: 'prediction',
      id: 'cos-angle-droit',
      terminal: 'bash',
      commande: ARRONDI,
      placeholder: `Le cosinus d'un angle droit, puis le test «${N}égal à 0${N}»`,
      sortie: '6.123233995736766e-17\n0',
      surligner: ['6.123233995736766e-17'],
      explication: `π/2 n'est pas représentable exactement en \`double\`${N}: son cosinus vaut 6,12 × 10⁻¹⁷, et le test d'égalité à 0 répond faux. Dès qu'un calcul passe par une racine, un cosinus ou une division, un produit scalaire «${N}nul${N}» ou une norme «${N}égale à 1${N}» ne le sont plus qu'à peu près. Comparer à une petite marge plutôt qu'à 0 exactement${N}: fract-ol en parle dans [Précision des double](/comprendre/fract-ol/precision-des-double).`,
      verif: { commande: ARRONDI, attendu: '(?<![\\s\\S])6\\.123233995736766e-17\\n0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'a-la-main', texte: 'À la main, puis vérifié' },
    {
      type: 'texte',
      texte: `Fais ces calculs sur papier, puis vérifie chacun en changeant les nombres d'une des lignes \`awk\` de la page${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Une différence et sa norme', texte: `De la caméra du sujet (-50, 0, 20) vers le centre de sa sphère (0, 0, 20)${N}: la flèche, sa longueur, puis la flèche normalisée.` },
        { titre: 'Trois signes', texte: `(1, 1, 0)·(1, -1, 0), (2, 0, 0)·(-3, 1, 0), (1, 2, 2)·(2, 1, 1)${N}: prédis le signe avant de calculer, et dis ce qu'il raconte des deux flèches.` },
        { titre: 'Un produit vectoriel et son contrôle', texte: `(1, 0, 2) × (0, 3, -1), puis les deux produits scalaires qui doivent valoir 0.` },
        { titre: 'Deux vecteurs presque parallèles', texte: `(0, 1, 0) × (0.001, 1, 0)${N}: le résultat est-il nul${N}? Sa longueur${N}? Que devient-il une fois normalisé${N}?` },
        { titre: 'Ton code', texte: `Quand tes fonctions existent, appelle-les sur tous les exemples de cette page et compare aux sorties ci-dessus, \`nan\` compris.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Deux vecteurs normalisés ont un produit scalaire de -0,9. Que peux-tu en dire${N}?`,
      options: [
        `Ils sont presque perpendiculaires`,
        `Ils vont presque en sens opposés`,
        `L'un des deux est mal normalisé, un produit scalaire est toujours positif`,
      ],
      bonne: 1,
      explication: `Pour deux vecteurs normalisés, le produit scalaire est le cosinus de leur angle. -0,9${N}: un angle d'environ 154°, les flèches se tournent presque le dos. Perpendiculaires donnerait 0.`,
      revoir: 'scalaire',
    },
    {
      question: `Que vaut (0, 1, 0) × (0, 1, 0)${N}?`,
      options: [
        `(0, 1, 0)`,
        `1`,
        `(0, 0, 0)`,
      ],
      bonne: 2,
      explication: `Deux vecteurs parallèles${N}: sin θ = 0, le parallélogramme est aplati, le produit vectoriel est le vecteur nul. Ce n'est pas un nombre${N}: le produit vectoriel rend toujours un vecteur.`,
      revoir: 'vectoriel',
    },
    {
      question: `En C, \`x\` vaut \`nan\`. Que vaut \`x == x\`${N}?`,
      options: [
        `1, une valeur est toujours égale à elle-même`,
        `0${N}: nan n'est égal à rien, pas même à lui-même`,
        `Le programme s'arrête sur une erreur`,
      ],
      bonne: 1,
      explication: `\`nan\` ne se compare à rien${N}: \`<\`, \`>\` et \`==\` répondent 0. Seul \`isnan\` le reconnaît. Et rien ne s'arrête${N}: 0/0 en \`double\` ne plante pas.`,
      revoir: 'nan',
    },
    {
      question: `Que valent a × b et b × a${N}?`,
      options: [
        `La même chose, comme pour le produit scalaire`,
        `Deux vecteurs opposés`,
        `Deux vecteurs perpendiculaires entre eux`,
      ],
      bonne: 1,
      explication: `b × a = -(a × b)${N}: même droite, sens inverse. (0, 0, 1) × (0, 1, 0) = (-1, 0, 0), et dans l'autre ordre (1, 0, 0). Le produit scalaire, lui, ne dépend pas de l'ordre.`,
      revoir: 'vectoriel',
    },
    {
      question: `Quelle est la norme de (2, 3, 6)${N}?`,
      options: [
        `11, la somme des composantes`,
        `49`,
        `7`,
      ],
      bonne: 2,
      explication: `√(4 + 9 + 36) = √49 = 7. 49 est le carré de la norme, c'est-à-dire le produit scalaire du vecteur avec lui-même.`,
      revoir: 'norme',
    },
  ],
  defi: `Ton correcteur te demande d'afficher la norme de chaque vecteur de la scène au chargement, ou de refuser un vecteur dont la norme s'écarte de 1 de plus de 0,01. Fais l'une des deux dans ton miniRT, sans IA, et chronomètre-toi${N}: \`0.577,0.577,0.577\` passe-t-il, et \`0,0,0\`${N}?`,
  precedent: { slug: 'lire-une-scene-rt', titre: 'Lire une scène .rt' },
  suivant: { slug: 'camera-et-rayons', titre: `La caméra${N}: du pixel au rayon` },
}
