// Page « Représenter une pile » : matiere dans docs/ressources/push_swap-carte.md, concept 8, R14 (§3.1) et §5.C.
// Les sorties sont celles de l'image amd64 du banc (mawk, bash) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Sujet v10.1 cite au mot pres (VI.3, VI.1). sim.awk vient de sim.ts, tel quel : on ne fait qu'y chercher ses boucles avec grep.
// Anti-corrige (carte 5.C) : aucune struct, aucune fonction d'operation de push_swap, aucun code C. Le cout d'un decalage se lit dans
// la boucle de rot (sim.awk, en awk). Le tableau circulaire n'est que de l'arithmetique d'indices en shell, sur l'exemple de la carte
// (capacite 5, 10 20 30 a partir de l'indice 3), compare au simulateur. Les listes sont des dessins.
import type { DocsPage } from '../../../partage/docs.js'
import { SIM, exacte } from './sim.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const BOUCLES = `cd "$(mktemp -d)" && ${SIM}
grep -n 'for (i' sim.awk | tr '\\t' ' '`

const ANNEAU = `cap=5 debut=3 taille=3
echo "fond : case $(( (debut + taille - 1) % cap ))"
echo "ra : copie du sommet en case $(( (debut + taille) % cap )), nouveau sommet en case $(( (debut + 1) % cap ))"
echo "rra : copie du fond en case $(( (debut - 1 + cap) % cap )), nouveau sommet en case $(( (debut - 1 + cap) % cap ))"
echo "ra puis rra : sommet en case $(( ((debut + 1) % cap - 1 + cap) % cap ))"
echo "sans + cap, depuis la case 0 : $(( (0 - 1) % cap ))"`

const SORTIE_BOUCLES = [
  '4: s = "a:"; for (i = 1; i <= na; i++) s = s " " a[i]',
  '5: s = s "  |  b:"; for (i = 1; i <= nb; i++) s = s " " b[i]',
  '9:function rot(t, n,   i, x) { if (n < 2) return; x = t[1]; for (i = 1; i < n; i++) t[i] = t[i + 1]; t[n] = x }',
  '10:function rrot(t, n,  i, x) { if (n < 2) return; x = t[n]; for (i = n; i > 1; i--) t[i] = t[i - 1]; t[1] = x }',
  '26: if (op == "pa" && nb > 0) { for (i = na; i >= 1; i--) a[i + 1] = a[i]; a[1] = b[1]; na++; for (i = 1; i < nb; i++) b[i] = b[i + 1]; nb-- }',
  '27: else if (op == "pb" && na > 0) { for (i = nb; i >= 1; i--) b[i + 1] = b[i]; b[1] = a[1]; nb++; for (i = 1; i < na; i++) a[i] = a[i + 1]; na-- }',
]

const SORTIE_ANNEAU = [
  'fond : case 0',
  'ra : copie du sommet en case 1, nouveau sommet en case 4',
  'rra : copie du fond en case 2, nouveau sommet en case 2',
  'ra puis rra : sommet en case 3',
  'sans + cap, depuis la case 0 : -1',
]

const MEME_ETAT = `cd "$(mktemp -d)" && ${SIM}
printf 'ra\\n' | awk -f sim.awk -v PILE="10 20 30"
printf 'rra\\n' | awk -f sim.awk -v PILE="10 20 30"`

const SORTIE_MEME_ETAT = [
  'final     a: 20 30 10  |  b:',
  'operations : 1 ( ra=1 )',
  'final     a: 30 10 20  |  b:',
  'operations : 1 ( rra=1 )',
]

export const representerUnePile: DocsPage = {
  projet: 'push_swap',
  slug: 'representer-une-pile',
  titre: 'Représenter une pile',
  intro: `Après cette page, tu sauras ce que coûte chaque opération dans un tableau, un tableau circulaire et une liste chaînée, simple ou double, tu sauras dire pourquoi ce choix ne change pas une seule ligne de ta sortie, et tu pourras défendre le tien en soutenance.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'piles-et-operations', titre: 'Deux piles, onze opérations' },
  mans: ['man 3 malloc'],
  comprendre: [
    { type: 'titre', id: 'meme-sortie', texte: 'Ce que la structure ne change pas' },
    {
      type: 'texte',
      texte: `Le sujet te dit quoi afficher, pas comment ranger tes nombres en mémoire${N}: «${N}The program must display the shortest sequence of instructions needed to sort stack a with the smallest number at the top.${N}» Ce qui est mesuré, c'est le nombre de lignes${N}: «${N}the number of instructions found by your program will be compared against a limit${N}». Une même suite de \`ra\`, \`pb\`, \`sa\`, appliquée à un tableau ou à une liste, donne le même état et s'affiche en autant de lignes. La structure ne change **jamais** la sortie${N}: elle change le **temps de calcul** de ton programme et sa **mémoire**.`,
    },
    {
      type: 'texte',
      texte: `Le sujet ne dit rien de la durée d'exécution${N}; certains testers ont un délai, et ton correcteur attend que 500 nombres passent sans patienter. Pour une page comme celle-ci, on compare donc des **comptes**${N}: combien de cases écrites, combien de pointeurs changés, pour une opération. On note O(1) un coût qui ne dépend pas du nombre n d'éléments, O(n) un coût qui grandit avec lui${N}; la [page sur la complexité](/comprendre/push_swap/complexite-et-bornes) détaille cette notation.`,
    },

    { type: 'titre', id: 'tableau', texte: 'Un tableau ordinaire' },
    {
      type: 'texte',
      texte: `Le simulateur des autres pages range chaque pile dans un tableau, **sommet en case 1**. Une opération qui doit déplacer tous les éléments d'une pile y fait une boucle. Plutôt que de le croire, cherche ses boucles${N}: \`grep\` affiche les lignes de \`sim.awk\` qui contiennent \`for (i\`. Avant de lancer, prédis lesquelles des onze opérations en ont une.`,
    },
    {
      type: 'prediction',
      id: 'boucles-du-simulateur',
      terminal: 'bash',
      commande: BOUCLES,
      placeholder: `Les opérations qui parcourent toute la pile, et celles qui n'y touchent qu'en deux cases`,
      sortie: SORTIE_BOUCLES.join('\n'),
      surligner: ['function rot', 'function rrot', 'op == "pa"', 'op == "pb"'],
      explication: `Les lignes 4 et 5 ne font qu'afficher. Les autres sont les opérations${N}: \`rot\` (\`ra\`, \`rb\`, \`rr\`) et \`rrot\` (\`rra\`, \`rrb\`, \`rrr\`) déplacent chaque case d'un cran, et \`pa\`, \`pb\` aussi, deux fois${N}: elles poussent toute la pile qui reçoit pour libérer la case 1, et remontent toute celle qui donne. \`sw\` (\`sa\`, \`sb\`, \`ss\`) n'apparaît pas${N}: elle échange les cases 1 et 2, trois affectations quelle que soit la taille. Ici, seuls les échanges sont en O(1). C'est un outil d'expérience, en awk, pas un modèle à recopier.`,
      verif: { commande: BOUCLES, attendu: exacte(SORTIE_BOUCLES) },
    },
    {
      type: 'texte',
      texte: `Retourne le tableau${N}: mets le **sommet en dernière case** et garde le nombre d'éléments. Pour \`a: 3 2 1\` (\`3\` au sommet), les cases valent \`[1][2][3]\`. \`pb\` lit la dernière case de \`a\` et l'écrit après la dernière de \`b\`${N}: deux compteurs changent, rien ne glisse, O(1). \`sa\` échange les deux dernières cases, O(1). Mais \`ra\` envoie le sommet au **fond**, en case 0${N}: toutes les autres cases doivent glisser d'un cran vers la fin, O(n). \`rra\` fait le chemin inverse, O(n) aussi. Où que tu mettes le sommet, un tableau ordinaire paie quelque part une boucle sur toute la pile.`,
    },

    { type: 'titre', id: 'decaler-ou-indice', texte: 'Décaler les cases ou déplacer un indice' },
    {
      type: 'texte',
      texte: `Une autre façon de faire tourner une suite${N}: ne rien déplacer, et retenir **où elle commence**. Relis la ligne 9 de la sortie précédente${N}: pour un seul \`ra\`, \`rot\` réécrit chacune des n cases, 10${N}000 écritures pour 10${N}000 nombres. Un indice de début qui avance d'un cran ne coûte qu'**une** écriture, quel que soit n. Si on lit à partir de cet indice, en revenant au début après la dernière case, on obtient la même suite que dans le tableau décalé${N}: même résultat visible, travail très différent. C'est l'idée du tableau circulaire.`,
    },

    { type: 'titre', id: 'anneau', texte: 'Le tableau circulaire' },
    {
      type: 'texte',
      texte: `Un tableau circulaire (anneau, ou [circular buffer](https://en.wikipedia.org/wiki/Circular_buffer)) généralise cette idée${N}: une capacité fixe, l'indice de la case du **sommet**, le nombre d'éléments, et la règle qu'après la dernière case vient la case 0. Exemple de capacité 5, la pile \`10 20 30\` (\`10\` au sommet) rangée à partir de la case 3${N}: les cases 0 à 4 valent \`[30][  ][  ][10][20]\`. On lit à partir de la case 3${N}: \`10\`, \`20\`, puis on fait le tour, \`30\` en case 0. Les cases 1 et 2 sont libres.`,
    },
    {
      type: 'texte',
      texte: `\`ra\` envoie \`10\` sous \`30\`. Dans un anneau **plein**, il suffirait d'avancer l'indice du sommet${N}: le fond est juste avant lui. Ici, trois éléments dans cinq cases, il y a des cases libres entre le fond et le sommet${N}: on **copie** \`10\` dans la case qui suit le fond, puis on avance l'indice du sommet. Une écriture et un indice, O(1), pour 5 cases comme pour 5${N}000. Le calcul des cases se fait avec un modulo. Prédis les cases avant de lancer.`,
    },
    {
      type: 'prediction',
      id: 'anneau-indices',
      terminal: 'bash',
      commande: ANNEAU,
      placeholder: `La case du fond, où vont la copie et le sommet après \`ra\`, puis après \`rra\`, et ce que donne la dernière ligne`,
      sortie: SORTIE_ANNEAU.join('\n'),
      surligner: ['nouveau sommet en case 4', 'nouveau sommet en case 2', 'depuis la case 0 : -1'],
      explication: `Après \`ra\`, \`10\` est copié en case 1 et le sommet passe en case 4${N}: \`[30][10][  ][10][20]\`, lu à partir de 4, donne \`20 30 10\`. L'ancien \`10\` de la case 3 est encore là, mais hors de la pile${N}: c'est une case libre, on écrira dessus. Après \`rra\` (depuis l'état de départ), le fond \`30\` est copié en case 2, qui devient le sommet${N}: \`[30][  ][30][10][20]\`, lu à partir de 2, donne \`30 10 20\`. \`ra\` puis \`rra\` ramènent le sommet en case 3. Et la dernière ligne est le piège${N}: \`(0 - 1) % 5\` vaut **−1** en shell comme en C, pas 4. Reculer depuis la case 0 sans ajouter la capacité avant le modulo, c'est lire hors du tableau. C'est le «${N}tour${N}» des indices qu'un anneau t'oblige à gérer.`,
      verif: { commande: ANNEAU, attendu: exacte(SORTIE_ANNEAU) },
    },
    {
      type: 'prediction',
      id: 'meme-etat',
      terminal: 'bash',
      commande: MEME_ETAT,
      placeholder: `La pile \`a\` affichée par le simulateur après \`ra\`, puis après \`rra\`, depuis \`10 20 30\``,
      sortie: SORTIE_MEME_ETAT.join('\n'),
      surligner: ['a: 20 30 10', 'a: 30 10 20'],
      explication: `Le simulateur décale toutes ses cases. L'anneau, lui, a écrit une seule case et changé un indice. Les deux lisent pourtant \`20 30 10\` après \`ra\` et \`30 10 20\` après \`rra\`, et comptent une opération. La structure a changé le travail, ni l'état ni la ligne affichée.`,
      verif: { commande: MEME_ETAT, attendu: exacte(SORTIE_MEME_ETAT) },
    },
    {
      type: 'texte',
      texte: `\`pa\` et \`pb\` coûtent aussi O(1)${N}: on lit la case du sommet de la pile qui donne, on avance son indice, on recule celui de l'autre pile et on écrit. \`sa\` échange deux cases voisines, modulo la capacité. Quelle capacité prévoir${N}? Aucune opération ne crée ni ne détruit d'élément${N}: les deux piles ensemble en contiennent toujours n, et rien n'empêche qu'ils passent tous dans \`b\`. Une capacité de n par pile suffit, et elle est connue dès que les arguments sont comptés.`,
    },

    { type: 'titre', id: 'listes', texte: 'Listes chaînées, simple ou double' },
    {
      type: 'texte',
      texte: `Une liste chaînée range chaque élément dans un **maillon** alloué à part, qui connaît l'adresse du suivant. La [page libft sur les listes](/comprendre/libft/pointeurs-de-fonction-et-listes) montre les nœuds, les flèches et le \`t_list **\`${N}; ici, seul compte ce que coûte chaque opération. Avec la tête au sommet, \`a: 10 20 30 40\` se dessine \`tête → 10 → 20 → 30 → 40 → NULL\`.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: `Liste simple${N}: le sommet est bon marché`, texte: `\`pb\` détache le premier maillon de \`a\` et le pose en tête de \`b\`${N}: trois pointeurs à changer (la tête de \`a\`, le suivant du maillon, la tête de \`b\`), O(1), aucun maillon ne bouge en mémoire. \`sa\` échange les deux premiers maillons en changeant trois pointeurs, O(1) aussi.` },
        { titre: `Liste simple${N}: le fond se paie`, texte: `\`ra\` accroche le premier maillon après \`40\`${N}: il faut trouver le dernier, en suivant toute la liste, O(n), sauf si tu gardes aussi un pointeur sur la queue. \`rra\` est pire${N}: pour détacher \`40\`, il faut mettre \`NULL\` dans le suivant de \`30\`, l'**avant-dernier**, et rien ne pointe vers lui à part \`20\`. Même avec un pointeur de queue, il faut parcourir la liste${N}: O(n).` },
        { titre: `Liste double et circulaire${N}: tout en O(1)`, texte: `Chaque maillon connaît aussi le précédent, et le dernier pointe vers le premier${N}: \`tête → 10 ⇄ 20 ⇄ 30 ⇄ 40 ⇄ (retour à 10)\`. Le fond est \`tête->prev\`, l'avant-dernier son \`prev\`. \`ra\` ne change **aucune** flèche entre maillons${N}: la tête avance sur \`20\`, et \`10\` se retrouve au fond puisque l'anneau était déjà fermé. \`rra\`${N}: la tête recule. Le prix, ce sont deux pointeurs par maillon à tenir justes à chaque \`pa\`, \`pb\` et \`sa\`.` },
      ],
    },
    {
      type: 'texte',
      texte: `Et la mémoire${N}: un tableau, ou un anneau, par pile, ce sont deux \`malloc\` pour tout le programme, deux \`free\`. Une liste, c'est un \`malloc\` par élément${N}: 500 allocations pour 500 nombres, 500 \`free\` à ne pas oublier, et 500 endroits où \`malloc\` peut renvoyer \`NULL\` pendant que tu lis les arguments. Chaque maillon porte en plus au moins une adresse, 8 octets sur le banc x86_64 (\`sizeof(void *)\`) (deux pour une liste double). La [page sur la mémoire](/comprendre/push_swap/memoire-et-sorties) suit ces chemins jusqu'à \`Error\`${N}; pour qui possède quoi, voir [Allocation et propriété](/comprendre/libft/allocation-et-propriete).`,
    },

    { type: 'titre', id: 'ce-qui-compte', texte: 'Ce qui compte vraiment' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Tableau, sommet en fin', texte: `\`sa\`, \`pa\`, \`pb\`${N}: O(1). \`ra\`, \`rra\`${N}: O(n), un décalage. Deux \`malloc\`. Le plus simple à écrire et à défendre.` },
        { titre: 'Tableau circulaire', texte: `Les onze opérations en O(1). Deux \`malloc\`. Le modulo et le «${N}tour${N}» des indices à gérer partout, y compris en reculant.` },
        { titre: 'Liste simple', texte: `\`sa\`, \`pa\`, \`pb\`${N}: O(1). \`ra\`${N}: O(n) sans pointeur de queue. \`rra\`${N}: O(n), l'avant-dernier. Un \`malloc\` par élément. La libft t'en donne déjà les outils (\`t_list\`, \`ft_lstnew\`, \`ft_lstclear\`).` },
        { titre: 'Liste double circulaire', texte: `Les onze opérations en O(1). Un \`malloc\` par élément, deux pointeurs par maillon à garder cohérents.` },
      ],
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Avec 500 nombres, une rotation en O(n) coûte au plus 500 écritures. Ta méthode, elle, regarde souvent la pile avant chaque choix${N}: chercher un élément, comparer des positions. Ces **calculs** pèsent en général bien plus lourd que l'application des opérations (**déduit**, pas mesuré). Choisis la structure que tu sais écrire sans fuite et expliquer en soutenance${N}; une structure plus rapide ne te fera pas gagner une ligne au benchmark.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Cette page ne donne ni \`struct\` ni fonction d'opération, en aucun langage${N}: les tracer sur papier, puis les écrire, c'est ton projet.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'anneau-papier', texte: 'Un anneau sur papier' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Dessine cinq cases', texte: `Capacité 5, la pile \`40 50 60\` (\`40\` au sommet) rangée à partir de la case **4**. Remplis les cases 0 à 4${N}: où sont \`50\` et \`60\`${N}? Quelle est la case du fond${N}?` },
        { titre: `Applique ra, puis pb`, texte: `Après \`ra\`, où est la copie de \`40\`, où est le sommet${N}? Puis \`pb\`, vers une pile \`b\` vide de capacité 5 dont le sommet commence en case 0${N}: quelles cases changent, dans \`a\` et dans \`b\`${N}? Écris chaque indice à la main avant de calculer.` },
        { titre: 'Vérifie au shell', texte: `Reprends les lignes de la commande de l'anneau avec \`debut=4\` et compare à ta feuille. Si une case sort de 0 à 4, ou devient négative, c'est qu'il manque un modulo ou un \`+ cap\`.`, commande: { terminal: 'bash', commande: `cap=5 debut=4 taille=3
echo "fond : case $(( (debut + taille - 1) % cap ))"
echo "ra : copie en case $(( (debut + taille) % cap )), sommet en case $(( (debut + 1) % cap ))"` } },
      ],
    },

    { type: 'titre', id: 'liste-papier', texte: 'Une liste double sur papier' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Quatre maillons', texte: `Dessine \`10 20 30 40\` en liste doublement chaînée circulaire${N}: quatre boîtes, une flèche \`next\` et une flèche \`prev\` par boîte, plus la tête. Compte les flèches${N}: 8, plus une.` },
        { titre: 'Joue ra', texte: `Applique \`ra\`. Quelles flèches as-tu effacées et redessinées${N}? Compare avec la troisième étape de «${N}Listes chaînées${N}».` },
        { titre: 'Joue sa', texte: `Repars de \`10 20 30 40\` et échange \`10\` et \`20\` en déplaçant les **maillons**. Compte chaque flèche qui change, la tête comprise. Puis refais-le en échangeant seulement les **valeurs** des deux maillons${N}: combien d'écritures${N}? Laquelle des deux façons défendrais-tu, et que se passe-t-il avec une pile de deux maillons${N}?` },
      ],
    },

    { type: 'titre', id: 'tes-comptes', texte: 'Tes propres comptes' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Change la taille', texte: `Lance le même \`ra\` sur \`PILE="10 20 30"\` puis sur \`PILE="$(seq 500)"\`. Prédis d'abord le nombre d'opérations affiché, puis le nombre de cases que \`rot\` réécrit dans chaque cas (relis sa boucle). Lequel des deux comptes verrait ton correcteur${N}?` },
        { titre: 'Relis ton code', texte: `Si tu as déjà écrit tes opérations, mets chacune face à sa ligne du tableau «${N}Ce qui compte vraiment${N}». Lesquelles font une boucle sur toute la pile${N}? Est-ce celles que la structure que tu as choisie annonçait${N}?` },
        { titre: 'Même suite, même sortie', texte: `Un ami a choisi une autre structure que toi. Donnez la même pile et la même suite de lignes écrite à la main à vos deux programmes de test (ou au simulateur, et à ton code)${N}: l'état final doit être identique. S'il ne l'est pas, ce n'est pas la structure, c'est une opération mal écrite.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Tu passes ton push_swap d'un tableau à une liste chaînée, sans toucher à la méthode. Que devient la sortie${N}?`,
      options: [
        `Elle change${N}: les rotations coûtent moins cher dans une liste`,
        `Elle ne change pas${N}: mêmes lignes, même nombre`,
        `Elle raccourcit seulement pour 500 nombres`,
      ],
      bonne: 1,
      explication: `La structure change le temps de calcul et la mémoire, jamais les lignes affichées. Le simulateur et l'anneau le montrent${N}: même pile après \`ra\`, travail différent.`,
      revoir: 'meme-sortie',
    },
    {
      question: `\`ra\` sur un tableau ordinaire de n éléments, sommet en fin${N}: quel coût${N}?`,
      options: [`O(1)`, `O(n)`, `O(n²)`],
      bonne: 1,
      explication: `Le sommet va en case 0, et toutes les autres cases glissent d'un cran${N}: n écritures, comme la boucle de \`rot\` dans \`sim.awk\`.`,
      revoir: 'tableau',
    },
    {
      question: `\`rra\` sur une liste simplement chaînée, avec un pointeur de tête et un pointeur de queue${N}: quel coût${N}?`,
      options: [
        `O(1)${N}: la queue est connue`,
        `O(n)${N}: il faut trouver l'avant-dernier`,
        `O(1) si la liste a moins de 100 maillons`,
      ],
      bonne: 1,
      explication: `Détacher le dernier maillon oblige à mettre \`NULL\` dans le suivant de l'avant-dernier, et seul un parcours depuis la tête le trouve. Le pointeur de queue sauve \`ra\`, pas \`rra\`.`,
      revoir: 'listes',
    },
    {
      question: `Liste doublement chaînée circulaire de 4 maillons. Combien de flèches \`next\` ou \`prev\` change \`ra\`${N}?`,
      options: [`Aucune${N}: seule la tête avance`, `Deux`, `Quatre`],
      bonne: 0,
      explication: `L'anneau est déjà fermé${N}: le premier maillon devient le dernier dès que la tête passe au suivant. Rien d'autre ne bouge.`,
      revoir: 'listes',
    },
    {
      question: `En tableaux ou en anneaux, quelle capacité prévoir pour \`b\`, avec n nombres en argument${N}?`,
      options: [
        `n / 2, la moitié de la pile`,
        `n${N}: au pire, tous les éléments passent dans \`b\``,
        `Autant que d'opérations affichées`,
      ],
      bonne: 1,
      explication: `Aucune opération ne crée d'élément${N}: \`a\` et \`b\` en contiennent n à elles deux, et rien n'interdit de tous les passer dans \`b\`.`,
      revoir: 'anneau',
    },
    {
      question: `Dans un anneau de capacité 5, le sommet est en case 0. Que vaut \`(0 - 1) % 5\` en C${N}?`,
      options: [`4`, `−1`, `0`],
      bonne: 1,
      explication: `Le reste garde le signe du dividende${N}: −1, hors du tableau. Pour reculer, ajoute la capacité avant le modulo${N}: \`(0 - 1 + 5) % 5\` vaut 4.`,
      revoir: 'anneau',
    },
  ],
  defi: `Modification de soutenance${N}: ton correcteur te demande de garder, pour chaque élément, sa valeur d'origine **en plus** de la valeur que ta méthode utilise (un rang, par exemple), et d'afficher les deux à la fin. Dans ta structure, où ajoutes-tu ce champ, et combien de fonctions dois-tu toucher${N}: une pour chaque opération, ou aucune${N}? Si tu as des tableaux, faut-il un second tableau, et qui le fait tourner en même temps que le premier${N}? Variante${N}: on te demande de passer d'un tableau à une liste, ou l'inverse${N}: quelles lignes de ta sortie changent, et pourquoi aucune${N}?`,
  precedent: { slug: 'familles-d-algorithmes', titre: 'Familles d\'idées et compromis' },
  suivant: { slug: 'memoire-et-sorties', titre: 'Mémoire et sorties' },
}
