// Page « Combien d'opérations attendre ? » : matiere dans docs/ressources/push_swap-carte.md, concept 6, annexe A (section 8, bornes), §5.B.3 et §5.C.
// Les sorties sont celles de l'image amd64 du banc (mawk, printf "%.0f" contre la notation scientifique) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Sujet v10.1 cite au mot pres (chapitre III, VI.3, VI.4) ; paliers de la feuille de correction (copie wormav) ; R10 et R11 pour log2(n!) et la notation O.
// Anti-corrige (carte 5.C) : les seuls calculs sont des bornes generales (n*log2(n), n*n, log2(n!), log11(n!)) faites par awk ;
// aucun simulateur, aucune suite d'operations, aucun nombre d'operations mesure sur une implementation, aucune methode nommee ni conseillee.
// Les lectures des seuils 700/5500 face aux bornes sont des estimations deduites, dites telles ; la page familles-d-algorithmes parle des idees.
import type { DocsPage } from '../../../partage/docs.js'
import { exacte } from './sim.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const CROISSANCE = `awk 'BEGIN { split("10 100 500", t, " "); for (k = 1; k <= 3; k++) { n = t[k]; printf "n = %d : n*log2(n) = %.0f ; n*n = %.0f\\n", n, n * log(n) / log(2), n * n } }'`

const ORDRES = `awk 'BEGIN { split("5 100 500", t, " "); for (k = 1; k <= 3; k++) { n = t[k]; s = 0; for (i = 2; i <= n; i++) s += log(i); printf "n = %d : n! a %d chiffres ; log2(n!) = %.1f\\n", n, int(s / log(10)) + 1, s / log(2) } }'`

const MODELE = `awk 'BEGIN { split("5 100 500", t, " "); for (k = 1; k <= 3; k++) { n = t[k]; s = 0; for (i = 2; i <= n; i++) s += log(i); r = (s + log(10)) / log(11) - 1; m = int(r); if (m < r) m++; printf "n = %d : log11(n!) = %.1f, donc au moins %d lignes au pire\\n", n, s / log(11), m } }'`

const SEUILS = `awk 'BEGIN { split("100 700 1500 500 5500 11500", t, " "); for (k = 1; k <= 6; k += 3) { n = t[k]; nl = n * log(n) / log(2); printf "n = %d : seuil %d = %.2f x n*log2(n) ; palier %d = %.2f x n*log2(n) ; n*n/2 = %.0f\\n", n, t[k + 1], t[k + 1] / nl, t[k + 2], t[k + 2] / nl, n * n / 2 } }'`

const DOUBLE = `awk 'BEGIN { for (n = 50; n <= 800; n *= 2) { a = n * n; b = n * log(n) / log(2); if (n > 50) printf "%d -> %d : n*n x%.2f ; n*log2(n) x%.2f\\n", n / 2, n, a / pa, b / pb; pa = a; pb = b } }'`

const SORTIE_CROISSANCE = [
  'n = 10 : n*log2(n) = 33 ; n*n = 100',
  'n = 100 : n*log2(n) = 664 ; n*n = 10000',
  'n = 500 : n*log2(n) = 4483 ; n*n = 250000',
]

const SORTIE_ORDRES = [
  'n = 5 : n! a 3 chiffres ; log2(n!) = 6.9',
  'n = 100 : n! a 158 chiffres ; log2(n!) = 524.8',
  'n = 500 : n! a 1135 chiffres ; log2(n!) = 3767.4',
]

const SORTIE_MODELE = [
  'n = 5 : log11(n!) = 2.0, donc au moins 2 lignes au pire',
  'n = 100 : log11(n!) = 151.7, donc au moins 152 lignes au pire',
  'n = 500 : log11(n!) = 1089.0, donc au moins 1089 lignes au pire',
]

const SORTIE_SEUILS = [
  'n = 100 : seuil 700 = 1.05 x n*log2(n) ; palier 1500 = 2.26 x n*log2(n) ; n*n/2 = 5000',
  'n = 500 : seuil 5500 = 1.23 x n*log2(n) ; palier 11500 = 2.57 x n*log2(n) ; n*n/2 = 125000',
]

