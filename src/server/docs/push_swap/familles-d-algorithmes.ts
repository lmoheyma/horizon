// Page « Familles d'idées et compromis » : matiere dans docs/ressources/push_swap-carte.md, concept 7, §5.A.6, §5.B.3 et §5.C.
// Les sorties sont celles de l'image amd64 du banc (mawk, printf "%.0f") ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Sujet v10.1 cite au mot pres (chapitres III et IX) ; R9, R12, R13, R15, R16 de la carte §3.1, rien de §3.2 (ni article « turc », ni tutoriel, ni depot).
// Anti-corrige (carte 5.C, page la plus exposee avec petits-cas) : des idees et leurs compromis, aucune regle conditionnelle d'une methode, aucun
// reglage (taille ou nombre de blocs), aucun compte mesure. Les rangs ne se calculent que sur papier, 4 valeurs. Les traces sont des fragments ecrits
// a la main : une seule passe sur 6 elements (3 bits, la passe suivante ne finit pas le tri, et la page ne la demande pas), une recherche par
// rotation, un `rr`. Les seuls calculs d'awk sont des bits et une estimation deduite du radix (carte 5.A.6), etiquetee comme telle.
// Les etapes d'Essaie sont independantes : aucune ne reprend la pile d'une autre, aucune ne demande une seconde passe.
// La prose n'enonce ni la regle d'une passe, ni son cout ligne par ligne, ni l'ordre des bits, ni la stabilite (la trace parle seule) ;
// pour les blocs, ni la suite des etapes ni le rapatriement ; dans une tranche, le choix de l'element est laisse a l'etudiant.
import type { DocsPage } from '../../../partage/docs.js'
import { SIM, exacte } from './sim.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const BITS = `awk 'BEGIN { split("4 8 100 500", t, " "); for (k = 1; k <= 4; k++) { n = t[k]; b = 0; while (2 ^ b < n) b++; printf "n = %d : rangs 0 a %d, %d bits\\n", n, n - 1, b } }'`

const PASSE = `cd "$(mktemp -d)" && ${SIM}
printf 'ra\\npb\\npb\\nra\\npb\\nra\\npa\\npa\\npa\\n' | awk -f sim.awk -v PILE="5 2 0 3 4 1" -v TRACE=1`

const ESTIMATION = `awk 'BEGIN { split("100 700 500 5500", t, " "); for (k = 1; k <= 4; k += 2) { n = t[k]; b = 0; while (2 ^ b < n) b++; printf "n = %d : %d passes x 1.5n = %.0f ; n*log2(n) = %.0f ; seuil %d\\n", n, b, b * 1.5 * n, n * log(n) / log(2), t[k + 1] } }'`

const CHERCHER = `cd "$(mktemp -d)" && ${SIM}
printf 'ra\\nra\\nra\\nra\\n' | awk -f sim.awk -v PILE="6 3 9 1 7 4 8"
printf 'rra\\nrra\\nrra\\n' | awk -f sim.awk -v PILE="6 3 9 1 7 4 8"`

const ENSEMBLE = `cd "$(mktemp -d)" && ${SIM}
printf 'pb\\npb\\nra\\nrb\\n' | awk -f sim.awk -v PILE="7 1 5 2 8" -v TRACE=1
echo ---
printf 'pb\\npb\\nrr\\n' | awk -f sim.awk -v PILE="7 1 5 2 8" -v TRACE=1`

const SORTIE_BITS = [
  'n = 4 : rangs 0 a 3, 2 bits',
  'n = 8 : rangs 0 a 7, 3 bits',
  'n = 100 : rangs 0 a 99, 7 bits',
  'n = 500 : rangs 0 a 499, 9 bits',
]

const TRACE_PASSE = [
  'init      a: 5 2 0 3 4 1  |  b:',
  'ra        a: 2 0 3 4 1 5  |  b:',
  'pb        a: 0 3 4 1 5  |  b: 2',
  'pb        a: 3 4 1 5  |  b: 0 2',
  'ra        a: 4 1 5 3  |  b: 0 2',
  'pb        a: 1 5 3  |  b: 4 0 2',
  'ra        a: 5 3 1  |  b: 4 0 2',
  'pa        a: 4 5 3 1  |  b: 0 2',
  'pa        a: 0 4 5 3 1  |  b: 2',
  'pa        a: 2 0 4 5 3 1  |  b:',
  'final     a: 2 0 4 5 3 1  |  b:',
  'operations : 9 ( pa=3 pb=3 ra=3 )',
]

