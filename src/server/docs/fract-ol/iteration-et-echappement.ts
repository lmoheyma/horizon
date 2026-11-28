// Page « Itérer et s'échapper » : matiere dans docs/ressources/fract-ol-carte.md, concept 4, §5.B.4, §5.B.5 et §5.B.6 (pas de lien Wikipedia).
// Les sorties sont celles de l'image amd64 du banc so_long, partage (mawk 1.3.4) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Regle anti-corrige (carte §5, relecture task-5 C1) : les suites se calculent A LA MAIN sur 0, 1, -1, i, -2 ; la fonction shell `tour` (awk) calcule
// UN seul pas z -> z² + c, sans boucle, sans variable reaffectee, sans module : chaque appel est ecrit a la main avec le resultat du precedent.
// Les rangs de sortie pres du bord (0.26 -> z30, 0.251 -> z97) sont donnes en prose, mesures au banc. Aucune boucle sur des pixels ni sur une grille,
// Le critere |z| > 2, sa preuve, `>` contre `≥` et le maximum de tours sont donnes en prose comme mathematiques (a² + b² > 4 dans un QCM de nombres-complexes) :
// le test d'arret se deduit des pages, a valider par l'auteur (carte §5.D). Aucune boucle de calcul ecrite, aucun enchainement pixel -> iterations -> couleur,
// aucune valeur de max conseillee.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const exacte = (sortie: string) => `(?<![\\s\\S])${sortie.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(?![\\s\\S])`

// tour re_c im_c re_z im_z : affiche z² + c, un seul pas ; les valeurs se recopient a la main d'un appel au suivant.
const TOUR = `tour() {
  awk -v cr="$1" -v ci="$2" -v zr="$3" -v zi="$4" 'BEGIN { printf "%.10g %+.10gi\\n", zr * zr - zi * zi + cr, 2 * zr * zi + ci }'
}`

const TROIS = `${TOUR}
echo "c = 1"; tour 1 0 0 0; tour 1 0 1 0; tour 1 0 2 0; tour 1 0 5 0
echo "c = -1"; tour -1 0 0 0; tour -1 0 -1 0
echo "c = i"; tour 0 1 0 0; tour 0 1 0 1; tour 0 1 -1 1; tour 0 1 0 -1`

const TROIS_SORTIE = `c = 1
1 +0i
2 +0i
5 +0i
26 +0i
c = -1
-1 +0i
0 +0i
c = i
0 +1i
-1 +1i
0 -1i
-1 +1i`

const MOINS_DEUX = `${TOUR}
tour -2 0 0 0; tour -2 0 -2 0; tour -2 0 2 0`

const MOINS_DEUX_SORTIE = `-2 +0i
2 +0i
2 +0i`

const JULIA = `${TOUR}
echo "depuis 1.5"; tour -1 0 1.5 0; tour -1 0 1.25 0; tour -1 0 0.5625 0
echo "depuis 1.7"; tour -1 0 1.7 0; tour -1 0 1.89 0`

const JULIA_SORTIE = `depuis 1.5
1.25 +0i
0.5625 +0i
-0.68359375 +0i
depuis 1.7
1.89 +0i
2.5721 +0i`

const CROISE = `${TOUR}
echo "Mandelbrot, c = i"; tour 0 1 0 0; tour 0 1 0 1
echo "Julia de c = -1, depuis i"; tour -1 0 0 1; tour -1 0 -2 0`

const CROISE_SORTIE = `Mandelbrot, c = i
0 +1i
-1 +1i
Julia de c = -1, depuis i
-2 +0i
3 +0i`

const DEMI = `${TOUR}
tour 0.5 0 0 0; tour 0.5 0 0.5 0; tour 0.5 0 0.75 0; tour 0.5 0 1.0625 0; tour 0.5 0 1.62890625 0`

const DEMI_SORTIE = `0.5 +0i
0.75 +0i
1.0625 +0i
1.62890625 +0i
3.153335571 +0i`

const JULIA_I = `${TOUR}
tour 0 1 1 0; tour 0 1 1 1`

