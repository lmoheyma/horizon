// Page « Nombres complexes » : matiere dans docs/ressources/fract-ol-carte.md, concept 3, §1.3 (complex.h) et §5.B.3, §5.B.4.
// Les sorties sont celles de l'image amd64 du banc so_long, partage (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Regle anti-corrige (carte §5) : page de maths. a² - b² et 2ab sont montres comme la definition de z², avec des calculs a la main ;
// aucune iteration z -> z² + c (page suivante), aucun type complexe a deux `double` ecrit en C avec ses fonctions. Les deux programmes jouets
// (mul.c, module.c) calculent UN produit ou UN module par lancement, avec le `*` et le `cabs` de <complex.h> : la formule n'y est pas ecrite.
// `atof` y sert de calculatrice pour observer (interdit dans fractol, voir arguments-et-aide). nm filtre par awk : aucune verif ne depend d'une adresse.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const exacte = (sortie: string) => `(?<![\\s\\S])${sortie.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(?![\\s\\S])`

// mul.c : un produit de deux complexes par lancement, `./mul a b c d` pour (a + bi) * (c + di).
const MUL = `cd "$(mktemp -d)" && cat > mul.c <<'EOF'
#include <complex.h>
#include <stdio.h>
#include <stdlib.h>

int	main(int ac, char **av)
{
	double complex	z;
	double complex	w;
	double complex	p;

	if (ac != 5)
		return (1);
	z = atof(av[1]) + atof(av[2]) * I;
	w = atof(av[3]) + atof(av[4]) * I;
	p = z * w;
	printf("(%g%+gi) * (%g%+gi) = %g%+gi\\n", creal(z), cimag(z), creal(w), cimag(w), creal(p), cimag(p));
	return (0);
}
EOF
cc -Wall -Wextra -Werror mul.c -o mul`

const PRODUIT = `${MUL}
./mul 0 1 0 1
./mul 2 1 1 -3`

const PRODUIT_SORTIE = '(0+1i) * (0+1i) = -1+0i\n(2+1i) * (1-3i) = 5-5i'

const CARRE = `${MUL}
./mul 1 1 1 1
./mul 1 2 1 2
./mul 0.6 0.8 0.6 0.8`

const CARRE_SORTIE = '(1+1i) * (1+1i) = 0+2i\n(1+2i) * (1+2i) = -3+4i\n(0.6+0.8i) * (0.6+0.8i) = -0.28+0.96i'

const ROTATION = `${MUL}
./mul 0 1 3 1
./mul 0 1 -1 3`

const ROTATION_SORTIE = '(0+1i) * (3+1i) = -1+3i\n(0+1i) * (-1+3i) = -3-1i'

const CUBE = `${MUL}
./mul -3 4 1 2`

const CUBE_SORTIE = '(-3+4i) * (1+2i) = -11-2i'

const NM = `${MUL}
nm mul | awk '/__muldc3/ { print $2, $3 }'`

const NM_SORTIE = 't __muldc3'

// module.c : le module d'un complexe par lancement ; cabs est dans la libm, d'ou -lm.
const MODULE = `cd "$(mktemp -d)" && cat > module.c <<'EOF'
#include <complex.h>
#include <stdio.h>
#include <stdlib.h>

int	main(int ac, char **av)
{
	double complex	z;

	if (ac != 3)
		return (1);
	z = atof(av[1]) + atof(av[2]) * I;
	printf("|%g%+gi| = %g\\n", creal(z), cimag(z), cabs(z));
	return (0);
}
EOF
cc -Wall -Wextra -Werror module.c -o module 2> err.txt; echo "sans -lm : code $?"
grep -o "undefined reference to .cabs." err.txt
cc -Wall -Wextra -Werror module.c -o module -lm; echo "avec -lm : code $?"
./module 3 4
./module 1 2
./module -0.28 0.96`

const MODULE_SORTIE = "sans -lm : code 1\nundefined reference to `cabs'\navec -lm : code 0\n|3+4i| = 5\n|1+2i| = 2.23607\n|-0.28+0.96i| = 1"

