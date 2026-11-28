// Page « Deux piles, onze opérations » : matiere dans docs/ressources/push_swap-carte.md, concept 2, §1.2 (VI.1, VI.2) et §2.3.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35, mawk) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Sujet v10.1 cite au mot pres. Simulateur importe de sim.ts (une seule copie, sans la ligne « a croissante / b vide »).
// Anti-corrige (carte 5.C) : seules les suites du sujet (12, et 10 avec rr/rrr qu'il suggere) finissent triees ; les autres sont
// des fragments ecrits a la main vers des etats sans lien avec un tri (40 au sommet, pb/pa). Aucune regle de choix, aucun cout calcule.
import type { DocsPage } from '../../../partage/docs.js'
import { SIM, exacte } from './sim.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const VIDE = `cd "$(mktemp -d)" && ${SIM}
printf 'sa\\nrra\\nra\\npa\\nsb\\nrb\\n' | awk -f sim.awk -v PILE="7" -v TRACE=1`

const DOUBLES = `cd "$(mktemp -d)" && ${SIM}
printf 'pb\\npb\\nss\\n' | awk -f sim.awk -v PILE="1 2 3 4" -v TRACE=1
echo ---
printf 'pb\\npb\\nsa\\nsb\\n' | awk -f sim.awk -v PILE="1 2 3 4" -v TRACE=1`

const DIX = `cd "$(mktemp -d)" && ${SIM}
printf 'sa\\npb\\npb\\npb\\nrr\\nrrr\\nsa\\npa\\npa\\npa\\n' | awk -f sim.awk -v PILE="2 1 3 6 5 8" -v TRACE=1`

const QUARANTE = `cd "$(mktemp -d)" && ${SIM}
printf 'ra\\nra\\nra\\n' | awk -f sim.awk -v PILE="10 20 30 40 50" -v TRACE=1
echo ---
printf 'rra\\nrra\\n' | awk -f sim.awk -v PILE="10 20 30 40 50" -v TRACE=1`

const DOUZE = `cd "$(mktemp -d)" && ${SIM}
printf 'sa\\npb\\npb\\npb\\nra\\nrb\\nrra\\nrrb\\nsa\\npa\\npa\\npa\\n' | awk -f sim.awk -v PILE="2 1 3 6 5 8" -v TRACE=1`

const ALLER_RETOUR = `cd "$(mktemp -d)" && ${SIM}
printf 'pb\\npa\\n' | awk -f sim.awk -v PILE="4 9 2 7" -v TRACE=1
echo ---
printf 'pb\\nra\\npa\\n' | awk -f sim.awk -v PILE="4 9 2 7" -v TRACE=1`

const TRACE_VIDE = [
  'init      a: 7  |  b:',
  'sa        a: 7  |  b:',
  'rra       a: 7  |  b:',
  'ra        a: 7  |  b:',
  'pa        a: 7  |  b:',
  'sb        a: 7  |  b:',
  'rb        a: 7  |  b:',
  'final     a: 7  |  b:',
  'operations : 6 ( sa=1 sb=1 pa=1 ra=1 rb=1 rra=1 )',
]

const TRACE_DOUBLES = [
  'init      a: 1 2 3 4  |  b:',
  'pb        a: 2 3 4  |  b: 1',
  'pb        a: 3 4  |  b: 2 1',
  'ss        a: 4 3  |  b: 1 2',
  'final     a: 4 3  |  b: 1 2',
  'operations : 3 ( ss=1 pb=2 )',
  '---',
  'init      a: 1 2 3 4  |  b:',
  'pb        a: 2 3 4  |  b: 1',
  'pb        a: 3 4  |  b: 2 1',
  'sa        a: 4 3  |  b: 2 1',
  'sb        a: 4 3  |  b: 1 2',
  'final     a: 4 3  |  b: 1 2',
  'operations : 4 ( sa=1 sb=1 pb=2 )',
]

const TRACE_DIX = [
  'init      a: 2 1 3 6 5 8  |  b:',
  'sa        a: 1 2 3 6 5 8  |  b:',
  'pb        a: 2 3 6 5 8  |  b: 1',
  'pb        a: 3 6 5 8  |  b: 2 1',
  'pb        a: 6 5 8  |  b: 3 2 1',
  'rr        a: 5 8 6  |  b: 2 1 3',
  'rrr       a: 6 5 8  |  b: 3 2 1',
  'sa        a: 5 6 8  |  b: 3 2 1',
  'pa        a: 3 5 6 8  |  b: 2 1',
  'pa        a: 2 3 5 6 8  |  b: 1',
  'pa        a: 1 2 3 5 6 8  |  b:',
  'final     a: 1 2 3 5 6 8  |  b:',
  'operations : 10 ( sa=2 pa=3 pb=3 rr=1 rrr=1 )',
]

const TRACE_QUARANTE = [
  'init      a: 10 20 30 40 50  |  b:',
  'ra        a: 20 30 40 50 10  |  b:',
  'ra        a: 30 40 50 10 20  |  b:',
  'ra        a: 40 50 10 20 30  |  b:',
  'final     a: 40 50 10 20 30  |  b:',
  'operations : 3 ( ra=3 )',
  '---',
  'init      a: 10 20 30 40 50  |  b:',
  'rra       a: 50 10 20 30 40  |  b:',
  'rra       a: 40 50 10 20 30  |  b:',
  'final     a: 40 50 10 20 30  |  b:',
  'operations : 2 ( rra=2 )',
]

const TRACE_DOUZE = [
  'init      a: 2 1 3 6 5 8  |  b:',
  'sa        a: 1 2 3 6 5 8  |  b:',
  'pb        a: 2 3 6 5 8  |  b: 1',
  'pb        a: 3 6 5 8  |  b: 2 1',
  'pb        a: 6 5 8  |  b: 3 2 1',
  'ra        a: 5 8 6  |  b: 3 2 1',
  'rb        a: 5 8 6  |  b: 2 1 3',
  'rra       a: 6 5 8  |  b: 2 1 3',
  'rrb       a: 6 5 8  |  b: 3 2 1',
  'sa        a: 5 6 8  |  b: 3 2 1',
  'pa        a: 3 5 6 8  |  b: 2 1',
  'pa        a: 2 3 5 6 8  |  b: 1',
  'pa        a: 1 2 3 5 6 8  |  b:',
  'final     a: 1 2 3 5 6 8  |  b:',
  'operations : 12 ( sa=2 pa=3 pb=3 ra=1 rb=1 rra=1 rrb=1 )',
]

const TRACE_ALLER_RETOUR = [
  'init      a: 4 9 2 7  |  b:',
  'pb        a: 9 2 7  |  b: 4',
  'pa        a: 4 9 2 7  |  b:',
  'final     a: 4 9 2 7  |  b:',
  'operations : 2 ( pa=1 pb=1 )',
  '---',
  'init      a: 4 9 2 7  |  b:',
  'pb        a: 9 2 7  |  b: 4',
  'ra        a: 2 7 9  |  b: 4',
  'pa        a: 4 2 7 9  |  b:',
  'final     a: 4 2 7 9  |  b:',
  'operations : 3 ( pa=1 pb=1 ra=1 )',
]

export const pilesEtOperations: DocsPage = {
  projet: 'push_swap',
  slug: 'piles-et-operations',
  titre: 'Deux piles, onze opérations',
  intro: `Après cette page, tu connaîtras les onze opérations au mot près, tu sauras lesquelles ne font rien et pourquoi elles comptent quand même, ce que gagne une opération double, et tu prédiras l'état des piles après une suite courte, avant de la passer au simulateur.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  mans: [],
  comprendre: [
    { type: 'titre', id: 'deux-piles', texte: 'Deux piles, un sommet chacune' },
    {
      type: 'texte',
      texte: `«${N}You have 2 stacks named a and b.${N}» Au départ, \`a\` contient tes nombres et \`b\` est vide. Une pile, au sens strict, n'expose que son **sommet**${N}: on pose dessus, on retire dessus, et le reste est hors d'atteinte. push_swap ajoute deux choses à ce modèle${N}: échanger les deux éléments du sommet, et **tourner** la pile, ce qui donne aussi accès à son **fond**. Avec une seule pile et sans rotation, certains ordres ne peuvent pas être triés du tout (Knuth l'a montré, voir [Stack-sortable permutation](https://en.wikipedia.org/wiki/Stack-sortable_permutation))${N}: c'est pour cela que le sujet te donne deux piles et des rotations.`,
    },
    {
      type: 'texte',
      texte: `Où est le sommet${N}? Pour \`a\`, le sujet répond${N}: «${N}The first argument should be at the top of the stack (be careful about the order).${N}» \`./push_swap 3 2 1\` met \`3\` au sommet. Ses schémas dessinent le sommet **en haut** de chaque colonne, alors que son texte dit «${N}we'll consider that both stacks grow from the right${N}»${N}: ne t'y perds pas. Ici, comme dans la [Vue d'ensemble](/comprendre/push_swap/vue-ensemble), le simulateur écrit chaque pile sur une ligne, **sommet à gauche**${N}: \`a: 3 2 1\` veut dire \`3\` au sommet, \`1\` au fond.`,
    },

    { type: 'titre', id: 'operations', texte: 'Les onze opérations, au mot près' },
    {
      type: 'texte',
      texte: `Le sujet (VI.1) les définit en une phrase chacune. Elles se rangent en quatre groupes${N}: échanger, passer, tourner, tourner à l'envers. La lettre finale dit quelle pile est touchée${N}: \`a\`, \`b\`, ou les deux (\`ss\`, \`rr\`, \`rrr\`).`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: `Échanger${N}: sa, sb, ss`, texte: `\`sa\`${N}: «${N}(swap a): Swap the first 2 elements at the top of stack a. Do nothing if there is only one element or none.${N}» \`sb\`${N}: «${N}(swap b): Swap the first 2 elements at the top of stack b. Do nothing if there is only one element or none.${N}» \`ss\`${N}: «${N}sa and sb at the same time.${N}»` },
        { titre: `Passer${N}: pa, pb`, texte: `\`pa\`${N}: «${N}(push a): Take the first element at the top of b and put it at the top of a. Do nothing if b is empty.${N}» \`pb\`${N}: «${N}(push b): Take the first element at the top of a and put it at the top of b. Do nothing if a is empty.${N}» La lettre nomme la pile qui **reçoit**${N}: \`pa\` remplit \`a\` en vidant \`b\`.` },
        { titre: `Tourner${N}: ra, rb, rr`, texte: `\`ra\`${N}: «${N}(rotate a): Shift up all elements of stack a by 1. The first element becomes the last one.${N}» \`rb\`${N}: «${N}(rotate b): Shift up all elements of stack b by 1. The first element becomes the last one.${N}» \`rr\`${N}: «${N}ra and rb at the same time.${N}» Le sommet part au fond, tous les autres montent d'un cran.` },
        { titre: `Tourner à l'envers${N}: rra, rrb, rrr`, texte: `\`rra\`${N}: «${N}(reverse rotate a): Shift down all elements of stack a by 1. The last element becomes the first one.${N}» \`rrb\`${N}: «${N}(reverse rotate b): Shift down all elements of stack b by 1. The last element becomes the first one.${N}» \`rrr\`${N}: «${N}rra and rrb at the same time.${N}» Le fond remonte au sommet${N}: c'est la seule façon d'atteindre le dernier élément en une ligne.` },
      ],
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Onze noms, pas un de plus. Ton programme les affiche exactement ainsi, une par ligne${N}: \`RA\`, \`ra \` (avec une espace) ou \`r a\` ne sont pas des opérations. Le simulateur de cette page s'arrête sur une ligne qu'il ne connaît pas${N}; pour le checker, la [page bonus](/comprendre/push_swap/bonus-checker) dit quoi faire.`,
    },

    { type: 'titre', id: 'rien-mais-compte', texte: 'Ce qui ne fait rien, mais compte' },
    {
      type: 'texte',
      texte: `Relis les définitions${N}: «${N}Do nothing if there is only one element or none${N}» pour les échanges, «${N}Do nothing if b is empty${N}» pour \`pa\`, «${N}Do nothing if a is empty${N}» pour \`pb\`. Ces opérations ne sont pas des erreurs${N}: elles sont valides, elles ne changent rien. Pour les rotations, le sujet ne l'écrit pas, mais sur une pile d'un seul élément, «${N}the first element becomes the last one${N}» ne déplace rien${N}: le premier est déjà le dernier.`,
    },
    {
      type: 'texte',
      texte: `Le simulateur est celui de la Vue d'ensemble${N}: il **applique** une suite qu'on lui donne, une opération par ligne, et il compte. Il ne choisit rien, ne trie rien et ne dit pas si \`a\` est triée. Ici, la pile \`a\` n'a qu'un élément, \`b\` est vide, et on lui envoie six opérations.`,
    },
    {
      type: 'prediction',
      id: 'six-lignes-pour-rien',
      terminal: 'bash',
      commande: VIDE,
      placeholder: `L'état final des deux piles, et le nombre d'opérations compté`,
      sortie: TRACE_VIDE.join('\n'),
      surligner: ['final     a: 7  |  b:', 'operations : 6'],
      explication: `Rien ne bouge, et le compte vaut **6**. Ton programme qui afficherait ces six lignes en aurait affiché six${N}: \`wc -l\` les compte, le benchmark aussi. Une opération sans effet est une ligne perdue, jamais une ligne gratuite. Le cas arrive plus souvent qu'on ne croit${N}: un \`pa\` de trop quand \`b\` est déjà vide, un \`sb\` alors que \`b\` n'a qu'un élément.`,
      verif: { commande: VIDE, attendu: exacte(TRACE_VIDE) },
    },

    { type: 'titre', id: 'doubles', texte: `Opérations doubles${N}: deux mouvements, une ligne` },
    {
      type: 'texte',
      texte: `\`ss\`, \`rr\` et \`rrr\` font «${N}at the same time${N}» ce que feraient deux opérations simples, une sur chaque pile. L'état obtenu est le même${N}; le compte, non. Sur la pile \`1 2 3 4\`, on passe deux nombres dans \`b\`, puis on échange les sommets des deux piles, d'abord avec \`ss\`, puis avec \`sa\` et \`sb\`.`,
    },
    {
      type: 'prediction',
      id: 'ss-contre-sa-sb',
      terminal: 'bash',
      commande: DOUBLES,
      placeholder: `Les deux états finaux sont-ils égaux${N}? Combien d'opérations pour chacun${N}?`,
      sortie: TRACE_DOUBLES.join('\n'),
      surligner: ['operations : 3', 'operations : 4'],
      explication: `Même état, \`a: 4 3\` et \`b: 1 2\`, en 3 lignes contre 4. Note au passage l'effet de deux \`pb\`${N}: \`1\` est passé le premier, il se retrouve **sous** \`2\` dans \`b\`. Passer des éléments d'une pile à l'autre renverse leur ordre.`,
      verif: { commande: DOUBLES, attendu: exacte(TRACE_DOUBLES) },
    },
    {
      type: 'texte',
      texte: `Le sujet le signale dans son propre exemple (VI.2)${N}: au milieu de ses 12 opérations, \`ra\` puis \`rb\` est «${N}equiv. to rr${N}», \`rra\` puis \`rrb\` «${N}equiv. to rrr${N}». Il compte pourtant 12 lignes. Voici le même exemple, ces deux paires remplacées par \`rr\` et \`rrr\`.`,
    },
    {
      type: 'prediction',
      id: 'exemple-en-dix',
      terminal: 'bash',
      commande: DIX,
      placeholder: `L'état après \`rr\`, l'état final, et le nombre d'opérations`,
      sortie: TRACE_DIX.join('\n'),
      surligner: ['rr        a: 5 8 6  |  b: 2 1 3', 'operations : 10'],
      explication: `Après \`rr\`, les deux piles ont tourné d'un coup${N}: \`a: 5 8 6\`, \`b: 2 1 3\`, l'état que l'exemple du sujet atteint après \`ra\` **et** \`rb\`. L'état final est celui du sujet, en **10** lignes au lieu de 12. Une opération double n'est possible que si les deux piles doivent bouger dans le **même** sens au même moment${N}: \`ra\` suivi de \`rrb\` ne se fusionne pas.`,
      verif: { commande: DIX, attendu: exacte(TRACE_DIX) },
    },

    { type: 'titre', id: 'rotations', texte: 'Tourner dans un sens ou dans l\'autre' },
    {
      type: 'texte',
      texte: `\`ra\` et \`rra\` se défont l'un l'autre${N}: \`ra\` puis \`rra\` rend la pile de départ, en deux lignes. Et une pile de n éléments tournée n fois revient à son état${N}: chaque élément a fait le tour. Mais pour amener un élément donné au sommet, les deux sens ne coûtent pas la même chose. Sur \`10 20 30 40 50\`, on veut \`40\` au sommet, rien d'autre${N}: d'abord par \`ra\`, puis par \`rra\`.`,
    },
    {
      type: 'prediction',
      id: 'quarante-au-sommet',
      terminal: 'bash',
      commande: QUARANTE,
      placeholder: `L'état final de chaque suite, et le nombre d'opérations de chacune`,
      sortie: TRACE_QUARANTE.join('\n'),
      surligner: ['operations : 3', 'operations : 2'],
      explication: `Même état, \`a: 40 50 10 20 30\`${N}: l'ordre circulaire ne change jamais, seul le point de départ bouge. Mais 3 lignes contre 2. \`40\` est en 4e position sur 5${N}: trois éléments au-dessus de lui, donc trois \`ra\`${N}; lui et \`50\` en dessous, donc deux \`rra\`. Le sens change le compte, pas l'état${N}: c'est une question classique de soutenance.`,
      verif: { commande: QUARANTE, attendu: exacte(TRACE_QUARANTE) },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Ces suites amènent des piles dans des états choisis à la main, sans lien avec un tri${N}: \`40\` au sommet, deux sommets échangés. **Quelle** opération jouer pour trier, c'est tout ton projet, et aucune page ne te le dira. Les pages [Petites piles](/comprendre/push_swap/petits-cas) et [Familles d'idées](/comprendre/push_swap/familles-d-algorithmes) t'aident à raisonner, sans recette.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'a-la-main', texte: 'Rejouer l\'exemple du sujet à la main' },
    {
      type: 'texte',
      texte: `L'exemple VI.2 du sujet, \`2 1 3 6 5 8\` en 12 opérations, se rejoue d'abord sur papier. C'est l'exercice que ton correcteur peut te demander${N}: dérouler une suite à voix haute, ligne par ligne.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Écris les deux piles', texte: `Deux lignes, sommet à gauche${N}: \`a: 2 1 3 6 5 8\`, \`b:\` vide. Ne dessine pas de colonnes${N}: tu confondrais le haut et la gauche.` },
        { titre: 'Applique les 12 lignes', texte: `\`sa\`, \`pb\`, \`pb\`, \`pb\`, \`ra\`, \`rb\`, \`rra\`, \`rrb\`, \`sa\`, \`pa\`, \`pa\`, \`pa\`. Après chacune, réécris les deux piles. Ne saute aucune ligne, même celles qui semblent ne servir à rien.` },
        {
          titre: 'Compare avec le simulateur',
          texte: `Lance la trace et compare-la à ta feuille, ligne par ligne. La première différence te dit quelle définition tu as mal lue.`,
          prediction: {
            id: 'exemple-a-la-main',
            terminal: 'bash',
            commande: DOUZE,
            placeholder: `Les deux piles après \`rrb\`, et le nombre d'opérations`,
            sortie: TRACE_DOUZE.join('\n'),
            surligner: ['pb        a: 6 5 8  |  b: 3 2 1', 'rrb       a: 6 5 8  |  b: 3 2 1', 'operations : 12'],
            explication: `Après \`rrb\`, les piles valent exactement ce qu'elles valaient après le troisième \`pb\`${N}: \`a: 6 5 8\`, \`b: 3 2 1\`. \`ra rb rra rrb\` a coûté quatre lignes pour revenir au même endroit, deux rotations et leurs inverses. C'est pour cela que la sortie à 8 lignes du sujet, rejouée dans la [Vue d'ensemble](/comprendre/push_swap/vue-ensemble), atteint le même état final. Les erreurs les plus fréquentes sur papier${N}: \`pb\` qui empile \`b\` à l'envers, et \`ra\` confondu avec \`rra\`.`,
            verif: { commande: DOUZE, attendu: exacte(TRACE_DOUZE) },
          },
        },
      ],
    },

    { type: 'titre', id: 'predire', texte: 'Prédire un état' },
    {
      type: 'texte',
      texte: `\`pb\` puis \`pa\` ramène le sommet là où il était. Et si \`a\` tourne entre les deux${N}? Deux suites sur la même pile${N}: \`pb pa\`, puis \`pb ra pa\`.`,
    },
    {
      type: 'prediction',
      id: 'aller-retour',
      terminal: 'bash',
      commande: ALLER_RETOUR,
      placeholder: `L'état final de chaque suite`,
      sortie: TRACE_ALLER_RETOUR.join('\n'),
      surligner: ['final     a: 4 9 2 7  |  b:', 'final     a: 4 2 7 9  |  b:'],
      explication: `\`pb pa\` rend la pile de départ en deux lignes pour rien. \`pb ra pa\` ne la rend pas${N}: pendant que \`4\` attendait dans \`b\`, \`9\` est parti au fond de \`a\`, et \`4\` revient au-dessus de \`2\`. Un aller-retour vers \`b\` n'est inutile que si rien n'a changé entre-temps.`,
      verif: { commande: ALLER_RETOUR, attendu: exacte(TRACE_ALLER_RETOUR) },
    },

    { type: 'titre', id: 'a-toi', texte: 'Tes propres suites' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Une suite à toi', texte: `Recopie la création de \`sim.awk\` (le début de n'importe quelle commande de cette page) dans un dossier de travail. Puis remplace les opérations et la pile${N}: le premier nombre de \`PILE\` est le sommet de \`a\`. Prédis l'état avant chaque lancement${N}; si le simulateur te surprend, relis la définition concernée.`, commande: { terminal: 'bash', commande: `printf 'pb\\nrra\\nsa\\n' | awk -f sim.awk -v PILE="5 1 4 2 3" -v TRACE=1` } },
        { titre: 'Amène un élément au sommet', texte: `Sur une pile de six, \`8 3 6 1 9 4\`, amène \`6\` au sommet de \`a\`. Prédis d'abord le nombre de \`ra\` et le nombre de \`rra\` nécessaires, puis vérifie les deux${N}: même état final${N}?` },
        { titre: 'Fusionne une paire', texte: `Écris une suite qui contient \`ra\` puis \`rb\` (pense à remplir \`b\` d'abord). Remplace la paire par \`rr\` et vérifie que l'état final n'a pas changé. Essaie ensuite \`ra\` puis \`rrb\`${N}: pourquoi ne peux-tu rien fusionner${N}?` },
      ],
    },
  ],
  verifie: [
    {
      question: `\`b\` est vide et ton programme affiche \`pa\`. Que se passe-t-il${N}?`,
      options: [
        `C'est une erreur${N}: le checker répond \`Error\``,
        `Rien ne bouge, mais la ligne compte dans le total`,
        `Rien ne bouge, et la ligne n'est pas comptée`,
      ],
      bonne: 1,
      explication: `«${N}Do nothing if b is empty.${N}» \`pa\` reste une opération valide${N}: elle ne fait rien, et \`wc -l\` la compte comme les autres.`,
      revoir: 'rien-mais-compte',
    },
    {
      question: `\`a: 1 2 3\`, \`1\` au sommet. Que vaut \`a\` après \`ra\`${N}?`,
      options: [
        `\`2 3 1\``,
        `\`3 1 2\``,
        `\`2 1 3\``,
      ],
      bonne: 0,
      explication: `«${N}The first element becomes the last one.${N}» \`1\` part au fond, \`2\` et \`3\` montent. \`3 1 2\` est le résultat de \`rra\`, \`2 1 3\` celui de \`sa\`.`,
      revoir: 'operations',
    },
    {
      question: `\`a: 1 2 3\`, \`1\` au sommet. Que vaut \`a\` après \`rra\`${N}?`,
      options: [
        `\`2 3 1\``,
        `\`1 3 2\``,
        `\`3 1 2\``,
      ],
      bonne: 2,
      explication: `«${N}The last element becomes the first one.${N}» \`3\`, au fond, remonte au sommet${N}; les autres descendent d'un cran.`,
      revoir: 'operations',
    },
    {
      question: `\`ra\` suivi de \`rb\`, ou \`rr\` seul${N}: qu'est-ce qui change${N}?`,
      options: [
        `L'état final${N}: \`rr\` ne tourne que la pile la plus longue`,
        `Rien${N}: même état, même nombre de lignes`,
        `Le nombre de lignes${N}: même état, 2 lignes contre 1`,
      ],
      bonne: 2,
      explication: `\`rr\`${N}: «${N}ra and rb at the same time.${N}» L'état est le même, mais \`rr\` ne compte qu'une ligne. C'est ce qui fait passer l'exemple du sujet de 12 à 10 lignes.`,
      revoir: 'doubles',
    },
    {
      question: `Tu lances \`./push_swap 3 2 1\`. Quel nombre est au sommet de \`a\`${N}?`,
      options: [
        `\`3\`, le premier argument`,
        `\`1\`, le dernier argument`,
        `Le plus petit, le programme commence par trier`,
      ],
      bonne: 0,
      explication: `«${N}The first argument should be at the top of the stack (be careful about the order).${N}» \`3\` est au sommet, \`1\` au fond.`,
      revoir: 'deux-piles',
    },
  ],
  defi: `Modification de soutenance${N}: ton correcteur remarque que ton programme affiche parfois \`ra\` juste avant \`rb\`, et te demande d'afficher \`rr\` à la place, sans changer l'état final ni casser le checker. Où le fais-tu${N}: au moment de choisir l'opération, ou au moment de l'afficher${N}? Que fais-tu de \`rb\` puis \`ra\`, et de \`ra\`, \`ra\`, \`rb\`, \`rb\`${N}? Pour le bonus, autre variante${N}: ajoute à ton \`checker\` une opération imaginaire \`sab\` qui échange les sommets de \`a\` et \`b\`. Combien de lignes de ton code touches-tu, sans IA, en quelques minutes${N}?`,
  precedent: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  suivant: { slug: 'arguments-et-erreurs', titre: 'Lire les arguments' },
}