const JULIA_I_SORTIE = `1 +1i
0 +3i`
export const iterationEtEchappement: DocsPage = {
  projet: 'fract-ol',
  slug: 'iteration-et-echappement',
  titre: "Itérer et s'échapper",
  intro: `Après cette page, tu sauras calculer à la main la suite \`z → z² + c\` pour quelques points, dire pourquoi un module qui dépasse 2 ne revient jamais, ce qui distingue Mandelbrot de Julia (qui est fixé, qui varie), et pourquoi le nombre maximum de tours change le verdict des points proches du bord.`,
  duree: '25 min avec les calculs à la main',
  prerequis: { slug: 'nombres-complexes', titre: 'Nombres complexes' },
  mans: [],
  comprendre: [
    { type: 'titre', id: 'suite', texte: 'Une règle, appliquée encore et encore' },
    {
      type: 'texte',
      texte: `Tout part d'une seule règle${N}: prendre un nombre complexe \`z\`, l'élever au carré, ajouter un nombre fixe \`c\`. On note le point de départ z₀, puis z₁ = z₀² + c, z₂ = z₁² + c, et ainsi de suite. Chaque terme se calcule à partir du précédent, avec ce que tu sais déjà faire depuis [Nombres complexes](/comprendre/fract-ol/nombres-complexes)${N}: un carré, une somme. Rien de plus.`,
    },
    {
      type: 'texte',
      texte: `Deux comportements seulement intéressent fract-ol. Soit la suite reste **bornée**${N}: ses termes restent à distance raisonnable de l'origine, qu'ils tournent en rond ou se rapprochent d'un point. Soit elle **s'échappe**${N}: le module grandit sans limite. La question «${N}bornée ou pas${N}? » ne dépend que de deux nombres, z₀ et \`c\`. Toute la page consiste à la trancher sur quelques points, à la main.`,
    },

    { type: 'titre', id: 'a-la-main', texte: 'Cinq points à la main' },
    {
      type: 'texte',
      texte: `Pour commencer, on part toujours de z₀ = 0 et on change \`c\`. Prends ta feuille quadrillée de la page précédente et calcule, avant de lire chaque ligne, le terme suivant.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'c = 0', texte: `z₀ = 0, z₁ = 0² + 0 = 0, z₂ = 0… La suite ne bouge pas. **Bornée**, et c'est le cas le plus simple de tous.` },
        { titre: 'c = 1', texte: `z₀ = 0, z₁ = 0² + 1 = 1, z₂ = 1² + 1 = 2, z₃ = 2² + 1 = 5, z₄ = 5² + 1 = 26, z₅ = 677. Chaque carré écrase le «${N}+ 1${N}». **S'échappe.**` },
        { titre: 'c = -1', texte: `z₀ = 0, z₁ = 0² - 1 = -1, z₂ = (-1)² - 1 = 0, z₃ = -1, z₄ = 0… Un cycle de longueur 2. **Bornée**, pour toujours, puisque la suite repasse par z₀.` },
        { titre: 'c = i', texte: `z₀ = 0, z₁ = i, z₂ = i² + i = -1 + i, z₃ = (-1 + i)² + i. Avec a = -1 et b = 1${N}: a² - b² = 0 et 2ab = -2, donc (-1 + i)² = -2i, et z₃ = -2i + i = **-i**. Puis z₄ = (-i)² + i = -1 + i = z₂. Un cycle entre -1 + i et -i, de module au plus √2. **Bornée.**` },
        { titre: 'c = -2', texte: `z₀ = 0, z₁ = -2, z₂ = (-2)² - 2 = 2, z₃ = 2² - 2 = 2, z₄ = 2… La suite se fige sur 2. **Bornée**, mais tout juste${N}: on y revient dans la section suivante.` },
      ],
    },
    {
      type: 'texte',
      texte: `Pour contrôler ta feuille, voici une petite fonction shell, \`tour\`. Elle prend \`c\` (deux parties) et un \`z\` (deux parties), et affiche z² + c${N}: un tour, un seul. Pour le tour suivant, c'est toi qui recopies le résultat dans l'appel d'après${N}; le module, tu le calcules sur ta feuille. Le calcul passe par \`awk\`, qui compte en \`double\` comme ton C.`,
    },
    {
      type: 'prediction',
      id: 'trois-points',
      terminal: 'bash',
      commande: TROIS,
      placeholder: 'Les termes suivants pour c = 1, puis c = -1, puis c = i, calculés à la main',
      sortie: TROIS_SORTIE,
      surligner: ['5 +0i', '0 -1i'],
      explication: `Les trois suites de tes étapes, un appel par terme${N}: chaque appel reprend le résultat du précédent. Pour c = 1, |z₃| = 5 et la suite ne fera que grandir${N}; pour c = -1, le module alterne entre 0 et 1${N}; pour c = i, il alterne entre 1 et √2. Si ton z₃ pour c = i valait -2 + i ou 2 - i, regarde ton carré de -1 + i${N}: le terme i² vaut -1, et a² - b² = 1 - 1 = 0. \`tour\` ne dit jamais «${N}dedans${N}» ni «${N}dehors${N}»${N}: pour le décider, il te faut une règle, celle de la section suivante.`,
      verif: { commande: TROIS, attendu: exacte(TROIS_SORTIE) },
    },

    { type: 'titre', id: 'seuil', texte: 'Pourquoi 2' },
    {
      type: 'texte',
      texte: `Avec c = 1, à partir de z₃ = 5, il paraît évident que la suite ne reviendra pas. Encore faut-il une règle qui le garantit, sinon «${N}grand${N}» ne veut rien dire. La règle tient en une phrase${N}: **dès que |z| dépasse 2, la suite part à l'infini** (quand |c| ≤ 2, ce qui est le cas des valeurs de \`c\` habituelles${N}; pour un ensemble de Julia avec |c| > 2, rien ne t'interdit de le taper, mais le rayon doit alors grandir${N}: il faut un R tel que R² - R ≥ |c|, et le même raisonnement le montre). La démonstration tient en trois lignes, et sert en soutenance.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Deux faits', texte: `Le premier vient de la page précédente${N}: |z²| = |z|², le carré met le module au carré. Le second se voit avec deux flèches bout à bout${N}: |z² + c| ≥ |z²| - |c|. Ajouter \`c\` peut au pire ramener vers l'origine de toute la longueur de \`c\`, pas plus.` },
        { titre: 'La minoration', texte: `Si |c| ≤ 2 et |z| > 2${N}: |z² + c| ≥ |z|² - |c| ≥ |z|² - |z| = |z| × (|z| - 1). Comme |z| - 1 > 1, le terme suivant a un module **plus grand** que |z|.` },
        { titre: 'Et ça accélère', texte: `Le nouveau module dépasse encore 2, donc la même minoration s'applique au tour suivant, avec un facteur |z| - 1 encore plus grand. Le module est multiplié à chaque tour par un nombre plus grand que 1 qui croît lui-même${N}: il part à l'infini. Au bout de n tours, |zₙ| ≥ |z₀| × (|z₀| - 1)ⁿ. Sur c = 1${N}: |z₃| = 5 donne |z₄| ≥ 5 × 4 = 20, et z₄ vaut 26.` },
        { titre: 'Et pour Mandelbrot si |c| > 2', texte: `Avec z₀ = 0, on a z₁ = c${N}: |z₁| = |c| > 2, et la minoration marche encore (elle demandait seulement |c| ≤ |z|, vrai dès z₁ et ensuite, puisque le module grandit). Ces points-là s'échappent dès le premier tour. Tout ce qui reste borné tient donc dans le disque de rayon 2 autour de l'origine.` },
      ],
    },
    {
      type: 'texte',
      texte: `L'inverse n'est pas vrai${N}: un module qui reste sous 2 pendant dix tours ne garantit rien pour le onzième. La règle ne permet de conclure que dans un sens, «${N}parti pour de bon${N}». Et le point c = -2 est exactement sur la frontière de cette règle${N}: prédis ses premiers termes.`,
    },
    {
      type: 'prediction',
      id: 'moins-deux',
      terminal: 'bash',
      commande: MOINS_DEUX,
      placeholder: 'z₁, z₂ et z₃ pour c = -2, et leurs modules',
      sortie: MOINS_DEUX_SORTIE,
      surligner: ['2 +0i'],
      explication: `|z| vaut 2 à partir de z₁, et ne le **dépasse** jamais. Avec «${N}|z| > 2${N}», c = -2 n'est jamais déclaré parti${N}: il est classé borné, et c'est juste (la suite est figée sur 2). Avec «${N}|z| ≥ 2${N}», le même point est déclaré parti dès z₁, à tort. Un seul caractère change le verdict d'un point. Tu ne le verras pas à l'œil, mais en soutenance, «${N}pourquoi > et pas ≥${N}? » a maintenant une réponse.`,
      verif: { commande: MOINS_DEUX, attendu: exacte(MOINS_DEUX_SORTIE) },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `[Nombres complexes](/comprendre/fract-ol/nombres-complexes) a montré que comparer |z|² = a² + b² à 4 évite la racine carrée. Vérifie sur c = -2 que les deux comparaisons rendent le même verdict, et que le choix entre «${N}>${N}» et «${N}≥${N}» y compte autant.`,
    },

    { type: 'titre', id: 'qui-varie', texte: 'Mandelbrot et Julia, qui est fixé, qui varie' },
    {
      type: 'texte',
      texte: `Le sujet demande deux fractales, et la règle z → z² + c est la même pour les deux. Ce qui change, c'est lequel des deux nombres est **fixé** et lequel **varie** d'un point étudié à l'autre.`,
    },
    {
      type: 'texte',
      texte: `**Mandelbrot**${N}: z₀ est fixé, toujours 0, et le point étudié, c'est \`c\`. Tout ce que tu as fait plus haut était du Mandelbrot${N}: le point c = -1 est dans l'ensemble de Mandelbrot, le point c = 1 n'y est pas. **Julia**${N}: \`c\` est fixé une fois pour toutes (c'est le paramètre que le correcteur tape, «${N}different Julia sets by passing different parameters${N}», dit le sujet), et le point étudié, c'est z₀. Chaque valeur de \`c\` donne un autre ensemble de Julia.`,
    },
    {
      type: 'texte',
      texte: `Prends l'ensemble de Julia de c = -1 et deux points de départ, z₀ = 1.5 et z₀ = 1.7. Calcule z₁ et z₂ pour chacun (1.5² - 1, puis le carré du résultat moins 1), et prédis lequel reste.`,
    },
    {
      type: 'prediction',
      id: 'julia-deux-points',
      terminal: 'bash',
      commande: JULIA,
      placeholder: 'Pour c = -1 fixé, la suite partie de 1.5, puis celle partie de 1.7',
      sortie: JULIA_SORTIE,
      surligner: ['2.5721 +0i'],
      explication: `Même \`c\`, deux départs, deux verdicts. Depuis 1.5${N}: 1.25, 0.5625, puis la suite oscille sous 1, bornée. Depuis 1.7${N}: 1.89 (encore sous 2), puis 2.5721${N}: au-delà de 2, donc partie, par la section précédente. 1.5 appartient à l'ensemble de Julia de c = -1 (au sens de «${N}reste borné${N}»), 1.7 non.`,
      verif: { commande: JULIA, attendu: exacte(JULIA_SORTIE) },
    },
    {
      type: 'texte',
      texte: `Dernière vérification que les rôles sont bien échangés. Le point \`i\` côté Mandelbrot, c'est c = i avec z₀ = 0, ta quatrième étape. Le point \`i\` côté Julia de c = -1, c'est c = -1 avec z₀ = i. Calcule les deux premiers termes de chacun à la main${N}: pour le second, z₁ = i² - 1.`,
    },
    {
      type: 'prediction',
      id: 'roles-echanges',
      terminal: 'bash',
      commande: CROISE,
      placeholder: 'Mandelbrot en c = i, puis Julia de c = -1 en z₀ = i',
      sortie: CROISE_SORTIE,
      surligner: ['-1 +1i', '3 +0i'],
      explication: `Le même nombre \`i\`, deux verdicts opposés${N}: borné quand il joue le rôle de \`c\` (cycle -1 + i, -i), parti quand il joue celui de z₀ avec c = -1 (z₁ = -2, z₂ = 3). Dire «${N}le point i est-il dans la fractale${N}? » n'a de sens qu'en précisant laquelle. Remarque aussi${N}: l'ensemble de Julia de c = i, étudié au point z₀ = 0, donne exactement la suite du Mandelbrot en c = i. La même suite, lue sous deux angles.`,
      verif: { commande: CROISE, attendu: exacte(CROISE_SORTIE) },
    },

    { type: 'titre', id: 'tours', texte: 'Combien de tours' },
    {
      type: 'texte',
      texte: `La règle de 2 permet de conclure «${N}parti${N}». Pour «${N}borné${N}», aucune règle ne conclut en un nombre fini de tours${N}: sur ta feuille comme en machine, le calcul s'arrête un jour, et un point qui n'a pas encore dépassé 2 n'a rien prouvé. Combien de tours regarder avant de parier sur «${N}borné${N}», le sujet ne le fixe pas${N}: c'est un choix, et il a un effet.`,
    },
    {
      type: 'texte',
      texte: `Prends c = 0.26, juste au-dessus de 0.25. La suite partie de 0 ne fait que croître, puisque z² + 0.26 - z = (z - 0.5)² + 0.01 est toujours positif${N}: chaque terme dépasse le précédent d'au moins 0.01, et le dernier terme calculé est toujours le plus grand. Près de 0.5, l'écart est minuscule, et la suite y piétine longtemps avant de repartir. Prédis, sans calculer${N}: après 20 tours, |z| a-t-il dépassé 2${N}? Et après 30${N}?`,
    },
    {
      type: 'texte',
      texte: `Voici ce que donnent les tours, mesurés au banc (les recopier trente fois à la main n'apprendrait rien de plus)${N}: z₂₀ ≈ 0.602, z₂₉ ≈ 1.934, puis z₃₀ ≈ 3.999. Comme la suite croît, aucun terme n'a dépassé 2 avant z₃₀. Regardé sur 20 tours, c = 0.26 a l'air **borné**${N}; regardé sur 30, il est **parti**, ce qu'il est vraiment. Le même point, deux verdicts, selon le seul nombre de tours. Plus près du bord, c'est pire${N}: c = 0.251 ne dépasse 2 qu'à z₉₇. Et c = 0.25 lui-même${N}: z² + 0.25 - z = (z - 0.5)², la suite monte vers 0.5 sans jamais l'atteindre, bornée pour toujours.`,
    },
    {
      type: 'texte',
      texte: `Ce que ça veut dire pour toi${N}: avec un maximum trop petit, des points qui partent sont comptés comme bornés, et le bord de la fractale paraît plus épais et plus flou qu'il n'est${N}; plus tu zoomes près du bord, plus les points y sont lents à partir. Avec un maximum plus grand, chaque point coûte davantage de calcul, et le prix d'une image, c'est pour [Image et rendu](/comprendre/fract-ol/image-et-rendu). Aucune valeur n'est «${N}la bonne${N}»${N}: choisis, regarde, et sache expliquer ton choix.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'demi', texte: 'Un point de plus, c = 0.5' },
    {
      type: 'texte',
      texte: `Sur ta feuille, sans calculatrice si tu peux${N}: la suite de Mandelbrot pour c = 0.5, de z₀ à z₅. Les valeurs tombent juste jusqu'à z₄${N}; pour z₅, trois décimales suffisent. À quel rang le module dépasse-t-il 2 pour la première fois${N}? Est-ce que 0.5 est dans l'ensemble de Mandelbrot${N}?`,
    },
    {
      type: 'prediction',
      id: 'demi-calcul',
      terminal: 'bash',
      commande: DEMI,
      placeholder: 'z₁ à z₅ pour c = 0.5, chaque appel avec le résultat du précédent',
      sortie: DEMI_SORTIE,
      surligner: ['3.153335571 +0i'],
      explication: `0.5, 0.75 (0.25 + 0.5), 1.0625 (0.5625 + 0.5), 1.62890625 (1.12890625 + 0.5), puis 3.153335571${N}: le module dépasse 2 à z₅, et 0.5 n'est pas dans l'ensemble. Compare avec 0.26, qui demande trente tours${N}: plus un point est loin du bord, plus il part vite.`,
      verif: { commande: DEMI, attendu: exacte(DEMI_SORTIE) },
    },

    { type: 'titre', id: 'julia-i', texte: 'Julia de c = i, depuis z₀ = 1' },
    {
      type: 'texte',
      texte: `Cette fois \`c\` est fixé à \`i\`, et tu pars de z₀ = 1. Calcule z₁ = 1² + i, puis z₂ = (1 + i)² + i, avec le carré de 1 + i de la page précédente. Avant de lancer la commande${N}: 1 est-il dans l'ensemble de Julia de c = i${N}?`,
    },
    {
      type: 'prediction',
      id: 'julia-i-calcul',
      terminal: 'bash',
      commande: JULIA_I,
      placeholder: 'z₀, z₁ et z₂ pour c = i, en partant de 1',
      sortie: JULIA_I_SORTIE,
      surligner: ['0 +3i'],
      explication: `z₁ = 1 + i, de module √2${N}; z₂ = 2i + i = 3i, de module 3. Au-delà de 2 dès z₂${N}: 1 n'est pas dans l'ensemble de Julia de c = i.`,
      verif: { commande: JULIA_I, attendu: exacte(JULIA_I_SORTIE) },
    },
    {
      type: 'texte',
      texte: `Pour finir, sur papier seulement${N}: c = -0.5 depuis z₀ = 0 (cinq tours), puis l'ensemble de Julia de c = 0 depuis z₀ = 0.9 et depuis z₀ = 1.1. Pour le second, pas besoin de calculer longtemps${N}: avec c = 0, chaque tour met seulement le module au carré. Quel est le bord de l'ensemble de Julia de c = 0${N}?`,
    },
  ],
  verifie: [
    {
      question: `Pour Mandelbrot (z₀ = 0) et c = 1, à quel rang le module dépasse-t-il 2 pour la première fois${N}?`,
      options: ['z₁', 'z₂', 'z₃', 'Jamais'],
      bonne: 2,
      explication: `0, 1, 2, 5${N}: |z₂| = 2 ne **dépasse** pas 2, |z₃| = 5 si. À partir de là, la suite part à l'infini.`,
      revoir: 'a-la-main',
    },
    {
      question: `Pourquoi un module qui dépasse 2 ne revient-il jamais (pour |c| ≤ 2)${N}?`,
      options: [
        `Parce que |z² + c| ≥ |z|² - |c| ≥ |z| × (|z| - 1), plus grand que |z| dès que |z| > 2`,
        `Parce que le sujet fixe ce seuil`,
        `Parce que z² est toujours positif`,
      ],
      bonne: 0,
      explication: `Le carré met le module au carré, et ajouter \`c\` ne peut ramener vers l'origine que de |c|. Au-delà de 2, le facteur |z| - 1 dépasse 1 et grandit à chaque tour. Le sujet ne parle pas de seuil${N}; et un complexe n'est ni positif ni négatif.`,
      revoir: 'seuil',
    },
    {
      question: `Le point c = -2 (Mandelbrot), testé avec «${N}|z| ≥ 2${N}» au lieu de «${N}|z| > 2${N}»${N}:`,
      options: [
        `Ne change rien, la suite part de toute façon`,
        `Est déclaré parti dès z₁, alors que sa suite reste figée sur 2`,
        `Est déclaré borné dans les deux cas`,
      ],
      bonne: 1,
      explication: `0, -2, 2, 2, 2…${N}: |z| vaut exactement 2 et ne le dépasse jamais. Le test «${N}≥${N}» le déclare parti à tort.`,
      revoir: 'seuil',
    },
    {
      question: `Pour un ensemble de Julia, qu'est-ce qui change d'un point étudié à l'autre${N}?`,
      options: ['c', 'z₀', 'Les deux', 'Le seuil'],
      bonne: 1,
      explication: `Pour Julia, \`c\` est le paramètre fixé une fois pour toutes, et le point étudié est z₀. Pour Mandelbrot, c'est l'inverse${N}: z₀ = 0 fixé, \`c\` est le point étudié.`,
      revoir: 'qui-varie',
    },
    {
      question: `Le nombre \`i\` est-il dans la fractale${N}?`,
      options: [
        `Oui, son module vaut 1`,
        `Ça dépend${N}: borné comme c de Mandelbrot, parti comme z₀ de la Julia de c = -1`,
        `Non, aucun nombre imaginaire n'y est`,
      ],
      bonne: 1,
      explication: `Mandelbrot en c = i${N}: cycle -1 + i, -i, borné. Julia de c = -1 en z₀ = i${N}: -2, puis 3, parti. Un module de départ inférieur à 2 ne dit rien du verdict.`,
      revoir: 'qui-varie',
    },
    {
      question: `Avec un maximum de 20 tours, comment est classé c = 0.26 (Mandelbrot)${N}?`,
      options: [
        `Parti, comme il l'est vraiment`,
        `Borné, parce qu'il ne dépasse 2 qu'à z₃₀`,
        `Le programme ne peut pas le classer`,
      ],
      bonne: 1,
      explication: `z₂₀ ≈ 0.6${N}: rien n'a dépassé 2 au bout de 20 tours, donc le point est compté comme borné. Avec 30 tours, il est classé parti. Le maximum change le verdict des points proches du bord.`,
      revoir: 'tours',
    },
  ],
  defi: `Ton correcteur te demande de faire du nombre maximum de tours un argument optionnel de ton programme, ou de remplacer le rayon d'échappement 2 par 4. Fais l'une des deux dans ton fract-ol, sans IA${N}: combien d'endroits as-tu touchés, et, pour le seuil, qu'est-ce qui change à l'écran, et qu'est-ce qui ne change pas${N}?`,
  precedent: { slug: 'nombres-complexes', titre: 'Nombres complexes' },
  suivant: { slug: 'du-pixel-au-plan', titre: 'Du pixel au plan complexe' },
}