export const nombresComplexes: DocsPage = {
  projet: 'fract-ol',
  slug: 'nombres-complexes',
  titre: 'Nombres complexes',
  intro: `Après cette page, tu sauras ce qu'est un nombre complexe \`a + bi\`, comment en additionner, en multiplier et en élever un au carré à la main, ce que mesure son module, pourquoi multiplier par \`i\` fait tourner d'un quart de tour, et ce que \`<complex.h>\` fait à ta place si tu choisis de t'en servir.`,
  duree: '20 min avec les calculs à la main',
  prerequis: { slug: 'arguments-et-aide', titre: "Arguments et message d'aide" },
  mans: ['man 7 complex', 'man 3 cabs'],
  comprendre: [
    { type: 'titre', id: 'couple', texte: 'Un nombre fait de deux réels' },
    {
      type: 'texte',
      texte: `Le sujet annonce ce que le projet doit t'apprendre (chapitre III), entre autres${N}: «${N}discover or use the mathematical concept of complex numbers${N}». Pas besoin d'un cours de licence. Un nombre complexe s'écrit \`z = a + bi\`${N}: \`a\` est sa **partie réelle**, \`b\` sa **partie imaginaire**, deux réels ordinaires. Le seul symbole nouveau est \`i\`, défini par une seule règle${N}: **i² = -1**. Aucun réel n'a un carré négatif${N}; \`i\` n'est pas un réel, et c'est tout l'intérêt.`,
    },
    {
      type: 'texte',
      texte: `Un complexe est donc un **couple** de réels, et un couple se dessine${N}: \`a + bi\` est le point d'abscisse \`a\` et d'ordonnée \`b\` d'un plan, le **plan complexe**. \`3\` est \`3 + 0i\`, sur l'axe horizontal (l'axe réel)${N}; \`i\` est \`0 + 1i\`, une unité au-dessus de l'origine${N}; \`-2 + 0.5i\` est à gauche, un peu au-dessus de l'axe. Pour un ordinateur, rien de mystérieux${N}: deux \`double\`. Ce que fract-ol affiche, c'est un morceau de ce plan, chaque pixel tenant lieu d'un point${N}; comment on passe de l'un à l'autre, c'est pour [Du pixel au plan complexe](/comprendre/fract-ol/du-pixel-au-plan).`,
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Prends une feuille quadrillée et place-y \`2 + i\`, \`1 - 3i\`, \`i\`, \`-1\`, \`-2 + 0.5i\`. Garde-la${N}: toute la page s'y dessine, et un calcul qui tombe loin de là où tu l'attendais sur le papier est souvent un signe oublié.`,
    },

    { type: 'titre', id: 'somme-produit', texte: 'Additionner et multiplier' },
    {
      type: 'texte',
      texte: `La **somme** se fait partie par partie${N}: (a + bi) + (c + di) = (a + c) + (b + d)i. Par exemple (2 + i) + (1 - 3i) = 3 - 2i. Sur le papier, c'est mettre deux flèches bout à bout.`,
    },
    {
      type: 'texte',
      texte: `Le **produit** se développe comme tu as appris à développer (x + y)(u + v), quatre termes, puis on remplace i² par -1. Sur (2 + i)(1 - 3i)${N}: 2 × 1 = 2, 2 × (-3i) = -6i, i × 1 = i, i × (-3i) = -3i², soit +3. Total${N}: (2 + 3) + (-6 + 1)i = **5 - 5i**. Et le plus court de tous${N}: i × i = i² = -1, c'est la définition. En lettres, le développement donne (a + bi)(c + di) = (ac - bd) + (ad + bc)i${N}: le «${N}- bd${N}» vient de i².`,
    },
    {
      type: 'texte',
      texte: `Pour vérifier un calcul fait à la main, voici une calculatrice minuscule${N}: \`./mul a b c d\` affiche (a + bi) × (c + di). Elle confie le produit au \`*\` de \`<complex.h>\` (on y revient en fin de page) et lit ses nombres avec \`atof\`, interdite dans fract-ol, mais ce programme n'est pas fract-ol${N}: il sert à contrôler ton papier. Fais les deux produits à la main d'abord.`,
    },
    {
      type: 'prediction',
      id: 'produit',
      terminal: 'bash',
      commande: PRODUIT,
      placeholder: 'i × i, puis (2 + i)(1 - 3i), calculés à la main',
      sortie: PRODUIT_SORTIE,
      surligner: ['= -1+0i', '= 5-5i'],
      explication: `i × i = -1 + 0i${N}: un complexe dont la partie imaginaire est nulle, un réel. (2 + i)(1 - 3i) = 5 - 5i, comme sur le papier. Si tu avais trouvé -1 - 5i, tu as compté i × (-3i) comme -3 au lieu de +3${N}: c'est l'erreur la plus fréquente, et la seule règle à retenir est i² = -1. Remarque aussi que le produit ne se fait **pas** partie par partie${N}: 2 × 1 = 2 et 1 × (-3) = -3 ne donnent pas 5 - 5i.`,
      verif: { commande: PRODUIT, attendu: exacte(PRODUIT_SORTIE) },
    },

    { type: 'titre', id: 'carre', texte: 'Le carré' },
    {
      type: 'texte',
      texte: `Le carré, c'est un produit par soi-même${N}: z² = z × z. Le développement donne une formule qui n'est rien d'autre que la définition de z², à savoir retrouver sur un brouillon plutôt qu'apprendre par cœur.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Développer', texte: `(a + bi)(a + bi) = a × a + a × bi + bi × a + bi × bi = a² + 2abi + b²i².` },
        { titre: 'Remplacer i²', texte: `b²i² = b² × (-1) = -b². Il reste a² - b² + 2abi.` },
        { titre: 'Ranger par parties', texte: `**(a + bi)² = (a² - b²) + (2ab)i.** Partie réelle a² - b², partie imaginaire 2ab. Le moins de la partie réelle vient de i², comme dans le produit.` },
        { titre: 'Contrôler sur un point', texte: `Pour 1 + 2i${N}: a² - b² = 1 - 4 = -3 et 2ab = 2 × 1 × 2 = 4, donc (1 + 2i)² = -3 + 4i. Pour 1 + i${N}: 1 - 1 = 0 et 2 × 1 × 1 = 2, donc (1 + i)² = 2i. Pour i (a = 0, b = 1)${N}: -1 et 0, on retrouve i² = -1.` },
      ],
    },
    {
      type: 'prediction',
      id: 'carre-calculette',
      terminal: 'bash',
      commande: CARRE,
      placeholder: '(1 + i)², (1 + 2i)² et (0.6 + 0.8i)², calculés à la main',
      sortie: CARRE_SORTIE,
      surligner: ['= 0+2i', '= -3+4i', '= -0.28+0.96i'],
      explication: `Les deux premiers sont ceux des étapes. Le troisième se fait aussi à la main${N}: 0.36 - 0.64 = -0.28 et 2 × 0.6 × 0.8 = 0.96. \`%g\` n'affiche que six chiffres significatifs${N}: avec \`%.17g\`, la partie réelle s'affiche -0.28000000000000014 sur le banc (x86-64)${N}: 0.6 et 0.8 n'ont pas d'écriture exacte en \`double\`, un autre sujet ([Précision des double](/comprendre/fract-ol/precision-des-double)). Retiens surtout que le carré d'un complexe mélange ses deux parties${N}: la partie réelle du résultat dépend de \`b\`, l'imaginaire dépend de \`a\`.`,
      verif: { commande: CARRE, attendu: exacte(CARRE_SORTIE) },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `a² - b² et 2ab, ce sont des mathématiques, pas un morceau de programme${N}: n'importe quel livre de lycée les donne. Comment tu les écris en C (deux variables, une \`struct\`, une fonction ou pas, \`<complex.h>\`), c'est à toi de le décider et de le défendre.`,
    },

    { type: 'titre', id: 'module', texte: 'Le module, une distance' },
    {
      type: 'texte',
      texte: `Le **module** de \`a + bi\`, noté |a + bi|, est la distance du point (a, b) à l'origine. Pythagore${N}: |a + bi| = √(a² + b²). |3 + 4i| = √(9 + 16) = √25 = **5**. |1 + 2i| = √5 ≈ 2.236. |i| = 1, |-1| = 1${N}: tous les points de module 1 forment le cercle de rayon 1 autour de l'origine.`,
    },
    {
      type: 'texte',
      texte: `Une question à garder pour plus tard. Tu veux savoir si un point est à plus de 2 de l'origine. Tu peux calculer √(a² + b²) et le comparer à 2, ou comparer a² + b² à 4. Donnent-ils toujours la même réponse${N}? (Les deux côtés sont positifs.) Et si oui, pourquoi préférer l'un à l'autre, quand cette comparaison se fait des millions de fois${N}?`,
    },

    { type: 'titre', id: 'rotation', texte: 'Multiplier par i, un quart de tour' },
    {
      type: 'texte',
      texte: `Multiplie un complexe par \`i\`${N}: i × (a + bi) = ai + bi² = **-b + ai**. Le point (a, b) devient (-b, a). Essaie-le sur le papier avec 1${N}: 1 × i = i, puis i × i = -1, puis -1 × i = -i, puis -i × i = 1. Quatre multiplications, et le point a fait le tour de l'origine par quarts de tour, dans le sens inverse des aiguilles d'une montre, sans s'éloigner ni se rapprocher. L'article de BetterExplained «${N}[A Visual, Intuitive Guide to Imaginary Numbers](https://betterexplained.com/articles/a-visual-intuitive-guide-to-imaginary-numbers/)${N}» le dit ainsi${N}: «${N}Multiplying i is a rotation by 90 degrees counter-clockwise${N}».`,
    },
    {
      type: 'prediction',
      id: 'rotation-calculette',
      terminal: 'bash',
      commande: ROTATION,
      placeholder: 'i × (3 + i), puis i × (-1 + 3i)',
      sortie: ROTATION_SORTIE,
      surligner: ['= -1+3i', '= -3-1i'],
      explication: `(3, 1) devient (-1, 3), puis (-3, -1)${N}: deux quarts de tour, un demi-tour, et -3 - i est bien l'opposé de 3 + i. Les trois points sont à la même distance de l'origine, √10. Sur ta feuille, les trois flèches font entre elles des angles droits.`,
      verif: { commande: ROTATION, attendu: exacte(ROTATION_SORTIE) },
    },
    {
      type: 'texte',
      texte: `Ce que fait un produit en général${N}: les **modules se multiplient** et les **angles** (mesurés depuis l'axe réel positif) **s'additionnent**. \`i\` a pour module 1 et pour angle 90°${N}: il ne fait que tourner. Pour un carré, l'angle **double** et le module est **mis au carré**. Regarde les exemples de la section précédente${N}: 1 + i, module √2, angle 45°, a pour carré 2i, module 2, angle 90°. 0.6 + 0.8i, module 1, a pour carré -0.28 + 0.96i, de module 1 lui aussi, deux fois plus tourné. Un point de module 2 a un carré de module 4${N}; un point de module 0.5, un carré de module 0.25. Le cercle de rayon 1 sépare ces deux comportements.`,
    },

    { type: 'titre', id: 'en-c', texte: 'En C, deux double ou complex.h' },
    {
      type: 'texte',
      texte: `Le C n'impose rien. La façon la plus directe${N}: deux \`double\`, une partie réelle et une partie imaginaire, que tu ranges où tu veux. Horizon explique les formules avec deux \`double\`, parce qu'on y voit chaque multiplication${N}; les deux programmes de cette page, eux, utilisent \`<complex.h>\` pour contrôler tes calculs. Mais le C99 a aussi un vrai type complexe, déclaré dans \`<complex.h>\` (\`man 7 complex\`)${N}: \`double complex\`, la constante \`I\` (le \`i\` des maths), \`creal\` et \`cimag\` pour lire les deux parties, \`cabs\` pour le module.`,
    },
    {
      type: 'texte',
      texte: `Le sujet ne l'interdit pas, et ses fonctions sont dans la libm, autorisée (voir la [Vue d'ensemble](/comprendre/fract-ol/vue-ensemble)). Sur un \`double complex\`, \`+\` et \`*\` ne sont pas des fonctions que tu appelles, ce sont des opérateurs du langage. Que devient alors \`z * w\` dans l'exécutable${N}? Avec gcc sous Linux et les options par défaut, il devient un appel à une fonction de la bibliothèque du compilateur, libgcc, copiée dans ton programme (clang sur macOS a la sienne, \`___muldc3\`${N}; et des options comme \`-ffast-math\` remplacent l'appel par un calcul en ligne).`,
    },
    {
      type: 'prediction',
      id: 'muldc3',
      terminal: 'bash',
      commande: NM,
      placeholder: 'Ce que nm trouve dans mul quand on cherche __muldc3',
      sortie: NM_SORTIE,
      surligner: ['t __muldc3'],
      explication: `\`t\` minuscule${N}: une fonction **définie dans l'exécutable** (section de code), locale, et non importée d'une bibliothèque partagée. C'est \`__muldc3\` («${N}multiply double complex${N}») que gcc appelle, par défaut, pour chaque \`*\` entre deux \`double complex\`${N}: elle fait le produit (ac - bd) + (ad + bc)i, plus des cas que tu n'auras pas à traiter (infinis, NaN). Si tu choisis \`<complex.h>\`, c'est ce que tu dois savoir expliquer en soutenance${N}: ce que vaut \`z * z\`, à la main, sur un exemple. Si tu prends deux \`double\`, tu l'écris toi-même${N}; les deux choix se défendent.`,
      verif: { commande: NM, attendu: exacte(NM_SORTIE) },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Avant de choisir \`<complex.h>\`, vérifie deux choses. Ta norminette d'abord${N}: la 3.3.60 accepte la déclaration \`double complex z;\`, la tienne est peut-être plus récente. Ton correcteur ensuite${N}: le sujet ne l'interdit pas, mais certains correcteurs le croient. «${N}Rien ne l'interdit, et voici ce que fait \`*\`${N}» est un argument${N}; «${N}je ne sais pas, ça marche${N}» n'en est pas un.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'lm', texte: 'cabs et -lm' },
    {
      type: 'texte',
      texte: `Le module passe par \`cabs\`, une fonction de la libm${N}: sous Linux, il faut \`-lm\` à l'édition de liens, comme pour \`sqrt\`. Le programme jouet affiche le module d'un complexe${N}; on le compile une fois sans \`-lm\`, une fois avec. Prédis les deux codes de retour, puis les trois modules, à la main.`,
    },
    {
      type: 'prediction',
      id: 'module-lm',
      terminal: 'bash',
      commande: MODULE,
      placeholder: 'Ce que dit cc sans -lm, puis |3 + 4i|, |1 + 2i| et |-0.28 + 0.96i|',
      sortie: MODULE_SORTIE,
      surligner: ["undefined reference to `cabs'", '|3+4i| = 5'],
      explication: `Sans \`-lm\`, le compilateur accepte le code mais l'éditeur de liens ne trouve pas \`cabs\`${N}: «${N}undefined reference${N}», code 1, pas d'exécutable. Avec, 5, √5 ≈ 2.23607, et 1 pour le carré de 0.6 + 0.8i, comme annoncé plus haut. Remarque la différence avec \`__muldc3\`${N}: le produit vient de libgcc, liée d'office${N}; le module vient de la libm, qu'il faut demander. Sur macOS, \`-lm\` ne sert à rien, la libm est dans la bibliothèque système.`,
      verif: { commande: MODULE, attendu: exacte(MODULE_SORTIE) },
    },

    { type: 'titre', id: 'a-la-main', texte: 'À la main, puis au terminal' },
    {
      type: 'texte',
      texte: `Sur ta feuille, sans regarder plus haut${N}: (2 + i) + (1 - 3i), (2 + i)(1 - 3i), (1 + 2i)², |3 + 4i|, i × (2 + i). Place chaque résultat sur le plan. Puis retrouve les deux parties de (a + bi)² en développant, et applique-les à -1 + i et à 2 - i. Vérifie chaque produit avec la calculatrice de la page (\`./mul\`), en recopiant le bloc \`mul.c\` de la section «${N}Additionner et multiplier${N}» dans un dossier à toi.`,
    },
    {
      type: 'texte',
      texte: `Dernier calcul, plus long${N}: le **cube** (1 + 2i)³. Pas de nouvelle formule à apprendre${N}: z³ = z² × z, et tu connais déjà (1 + 2i)². Fais le produit à la main.`,
    },
    {
      type: 'prediction',
      id: 'cube',
      terminal: 'bash',
      commande: CUBE,
      placeholder: '(1 + 2i)³, c\'est-à-dire (-3 + 4i)(1 + 2i)',
      sortie: CUBE_SORTIE,
      surligner: ['= -11-2i'],
      explication: `(-3 + 4i)(1 + 2i) = -3 - 6i + 4i + 8i² = -3 - 8 + (-6 + 4)i = **-11 - 2i**. Vérifie avec les modules${N}: |1 + 2i| = √5, donc |(1 + 2i)³| doit valoir (√5)³ = 5√5 ≈ 11.18, et √(121 + 4) = √125 ≈ 11.18. Le contrôle par le module attrape la plupart des erreurs de signe. Si tu sais faire ce calcul, tu sais aussi développer (a + bi)³ en lettres le jour où quelqu'un te le demande.`,
      verif: { commande: CUBE, attendu: exacte(CUBE_SORTIE) },
    },
  ],
  verifie: [
    {
      question: `Combien vaut (1 + 2i)²${N}?`,
      options: ['1 + 4i', '-3 + 4i', '5 + 4i', '-3 + 2i'],
      bonne: 1,
      explication: `a² - b² = 1 - 4 = -3, 2ab = 2 × 1 × 2 = 4. Le carré ne se fait pas partie par partie (1 + 4i)${N}; le terme 4i² vaut -4, pas +4 (5 + 4i).`,
      revoir: 'carre',
    },
    {
      question: `Combien vaut |3 + 4i|${N}?`,
      options: ['7', '25', '5', '1'],
      bonne: 2,
      explication: `√(3² + 4²) = √25 = 5${N}: la distance du point (3, 4) à l'origine. 25 est le module au carré${N}; 7 serait la somme des parties.`,
      revoir: 'module',
    },
    {
      question: `Que fait la multiplication par \`i\` au point (a, b) du plan complexe${N}?`,
      options: [
        `Elle échange ses deux parties${N}: (b, a)`,
        `Elle le tourne d'un quart de tour autour de l'origine${N}: (-b, a)`,
        `Elle l'éloigne de l'origine`,
      ],
      bonne: 1,
      explication: `i × (a + bi) = ai + bi² = -b + ai. Le module ne change pas (|i| = 1), l'angle augmente de 90°. Quatre multiplications par \`i\` ramènent au point de départ.`,
      revoir: 'rotation',
    },
    {
      question: `Pour savoir si un point (a, b) est à plus de 2 de l'origine, faut-il calculer une racine carrée${N}?`,
      options: [
        `Oui${N}: le module est défini avec une racine, on ne peut pas y couper`,
        `Non${N}: les deux côtés étant positifs, √(a² + b²) > 2 équivaut à a² + b² > 4`,
        `Non${N}: il suffit de tester a > 2 ou b > 2`,
      ],
      bonne: 1,
      explication: `Élever au carré deux nombres positifs conserve leur ordre${N}: comparer les carrés donne la même réponse, sans \`sqrt\`. Tester a > 2 ou b > 2 ne suffit pas${N}: 1.5 + 1.5i est à √4.5 ≈ 2.12 de l'origine, et aucune de ses parties ne dépasse 2.`,
      revoir: 'module',
    },
    {
      question: `\`<complex.h>\` est-il interdit dans fract-ol${N}?`,
      options: [
        `Oui${N}: seules les fonctions de la libm sont autorisées, et \`<complex.h>\` n'en fait pas partie`,
        `Non${N}: le sujet ne l'interdit pas, et ses fonctions comme \`cabs\` sont dans la libm`,
        `Oui${N}: la norminette refuse toujours le type \`double complex\``,
      ],
      bonne: 1,
      explication: `Le sujet ne le mentionne pas, et ses fonctions viennent de la libm. Seul \`cabs\` y est vraiment appelé (d'où le «${N}undefined reference${N}» sans \`-lm\`)${N}: \`creal\` et \`cimag\` sont remplacées par le compilateur, et \`mul.c\` se compile sans \`-lm\`. La norminette 3.3.60 accepte la déclaration. Le choix est le tien${N}; sache expliquer ce que fait \`*\`.`,
      revoir: 'en-c',
    },
    {
      question: `Avec \`<complex.h>\`, que devient \`z * w\` entre deux \`double complex\` compilé par gcc${N}?`,
      options: [
        `Un appel à \`__muldc3\`, une fonction de libgcc copiée dans l'exécutable`,
        `Un appel à \`cabs\`, dans la libm`,
        `Une erreur${N}: \`*\` ne s'applique pas aux complexes en C`,
      ],
      bonne: 0,
      explication: `\`nm\` montre \`t __muldc3\`${N}: définie dans l'exécutable, venue de libgcc. Elle calcule (ac - bd) + (ad + bc)i. \`cabs\` calcule le module, pas le produit.`,
      revoir: 'en-c',
    },
  ],
  defi: `Ton correcteur te demande de remplacer, dans ton fract-ol, le carré par le **cube** (z³ au lieu de z²). Développe (a + bi)³ sur une feuille devant lui, sans IA, vérifie ta formule sur 1 + 2i, puis fais la modification${N}: combien de lignes as-tu touchées, et ton programme compile-t-il toujours avec \`-Wall -Wextra -Werror\`${N}?`,
  precedent: { slug: 'arguments-et-aide', titre: "Arguments et message d'aide" },
  suivant: { slug: 'iteration-et-echappement', titre: "Itérer et s'échapper" },
}
