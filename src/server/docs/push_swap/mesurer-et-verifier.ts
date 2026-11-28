// Page « Mesurer et vérifier » : matiere dans docs/ressources/push_swap-carte.md, concept 4, §2.1 (fiche), §2.2 (testers), §5.C et annexe A.
// Les sorties sont celles de l'image amd64 du banc (coreutils de jammy, mawk) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Sujet v10.1 et feuille de correction cites au mot pres ; citations de wc(1) et shuf(1) (coreutils, Ubuntu 22.04).
// Anti-corrige (carte 5.C) : les mesures portent sur shuf, seq, wc, sort ou sur des suites ecrites a la main ; aucun programme qui trie.
// La seule suite rejouee au simulateur est celle de la fiche (False tests) ; sim.awk ne dit pas si `a` est triee. checker_linux n'est pas
// execute au banc (verif: null). Les comptes de la serie sont inventes et dits tels ; aucun nombre d'operations d'une methode.
import type { DocsPage } from '../../../partage/docs.js'
import { SIM, echappe, exacte, exacteMotif } from './sim.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const WC = `cd "$(mktemp -d)" && ${SIM}
printf 'sa\\npb\\n' | wc -l
printf 'sa\\npb' | wc -l
printf 'sa\\npb' | awk -f sim.awk -v PILE="3 1 2"`

const FAUX = `cd "$(mktemp -d)" && ${SIM}
printf 'sa\\npb\\nrrr\\n' | awk -f sim.awk -v PILE="0 9 1 8 2 7 3 6 4 5" -v TRACE=1`

const CHECKER = `ARG="0 9 1 8 2 7 3 6 4 5"; printf 'sa\\npb\\nrrr\\n' | ./checker_linux $ARG`

const DEUX = `A=$(shuf -i 1-1000 -n 5 | tr '\\n' ' ')
B=$(shuf -i 1-1000 -n 5 | tr '\\n' ' ')
echo "A = $A"
echo "B = $B"
[ "$A" = "$B" ] && echo "même pile" || echo "deux piles différentes"`

const GEN = `cd "$(mktemp -d)"
shuf -i 0-9999 -n 500 > args.txt
wc -l < args.txt
sort -n args.txt | uniq -d | wc -l
ARG=$(tr '\\n' ' ' < args.txt)
set -- $ARG
echo "$# arguments"
printf 'ligne : %s caractères\\n' "$(printf '%s' "$ARG" | wc -c)"
getconf ARG_MAX`

const ETENDUE = `cd "$(mktemp -d)"
shuf -i -50-49 -n 5 2>&1; echo "code $?"
seq -50 49 | shuf > neg.txt
wc -l < neg.txt
sort -n neg.txt | sed -n '1p;$p'
for n in 0 4294967295 $(shuf -i 0-4294967295 -n 3); do printf '%d ' $((n - 2147483648)); done; echo`

const SERIE = `printf '%s\\n' 688 702 671 695 699 | awk '{ s += $1; if ($1 > m) m = $1 } END { printf "moyenne %.1f, pire %d, sur %d tirages\\n", s / NR, m, NR }'`

const DOUBLONS = `shuf -r -i 1-9 -n 10 | sort -n | uniq -d | wc -l
shuf -i 1-9 -n 9 | sort -n | uniq -d | wc -l`

const SORTIE_WC = ['2', '1', 'final     a: 3 2  |  b: 1', 'operations : 2 ( sa=1 pb=1 )']

const TRACE_FAUX = [
  'init      a: 0 9 1 8 2 7 3 6 4 5  |  b:',
  'sa        a: 9 0 1 8 2 7 3 6 4 5  |  b:',
  'pb        a: 0 1 8 2 7 3 6 4 5  |  b: 9',
  'rrr       a: 5 0 1 8 2 7 3 6 4  |  b: 9',
  'final     a: 5 0 1 8 2 7 3 6 4  |  b: 9',
  'operations : 3 ( sa=1 pb=1 rrr=1 )',
]

const SORTIE_DEUX = ['A = 785 272 687 797 155 ', 'B = 24 512 715 251 122 ', 'deux piles différentes']
const MOTIF_DEUX = exacteMotif(['A = [0-9 ]+', 'B = [0-9 ]+', 'deux piles différentes'])

const SORTIE_GEN = ['500', '0', '500 arguments', 'ligne : 2442 caractères', '2097152']
const MOTIF_GEN = exacteMotif(['500', '0', '500 arguments', 'ligne : \\d+ caractères', '\\d+'])

const SORTIE_ETENDUE = [
  "shuf: invalid input range: ''",
  'code 1',
  '100',
  '-50',
  '49',
  '-2147483648 2147483647 -843821373 -1383454008 1545547216 ',
]
const MOTIF_ETENDUE = exacteMotif([...SORTIE_ETENDUE.slice(0, 5).map(echappe), '-2147483648 2147483647 -?\\d+ -?\\d+ -?\\d+'])

const SORTIE_SERIE = ['moyenne 691.0, pire 702, sur 5 tirages']

export const mesurerEtVerifier: DocsPage = {
  projet: 'push_swap',
  slug: 'mesurer-et-verifier',
  titre: 'Mesurer et vérifier',
  intro: `Après cette page, tu sauras ce que compte vraiment \`wc -l\`, ce que le checker juge et ce que le simulateur ne juge pas, pourquoi les deux côtés du pipe doivent lire la même pile, comment générer des entrées sans doublon (négatives comprises), et pourquoi le pire tirage d'une série compte plus que la moyenne.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  mans: ['man 1 wc', 'man 1 shuf', 'man 1 seq'],
  comprendre: [
    {
      type: 'encadre',
      ton: 'note',
      texte: `Ta note dépend de deux mesures faites sur **ta** sortie${N}: combien de lignes, et est-ce que ça trie. Cette page te donne les outils pour les faire toi-même, avant la soutenance. Elle ne mesure aucune méthode de tri${N}: les expériences appellent \`wc\`, \`shuf\`, \`seq\`, ou rejouent au simulateur une suite écrite à la main.`,
    },

    { type: 'titre', id: 'compter', texte: 'Ce que compte wc -l' },
    {
      type: 'texte',
      texte: `Le sujet mesure ton programme avec \`./push_swap $ARG | wc -l\`. Le man de \`wc\` dit exactement ce que fait \`-l\`${N}: «${N}print the newline counts${N}». \`wc\` ne compte pas des opérations, ni des lignes au sens où tu l'entends${N}: il compte des caractères \`\\n\`. Le sujet, lui, exige «${N}Instructions must be separated by a '\\n' and nothing else.${N}» et, pour le checker du bonus, «${N}each instruction followed by '\\n'${N}». Ci-dessous, deux opérations écrites avec puis sans \`\\n\` final, comptées par \`wc -l\`, puis la seconde passée au simulateur de la [Vue d'ensemble](/comprendre/push_swap/vue-ensemble), qui lit une opération par ligne.`,
    },
    {
      type: 'prediction',
      id: 'le-dernier-n',
      terminal: 'bash',
      commande: WC,
      placeholder: `Ce qu'affichent les deux \`wc -l\`, et combien d'opérations compte le simulateur`,
      sortie: SORTIE_WC.join('\n'),
      surligner: ['operations : 2'],
      explication: `Deux opérations, et pourtant \`wc -l\` dit **1** pour la seconde${N}: le \`pb\` final n'a pas de \`\\n\`, il n'est pas compté. Le simulateur, écrit en awk, lit une dernière ligne même sans \`\\n\` et en compte 2. Deux outils, deux réponses pour la même sortie. Lequel croira ton correcteur${N}? \`wc -l\` te donnerait un compte trop bas, donc flatteur, et le comportement du \`checker_linux\` officiel sur une dernière ligne sans \`\\n\` n'est pas documenté. La seule sortie sur laquelle tout le monde est d'accord${N}: un \`\\n\` après **chaque** opération, la dernière comprise. L'exemple du sujet (\`| wc -l\` → \`6\`) le suppose.`,
      verif: { commande: WC, attendu: exacte(SORTIE_WC) },
    },
    {
      type: 'texte',
      texte: `L'inverse aussi${N}: tout ce qui passe sur ta sortie standard est compté. Un \`printf\` de débogage oublié, une ligne vide, \`Error\` écrit au mauvais endroit, et le compte monte (puis le checker refuse). \`Error\` va sur la sortie d'erreur, qui n'entre pas dans le pipe${N}: la [Vue d'ensemble](/comprendre/push_swap/vue-ensemble) et [Lire les arguments](/comprendre/push_swap/arguments-et-erreurs) l'ont montré, on ne le refait pas ici.`,
    },

    { type: 'titre', id: 'verifier', texte: 'Combien, et est-ce que ça trie' },
    {
      type: 'texte',
      texte: `\`wc -l\` répond à «${N}combien${N}». Il ne sait pas si ta suite trie${N}: 3 lignes fausses font un très bon score. Pour «${N}est-ce que ça trie${N}», le sujet fournit un binaire${N}: «${N}During the evaluation process, a binary will be provided in order to properly check your program.${N}» Il lit la même pile en arguments, tes opérations sur son entrée standard, et répond \`OK\` ou \`KO\`. «${N}If the program checker_OS displays "KO", it means that your push_swap came up with a list of instructions that doesn't sort the numbers.${N}» Rappel du sujet${N}: «${N}If your program either displays a longer list or if the numbers aren't sorted properly, your grade will be 0.${N}» Il te faut donc les **deux** mesures, sur la **même** entrée.`,
    },
    {
      type: 'texte',
      texte: `La feuille de correction donne un «${N}False test${N}» pour le checker du bonus${N}: la pile \`0 9 1 8 2 7 3 6 4 5\` et les opérations \`sa\`, \`pb\`, \`rrr\`. Rejoue-la au simulateur. Il applique, il affiche les piles, il compte${N}; il ne dit **pas** si \`a\` est triée.`,
    },
    {
      type: 'prediction',
      id: 'le-simulateur-ne-juge-pas',
      terminal: 'bash',
      commande: FAUX,
      placeholder: `L'état des deux piles à la fin. \`a\` est-elle triée, \`b\` est-elle vide${N}?`,
      sortie: TRACE_FAUX.join('\n'),
      surligner: ['final     a: 5 0 1 8 2 7 3 6 4  |  b: 9'],
      explication: `\`a\` commence par \`5 0\`${N}: pas croissante. Et \`b\` contient \`9\`, alors que le checker exige «${N}the stack a is actually sorted and the stack b is empty${N}». Deux raisons de dire \`KO\`, mais c'est **toi** qui les as lues${N}: le simulateur affiche \`operations : 3\` et s'arrête. C'est voulu. Le simulateur sert à voir ce que fait une suite, pas à la juger${N}; juger, c'est le travail du checker (et du tien, si tu fais le [bonus](/comprendre/push_swap/bonus-checker)).`,
      verif: { commande: FAUX, attendu: exacte(TRACE_FAUX) },
    },
    {
      type: 'prediction',
      id: 'le-checker-juge',
      terminal: 'bash',
      commande: CHECKER,
      placeholder: `La réponse du checker de l'intra`,
      sortie: 'KO',
      surligner: ['KO'],
      explication: `La feuille de correction attend \`KO\` ici. La fiche donne aussi un «${N}Right test${N}», une suite de 8 opérations sur \`0 9 1 8 2\`, qui doit donner \`OK\`${N}; ton correcteur la tapera. Pour tes propres tests, le binaire se télécharge dans les ressources du projet sur l'intra («${N}The checker_OS program is available in the resources of the project in the intranet.${N}»)${N}; après un téléchargement, il faut souvent le rendre exécutable avec \`chmod +x checker_linux\`.`,
      verif: null,
      noteVerif: `Le checker_linux officiel n'est pas exécuté au banc${N}: le lien de l'intra rend 403 hors session, et les copies embarquées par les testers (empreintes différentes entre elles) n'ont pas une provenance établie. La sortie attendue, KO, est celle de la feuille de correction (False tests).`,
    },

    { type: 'titre', id: 'meme-pile', texte: 'Les deux côtés du pipe lisent la même pile' },
    {
      type: 'texte',
      texte: `Le sujet écrit \`ARG="4 67 3 87 23"; ./push_swap $ARG | ./checker_OS $ARG\`${N}: la pile est rangée **une fois** dans \`ARG\`, puis donnée aux deux programmes. Pour 100 nombres, la tentation est d'écrire \`$(shuf ...)\` directement des deux côtés. Chaque \`$(...)\` lance alors son propre tirage. Ici, deux tirages de cinq nombres, comparés.`,
    },
    {
      type: 'prediction',
      id: 'deux-tirages',
      terminal: 'bash',
      commande: DEUX,
      placeholder: `Les deux tirages sont-ils identiques${N}?`,
      sortie: SORTIE_DEUX.join('\n'),
      surligner: ['deux piles différentes'],
      explication: `Deux tirages, deux piles (tes nombres seront différents de ceux-ci, c'est le principe). Avec \`./push_swap $(shuf ...) | ./checker_linux $(shuf ...)\`, ton programme trie une pile et le checker en vérifie une autre${N}: \`KO\`, même si ton programme est juste. Tire une fois, range dans \`ARG\`, puis utilise \`$ARG\` partout, sans guillemets (sinon le shell ne découpe pas, voir [Lire les arguments](/comprendre/push_swap/arguments-et-erreurs)). Et garde ce \`ARG\` quand un résultat te surprend${N}: c'est lui qu'il faudra rejouer.`,
      verif: { commande: DEUX, attendu: MOTIF_DEUX },
    },

    { type: 'titre', id: 'generer', texte: 'Générer des entrées' },
    {
      type: 'texte',
      texte: `Le sujet veut des nombres «${N}unique${N}»${N}: une pile avec un doublon donne \`Error\`, pas une mesure. \`shuf\` (coreutils) sait tirer sans doublon. Trois options du man suffisent${N}: \`-i\`, «${N}treat each number LO through HI as an input line${N}»${N}; \`-n\`, «${N}output at most COUNT lines${N}»${N}; \`-r\`, «${N}output lines can be repeated${N}». Sans \`-r\`, chaque nombre de l'intervalle sort au plus une fois. On tire 500 nombres entre 0 et 9999, on compte les doublons, puis on regarde ce que devient la ligne de commande.`,
    },
    {
      type: 'prediction',
      id: 'cinq-cents',
      terminal: 'bash',
      commande: GEN,
      placeholder: `Le nombre de lignes, le nombre de doublons, le nombre d'arguments après le découpage du shell`,
      sortie: SORTIE_GEN.join('\n'),
      surligner: ['500 arguments'],
      explication: `500 nombres, **0** doublon${N}: \`sort -n | uniq -d\` n'affiche que les valeurs présentes plusieurs fois, et il n'y en a pas. Après \`set -- $ARG\`, le shell voit 500 arguments, comme ton programme les verra. La ligne fait environ 2${N}400 caractères (le compte exact dépend du tirage)${N}; \`getconf ARG_MAX\`, la limite du noyau pour les arguments, vaut 2097152 sur le banc (Linux), plus de huit cents fois plus. La valeur dépend du système (elle est plus petite sur macOS), mais reste très au-dessus${N}: aucune limite du shell n'est en jeu pour 500 nombres.`,
      verif: { commande: GEN, attendu: MOTIF_GEN },
    },
    {
      type: 'texte',
      texte: `0 à 9999, ce sont des nombres positifs. Or la pile contient des «${N}negative and/or positive integers${N}», et un programme qui ne marche que sur des positifs, ou que sur des valeurs serrées, ne le saura qu'en soutenance. On essaie un intervalle négatif avec \`shuf -i\`, puis avec \`seq\`, puis toute l'étendue d'un \`int\` grâce à l'arithmétique du shell, avec les deux bornes ajoutées à la main.`,
    },
    {
      type: 'prediction',
      id: 'negatifs-et-bornes',
      terminal: 'bash',
      commande: ETENDUE,
      placeholder: `Ce que fait \`shuf -i -50-49\`, puis la plus petite et la plus grande valeur du fichier`,
      sortie: SORTIE_ETENDUE.join('\n'),
      surligner: ["shuf: invalid input range: ''", '-2147483648 2147483647'],
      explication: `\`shuf -i\` refuse une borne négative (code 1). \`seq -50 49\` écrit les cent nombres dans l'ordre, et \`shuf\` sans \`-i\` les mélange${N}: mêmes valeurs, de -50 à 49, ordre au hasard. La dernière ligne tire dans \`0..4294967295\` et retire 2147483648${N}: on couvre tout l'intervalle d'un \`int\`, de \`INT_MIN\` à \`INT_MAX\`, avec des écarts énormes entre les valeurs. Les deux premiers nombres sont les bornes elles-mêmes, ajoutées exprès${N}: ce sont des entiers **valides**, ton programme doit les trier comme les autres. Rien ne garantit l'absence de doublon dans cette dernière ligne, mais sur cinq nombres parmi quatre milliards, le risque est négligeable${N}; vérifie avec \`uniq -d\` si tu en tires beaucoup.`,
      verif: { commande: ETENDUE, attendu: MOTIF_ETENDUE },
    },
    {
      type: 'texte',
      texte: `Pourquoi insister${N}? Certains testers tirent des intervalles **contigus**${N}: laisarena prend 100 nombres dans -50..49 et 500 dans 0..499. Un programme qui supposerait, sans le dire, que les valeurs sont exactement 0, 1, 2… passerait chez lui et casserait le jour où le correcteur tape d'autres nombres. Teste aussi des valeurs éparses, négatives, et les deux bornes.`,
    },

    { type: 'titre', id: 'series', texte: 'Une série, et son pire tirage' },
    {
      type: 'texte',
      texte: `Une mesure sur **une** pile ne dit presque rien${N}: une autre pile de 100 nombres peut coûter plus. La feuille de correction le sait. Pour 5 nombres, elle demande au correcteur «${N}You should repeat this test couple of times with several permutations before you validate it.${N}», et pour 100 et 500, elle prend des valeurs au hasard à chaque fois. Il te faut donc une **série** de tirages, et deux chiffres${N}: la moyenne, et le pire. Les cinq comptes ci-dessous sont **inventés** pour l'exemple (ce ne sont pas ceux d'une méthode réelle)${N}: imagine qu'ils sortent de cinq tirages de 100 nombres.`,
    },
    {
      type: 'prediction',
      id: 'moyenne-et-pire',
      terminal: 'bash',
      commande: SERIE,
      placeholder: `La moyenne et le pire des cinq comptes. Sous 700${N}?`,
      sortie: SORTIE_SERIE.join('\n'),
      surligner: ['moyenne 691.0', 'pire 702'],
      explication: `La moyenne passe sous 700, le pire non. La feuille note «${N}less than 700: 5${N}», «${N}less than 900: 4${N}»${N}: le jour où le correcteur tire une pile comme la deuxième, ce programme imaginaire prend 4 au lieu de 5. Et le sujet réserve le bonus à «${N}fewer than 700${N}» pour 100 nombres${N}: avec ce tirage-là, il ne serait pas évalué. Le sujet parle bien d'«${N}averages${N}» pour la validation à 80${N}%, mais en soutenance, c'est le tirage du moment qui est compté. Vise un **pire** sous le seuil, sur une série assez longue (une centaine de tirages), pas une moyenne.`,
      verif: { commande: SERIE, attendu: exacte(SORTIE_SERIE) },
    },
    {
      type: 'texte',
      texte: `Une série se fait à la taille de chaque seuil${N}: 100 et 500 nombres, mais aussi 3 et 5, où la feuille a ses propres limites. Pour 3 nombres, il n'y a que six ordres${N}: tu peux tous les taper à la main, sans tirage ([Petites piles](/comprendre/push_swap/petits-cas) y revient). Chaque série vérifie aussi \`OK\` à **chaque** tour${N}: un compte bas sur une suite qui ne trie pas vaut 0.`,
    },

    { type: 'titre', id: 'fiche', texte: 'Ce que la fiche mesure' },
    {
      type: 'texte',
      texte: `La [Vue d'ensemble](/comprendre/push_swap/vue-ensemble) détaille la feuille de correction et ses écarts avec le sujet. Vu du côté des mesures, voici ce que le correcteur regarde, et avec quoi${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Le compte, au checker et à wc -l', texte: `Pile déjà triée${N}: «${N}0 instruction${N}». \`2 1 0\`${N}: \`OK\` et «${N}2 OR 3${N}». \`1 5 2 4 3\` puis d'autres ordres de 5${N}: «${N}isn't more than 12${N}». 100 nombres au hasard${N}: 5 points sous 700, puis 900, 1100, 1300, 1500. 500 nombres${N}: 5 points sous 5500, puis 7000, 8500, 10000, 11500. Le sujet fait foi sur 5500 («${N}no more than${N}», donc 5500 passe), la feuille dit «${N}less than${N}»${N}: vise moins.` },
        { titre: 'Les erreurs, à l\'œil', texte: `\`Error\` pour un paramètre non numérique, un doublon, «${N}greater than MAXINT${N}»${N}; rien sans paramètre. Pas de compte ici, mais une sortie standard vide.` },
        { titre: 'La mémoire, avec top ou valgrind', texte: `«${N}pay attention to the amount of memory used by push_swap (using the command top for example)${N}»${N}; une fuite, et la note finale vaut 0. Voir [Mémoire et sorties](/comprendre/push_swap/memoire-et-sorties).` },
        { titre: 'Pas le temps', texte: `Ni le sujet ni la feuille ne mesurent la durée${N}: seul le nombre d'opérations compte. Mais un tester peut couper un programme trop lent (LeoFu9487 a un verdict «${N}TLE${N}», délai dépassé), et un correcteur qui attend dix secondes pour 500 nombres te posera des questions.` },
      ],
    },

    { type: 'titre', id: 'testers', texte: 'Les testers, après tes propres tests' },
    {
      type: 'texte',
      texte: `Les testers publics font tout cela en une commande. Lance-les **après** tes propres tests, quand tu sais déjà ce que tu attends${N}: sinon, un tester qui affiche une croix ne t'apprend pas pourquoi. Trois outils, chacun avec ses limites${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'gemartin99', texte: `[Push-Swap-Tester](https://github.com/gemartin99/Push-Swap-Tester)${N}: une quarantaine de cas d'erreur, toutes les tailles de 2 à 5, des séries de 100 et 500 avec minimum, maximum et moyenne. Ses tests de fuite ne détectent rien (valgrind sans \`--error-exitcode\`, voir [Mémoire et sorties](/comprendre/push_swap/memoire-et-sorties)), et ses cas d'erreur suivent ses propres conventions (\`+\`, \`-\`, \`""\`), pas le sujet.` },
        { titre: 'laisarena', texte: `[push_swap_tester](https://github.com/laisarena/push_swap_tester)${N}: erreurs (les deux bornes de l'\`int\`), identité, 3 et 5, puis 100 et 500 nombres tirés dans des intervalles **contigus**. Compare la sortie d'erreur à \`Error\` exactement.` },
        { titre: 'SimonCROS', texte: `[complexity](https://github.com/SimonCROS/push_swap_tester)${N}: moyenne, pire et meilleur cas sur autant de tirages que tu veux, avec une graine pour rejouer exactement la même série. C'est l'outil le plus proche d'une vraie série${N}; il est en C++, à compiler.` },
      ],
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Plusieurs testers embarquent leur propre \`checker_linux\`. Leurs copies n'ont pas la même empreinte d'un dépôt à l'autre, et leur provenance n'est pas établie. Pour juger \`OK\` ou \`KO\`, prends celui de l'intra.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'doublons-expres', texte: 'Des doublons exprès' },
    {
      type: 'texte',
      texte: `Pour tester tes erreurs, il te faut au contraire des piles **avec** doublon. \`-r\` autorise les répétitions. Prédis avant de lancer${N}: les deux commandes tirent dans 1..9, la première dix fois avec \`-r\`, la seconde neuf fois sans.`,
    },
    {
      type: 'prediction',
      id: 'tiroirs',
      terminal: 'bash',
      commande: DOUBLONS,
      placeholder: `Pour chaque ligne${N}: zéro doublon, au moins un, ou ça dépend du tirage${N}?`,
      sortie: '2\n0',
      surligner: ['0'],
      explication: `La première ligne a **toujours** au moins un doublon${N}: dix tirages pour neuf valeurs possibles, deux tirages au moins tombent sur la même (le principe des tiroirs). Combien de valeurs répétées, ça dépend du tirage${N}: entre 1 et 5. La seconde n'en a **jamais**${N}: sans \`-r\`, neuf tirages parmi neuf valeurs, c'est une permutation de 1 à 9. Avec \`-r\` sur un grand intervalle, en revanche, rien ne garantit un doublon${N}: pour tester \`Error\`, écris plutôt le doublon toi-même (\`./push_swap 3 2 3\`).`,
      verif: { commande: DOUBLONS, attendu: exacteMotif(['[1-5]', '0']) },
    },

    { type: 'titre', id: 'ton-banc', texte: 'Ton banc de mesure' },
    {
      type: 'texte',
      texte: `Ces commandes supposent ton \`push_swap\` et le \`checker_linux\` de l'intra dans le dossier courant (\`checker_Mac\` sur un Mac). \`shuf\` est un outil GNU, présent sur Linux${N}; sur macOS, il n'existe pas d'origine (le paquet coreutils de Homebrew l'installe sous le nom \`gshuf\`, non testé ici). Garde-les dans un fichier${N}: tu les relanceras après chaque changement.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Une mesure complète', texte: `Un tirage, rangé une fois, puis les deux mesures sur la même pile. Lance-la plusieurs fois${N}: le compte bouge d'un tirage à l'autre.`, commande: { terminal: 'bash', commande: `ARG=$(shuf -i 0-9999 -n 100 | tr '\\n' ' ')\n./push_swap $ARG | ./checker_linux $ARG\n./push_swap $ARG | wc -l` } },
        { titre: 'Une série', texte: `Cette boucle garde le pire compte sur 100 tirages. Il lui manque deux choses, à ajouter toi-même${N}: vérifier \`OK\` à chaque tour (et s'arrêter sinon), et garder l'\`ARG\` du pire tirage pour pouvoir le rejouer. Puis refais-la avec 500 nombres.`, commande: { terminal: 'bash', commande: `pire=0\nfor i in $(seq 100); do\n  ARG=$(shuf -i 0-9999 -n 100 | tr '\\n' ' ')\n  n=$(./push_swap $ARG | wc -l)\n  [ "$n" -gt "$pire" ] && pire=$n\ndone\necho "pire : $pire"` } },
        { titre: 'D\'autres valeurs', texte: `Négatives, contiguës, éparses, avec les deux bornes. Chacune doit donner \`OK\`.`, commande: { terminal: 'bash', commande: `ARG=$(seq -50 49 | shuf | tr '\\n' ' '); ./push_swap $ARG | ./checker_linux $ARG\nARG="$(shuf -i 0-999 -n 98 | tr '\\n' ' ')-2147483648 2147483647"; ./push_swap $ARG | ./checker_linux $ARG` } },
        { titre: 'La sortie elle-même', texte: `\`cat -A\` montre chaque fin de ligne par un \`$\`${N}: la dernière opération doit en avoir un, et aucune ligne ne doit contenir d'espace ou être vide. La deuxième commande compte les lignes qui ne sont pas l'une des onze opérations${N}: elle doit afficher 0.`, commande: { terminal: 'bash', commande: `./push_swap 2 1 3 | cat -A\nARG=$(shuf -i 0-9999 -n 100 | tr '\\n' ' '); ./push_swap $ARG | grep -cvxE 'sa|sb|ss|pa|pb|ra|rb|rr|rra|rrb|rrr'` } },
      ],
    },
    {
      type: 'texte',
      texte: `**Ouvre le man.** \`man 1 wc\`${N}: l'option \`-l\`, et ce qu'est une «${N}newline${N}». \`man 1 shuf\`${N}: \`-i\`, \`-n\`, \`-r\`, et \`--random-source\`, qui lit ses octets aléatoires dans un fichier que tu fournis (pas testé ici). \`man 1 seq\`${N}: un pas négatif (\`seq 9 -1 0\`) te donne une pile à l'envers. En ligne${N}: [shuf(1)](https://manpages.ubuntu.com/manpages/jammy/man1/shuf.1.html), version Ubuntu 22.04.`,
    },
  ],
  verifie: [
    {
      question: `Qu'affiche \`printf 'ra\\nrb' | wc -l\`${N}?`,
      options: [`\`2\`, il y a deux opérations`, `\`1\`, \`wc -l\` compte les \`\\n\` et \`rb\` n'en a pas`, `\`0\`, la sortie ne finit pas par \`\\n\``],
      bonne: 1,
      explication: `«${N}print the newline counts${N}»${N}: un seul \`\\n\`, entre \`ra\` et \`rb\`. Le \`rb\` final n'est pas compté. Écris un \`\\n\` après chaque opération, la dernière comprise.`,
      revoir: 'compter',
    },
    {
      question: `Ton programme écrit \`Error\` sur la sortie d'erreur. \`./push_swap 1 1 | wc -l\` le compte-t-il${N}?`,
      options: [`Oui, \`wc -l\` compte tout ce que le programme affiche`, `Non, seule la sortie standard entre dans le pipe`, `Oui, mais seulement si le code de retour est non nul`],
      bonne: 1,
      explication: `Le pipe ne relie que la sortie standard. \`Error\` reste à l'écran, et \`wc -l\` affiche 0. Le code de retour n'y change rien.`,
      revoir: 'compter',
    },
    {
      question: `\`shuf -i 1-5 -n 5\` peut-il produire un doublon${N}?`,
      options: [`Oui, environ une fois sur trois`, `Oui, si on le lance assez souvent`, `Non, sans \`-r\` chaque nombre sort au plus une fois`],
      bonne: 2,
      explication: `Sans \`-r\` («${N}output lines can be repeated${N}»), \`shuf\` mélange les lignes de l'intervalle sans en répéter aucune${N}: \`-i 1-5 -n 5\` donne toujours une permutation de 1 à 5.`,
      revoir: 'generer',
    },
    {
      question: `Pourquoi \`./push_swap $(shuf -i 0-9999 -n 100) | ./checker_linux $(shuf -i 0-9999 -n 100)\` peut-il afficher \`KO\` pour un programme juste${N}?`,
      options: [`Les deux \`$(...)\` font deux tirages${N}: le checker ne vérifie pas la pile que ton programme a triée`, `\`shuf\` produit des doublons`, `Le checker n'accepte pas plus de 99 arguments`],
      bonne: 0,
      explication: `Chaque \`$(...)\` lance son propre \`shuf\`. Tire une fois dans \`ARG\`, puis \`./push_swap $ARG | ./checker_linux $ARG\`.`,
      revoir: 'meme-pile',
    },
    {
      question: `Le simulateur affiche \`final     a: 1 2 3  |  b:\`. Qui dit que la pile est triée${N}?`,
      options: [`Le simulateur, puisqu'il affiche l'état final`, `Toi, en lisant${N}; le checker, qui répond \`OK\` ou \`KO\``, `\`wc -l\`, qui compte les opérations`],
      bonne: 1,
      explication: `Le simulateur applique et compte, sans verdict. \`wc -l\` ne voit que des \`\\n\`. Le jugement «${N}a triée, b vide${N}» est celui du checker.`,
      revoir: 'verifier',
    },
    {
      question: `Sur 100 tirages de 100 nombres, ton programme fait 680 en moyenne et 712 au pire. Es-tu sûr d'avoir 5 points en soutenance${N}?`,
      options: [`Oui, la moyenne est sous 700`, `Non${N}: le correcteur compte le tirage du moment, et certains dépassent 700`, `Oui, la feuille accepte jusqu'à 900`],
      bonne: 1,
      explication: `La feuille donne 5 pour «${N}less than 700${N}» sur un tirage au hasard. Un pire à 712 veut dire que certains tirages tomberont à 4. Seul un pire sous 700 te met à l'abri.`,
      revoir: 'series',
    },
  ],
  defi: `Modification de soutenance${N}: ajoute une option qui affiche, à la place des opérations, seulement leur **nombre**. Où ton programme sait-il ce nombre, et quand${N}? Variante${N}: fais afficher les opérations deux par ligne, séparées par un espace. Lance \`| wc -l\` et le checker dessus, et explique pourquoi le checker refuse et pourquoi le compte de \`wc -l\` est faux.`,
  precedent: { slug: 'arguments-et-erreurs', titre: 'Lire les arguments' },
  suivant: { slug: 'petits-cas', titre: `Petites piles${N}: 2, 3 et 5 nombres` },
}