const SORTIE_DOUBLE = [
  '50 -> 100 : n*n x4.00 ; n*log2(n) x2.35',
  '100 -> 200 : n*n x4.00 ; n*log2(n) x2.30',
  '200 -> 400 : n*n x4.00 ; n*log2(n) x2.26',
  '400 -> 800 : n*n x4.00 ; n*log2(n) x2.23',
]

export const complexiteEtBornes: DocsPage = {
  projet: 'push_swap',
  slug: 'complexite-et-bornes',
  titre: `Combien d'opérations attendre${N}?`,
  intro: `Après cette page, tu sauras ce que «${N}complexité${N}» veut dire dans push_swap, pourquoi une croissance en n² est hors jeu dès 100 nombres, ce que valent log2(n!) et log11(n!), pourquoi personne ne descend jusqu'à ces bornes, et comment lire les seuils 700 et 5500 face à elles. Que des calculs de bornes ici${N}: aucune méthode, aucun compte mesuré.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  mans: [],
  comprendre: [
    { type: 'titre', id: 'ce-qu-on-compte', texte: 'Ce que l\'on compte' },
    {
      type: 'texte',
      texte: `Le sujet annonce la couleur dès le chapitre III${N}: «${N}Writing a sorting algorithm is always a crucial step in a developer's journey. It is often the first encounter with the concept of complexity.${N}» Et plus loin${N}: «${N}The learning objectives of this project are rigor, proficiency in C, and the application of basic algorithms, with a particular focus on their complexity.${N}» Mais de quelle complexité parle-t-on${N}? Ses règles le disent${N}: «${N}During the evaluation process, the number of instructions found by your program will be compared against a limit: the maximum number of operations tolerated.${N}»`,
    },
    {
      type: 'texte',
      texte: `Ce qui compte, c'est donc le nombre de **lignes affichées**, ce que mesure \`wc -l\` ([Mesurer et vérifier](/comprendre/push_swap/mesurer-et-verifier)), en fonction du nombre n de valeurs. Pas le temps de calcul (le sujet ne le mesure pas), pas les instructions du processeur, pas les comparaisons. Ton programme peut comparer, compter, calculer autant qu'il veut avant d'afficher quoi que ce soit${N}: rien de cela n'entre dans le pipe. Une seule chose est rare, les lignes.`,
    },
    {
      type: 'texte',
      texte: `Pour parler de croissance, on écrit O(f(n))${N}: «${N}grandit au plus comme f(n), à un facteur constant près${N}» ([Big O notation](https://en.wikipedia.org/wiki/Big_O_notation), en français [Comparaison asymptotique](https://fr.wikipedia.org/wiki/Comparaison_asymptotique)). O(n²) et O(n log n) sont les deux croissances qu'on rencontre le plus pour trier. Retiens tout de suite la limite de cette notation${N}: elle **cache les constantes**. Pour la théorie, 2${N}n log n et n log n, c'est pareil${N}; pour un seuil de 700, pas du tout.`,
    },

    { type: 'titre', id: 'deux-croissances', texte: 'n² contre n log n' },
    {
      type: 'texte',
      texte: `D'où viennent ces deux formes${N}? Si chacun des n nombres peut te coûter de l'ordre de n opérations, tu fais de l'ordre de n × n = n². Si chacun ne te coûte que de l'ordre de log2 n, tu fais n log2 n. Et log2 n est petit${N}: c'est le nombre de fois qu'on peut couper n en deux avant d'arriver à 1, environ 6,6 pour 100 et 9 pour 500. \`awk\` calcule les deux pour 10, 100 et 500 nombres (\`%.0f\` arrondit à l'unité, sans notation scientifique).`,
    },
    {
      type: 'prediction',
      id: 'trois-croissances',
      terminal: 'bash',
      commande: CROISSANCE,
      placeholder: `Pour 100 et 500, lequel des deux est du même ordre que les seuils 700 et 5500${N}?`,
      sortie: SORTIE_CROISSANCE.join('\n'),
      surligner: ['n*log2(n) = 664', 'n*log2(n) = 4483', 'n*n = 250000'],
      explication: `À 10 nombres, l'écart est encore petit${N}: 33 et 100. À 100, l'écart s'ouvre${N}: n² vaut 10${N}000, plus de quatorze fois le seuil de 700. À 500, n² vaut 250${N}000, plus de quarante-cinq fois 5500. Seul n log2 n tombe au niveau des seuils${N}: **664** pour 100, **4${N}483** pour 500. Ce ne sont pas des comptes d'opérations, ce sont des formules${N}: un programme réel a ses constantes et ses termes en plus. Mais l'ordre de grandeur, lui, ne ment pas.`,
      verif: { commande: CROISSANCE, attendu: exacte(SORTIE_CROISSANCE) },
    },

    { type: 'titre', id: 'combien-d-ordres', texte: 'n! ordres, log2(n!) questions' },
    {
      type: 'texte',
      texte: `[Petites piles](/comprendre/push_swap/petits-cas) a compté les ordres possibles${N}: 3! = 6 pour trois nombres, 5! = 120 pour cinq. Pour 100, n! est un nombre gigantesque. Un résultat classique part de là ([Comparison sort](https://en.wikipedia.org/wiki/Comparison_sort))${N}: un tri qui n'apprend l'ordre qu'en **comparant** deux valeurs obtient une réponse oui ou non par comparaison, donc au mieux il divise par deux le nombre d'ordres encore possibles. Pour en isoler un seul parmi n!, il lui faut au moins log2(n!) comparaisons au pire. On calcule log2(n!) comme une somme de logarithmes, sans jamais écrire n!, et on compte ses chiffres au passage.`,
    },
    {
      type: 'prediction',
      id: 'log2-factorielle',
      terminal: 'bash',
      commande: ORDRES,
      placeholder: `log2(n!) pour 100 et 500${N}: plus proche de n log2 n ou de n²${N}?`,
      sortie: SORTIE_ORDRES.join('\n'),
      surligner: ['158 chiffres', 'log2(n!) = 524.8', 'log2(n!) = 3767.4'],
      explication: `100! s'écrit avec 158 chiffres, 500! avec 1${N}135${N}: aucun programme n'a de cas par ordre. Et log2(n!) vaut **524,8** pour 100, **3${N}767,4** pour 500, en dessous de n log2 n (664 et 4${N}483) mais de la même croissance${N}: l'article cité montre que log2(n!) se comporte comme n log2 n quand n grandit. C'est pour cela qu'aucun tri par comparaison ne fait mieux que n log n quand n grandit.`,
      verif: { commande: ORDRES, attendu: exacte(SORTIE_ORDRES) },
    },

    { type: 'titre', id: 'pas-des-comparaisons', texte: 'Pourquoi cette borne ne s\'applique pas telle quelle' },
    {
      type: 'texte',
      texte: `log2(n!) compte des **comparaisons**. Or push_swap ne compte pas tes comparaisons${N}: ton programme lit toutes les valeurs au départ, il peut les comparer mille fois, connaître la place finale de chacune avant d'afficher la première ligne, et rien de cela n'est compté. Ce qui est compté, ce sont les **mouvements**, et seulement ceux que permettent les onze opérations. La borne des tris par comparaison ne dit donc rien, directement, du nombre de lignes. Il faut une borne propre au modèle.`,
    },

    { type: 'titre', id: 'borne-du-modele', texte: 'La borne des onze opérations' },
    {
      type: 'texte',
      texte: `Le raisonnement tient en trois étapes, toutes vérifiables sur papier.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Un ordre, une suite', texte: `Une suite d'opérations ne regarde jamais les valeurs${N}: elle déplace des positions (la page [Petites piles](/comprendre/push_swap/petits-cas) l'a montré avec \`rra\`). Appliquée à deux ordres différents, elle donne deux résultats différents, et au plus l'un des deux est trié. Ton programme doit donc afficher une suite **différente** pour chacun des n! ordres.` },
        { titre: 'Combien de suites courtes', texte: `Chaque ligne est l'une des 11 opérations${N}: il y a 11 suites d'une ligne, 11 × 11 = 121 de deux lignes, 11^k de k lignes. En comptant toutes celles d'**au plus** k lignes, la suite vide comprise, on a 1 + 11 + … + 11^k, moins de 11^(k+1) / 10.` },
        { titre: 'Assez de suites pour tous les ordres', texte: `Si toutes tes suites ont au plus k lignes, il en faut au moins n!. Donc 11^(k+1) / 10 doit dépasser n!, ce qui donne k ≥ log11(10 × n!) − 1, un peu moins que log11(n!). Sous ce k, il existe forcément un ordre que ton programme trie mal.` },
      ],
    },
    {
      type: 'prediction',
      id: 'log11-factorielle',
      terminal: 'bash',
      commande: MODELE,
      placeholder: `Au moins combien de lignes au pire pour 100 nombres, et pour 500${N}?`,
      sortie: SORTIE_MODELE.join('\n'),
      surligner: ['au moins 152 lignes', 'au moins 1089 lignes'],
      explication: `Pour 100 nombres, un programme qui affiche toujours moins de **152** lignes ne peut pas trier tous les ordres${N}; pour 500, moins de **1${N}089**. C'est une borne **grossière**, et elle est trop basse${N}: beaucoup de suites ne servent à rien (\`sa\` puis \`sa\`, \`ra\` puis \`rra\`) ou se valent (\`ss\` contre \`sa\` puis \`sb\`), donc le nombre d'effets vraiment différents est bien plus petit que 11^k. Le vrai minimum est plus haut, et cette page ne le connaît pas. Retiens le sens${N}: personne ne s'approche de ce plancher, et ce n'est pas ce que le sujet te demande.`,
      verif: { commande: MODELE, attendu: exacte(SORTIE_MODELE) },
    },

    { type: 'titre', id: 'lire-les-seuils', texte: 'Lire 700 et 5500 face aux bornes' },
    {
      type: 'texte',
      texte: `Rappel du benchmark (VI.4)${N}: «${N}Sort 100 random numbers in fewer than 700 operations. Sort 500 random numbers in no more than 5500 operations.${N}» La feuille de correction donne ensuite des paliers jusqu'à 1${N}500 pour 100 et 11${N}500 pour 500, détaillés dans la [Vue d'ensemble](/comprendre/push_swap/vue-ensemble). On rapporte le seuil maximal et le dernier palier à n log2 n, et on calcule n²/2, une croissance quadratique avec une constante deux fois plus petite.`,
    },
    {
      type: 'prediction',
      id: 'seuils-et-bornes',
      terminal: 'bash',
      commande: SEUILS,
      placeholder: `Combien de fois n log2 n vaut chaque seuil${N}? n²/2 passe-t-il le dernier palier${N}?`,
      sortie: SORTIE_SEUILS.join('\n'),
      surligner: ['seuil 700 = 1.05', 'seuil 5500 = 1.23', 'n*n/2 = 125000'],
      explication: `700, c'est **1,05** fois n log2 n${N}; 5500, **1,23** fois. Les seuils maximaux sont posés presque exactement sur cette courbe, avec une marge plus mince pour 100 que pour 500. Même le dernier palier ne laisse qu'un facteur 2,3 à 2,6. En face, n²/2 vaut 5${N}000 pour 100 et 125${N}000 pour 500${N}: diviser par deux ne sauve pas une croissance quadratique, qui reste plus de dix fois au-dessus du dernier palier pour 500.`,
      verif: { commande: SEUILS, attendu: exacte(SORTIE_SEUILS) },
    },
    {
      type: 'texte',
      texte: `Mises bout à bout, ces bornes donnent trois lectures, toutes **déduites** des formules${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Le plancher', texte: `152 pour 100, 1${N}089 pour 500${N}: impossible de faire moins sur tous les ordres. Les seuils sont 4,6 et 5 fois plus haut${N}: le sujet ne te demande pas l'optimum, il te demande «${N}fewer than${N}» et «${N}no more than${N}».` },
        { titre: 'Le plafond', texte: `Une croissance en n² est hors jeu à 500 nombres, même divisée par deux ou par dix (125${N}000, 25${N}000, contre 11${N}500 au dernier palier). À 100 nombres, n²/2 vaut 5${N}000${N}: il faudrait une constante sous 0,15 environ pour passer sous 1${N}500.` },
        { titre: 'La constante', texte: `Les seuils sont au niveau de n log2 n. Une croissance en n log2 n avec une constante de 2 donnerait environ 1${N}329 pour 100${N}: au-dessus de 1${N}300, dans le dernier palier de la feuille. Entre 5 points et 1 point, la forme de la courbe est la même${N}; c'est la constante qui fait la note. C'est exactement ce que la notation O cache.` },
      ],
    },
    {
      type: 'texte',
      texte: `Le sujet ajoute une nuance au chapitre III${N}: «${N}The most efficient sorting method can vary depending on the arrangement of integers.${N}» Les bornes ci-dessus parlent du **pire** ordre, et les seuils de «${N}random numbers${N}». Une pile presque triée peut coûter beaucoup moins${N}; une pile tirée au hasard n'a, elle, aucune raison d'être facile. C'est pour cela que [Mesurer et vérifier](/comprendre/push_swap/mesurer-et-verifier) insiste sur le pire tirage d'une série.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Aucun nombre de cette page ne vient d'un programme qui trie${N}: ce sont des formules, calculées par \`awk\`. Combien fait **ta** méthode, tu le mesures toi-même. Quelles idées existent et ce qu'elles coûtent à peu près, c'est la page [Familles d'idées et compromis](/comprendre/push_swap/familles-d-algorithmes).`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'quand-n-double', texte: 'Quand n double' },
    {
      type: 'texte',
      texte: `Une façon de reconnaître une croissance sans connaître la formule${N}: regarder ce qui se passe quand n double. Prédis d'abord, pour n² puis pour n log2 n, par combien le résultat est multiplié à chaque doublement, de 50 à 800.`,
    },
    {
      type: 'prediction',
      id: 'doublements',
      terminal: 'bash',
      commande: DOUBLE,
      placeholder: `n² multiplié par combien${N}? n log2 n par combien, et ce facteur bouge-t-il${N}?`,
      sortie: SORTIE_DOUBLE.join('\n'),
      surligner: ['n*n x4.00', 'n*log2(n) x2.23'],
      explication: `n² est multiplié par **4** à chaque fois, exactement${N}: (2n)² = 4n². n log2 n est multiplié par un peu plus de 2 (2,35 puis 2,23), et ce facteur descend lentement vers 2, parce que log2 n ne gagne qu'une unité quand n double. C'est un test que tu peux faire sur **ton** programme${N}: si ton compte quadruple quand n double, ta croissance est quadratique, quelle que soit la méthode que tu crois avoir écrite.`,
      verif: { commande: DOUBLE, attendu: exacte(SORTIE_DOUBLE) },
    },

    { type: 'titre', id: 'ta-courbe', texte: 'Ta courbe' },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Mesure à plusieurs tailles',
          texte: `Avec ton \`push_swap\` dans le dossier courant (\`shuf\` est un outil GNU, voir [Mesurer et vérifier](/comprendre/push_swap/mesurer-et-verifier) pour macOS). Pour chaque taille, la ligne affiche n, ton compte, et ce compte divisé par n log2 n. Un seul tirage par taille${N}: lance-la plusieurs fois.`,
          commande: { terminal: 'bash', commande: `for n in 10 50 100 200 500; do\n  ARG=$(shuf -i 0-9999 -n $n | tr '\\n' ' ')\n  c=$(./push_swap $ARG | wc -l)\n  awk -v n=$n -v c=$c 'BEGIN { printf "%d : %d lignes, %.2f x n*log2(n)\\n", n, c, c / (n * log(n) / log(2)) }'\ndone` },
        },
        { titre: 'Lis le rapport', texte: `S'il reste à peu près stable quand n grandit, ta courbe a la forme de n log2 n${N}; s'il grandit régulièrement, elle monte plus vite. Puis compare-le aux deux nombres de l'onglet Comprendre${N}: 1,05 pour 100, 1,23 pour 500.` },
        { titre: 'Ta marge, sur papier', texte: `Pour 100 nombres, divise chaque palier de la feuille (700, 900, 1${N}100, 1${N}300, 1${N}500) par 664${N}; pour 500 (5${N}500, 7${N}000, 8${N}500, 10${N}000, 11${N}500), par 4${N}483. Tu obtiens la constante maximale de chaque note (la feuille dit «${N}less than${N}» 5${N}500, le sujet «${N}no more than${N}»${N}: le sujet fait foi, voir la [Vue d'ensemble](/comprendre/push_swap/vue-ensemble)). Où se place la tienne${N}?` },
      ],
    },

    { type: 'titre', id: 'question-ouverte', texte: 'Une question ouverte' },
    {
      type: 'texte',
      texte: `La borne log11(n!) suppose 11 choix par ligne. Mais après un \`sa\`, refaire \`sa\` annule tout${N}; \`ss\` fait la même chose que \`sa\` puis \`sb\` en une ligne. **Combien de choix vraiment utiles reste-t-il après une opération donnée, et si tu refais le raisonnement avec ce nombre, la borne monte-t-elle ou descend-elle${N}?** Cherche un argument que tu sais dire à voix haute${N}; cette page ne donne pas la réponse.`,
    },
  ],
  verifie: [
    {
      question: `Combien vaut environ n log2 n pour n = 100${N}?`,
      options: ['Environ 200', 'Environ 664', `Environ 10${N}000`],
      bonne: 1,
      explication: `log2 100 ≈ 6,64, donc 100 × 6,64 ≈ 664. 200 serait 100 × log10 100${N}; 10${N}000, c'est n².`,
      revoir: 'deux-croissances',
    },
    {
      question: `Une méthode fait environ n²/2 opérations. Passe-t-elle le dernier palier pour 500 nombres${N}?`,
      options: [
        `Oui, la constante ½ la ramène sous 11${N}500`,
        `Non${N}: n²/2 vaut 125${N}000 pour 500`,
        `Oui, mais seulement pour 100 nombres`,
      ],
      bonne: 1,
      explication: `500 × 500 / 2 = 125${N}000, plus de dix fois 11${N}500. Pour 100, 5${N}000 dépasse aussi 1${N}500. Une constante ne sauve pas une croissance quadratique.`,
      revoir: 'lire-les-seuils',
    },
    {
      question: `Pourquoi la borne propre au modèle utilise-t-elle log11 et pas log2${N}?`,
      options: [
        `Parce que chaque ligne affichée est l'une des 11 opérations`,
        `Parce que 11 est le nombre moyen de comparaisons par ligne`,
        `Parce que la fiche note sur 11 points`,
      ],
      bonne: 0,
      explication: `Les suites d'au plus k lignes sont de l'ordre de 11^k (moins de 11^(k+1) / 10)${N}; il en faut une différente par ordre, donc au moins n!. D'où k de l'ordre de log11(n!), à une unité près.`,
      revoir: 'borne-du-modele',
    },
    {
      question: `La borne log2(n!) des tris par comparaison donne-t-elle directement le minimum de lignes de push_swap${N}?`,
      options: [
        `Oui, c'est la même chose`,
        `Non${N}: push_swap compte des mouvements, pas des comparaisons, et ton programme connaît toutes les valeurs dès le départ`,
        `Oui, mais seulement pour 500 nombres`,
      ],
      bonne: 1,
      explication: `Les comparaisons de ton programme ne sont pas affichées, donc pas comptées. Seules les lignes le sont, d'où une autre borne, log11(n!).`,
      revoir: 'pas-des-comparaisons',
    },
    {
      question: `Ton programme fait 600 lignes pour 100 nombres et 2${N}400 pour 200. Que dit ce doublement${N}?`,
      options: [
        `Rien, il faut 500 nombres pour conclure`,
        `Ta croissance ressemble à n log2 n`,
        `Ton compte quadruple quand n double${N}: ta croissance ressemble à n²`,
      ],
      bonne: 2,
      explication: `2${N}400 / 600 = 4, le facteur de n² quand n double. n log2 n donnerait un peu plus de 2. À ce rythme, 500 nombres coûteraient de l'ordre de 15${N}000 lignes.`,
      revoir: 'deux-croissances',
    },
  ],
  defi: `Modification de soutenance${N}: fais afficher sur la sortie d'erreur le nombre d'opérations divisé par n log2 n, sans toucher à la sortie standard. Les fonctions autorisées ne comprennent ni \`log\` ni l'affichage de nombres à virgule${N}: comment calcules-tu un log2 entier, et comment affiches-tu le rapport (en centièmes, par exemple)${N}? Puis explique pourquoi ce rapport bouge peu quand n double.`,
  precedent: { slug: 'petits-cas', titre: `Petites piles${N}: 2, 3 et 5 nombres` },
  suivant: { slug: 'familles-d-algorithmes', titre: 'Familles d\'idées et compromis' },
}
