// Page « Vue d'ensemble » : matiere dans docs/ressources/push_swap-carte.md, sections 1, 2.1 et concept 1.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35, mawk) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Sujet v10.1 et feuille de correction cites au mot pres ; la feuille (copie wormav, non datee) est montree avec ses ecarts, le sujet fait foi.
// Anti-corrige (carte 5.C) : les seules suites rejouees sont celles du sujet (exemple a 12, sortie a 8) ; sim.awk applique et compte,
// sans la ligne « a croissante / b vide » ; aucune strategie, aucun nombre d'operations hors sujet et fiche.
import type { DocsPage } from '../../../partage/docs.js'
import { SIM, exacte } from './sim.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const EXEMPLE = `cd "$(mktemp -d)" && ${SIM}
printf 'sa\\npb\\npb\\npb\\nra\\nrb\\nrra\\nrrb\\nsa\\npa\\npa\\npa\\n' | awk -f sim.awk -v PILE="2 1 3 6 5 8" -v TRACE=1`

const SORTIE_8 = `cd "$(mktemp -d)" && ${SIM}
printf 'sa\\npb\\npb\\npb\\nsa\\npa\\npa\\npa\\n' | awk -f sim.awk -v PILE="2 1 3 6 5 8" -v TRACE=1`

const STDERR = `cd "$(mktemp -d)"
ops() { printf 'sa\\npb\\n'; }
erreur() { printf 'Error\\n' >&2; }
ops | wc -l
erreur 2> err.txt | wc -l
printf 'err.txt : '; cat err.txt`

const TRACE_12 = [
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

const TRACE_8 = [
  'init      a: 2 1 3 6 5 8  |  b:',
  'sa        a: 1 2 3 6 5 8  |  b:',
  'pb        a: 2 3 6 5 8  |  b: 1',
  'pb        a: 3 6 5 8  |  b: 2 1',
  'pb        a: 6 5 8  |  b: 3 2 1',
  'sa        a: 5 6 8  |  b: 3 2 1',
  'pa        a: 3 5 6 8  |  b: 2 1',
  'pa        a: 2 3 5 6 8  |  b: 1',
  'pa        a: 1 2 3 5 6 8  |  b:',
  'final     a: 1 2 3 5 6 8  |  b:',
  'operations : 8 ( sa=2 pa=3 pb=3 )',
]

export const vueDEnsemble: DocsPage = {
  projet: 'push_swap',
  slug: 'vue-ensemble',
  titre: "Vue d'ensemble",
  intro: `Après cette page, tu sauras ce que le sujet 10.1 de push_swap te demande, ce que ton programme doit afficher, comment il sera mesuré, en quoi la feuille de correction diffère du sujet, à quoi sert le checker fourni, quand le bonus compte, et dans quel ordre lire les concepts.`,
  duree: '10 min avec les tests',
  prerequis: null,
  mans: ['man 1 wc', 'man 1 shuf'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet 10.1 demande' },
    {
      type: 'texte',
      texte: `Ces pages suivent le sujet **10.1**, celui de l'intra${N}: si le tien porte un autre numéro, compare-les avant de lire la suite. Le résumé tient en une phrase${N}: «${N}In this project, you will sort data in a stack using a limited set of instructions, aiming to achieve the lowest possible number of actions.${N}» Le jeu se joue sur deux piles${N}: «${N}You have 2 stacks named a and b.${N}» Au départ, «${N}The stack a contains a random number of unique negative and/or positive integers. The stack b is empty.${N}» Et le but${N}: «${N}The goal is to sort the numbers in stack a in ascending order.${N}» Pour y arriver, tu n'as droit qu'à onze opérations (\`sa\`, \`pb\`, \`ra\`, \`rrr\`...), détaillées dans [Deux piles, onze opérations](/comprendre/push_swap/piles-et-operations).`,
    },
    {
      type: 'texte',
      texte: `Tu rends un **programme**${N}: \`push_swap\`, avec «${N}Makefile, *.h, *.c${N}». Le Makefile a les règles \`NAME\`, \`all\`, \`clean\`, \`fclean\` et \`re\`, et «${N}It must not relink.${N}» Le programme reçoit «${N}stack a: A list of integers${N}» en arguments, et la règle sur leur ordre est la première à retenir${N}: «${N}The first argument should be at the top of the stack (be careful about the order).${N}» \`./push_swap 1 2 3\` reçoit donc une pile déjà triée, \`1\` au sommet${N}; \`./push_swap 3 2 1\`, non.`,
    },
    {
      type: 'texte',
      texte: `Ce qui change par rapport aux projets précédents${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Un programme, pas une fonction', texte: `Il lit \`argv\` et écrit sur la sortie standard. Il n'y a ni prototype imposé ni \`main\` du correcteur${N}: c'est ce que ton programme **affiche** qui est jugé.` },
        { titre: 'La libft revient', texte: `«${N}Libft authorized${N}: Yes${N}», comme pour ft_printf et à l'inverse de get_next_line. La règle commune s'applique${N}: «${N}you must copy its sources and its associated Makefile into a libft folder. Your project's Makefile must compile the library by using its Makefile, then compile the project.${N}» La page [Makefile et bibliothèque](/comprendre/libft/makefile-et-bibliotheque) le rappelle.` },
        { titre: 'Cinq fonctions externes', texte: `\`read\`, \`write\`, \`malloc\`, \`free\`, \`exit\`, plus «${N}ft_printf or any equivalent YOU coded${N}». Ni \`atoi\` ni \`strtol\` de la libc${N}: la lecture des nombres est à toi, et un \`ft_atoi\` qui imite \`atoi\` ne détecte pas les dépassements ([Nombres et texte](/comprendre/libft/nombres-et-texte)). Et toujours «${N}Global variables are forbidden.${N}»` },
        { titre: 'Une note qui dépend d\'une mesure', texte: `Pour la première fois, «${N}ça marche${N}» ne suffit pas${N}: le nombre de lignes affichées est compté et comparé à des seuils (voir plus bas).` },
      ],
    },
    {
      type: 'texte',
      texte: `Le sujet donne un exemple complet (VI.2) sur la pile \`2 1 3 6 5 8\`, en 12 opérations. Pour le rejouer, voici un petit simulateur écrit en awk pour l'expérience${N}: il **applique** une suite d'opérations qu'on lui donne, une par ligne, et il compte. Il ne choisit rien, ne trie rien, ne vérifie pas ses arguments, et ne dit pas si \`a\` est triée${N}: c'est à toi de le lire. Il affiche le sommet de chaque pile **à gauche**.`,
    },
    {
      type: 'prediction',
      id: 'exemple-du-sujet',
      terminal: 'bash',
      commande: EXEMPLE,
      placeholder: `L'état des piles à la fin, et le nombre d'opérations`,
      sortie: TRACE_12.join('\n'),
      surligner: ['final     a: 1 2 3 5 6 8  |  b:', 'operations : 12'],
      explication: `À la fin, \`a\` vaut \`1 2 3 5 6 8\`, le plus petit au sommet, et \`b\` est vide${N}: c'est exactement l'état que le sujet attend. Il conclut «${N}The integers in stack a get sorted in 12 instructions. Can you do better?${N}» Le sujet note aussi que \`ra\` puis \`rb\` est «${N}equiv. to rr${N}» et \`rra\` puis \`rrb\` «${N}equiv. to rrr${N}»${N}: une opération double ne compte qu'**une** ligne. Attention aux schémas du sujet${N}: ils dessinent le sommet en haut de chaque colonne, mais le texte dit «${N}we'll consider that both stacks grow from the right${N}». Ici, le sommet est toujours le premier nombre écrit.`,
      verif: { commande: EXEMPLE, attendu: exacte(TRACE_12) },
    },

    { type: 'titre', id: 'sortie', texte: 'Ce que le programme affiche' },
    {
      type: 'texte',
      texte: `«${N}The program must display the shortest sequence of instructions needed to sort stack a with the smallest number at the top.${N}» Le format est strict${N}: «${N}Instructions must be separated by a '\\n' and nothing else.${N}» Une opération par ligne, sans espace, sans commentaire, sans compteur. Pour \`./push_swap 2 1 3 6 5 8\`, le sujet montre une sortie de 8 lignes (tu la rejoues dans l'onglet Essaie).`,
    },
    {
      type: 'texte',
      texte: `Deux cas particuliers. Sans argument${N}: «${N}If no parameters are specified, the program must not display anything and should return to the prompt.${N}» En cas d'erreur${N}: «${N}it must display "Error" followed by an '\\n' on the standard error. Errors include, for example: some arguments not being integers, some arguments exceeding the integer limits, and/or the presence of duplicates.${N}» L'exemple du sujet est \`./push_swap 0 one 2 3\`. Pourquoi la **sortie d'erreur**${N}? Parce que ta sortie standard passe dans un pipe vers \`wc -l\` ou vers le checker. Ici, \`ops\` joue un programme qui affiche deux opérations, \`erreur\` un programme qui écrit \`Error\` sur la sortie d'erreur, redirigée vers un fichier pour qu'on la voie.`,
    },
    {
      type: 'prediction',
      id: 'error-sur-stderr',
      terminal: 'bash',
      commande: STDERR,
      placeholder: 'Ce que chaque wc -l affiche, et ce que contient err.txt',
      sortie: '2\n0\nerr.txt : Error',
      surligner: ['0', 'err.txt : Error'],
      explication: `\`wc -l\` compte les \`\\n\` qui lui arrivent par le pipe${N}: 2 pour les deux opérations, **0** pour \`Error\`, qui n'est jamais entré dans le pipe. Écrit sur la sortie standard, \`Error\` serait compté comme une opération, et le checker le lirait comme une instruction. Remarque aussi qu'une dernière opération sans \`\\n\` ne serait pas comptée${N}: la page [Mesurer et vérifier](/comprendre/push_swap/mesurer-et-verifier) y revient.`,
      verif: { commande: STDERR, attendu: '(?<![\\s\\S])2\\n0\\nerr\\.txt : Error\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Le sujet se tait sur plusieurs entrées${N}: un argument qui contient plusieurs nombres (\`./push_swap "3 2 1"\`), \`+42\`, \`-0\`, \`00042\`, des espaces autour d'un nombre, la chaîne vide. Seul le bonus donne \`./checker "" 1\` → \`Error\`. Certains testers refusent \`""\`, \`+\` ou \`-\`${N}: ce sont des **conventions de testers**, pas des phrases du sujet. Tu choisis, et tu sais défendre ton choix en soutenance${N}; la page [Lire les arguments](/comprendre/push_swap/arguments-et-erreurs) t'aide à trancher. Le sujet ne dit rien non plus d'une pile déjà triée${N}: la feuille de correction, elle, exige 0 instruction.`,
    },

    { type: 'titre', id: 'benchmark', texte: `Le benchmark${N}: des seuils, pas l'optimum` },
    {
      type: 'texte',
      texte: `«${N}the shortest sequence${N}» est un idéal${N}: personne ne te demande la suite la plus courte possible pour 100 nombres. Ce qui compte, ce sont des **seuils**. Le sujet (VI.4)${N}: «${N}For maximum project validation (100%) and eligibility for bonuses, you must: Sort 100 random numbers in fewer than 700 operations. Sort 500 random numbers in no more than 5500 operations.${N}»`,
    },
    {
      type: 'texte',
      texte: `Puis le minimum${N}: «${N}For minimal project validation (which implies a minimum grade of 80%), you can succeed with different averages: 100 numbers in under 1100 operations and 500 numbers in under 8500 operations ; 100 numbers in under 700 operations and 500 numbers in under 11500 operations ; 100 numbers in under 1300 operations and 500 numbers in under 5500 operations ; ...${N}» Chaque combinaison relâche un seuil en échange d'un autre plus serré, et le «${N}...${N}» final laisse la liste ouverte. Enfin${N}: «${N}All of this will be verified during your evaluation.${N}»`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Deux conditions, pas une${N}: «${N}If your program either displays a longer list or if the numbers aren't sorted properly, your grade will be 0.${N}» Une suite courte qui ne trie pas vaut autant qu'une suite qui trie trop lentement. Combien d'opérations attendre pour 100 ou 500 nombres, et pourquoi 700 et 5500, c'est la page [Combien d'opérations attendre${N}?](/comprendre/push_swap/complexite-et-bornes).`,
    },

    { type: 'titre', id: 'fiche', texte: 'La feuille de correction et ses écarts' },
    {
      type: 'texte',
      texte: `La seule copie détaillée de la feuille de correction, [une transcription en anglais](https://github.com/wormav/42_eval/tree/main/Cursus/Push_swap), n'est **pas datée**${N}; [un résumé de 42-guide](https://42-guide.gitbook.io/42-guide/core-curriculum/rank-02/push-swap/push-swap-eval-question) donne les mêmes seuils. Celle de l'intra peut différer. Ses pièces jointes${N}: le sujet, \`checker_Mac\` et \`checker_linux\`. Les blocs de la partie obligatoire${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Memory leaks', texte: `«${N}pay attention to the amount of memory used by push_swap (using the command top for example)${N}» et «${N}If there is one memory leak (or more), the final grade is 0.${N}» Les fuites sur le chemin \`Error\` comptent aussi ([Mémoire et sorties](/comprendre/push_swap/memoire-et-sorties)).` },
        { titre: 'Error management', texte: `Un paramètre non numérique, un doublon, un nombre «${N}greater than MAXINT${N}» → \`Error\`${N}; aucun paramètre → rien, et le prompt revient.` },
        { titre: 'Identity test', texte: `\`./push_swap 42\`, \`./push_swap 2 3\`, \`./push_swap 0 1 2 3\`, \`./push_swap 0 1 2 3 4 5 6 7 8 9\`, puis 0 à 9 valeurs triées au choix${N}: «${N}The program should display nothing (0 instruction).${N}»` },
        { titre: 'Simple version', texte: `\`ARG="2 1 0"\`${N}: le checker dit \`OK\` et «${N}the size of the list of instructions from push_swap is 2 OR 3${N}»${N}; puis 3 valeurs au hasard, «${N}between 0 AND 3${N}» (texte ambigu, qu'on peut lire «${N}de 0 à 3 opérations${N}»).` },
        { titre: 'Another simple version', texte: `\`ARG="1 5 2 4 3"\`${N}: «${N}isn't more than 12. Kudos if the size of the list of instructions is 8.${N}» Le «${N}Kudos${N}» n'est pas un seuil. Puis 5 valeurs au hasard, et le correcteur doit «${N}repeat this test couple of times with several permutations${N}»${N}: un programme qui ne réussit que \`1 5 2 4 3\` échoue.` },
        { titre: 'Middle et Advanced version', texte: `100 valeurs au hasard, notées de 0 à 5${N}: «${N}less than 700: 5${N}», puis 900, 1100, 1300, 1500 pour 4, 3, 2, 1. 500 valeurs${N}: «${N}less than 5500: 5${N}», puis 7000, 8500, 10000, 11500.` },
      ],
    },
    {
      type: 'texte',
      texte: `Le sujet et cette feuille ne disent pas tout à fait la même chose${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: '5500, inclus ou non', texte: `Le sujet dit «${N}no more than 5500${N}»${N}: 5500 passe. La feuille dit «${N}less than 5500: 5${N}»${N}: 5500 ne passe pas. Pour 100 nombres, les deux disent «${N}moins de 700${N}».` },
        { titre: 'Les « 80 % »', texte: `Traduites en points de la feuille, les trois combinaisons du sujet font 3 + 3, 5 + 1 et 2 + 5${N}: 6, 6 et 7 points. La règle exacte (moyenne${N}? total minimal${N}?) n'est écrite nulle part.` },
        { titre: '3 et 5 nombres', texte: `Le sujet ne donne **aucun** seuil pour 3 ou 5 nombres${N}: «${N}2 OR 3${N}» et «${N}isn't more than 12${N}» viennent de la feuille seule.` },
        { titre: 'Le dépassement', texte: `Le sujet dit «${N}exceeding the integer limits${N}», donc les deux bornes${N}; la feuille ne teste que «${N}greater than MAXINT${N}». Le côté négatif reste une erreur.` },
        { titre: 'La modification en soutenance', texte: `Le chapitre IX la prévoit «${N}if it is mentioned in the evaluation guidelines${N}»${N}; la copie de la feuille n'en parle pas. Prépare-toi quand même (voir le défi de cette page).` },
      ],
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Quand ils divergent, **le sujet fait foi**. Vise le plus exigeant des deux${N}: moins de 5500 pour 500 nombres, et les deux bornes de l'\`int\` refusées.`,
    },

    { type: 'titre', id: 'checker', texte: 'Le checker fourni' },
    {
      type: 'texte',
      texte: `«${N}During the evaluation process, a binary will be provided in order to properly check your program.${N}» Le sujet l'appelle \`checker_OS\`${N}: \`checker_linux\` ou \`checker_Mac\`. Il prend la même pile en arguments, lit tes opérations sur son entrée standard et répond \`OK\` ou \`KO\`. Les deux commandes du sujet${N}: \`ARG="4 67 3 87 23"; ./push_swap $ARG | wc -l\`, qui affiche \`6\` pour son programme, et \`ARG="4 67 3 87 23"; ./push_swap $ARG | ./checker_OS $ARG\`, qui affiche \`OK\`. «${N}If the program checker_OS displays "KO", it means that your push_swap came up with a list of instructions that doesn't sort the numbers.${N}»`,
    },
    {
      type: 'texte',
      texte: `Note les \`$ARG\` **sans** guillemets${N}: le shell découpe la chaîne en cinq arguments. Avec \`"$ARG"\`, ton programme recevrait un seul argument, \`4 67 3 87 23\`, et le sujet ne dit pas quoi en faire (la page [Lire les arguments](/comprendre/push_swap/arguments-et-erreurs) le montre).`,
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `«${N}The checker_OS program is available in the resources of the project in the intranet.${N}» Prends-le là. Des dépôts de testers en embarquent des copies, aux empreintes différentes entre elles${N}: leur provenance n'est pas établie.`,
    },

    { type: 'titre', id: 'bonus', texte: 'Le bonus, l\'IA, le README' },
    {
      type: 'texte',
      texte: `Le bonus (chapitre VIII) commence par «${N}Due to its simplicity, this project offers limited opportunities for additional features. However, why not create your own checker?${N}» Tu écris un programme \`checker\`, compilé par la règle \`bonus\` du Makefile, qui «${N}takes as an argument the stack a formatted as a list of integers${N}», lit des instructions sur l'entrée standard, les exécute et affiche \`OK\` si \`a\` est triée et \`b\` vide, \`KO\` sinon, \`Error\` sur la sortie d'erreur pour une instruction inconnue ou un argument invalide. «${N}You DO NOT have to reproduce the exact same behavior as the provided binary.${N}» La page [Bonus${N}: le checker](/comprendre/push_swap/bonus-checker) pose les contraintes.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `«${N}The bonus part will only be assessed if the mandatory part is perfect. Perfect means the mandatory part has been fully completed and functions without errors. In this project, this entails validating all benchmarks without exception.${N}» 800 opérations pour 100 nombres, et le checker n'est pas regardé. La feuille le dit à sa façon${N}: «${N}if and only if your mandatory part is EXCELLENT${N}».`,
    },
    {
      type: 'texte',
      texte: `Le chapitre V sur l'IA reprend le texte des sujets précédents, avec un exemple propre au projet${N}: «${N}I ask AI: "How do I test a sorting function?" It gives me a few ideas. I try them out and review the results with a peer.${N}» Demander comment **tester** est une bonne pratique${N}; une méthode de tri recopiée, tu devras la défendre ligne par ligne.`,
    },
    {
      type: 'texte',
      texte: `Le README (chapitre VII) suit les règles habituelles${N}: à la racine, première ligne en italique, sections Description, Instructions et Resources, usage de l'IA compris. «${N}Any required additions will be explicitly listed below.${N}» Dans la 10.1, rien n'est listé${N}: contrairement à get_next_line, aucune justification d'algorithme n'est exigée par écrit, mais la feuille a un flag «${N}Can't support / explain code${N}»${N}: tu l'expliqueras à l'oral. Le chapitre IX prévoit enfin la modification en soutenance${N}: «${N}a minor behavior change, a few lines of code to write or rewrite, or an easy-to-add feature${N}», «${N}feasible within a few minutes${N}». Les autres règles communes (Norm, \`cc\` avec \`-Wall -Wextra -Werror\`, «${N}Memory leaks will not be tolerated.${N}») sont dans la [Vue d'ensemble de libft](/comprendre/libft/vue-ensemble).`,
    },

    { type: 'titre', id: 'parcours', texte: 'Par où commencer' },
    {
      type: 'texte',
      texte: `Les concepts se lisent dans cet ordre${N}: d'abord le jeu et ses entrées, puis savoir mesurer **avant** de chercher, les petits cas à la main, combien d'opérations attendre **avant** de choisir une famille d'idées, puis la mémoire et le bonus. Tu les retrouves dans le menu, sous la Vue d'ensemble.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Deux piles, onze opérations', texte: `Ce que fait chaque opération, celles qui ne font rien mais comptent une ligne, et les opérations doubles. [Lire la page](/comprendre/push_swap/piles-et-operations).` },
        { titre: 'Lire les arguments', texte: `\`argv\` et le shell, \`INT_MIN\` et \`INT_MAX\`, les doublons par valeur, \`atoi\` et \`strtol\` comme références. [Lire la page](/comprendre/push_swap/arguments-et-erreurs).` },
        { titre: 'Mesurer et vérifier', texte: `\`wc -l\`, le checker, \`shuf\`, des séries, la moyenne et le pire cas. [Lire la page](/comprendre/push_swap/mesurer-et-verifier).` },
        { titre: `Petites piles${N}: 2, 3 et 5 nombres`, texte: `Ce que la feuille accepte, combien d'ordres possibles, et raisonner à la main. [Lire la page](/comprendre/push_swap/petits-cas).` },
        { titre: `Combien d'opérations attendre${N}?`, texte: `O(n²) contre O(n log n), log2(n!), et ce que veulent dire 700 et 5500. [Lire la page](/comprendre/push_swap/complexite-et-bornes).` },
        { titre: 'Familles d\'idées et compromis', texte: `Rangs, passes par bit, tranches, coût d'un placement${N}: des idées et leurs compromis, sans recette. [Lire la page](/comprendre/push_swap/familles-d-algorithmes).` },
        { titre: 'Représenter une pile', texte: `Tableau, tableau circulaire ou liste chaînée${N}: ce que coûte chaque opération en mémoire. [Lire la page](/comprendre/push_swap/representer-une-pile).` },
        { titre: 'Mémoire et sorties', texte: `Libérer sur tous les chemins, \`Error\` compris, et ce que valgrind dit vraiment. [Lire la page](/comprendre/push_swap/memoire-et-sorties).` },
        { titre: `Bonus${N}: le checker`, texte: `Lire des opérations sur stdin avec \`read\`, CTRL+D, \`OK\`, \`KO\` et \`Error\`. [Lire la page](/comprendre/push_swap/bonus-checker).` },
      ],
    },
  ],
  essaie: [
    { type: 'titre', id: 'rejouer', texte: 'Rejouer la sortie du sujet' },
    {
      type: 'texte',
      texte: `Pour \`./push_swap 2 1 3 6 5 8\`, le sujet montre cette sortie${N}: \`sa\`, \`pb\`, \`pb\`, \`pb\`, \`sa\`, \`pa\`, \`pa\`, \`pa\`. Rejoue-la avec le même simulateur, sur la même pile, et compare avec l'exemple à 12 opérations de l'onglet Comprendre.`,
    },
    {
      type: 'prediction',
      id: 'sortie-a-8',
      terminal: 'bash',
      commande: SORTIE_8,
      placeholder: `L'état final, le nombre d'opérations, et ce qui a disparu par rapport à l'exemple à 12`,
      sortie: TRACE_8.join('\n'),
      surligner: ['operations : 8'],
      explication: `Même état final, \`a\` = \`1 2 3 5 6 8\` et \`b\` vide, en 8 lignes au lieu de 12. Dans la trace à 12, regarde les piles après le troisième \`pb\` (\`a: 6 5 8\`, \`b: 3 2 1\`) puis après \`rrb\`${N}: elles sont identiques. \`ra rb rra rrb\` a coûté quatre lignes pour revenir au même endroit. Le simulateur ne te dit pas que \`a\` est triée${N}: tu le lis. Juger, c'est le travail du checker.`,
      verif: { commande: SORTIE_8, attendu: exacte(TRACE_8) },
    },

    { type: 'titre', id: 'mes-tests', texte: 'Écrire les tests de la feuille avant de coder' },
    {
      type: 'texte',
      texte: `Les tests de la soutenance s'écrivent avant ton programme. Garde ces commandes dans un fichier${N}: tu les relanceras après chaque changement. Elles supposent ton \`push_swap\` et le \`checker_linux\` de l'intra dans le dossier courant (\`checker_Mac\` sur un Mac).`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Erreurs', texte: `Les quatre premières lignes doivent afficher \`Error\` sur la sortie d'erreur et rien sur la sortie standard${N}; la dernière, rien du tout. \`2>/dev/null\` cache la sortie d'erreur${N}: lance-les avec puis sans.`, commande: { terminal: 'bash', commande: `./push_swap 0 one 2 3\n./push_swap 3 2 3\n./push_swap 3 1 2147483648\n./push_swap 3 1 -2147483649\n./push_swap` } },
        { titre: 'Identité', texte: `Une liste déjà triée${N}: 0 ligne.`, commande: { terminal: 'bash', commande: `./push_swap 42 | wc -l\n./push_swap 2 3 | wc -l\n./push_swap 0 1 2 3 4 5 6 7 8 9 | wc -l` } },
        { titre: '3 et 5 nombres', texte: `\`OK\`, puis 2 ou 3 lignes pour \`2 1 0\`, 12 au plus pour \`1 5 2 4 3\`. Puis remplace \`ARG\` par d'autres ordres${N}: \`shuf -i 1-5 | tr '\\n' ' '\` en tire un au hasard.`, commande: { terminal: 'bash', commande: `ARG="2 1 0"; ./push_swap $ARG | ./checker_linux $ARG; ./push_swap $ARG | wc -l\nARG="1 5 2 4 3"; ./push_swap $ARG | ./checker_linux $ARG; ./push_swap $ARG | wc -l` } },
        { titre: '100 et 500 nombres', texte: `\`shuf -i\` tire sans doublon. Note chaque compte et lance plusieurs fois${N}: la feuille tire des valeurs au hasard, pas toujours les mêmes. Les séries et le pire cas sont dans [Mesurer et vérifier](/comprendre/push_swap/mesurer-et-verifier).`, commande: { terminal: 'bash', commande: `ARG=$(shuf -i 0-9999 -n 100 | tr '\\n' ' '); ./push_swap $ARG | ./checker_linux $ARG; ./push_swap $ARG | wc -l\nARG=$(shuf -i 0-9999 -n 500 | tr '\\n' ' '); ./push_swap $ARG | ./checker_linux $ARG; ./push_swap $ARG | wc -l` } },
      ],
    },
  ],
  verifie: [
    {
      question: `Combien de lignes doit afficher \`./push_swap 1 2 3\`${N}?`,
      options: [
        `Une${N}: \`sa\`, pour montrer que la pile a été lue`,
        `Aucune${N}: la pile est déjà triée, 1 au sommet`,
        `\`Error\`${N}: une pile déjà triée n'est pas une entrée valide`,
      ],
      bonne: 1,
      explication: `Le premier argument est le sommet de \`a\`${N}: \`1 2 3\` est déjà dans l'ordre croissant. La feuille de correction («${N}Identity test${N}») exige alors «${N}0 instruction${N}».`,
      revoir: 'fiche',
    },
    {
      question: `Ton programme reçoit un doublon. Où et comment signaler l'erreur${N}?`,
      options: [
        `\`Error\` sur la sortie standard, pour que le checker le lise`,
        `Rien du tout${N}: comme sans argument, le prompt revient`,
        `\`Error\` suivi de \`\\n\` sur la sortie d'erreur`,
      ],
      bonne: 2,
      explication: `«${N}In case of error, it must display "Error" followed by an '\\n' on the standard error.${N}» Sur la sortie standard, \`Error\` passerait dans le pipe${N}: \`wc -l\` le compterait comme une opération. «${N}Rien${N}» est réservé au cas sans argument.`,
      revoir: 'sortie',
    },
    {
      question: `Ton push_swap trie 100 nombres en 800 opérations et 500 en 5000. Ton checker sera-t-il évalué${N}?`,
      options: [
        `Non${N}: le bonus exige tous les seuils maximaux, moins de 700 pour 100`,
        `Oui${N}: 800 reste sous 1100, le projet est validé à 80${N}%`,
        `Oui${N}: 5000 pour 500 nombres compense les 800`,
      ],
      bonne: 0,
      explication: `«${N}The bonus part will only be assessed if the mandatory part is perfect.${N}», et pour ce projet «${N}this entails validating all benchmarks without exception${N}». Le sujet réserve l'éligibilité au bonus à «${N}fewer than 700${N}» pour 100 et «${N}no more than 5500${N}» pour 500.`,
      revoir: 'bonus',
    },
  ],
  defi: `Ton correcteur te demande d'afficher le nombre total d'opérations à la fin, sans casser \`./push_swap $ARG | wc -l\` ni le checker${N}; ou de trier \`a\` par ordre **décroissant**. Fais l'une des deux, sans IA, et chronomètre-toi${N}: sur quelle sortie écris-tu le total, et combien d'endroits de ton code as-tu touchés${N}?`,
  precedent: null,
  suivant: { slug: 'piles-et-operations', titre: 'Deux piles, onze opérations' },
}