const SORTIE_ESTIMATION = [
  'n = 100 : 7 passes x 1.5n = 1050 ; n*log2(n) = 664 ; seuil 700',
  'n = 500 : 9 passes x 1.5n = 6750 ; n*log2(n) = 4483 ; seuil 5500',
]

const SORTIE_CHERCHER = [
  'final     a: 7 4 8 6 3 9 1  |  b:',
  'operations : 4 ( ra=4 )',
  'final     a: 7 4 8 6 3 9 1  |  b:',
  'operations : 3 ( rra=3 )',
]

const TRACE_ENSEMBLE = [
  'init      a: 7 1 5 2 8  |  b:',
  'pb        a: 1 5 2 8  |  b: 7',
  'pb        a: 5 2 8  |  b: 1 7',
  'ra        a: 2 8 5  |  b: 1 7',
  'rb        a: 2 8 5  |  b: 7 1',
  'final     a: 2 8 5  |  b: 7 1',
  'operations : 4 ( pb=2 ra=1 rb=1 )',
  '---',
  'init      a: 7 1 5 2 8  |  b:',
  'pb        a: 1 5 2 8  |  b: 7',
  'pb        a: 5 2 8  |  b: 1 7',
  'rr        a: 2 8 5  |  b: 7 1',
  'final     a: 2 8 5  |  b: 7 1',
  'operations : 3 ( pb=2 rr=1 )',
]

export const famillesDAlgorithmes: DocsPage = {
  projet: 'push_swap',
  slug: 'familles-d-algorithmes',
  titre: 'Familles d\'idées et compromis',
  intro: `Après cette page, tu sauras pourquoi presque tout le monde travaille sur les **rangs** plutôt que sur les valeurs, et tu connaîtras trois idées qui reviennent dans push_swap${N}: les passes par bit, le découpage en blocs, le placement le moins cher. Pour chacune, ce qu'elle coûte à peu près et ce qu'elle demande à ton correcteur de comprendre. Des idées et des fragments${N}: aucune méthode complète, aucun réglage, aucun compte mesuré.`,
  duree: '25 min avec les tests',
  prerequis: { slug: 'complexite-et-bornes', titre: `Combien d'opérations attendre${N}?` },
  mans: [],
  comprendre: [
    { type: 'titre', id: 'ce-que-montre-la-page', texte: 'Ce que montre cette page, et ce qu\'elle tait' },
    {
      type: 'texte',
      texte: `[Combien d'opérations attendre${N}?](/comprendre/push_swap/complexite-et-bornes) a fixé le cadre${N}: les seuils 700 et 5500 sont au niveau de n log2 n, et une croissance en n² est hors jeu. Reste à choisir une **idée**. Il en circule trois, connues de tous ceux qui ont fait le projet. Cette page te les présente comme on te les expliquerait au cluster${N}: le principe, un fragment sur quelques éléments, et le compromis. Elle s'arrête avant la méthode, parce que la méthode, c'est ce que ton correcteur te demandera de justifier ligne par ligne.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Tu ne trouveras ici ni code, ni règle «${N}dans tel cas, telle opération${N}», ni taille de bloc conseillée, ni nombre d'opérations obtenu par une implémentation. Les chiffres de la page sont des **estimations déduites** de formules, dites telles. Les tutoriels qui donnent une méthode pas à pas existent${N}; si tu en recopies un, «${N}pourquoi cette opération ici${N}?${N}» n'aura pas de réponse en soutenance.`,
    },

    { type: 'titre', id: 'rangs', texte: 'Travailler sur les rangs' },
    {
      type: 'texte',
      texte: `[Petites piles](/comprendre/push_swap/petits-cas) l'a montré${N}: les opérations ne regardent jamais les valeurs, seul l'ordre compte. On peut donc remplacer chaque valeur par son **rang**, sa place dans l'ordre croissant, de 0 pour la plus petite à n − 1 pour la plus grande, sans rien changer au problème. Ton programme connaît toutes les valeurs dès le départ (rien de ce qu'il calcule n'est compté), il peut faire ce remplacement avant d'afficher la moindre ligne. À la main, sur quatre valeurs${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Les valeurs', texte: `\`42 -7 1000 3\`, sommet à gauche. La plus petite est \`-7\`, puis \`3\`, puis \`42\`, puis \`1000\`.` },
        { titre: 'Les rangs', texte: `\`-7\` reçoit 0, \`3\` reçoit 1, \`42\` reçoit 2, \`1000\` reçoit 3. La pile devient \`2 0 3 1\`${N}: même forme, valeurs petites et sans trou.` },
        { titre: 'Les bits', texte: `Sur 2 bits${N}: 2 s'écrit \`10\`, 0 \`00\`, 3 \`11\`, 1 \`01\`. Quatre rangs, quatre écritures différentes, et le bit de droite dit si le rang est pair ou impair.` },
      ],
    },
    {
      type: 'texte',
      texte: `Ce que tu gagnes${N}: des valeurs contiguës de 0 à n − 1, donc «${N}le plus petit${N}» vaut toujours 0, «${N}la moitié basse${N}» se lit d'un coup d'œil, et les écritures binaires ont toutes la même longueur. Ce que ça te coûte${N}: un calcul avant de commencer, et une étape de plus à expliquer. Les trois idées qui suivent s'en servent souvent. Combien de bits faut-il pour écrire tous les rangs${N}? \`awk\` compte, pour chaque n, le plus petit nombre de bits b tel que 2^b atteigne n.`,
    },
    {
      type: 'prediction',
      id: 'combien-de-bits',
      terminal: 'bash',
      commande: BITS,
      placeholder: `Combien de bits pour les rangs de 100 nombres${N}? de 500${N}?`,
      sortie: SORTIE_BITS.join('\n'),
      surligner: ['7 bits', '9 bits'],
      explication: `**7** bits pour 100 rangs (2^7 = 128), **9** pour 500 (2^9 = 512). C'est log2 n arrondi au-dessus${N}: le même log2 que dans n log2 n. Retiens ces deux nombres, ils reviennent tout de suite.`,
      verif: { commande: BITS, attendu: exacte(SORTIE_BITS) },
    },

    { type: 'titre', id: 'passes-par-bit', texte: 'Une passe par bit' },
    {
      type: 'texte',
      texte: `La première idée est celle du [radix sort](https://en.wikipedia.org/wiki/Radix_sort)${N}: au lieu de comparer les éléments deux à deux, on les **sépare** selon un bit de leur rang, puis selon un autre. Dans push_swap, \`b\` sert de seconde case. Voici **une** passe écrite à la main sur six rangs, selon le bit de droite.`,
    },
    {
      type: 'prediction',
      id: 'une-passe',
      terminal: 'bash',
      commande: PASSE,
      placeholder: `L'état final de \`a\`${N}: est-il trié${N}? Combien de lignes pour six éléments${N}?`,
      sortie: TRACE_PASSE.join('\n'),
      surligner: ['final     a: 2 0 4 5 3 1  |  b:', 'operations : 9'],
      explication: `\`a\` n'est **pas** triée${N}: une passe ne trie pas. Et regarde le compte${N}: **9** lignes pour six éléments. La suite, c'est la méthode, et c'est à toi.`,
      verif: { commande: PASSE, attendu: exacte(TRACE_PASSE) },
    },

    { type: 'titre', id: 'cout-du-radix', texte: 'Ce que coûtent les passes, à peu près' },
    {
      type: 'texte',
      texte: `Admettons, grossièrement, qu'une passe coûte de l'ordre de 1,5${N}n lignes, et qu'il faille autant de passes que de bits. C'est une **estimation déduite, grossière**${N}: elle ne vient d'aucun programme, et tu la vérifieras sur le tien. \`awk\` la calcule et la pose à côté de n log2 n et du seuil maximal.`,
    },
    {
      type: 'prediction',
      id: 'estimation-radix',
      terminal: 'bash',
      commande: ESTIMATION,
      placeholder: `L'estimation passe-t-elle sous 700 pour 100${N}? sous 5500 pour 500${N}?`,
      sortie: SORTIE_ESTIMATION.join('\n'),
      surligner: ['= 1050', '= 6750'],
      explication: `De l'ordre de **1${N}050** pour 100 et **6${N}750** pour 500${N}: au-dessus des seuils maximaux, sous les derniers paliers de la feuille (1${N}500 et 11${N}500). La forme est la bonne (des bits, donc log2 n passes de n éléments), la constante est trop haute. Le compromis${N}: c'est l'idée la plus régulière et la plus simple à défendre, mais chaque passe coûte à peu près autant, même quand les éléments sont déjà à leur place. Le nombre de passes ne dépend que de n${N}: une pile presque triée coûte autant qu'une pile au hasard.`,
      verif: { commande: ESTIMATION, attendu: exacte(SORTIE_ESTIMATION) },
    },

    { type: 'titre', id: 'blocs', texte: 'Découper en blocs' },
    {
      type: 'texte',
      texte: `Deuxième idée, souvent appelée «${N}chunks${N}»${N}: au lieu d'un bit, on regarde des **tranches** de rangs, par exemple «${N}les plus petits${N}», puis «${N}les suivants${N}». Le travail se déplace${N}: il ne s'agit plus de trier, mais de **trouver** vite le prochain élément utile, au milieu de \`a\` ou de \`b\`. Et trouver, dans push_swap, c'est tourner. Sur une pile de sept, on amène \`7\` (cinquième en partant du sommet) au sommet de deux façons.`,
    },
    {
      type: 'prediction',
      id: 'trouver-un-element',
      terminal: 'bash',
      commande: CHERCHER,
      placeholder: `Même état final${N}? Combien de lignes avec \`ra\`, combien avec \`rra\`${N}?`,
      sortie: SORTIE_CHERCHER.join('\n'),
      surligner: ['operations : 4', 'operations : 3'],
      explication: `Même état, 4 lignes par le haut, 3 par le bas. Le sens compte, et dans le meilleur sens, un élément loin du sommet coûte jusqu'à la moitié de la pile en rotations. Chaque élément cherché au hasard d'une grande pile coûte donc beaucoup de lignes${N}; tout l'intérêt des tranches est que, dans une tranche, plusieurs éléments font l'affaire${N}: lequel aller chercher, c'est à toi de le décider et de le justifier.`,
      verif: { commande: CHERCHER, attendu: exacte(SORTIE_CHERCHER) },
    },
    {
      type: 'texte',
      texte: `D'où le compromis, et il tient dans un seul réglage, la taille des tranches${N}: trop petites, il reste peu de candidats et tu tournes longtemps pour trouver chacun${N}; trop grandes, une tranche ne dit presque plus rien de l'ordre et le travail redevient un tri. Entre les deux, la croissance est meilleure que n² et moins bonne que n log2 n (**déduit**, pas mesuré), et la constante dépend du réglage. Lequel${N}? Cette page ne le dit pas${N}: c'est la mesure que l'onglet Essaie te fait faire sur ton programme, et la question que ton correcteur te posera.`,
    },

    { type: 'titre', id: 'cout-minimal', texte: 'Choisir le placement le moins cher' },
    {
      type: 'texte',
      texte: `Troisième idée, qu'on appelle souvent «${N}l'algorithme turc${N}» du nom d'un article répandu (cette page n'y renvoie pas${N}: il décrit tout pas à pas). Plutôt que de suivre un ordre fixé d'avance, on se demande à chaque étape${N}: parmi les éléments que je pourrais déplacer maintenant, lequel me coûte le **moins** de rotations, dans \`a\` pour l'amener au sommet et dans l'autre pile pour lui ouvrir la bonne place${N}? Un détail fait tout son intérêt${N}: quand les deux piles doivent tourner dans le même sens, \`rr\` ou \`rrr\` fait les deux en une ligne ([Deux piles, onze opérations](/comprendre/push_swap/piles-et-operations)). Ci-dessous, on prépare deux éléments dans \`b\`, puis on tourne les deux piles, en deux lignes puis en une.`,
    },
    {
      type: 'prediction',
      id: 'deux-rotations-en-une',
      terminal: 'bash',
      commande: ENSEMBLE,
      placeholder: `Les deux états finaux sont-ils égaux${N}? Combien de lignes chacun${N}?`,
      sortie: TRACE_ENSEMBLE.join('\n'),
      surligner: ['operations : 4', 'operations : 3', 'rr        a: 2 8 5  |  b: 7 1'],
      explication: `Même état, \`a: 2 8 5\` et \`b: 7 1\`, en 4 lignes contre 3${N}: \`rr\` vaut \`ra\` puis \`rb\`. Une ligne gagnée ici, sur un placement${N}; une méthode qui prépare souvent les deux piles en même temps en gagne une à chaque fois que les rotations vont dans le même sens. Et rien n'est trié${N}: ce n'était pas le but.`,
      verif: { commande: ENSEMBLE, attendu: exacte(TRACE_ENSEMBLE) },
    },
    {
      type: 'texte',
      texte: `Le compromis est l'inverse du radix. En lignes affichées, c'est a priori l'idée qui va le plus loin (déduit, pas mesuré), parce qu'elle ne paie que pour ce qui bouge vraiment. En **calcul**, chaque étape examine jusqu'à n candidats, et il y a de l'ordre de n étapes${N}: de l'ordre de n² estimations de coût. Ce calcul n'est pas compté par le sujet (seules les lignes le sont), mais il faut l'écrire juste, et l'**expliquer**${N}: c'est la plus longue à défendre des trois. Si tu ne sais pas dire à voix haute comment tu estimes le coût d'un candidat, c'est que tu ne l'as pas écrite.`,
    },

    { type: 'titre', id: 'points-communs', texte: 'Ce qu\'elles ont en commun' },
    {
      type: 'texte',
      texte: `Quelle que soit l'idée, trois choses reviennent. À la fin, tout doit être dans \`a\` et \`b\` vide (le checker l'exige). Il faut souvent une dernière série de rotations pour amener le plus petit au sommet de \`a\`, et elle se paie comme celle de la recherche plus haut${N}: au pire environ n/2 lignes, moins si tu choisis le bon sens. Et les opérations doubles (\`ss\`, \`rr\`, \`rrr\`) ne servent que si ta méthode fait travailler les deux piles **au même moment**${N}; une idée qui les utilise par hasard en profite peu.`,
    },

    { type: 'titre', id: 'desordre', texte: 'Toutes les entrées ne se valent pas' },
    {
      type: 'texte',
      texte: `Le sujet le dit au chapitre III${N}: «${N}The most efficient sorting method can vary depending on the arrangement of integers.${N}» Pour parler du désordre d'une entrée, on compte ses **paires inversées** ([Inversion](https://en.wikipedia.org/wiki/Inversion_%28discrete_mathematics%29))${N}: les paires où le plus grand est au-dessus du plus petit. Sur \`2 0 3 1\`, à la main${N}: (2, 0), (2, 1) et (3, 1), soit **3**, sur un maximum de 4 × 3 / 2 = 6 pour une pile inversée. Une pile triée en a 0. Les trois idées réagissent différemment${N}: le nombre de passes du radix ne dépend que de n, alors qu'une idée qui cherche le placement le moins cher profite d'une entrée presque rangée. Lis ce que tu mesures en conséquence${N}: les seuils parlent de «${N}random numbers${N}», la feuille aussi, mais ton correcteur peut tester une entrée presque triée pour voir.`,
    },

    { type: 'titre', id: 'choisir', texte: 'Choisir, puis défendre' },
    {
      type: 'texte',
      texte: `Résumé des compromis, tous **déduits** de ce qui précède${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Passes par bit', texte: `Opérations${N}: de l'ordre de 1,5${N}n par bit, au-dessus des seuils maximaux selon l'estimation. Calcul${N}: presque rien après les rangs. Code à défendre${N}: court et régulier${N}; le plus facile à expliquer.` },
        { titre: 'Blocs', texte: `Opérations${N}: entre n log2 n et n², selon le réglage. Calcul${N}: modéré (trouver le prochain élément d'une tranche). Code à défendre${N}: moyen, et un réglage que tu dois savoir justifier par des mesures.` },
        { titre: 'Placement le moins cher', texte: `Opérations${N}: le moins des trois, en général. Calcul${N}: de l'ordre de n² estimations, non comptées. Code à défendre${N}: le plus long${N}; chaque estimation de coût doit pouvoir s'expliquer.` },
      ],
    },
    {
      type: 'texte',
      texte: `Ton correcteur ne te demandera pas quelle idée est «${N}la meilleure${N}», il te demandera **pourquoi la tienne**, combien elle coûte à peu près, et ce que tu as essayé. Le chapitre IX annonce aussi une modification en soutenance${N}: «${N}a minor behavior change, a few lines of code to write or rewrite, or an easy-to-add feature${N}», «${N}feasible within a few minutes${N}». Une méthode que tu comprends se modifie en quelques minutes${N}; une méthode recopiée, non. Pour voir les tris classiques travailler sur un tableau avant de les transposer aux deux piles${N}: [VisuAlgo](https://visualgo.net/en/sorting) et [Algorithme de tri](https://fr.wikipedia.org/wiki/Algorithme_de_tri).`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Aucun nombre de cette page ne vient d'une méthode qui trie${N}: des bits, une estimation, des fragments. Le seul compte qui vaut, c'est celui de **ton** programme, mesuré comme dans [Mesurer et vérifier](/comprendre/push_swap/mesurer-et-verifier). La façon dont tu représentes les piles en mémoire, elle, ne change rien à ce compte${N}: c'est la page [Représenter une pile](/comprendre/push_swap/representer-une-pile).`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'rangs-papier', texte: 'Des rangs, sur papier' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Quatre valeurs', texte: `Écris les rangs de \`15 -2 8 100\`, sommet à gauche, puis leurs écritures sur 2 bits. Vérifie que la forme n'a pas changé${N}: où est le plus petit, où est le plus grand${N}?` },
        { titre: 'Compte les inversions', texte: `Sur tes rangs, compte les paires où le plus grand est au-dessus. Compare à 0 (triée) et 6 (inversée)${N}: ta pile est-elle plutôt rangée ou plutôt en désordre${N}?` },
        { titre: 'Plus de bits', texte: `Sans calculatrice, combien de bits pour 1${N}000 rangs${N}? Pour 1${N}024${N}? Pour 1${N}025${N}? Puis demande-toi pourquoi une passe de plus coûte de l'ordre de 1,5${N}n lignes, et pas une.` },
      ],
    },

    { type: 'titre', id: 'ta-passe', texte: 'Une passe à toi' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Choisis ta pile et ton critère', texte: `Une pile de six rangs de ton choix (pas celle de l'onglet Comprendre), et une passe de ton choix, sur un critère autre que la parité. Écris-la sur papier, ligne par ligne.` },
        {
          titre: 'Rejoue-la au simulateur',
          texte: `Recopie la création de \`sim.awk\` (le début de n'importe quelle commande de cette page qui utilise le simulateur) dans un dossier de travail, puis remplace la suite et la pile par les tiennes. Prédis l'état final avant de lancer${N}; le simulateur ne dit pas si \`a\` est triée, il ne fait qu'appliquer.`,
          commande: { terminal: 'bash', commande: `printf 'pb\\nra\\npa\\n' | awk -f sim.awk -v PILE="3 0 5 1 4 2" -v TRACE=1` },
        },
        { titre: 'Compte', texte: `Compte les lignes de ta passe et dis, pour chacune, pourquoi elle est là. Trouve une pile de six où ta passe ne change **rien** à l'ordre de \`a\`${N}: combien de lignes coûte-t-elle quand même${N}?` },
      ],
    },

    { type: 'titre', id: 'mesurer-le-desordre', texte: 'Ton programme face au désordre' },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Quatre entrées de 100',
          texte: `Avec ton \`push_swap\` dans le dossier courant${N}: triée, inversée, presque triée (deux nombres échangés à la fin), au hasard (\`shuf\`, voir [Mesurer et vérifier](/comprendre/push_swap/mesurer-et-verifier) pour macOS).`,
          commande: { terminal: 'bash', commande: `./push_swap $(seq 1 100) | wc -l\n./push_swap $(seq 100 -1 1) | wc -l\n./push_swap $(seq 1 98) 100 99 | wc -l\n./push_swap $(shuf -i 1-100) | wc -l` },
        },
        { titre: 'Lis les écarts', texte: `La triée doit donner 0 (comme dans l'Identity test de la fiche, fait sur de petites piles déjà rangées). Les trois autres${N}: ton compte suit-il le désordre, ou reste-t-il à peu près le même${N}? Rapproche ce que tu vois des compromis de l'onglet Comprendre, et prépare une phrase pour ton correcteur.` },
        { titre: 'Change ton réglage', texte: `Si ta méthode a un réglage (taille des tranches, critère de choix), change-le d'un cran, mesure sur plusieurs tirages de 100 et de 500, et note le pire cas. Cette page ne te dira pas quel réglage garder${N}: tes mesures, si.` },
      ],
    },

    { type: 'titre', id: 'question-ouverte', texte: 'Une question ouverte' },
    {
      type: 'texte',
      texte: `Une passe qui ne change rien coûte quand même toutes ses lignes. **Ton programme peut-il savoir, avant de la faire, qu'une passe ne servira à rien${N}? Que lui coûte ce test en calcul, que lui fait-il gagner en lignes, et sur quelles entrées${N}?** Cherche un argument que tu sais dire à voix haute${N}; cette page ne donne pas la réponse.`,
    },
  ],
  verifie: [
    {
      question: `Quels sont les rangs de \`10 -3 7\`, sommet à gauche${N}?`,
      options: ['`2 0 1`', '`0 1 2`', '`1 0 2`'],
      bonne: 0,
      explication: `\`-3\` est le plus petit (rang 0), puis \`7\` (rang 1), puis \`10\` (rang 2). La pile garde sa forme${N}: \`2 0 1\`.`,
      revoir: 'rangs',
    },
    {
      question: `Combien de bits pour écrire des rangs de 0 à 499${N}?`,
      options: ['8', '9', '500'],
      bonne: 1,
      explication: `2^8 = 256 ne suffit pas, 2^9 = 512 suffit. Il faut **9** bits, donc 9 passes pour une idée qui fait une passe par bit.`,
      revoir: 'rangs',
    },
    {
      question: `Dans l'idée du placement le moins cher, qu'est-ce qui coûte plus que dans les autres${N}?`,
      options: [
        `Les lignes affichées`,
        `Le calcul du coût de chaque candidat, à chaque étape`,
        `La mémoire des deux piles`,
      ],
      bonne: 1,
      explication: `Chaque étape examine les candidats possibles${N}: de l'ordre de n² estimations au total. Le sujet ne compte pas ce calcul, mais tu dois l'écrire et le défendre.`,
      revoir: 'cout-minimal',
    },
    {
      question: `Pourquoi \`rr\` intéresse-t-il les méthodes qui préparent les deux piles en même temps${N}?`,
      options: [
        `Parce qu'il trie les deux piles`,
        `Parce qu'il est obligatoire pour 500 nombres`,
        `Parce qu'il fait \`ra\` et \`rb\` en une ligne au lieu de deux`,
      ],
      bonne: 2,
      explication: `\`rr\` donne le même état que \`ra\` puis \`rb\`, en une ligne. Une ligne gagnée à chaque fois que les deux piles tournent dans le même sens.`,
      revoir: 'cout-minimal',
    },
  ],
  defi: `Modification de soutenance${N}: ton correcteur te demande de faire afficher sur la sortie d'erreur, à chaque étape de ta méthode, l'élément que tu déplaces et pourquoi (son bit, sa tranche ou son coût), sans changer une ligne de la sortie standard. Puis${N}: «${N}change le réglage principal de ta méthode et mesure l'effet sur 100 et 500 nombres${N}». Où se trouve ce réglage dans ton code, et sais-tu dire, avant de mesurer, dans quel sens le compte va bouger${N}?`,
  precedent: { slug: 'complexite-et-bornes', titre: `Combien d'opérations attendre${N}?` },
  suivant: { slug: 'representer-une-pile', titre: 'Représenter une pile' },
}
