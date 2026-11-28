// Page « Bonus : le checker » : matiere dans docs/ressources/push_swap-carte.md, concept 10, §1.4, §2.1 (fiche, bonus), §2.3, §5.B.2, §5.B.5, §5.C et annexe A (lecture.c, sim.awk).
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35, mawk) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// lecture.c ecrit sur stderr et le banc colle stdout puis stderr : chaque appel porte `2>&1` pour garder l'ordre d'affichage.
// Citations : sujet v10.1 (chapitre VIII), feuille de correction (copie wormav, partie Bonus, « intruction » tel quel), read(2) et pipe(7) (man-pages 5.10).
// Le terminal attend une saisie : `verif: null`, mesure via `script` (pseudo-terminal) au banc. checker_linux n'est pas execute (403 hors session).
// Anti-corrige (carte 5.C) : lecture.c (annexe A, recopie tel quel) affiche les octets recus sans decouper de lignes ; aucun code qui lit stdin
// ligne par ligne, qui reconnait une operation ou qui decide OK/KO/Error. Le simulateur ne dit pas si `a` est triee : l'etudiant lit l'etat final.
// Les seules suites rejouees sont celles du sujet ; derniere operation sans \n : laissee au choix (§5.B.5), comportement du binaire officiel inconnu.
import type { DocsPage } from '../../../partage/docs.js'
import { SIM, exacte } from './sim.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const LECTURE = `cd "$(mktemp -d)" && cat > lecture.c <<'EOF'
/* lecture.c : affiche ce que rend chaque read(0, buf, N) et les octets recus
   (\\n affiche \\n). Observe comment des operations arrivent sur stdin. */
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

int	main(int argc, char **argv)
{
	char	buf[4096];
	ssize_t	r;
	ssize_t	i;
	int		n;

	n = 4096;
	if (argc > 1)
		n = atoi(argv[1]);
	if (n < 1 || n > 4096)
		return (1);
	r = 1;
	while (r > 0)
	{
		r = read(0, buf, n);
		fprintf(stderr, "read -> %zd [", r);
		i = 0;
		while (i < r)
		{
			if (buf[i] == '\\n')
				fprintf(stderr, "\\\\n");
			else
				fputc(buf[i], stderr);
			i++;
		}
		fprintf(stderr, "]\\n");
	}
	return (0);
}
EOF
cc -Wall -Wextra -Werror lecture.c -o lecture`

const EXEMPLES = `cd "$(mktemp -d)" && ${SIM}
printf 'rra\\npb\\nsa\\nrra\\npa\\n' | awk -f sim.awk -v PILE="3 2 1 0"
printf 'sa\\nrra\\npb\\n' | awk -f sim.awk -v PILE="3 2 1 0"`

const UN_READ = `${LECTURE}
printf 'sa\\npb\\npa\\n' | ./lecture 2>&1
printf 'sa\\npb\\npa\\n' | ./lecture 4 2>&1`

const LENT = `${LECTURE}
(printf 'sa\\n'; sleep 1; printf 'p'; sleep 1; printf 'b\\n') | ./lecture 2>&1`

const CLAVIER = `${LECTURE}
./lecture`

const SANS_NL = `${LECTURE}
printf 'sa\\npb' | ./lecture 2>&1`

const VIDE = `${LECTURE}
${SIM}
./lecture < /dev/null 2>&1
awk -f sim.awk -v PILE="0 1 2" < /dev/null`

const ESPACES = `${LECTURE}
${SIM}
printf 'sa \\n\\npb\\n' | ./lecture 2>&1
printf 'sa \\n\\npb\\n' | awk -f sim.awk -v PILE="2 1" 2>/dev/null; echo "code $?"`

const SORTIE_EXEMPLES = [
  'final     a: 0 1 2 3  |  b:',
  'operations : 5 ( sa=1 pa=1 pb=1 rra=2 )',
  'final     a: 2 3 1  |  b: 0',
  'operations : 3 ( sa=1 pb=1 rra=1 )',
]
const SORTIE_UN_READ = ['read -> 9 [sa\\npb\\npa\\n]', 'read -> 0 []', 'read -> 4 [sa\\np]', 'read -> 4 [b\\npa]', 'read -> 1 [\\n]', 'read -> 0 []']
const SORTIE_LENT = ['read -> 3 [sa\\n]', 'read -> 1 [p]', 'read -> 2 [b\\n]', 'read -> 0 []']
const SORTIE_SANS_NL = ['read -> 5 [sa\\npb]', 'read -> 0 []']
const SORTIE_VIDE = ['read -> 0 []', 'final     a: 0 1 2  |  b:', 'operations : 0 ( )']
const SORTIE_ESPACES = ['read -> 8 [sa \\n\\npb\\n]', 'read -> 0 []', 'ligne 1 : operation inconnue [sa ]', 'code 2']

export const bonusChecker: DocsPage = {
  projet: 'push_swap',
  slug: 'bonus-checker',
  titre: `Bonus${N}: le checker`,
  intro: `Après cette page, tu sauras ce que ton \`checker\` doit écrire, au mot près et sur quelle sortie, pourquoi un \`read\` ne rend pas une opération entière, comment ton programme apprend que les opérations sont finies (fin du pipe ou CTRL+D), et ce que le simulateur des autres pages ne fait pas à ta place. Lire les lignes, reconnaître les opérations et juger restent ton travail.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'mesurer-et-verifier', titre: 'Mesurer et vérifier' },
  mans: ['man 2 read', 'man 7 pipe'],
  comprendre: [
    {
      type: 'encadre',
      ton: 'note',
      texte: `Le programme de cette page, \`lecture.c\`, appelle \`read\` sur l'entrée standard et affiche les octets reçus, \`\\n\` compris, **sans** les découper en lignes. Il ne reconnaît aucune opération et ne juge rien. Ce que rend \`read\` sur un fichier, un pipe ou un terminal est expliqué dans [File descriptors et read](/comprendre/get_next_line/fd-et-read) (get_next_line)${N}; ici, on regarde ce que ça change quand ce qui arrive est une suite d'opérations.`,
    },

    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet demande' },
    {
      type: 'texte',
      texte: `Le chapitre VIII${N}: «${N}Write a program named checker that takes as an argument the stack a formatted as a list of integers. The first argument should be at the top of the stack (be careful about the order). If no argument is given, it stops and displays nothing.${N}» Puis${N}: «${N}It will then wait and read instructions from the standard input, with each instruction followed by '\\n'. Once all the instructions have been read, the program has to execute them on the stack received as an argument.${N}» Les fonctions autorisées sont celles de \`push_swap\`${N}: «${N}read, write, malloc, free, exit${N}», ta libft et ton ft_printf. \`read\` est la seule qui lit.`,
    },
    {
      type: 'texte',
      texte: `Le \`checker\` a donc deux entrées${N}: la pile, en arguments, avec les mêmes pièges que pour \`push_swap\` (voir [Lire les arguments](/comprendre/push_swap/arguments-et-erreurs)), et les opérations, sur l'entrée standard, qui arrivent d'un pipe (\`./push_swap $ARG | ./checker $ARG\`) ou de ton clavier. Le sujet ajoute${N}: «${N}You DO NOT have to reproduce the exact same behavior as the provided binary. It is mandatory to manage errors but it is up to you to decide how you want to parse the arguments.${N}»`,
    },

    { type: 'titre', id: 'verdicts', texte: `OK, KO, Error${N}: au mot près` },
    {
      type: 'texte',
      texte: `Trois réponses possibles, et le sujet fixe chacune${N}: le texte, le \`\\n\`, la sortie.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'OK, sur la sortie standard', texte: `«${N}If after executing those instructions, the stack a is actually sorted and the stack b is empty, then the program must display "OK" followed by a '\\n' on the standard output.${N}» Les **deux** conditions${N}: \`a\` triée et \`b\` vide.` },
        { titre: 'KO, sur la sortie standard', texte: `«${N}In every other case, it must display "KO" followed by a '\\n' on the standard output.${N}» \`a\` triée mais un nombre resté dans \`b\`${N}: \`KO\`.` },
        { titre: 'Error, sur la sortie d\'erreur', texte: `«${N}In case of error, you must display "Error" followed by a '\\n' on the standard error. Errors include for example: some arguments are not integers, some arguments are bigger than an integer, there are duplicates, an instruction doesn't exist and/or is incorrectly formatted.${N}»` },
      ],
    },
    {
      type: 'texte',
      texte: `\`OK\`, pas \`ok\` ni \`Ok\`${N}; \`Error\`, pas \`error\` ni \`Error: doublon\`. Un script de test compare des chaînes, pas des intentions. La [feuille de correction](https://github.com/wormav/42_eval/tree/main/Cursus/Push_swap) teste le bonus avec les quatre cas de gestion d'erreurs de \`push_swap\` (dont l'appel sans argument, qui ne doit rien afficher), puis deux erreurs propres au checker${N}: «${N}write an action that doesn't exist during the instruction phase${N}» et «${N}write an action with one or several spaces before and/or after the action${N}», les deux attendues en \`Error\`. Ses «${N}Right tests${N}» commencent par \`./checker 0 1 2\` suivi de CTRL+D, sans aucune instruction${N}: \`OK\`. Une pile déjà triée et zéro opération, c'est une réussite.`,
    },

    { type: 'titre', id: 'simulateur', texte: 'Ce que le simulateur ne fait pas' },
    {
      type: 'texte',
      texte: `Le simulateur des autres pages (\`sim.awk\`, présenté dans la [Vue d'ensemble](/comprendre/push_swap/vue-ensemble)) applique une suite et affiche les piles. Il ne dit **pas** si \`a\` est triée${N}: juger, c'est le travail du \`checker\`. Rejoue les deux exemples du sujet${N}: \`./checker 3 2 1 0\` avec \`rra\`, \`pb\`, \`sa\`, \`rra\`, \`pa\`, puis avec \`sa\`, \`rra\`, \`pb\`.`,
    },
    {
      type: 'prediction',
      id: 'exemples-du-sujet',
      terminal: 'bash',
      commande: EXEMPLES,
      placeholder: `L'état final de chaque suite, et ce que ton checker devrait répondre`,
      sortie: SORTIE_EXEMPLES.join('\n'),
      surligner: ['a: 0 1 2 3  |  b:', 'b: 0'],
      explication: `Première suite${N}: \`a\` vaut \`0 1 2 3\` du sommet au fond, \`b\` est vide, le sujet affiche \`OK\`. Seconde${N}: \`a\` vaut \`2 3 1\` et \`0\` est resté dans \`b\`${N}: deux raisons pour \`KO\`, celui du sujet. C'est toi qui l'as lu${N}; le simulateur s'est arrêté au compte. Trois choses qu'il fait sans toi et que ton \`checker\` doit faire en C${N}: **découper les lignes** (awk reçoit ses lignes déjà découpées, alors que \`read\` te donne des octets), **refuser** ce qui n'est pas une opération en écrivant \`Error\` sur la sortie d'erreur (le simulateur écrit sa propre phrase sur la sortie standard et rend 2), et **juger** l'état final.`,
      verif: { commande: EXEMPLES, attendu: exacte(SORTIE_EXEMPLES) },
    },

    { type: 'titre', id: 'morceaux', texte: 'Un read ne rend pas une opération' },
    {
      type: 'texte',
      texte: `Trois opérations, \`sa\`, \`pb\`, \`pa\`, chacune suivie de son \`\\n\`${N}: 9 octets dans un pipe. \`lecture\` les lit d'abord avec des \`read\` de 4096 octets (sans argument), puis de 4. Chaque ligne affiche le retour de \`read\` et, entre crochets, les octets reçus, un \`\\n\` affiché \`\\n\`.`,
    },
    {
      type: 'prediction',
      id: 'un-read-plusieurs',
      terminal: 'bash',
      commande: UN_READ,
      placeholder: `Combien de read pour chaque lancement, et où tombent les coupures${N}?`,
      sortie: SORTIE_UN_READ.join('\n'),
      surligner: ['[sa\\npb\\npa\\n]', '[sa\\np]', '[b\\npa]'],
      explication: `Avec 4096, un seul \`read\` rend les **trois** opérations d'un coup${N}: \`read\` ne s'arrête pas au premier \`\\n\`. Avec 4, le premier \`read\` rend \`sa\`, son \`\\n\` et le \`p\` de \`pb\`${N}; le deuxième, le \`b\`, un \`\\n\` et \`pa\`${N}; le troisième, le dernier \`\\n\` seul. Aucun morceau ne correspond à une opération. Si ton \`checker\` jugeait chaque morceau comme une opération, \`p\` et \`b\` seraient deux erreurs, et \`sa\\np\` une troisième.`,
      verif: { commande: UN_READ, attendu: exacte(SORTIE_UN_READ) },
    },
    {
      type: 'texte',
      texte: `La taille demandée n'est pas la seule cause. Dans un pipe, \`read\` rend ce qui est déjà arrivé. Ici, l'écrivain envoie \`sa\` et son \`\\n\`, attend une seconde, envoie \`p\`, attend encore, puis \`b\` et le \`\\n\`. \`lecture\` demande 4096 octets à chaque appel.`,
    },
    {
      type: 'prediction',
      id: 'ecrivain-lent',
      terminal: 'bash',
      commande: LENT,
      placeholder: `Ce que rend chaque read, alors que 4096 octets sont demandés`,
      sortie: SORTIE_LENT.join('\n'),
      surligner: ['read -> 1 [p]'],
      explication: `\`pb\` arrive en deux \`read\`${N}: \`p\`, puis \`b\` et son \`\\n\`. Le man de \`pipe\` le dit${N}: «${N}there is no concept of message boundaries${N}». Dans \`./push_swap $ARG | ./checker $ARG\`, la façon dont ton \`push_swap\` écrit (un \`write\` par opération ou un grand tampon) et le moment où le \`checker\` lit décident des coupures${N}; nous ne l'avons pas mesuré, et ton \`checker\` ne doit pas en dépendre. Reconstituer des lignes à partir de morceaux, c'est exactement le problème de get_next_line${N}: les pages [Ligne, dernière ligne et fichier vide](/comprendre/get_next_line/ligne-et-fin-de-fichier) et [Lire peu, sans revenir en arrière](/comprendre/get_next_line/lire-sans-revenir-en-arriere) en posent les questions. Réutiliser ton get_next_line (s'il est dans ta libft) ou écrire autre chose, c'est ton choix, à défendre.`,
      verif: { commande: LENT, attendu: exacte(SORTIE_LENT) },
    },

    { type: 'titre', id: 'fin', texte: `La fin des opérations${N}: read rend 0` },
    {
      type: 'texte',
      texte: `«${N}Once all the instructions have been read${N}»${N}: ton \`checker\` doit savoir quand il n'y en a plus. Aucun mot spécial ne l'annonce${N}; c'est \`read\` qui rend 0, «${N}zero indicates end of file${N}». Dans un pipe, ça arrive quand \`push_swap\` se termine et ferme son côté. Au clavier, c'est CTRL+D. La fiche le rappelle au correcteur${N}: «${N}Don't forget to press CTRL+D to stop reading during the intruction phase.${N}» Lance \`lecture\` sans redirection, tape \`sa\`, Entrée, \`pb\`, Entrée, puis CTRL+D sur la ligne vide.`,
    },
    {
      type: 'prediction',
      id: 'au-clavier',
      terminal: 'bash',
      commande: CLAVIER,
      placeholder: 'Ce que rend chaque read, ligne par ligne',
      sortie: 'sa\nread -> 3 [sa\\n]\npb\nread -> 3 [pb\\n]\nread -> 0 []',
      surligner: ['read -> 3 [sa\\n]', 'read -> 0 []'],
      explication: `Un \`read\` par Entrée, \`\\n\` compris, puis 0 au CTRL+D. Les lignes \`sa\` et \`pb\` seules sont l'écho de ta frappe par le terminal, pas une sortie de \`lecture\`. Tant que tu n'as pas fait CTRL+D, le programme attend${N}: ce n'est pas une boucle infinie, c'est \`read\` qui bloque. Au clavier, chaque \`read\` tombe juste sur une opération${N}; un \`checker\` testé seulement ainsi peut donc sembler juste et casser dans un pipe.`,
      verif: null,
      noteVerif: `Le terminal attend une saisie au clavier${N}: la commande ne peut pas tourner seule au banc. Mesuré à travers \`script\` (un vrai pseudo-terminal) dans l'image amd64 du banc, avec les retours 3, 3 et 0${N}; CTRL+D n'apparaît pas dans la sortie.`,
    },

    { type: 'titre', id: 'dernier-n', texte: 'Une dernière opération sans \\n' },
    {
      type: 'texte',
      texte: `Le sujet écrit «${N}each instruction followed by '\\n'${N}». Que faire si le dernier \`pb\` n'a pas le sien${N}? \`printf\` sans \`\\n\` final le fabrique.`,
    },
    {
      type: 'prediction',
      id: 'sans-dernier-n',
      terminal: 'bash',
      commande: SANS_NL,
      placeholder: `Ce que reçoit lecture, et ce qui manque`,
      sortie: SORTIE_SANS_NL.join('\n'),
      surligner: ['[sa\\npb]'],
      explication: `5 octets, puis 0${N}: \`pb\` est arrivé, mais rien ne le termine, sauf la fin du fichier. Le sujet ne tranche pas explicitement. «${N}followed by '\\n'${N}» plaide pour \`Error\`, «${N}incorrectly formatted${N}»${N}; accepter \`pb\` est aussi défendable, et c'est ce que fait le simulateur, qui compte 2 opérations pour cette entrée (voir [Mesurer et vérifier](/comprendre/push_swap/mesurer-et-verifier)). Ce que fait le \`checker_linux\` officiel ici, nous ne le savons pas${N}: il n'a pas été exécuté pour ces pages, et le sujet dit que tu n'as pas à l'imiter. **Choisis, écris ton choix, et sache le défendre.**`,
      verif: { commande: SANS_NL, attendu: exacte(SORTIE_SANS_NL) },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Ce cas n'arrive pas seulement par \`printf\`. Au clavier, si ton correcteur tape \`pb\` puis CTRL+D **sans** Entrée, le terminal transmet \`pb\` sans \`\\n\`${N}; un second CTRL+D fait rendre 0 (l'onglet Essaie le montre). Si tu refuses la dernière opération sans \`\\n\`, ton \`checker\` répondra \`Error\` à cette frappe${N}: prépare la phrase qui l'explique.`,
    },

    { type: 'titre', id: 'quand-error', texte: 'Quand répondre Error' },
    {
      type: 'texte',
      texte: `Le sujet dit **quoi** refuser, pas **quand**. Trois moments à décider. **Sans argument**${N}: «${N}it stops and displays nothing${N}», donc sans attendre d'opérations. **Argument invalide**${N}: si ton \`checker\` lit d'abord l'entrée standard, au clavier, le correcteur devra faire CTRL+D avant de voir \`Error\` pour un doublon${N}; vérifier les arguments avant de lire évite cette attente (une déduction, le sujet ne fixe pas l'ordre). **Opération invalide au milieu**${N}: t'arrêtes-tu tout de suite, ou lis-tu jusqu'au 0${N}? Le sujet se tait. Dans les deux cas, ce que tu as déjà alloué (la pile, les opérations lues) doit être libéré avant de sortir${N}: voir [Mémoire et sorties](/comprendre/push_swap/memoire-et-sorties).`,
    },
    {
      type: 'texte',
      texte: `Et qu'est-ce qu'une opération «${N}incorrectly formatted${N}»${N}? La fiche répond pour les espaces autour (\`Error\`). Une ligne vide n'est aucune des onze opérations${N}: d'après «${N}an instruction doesn't exist${N}», c'est \`Error\` aussi (une lecture du sujet). Majuscules, tabulation, \`\\r\` d'un fichier écrit sous Windows${N}: même question, même réponse si tu t'en tiens aux onze noms exacts de [Deux piles, onze opérations](/comprendre/push_swap/piles-et-operations).`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** \`man 2 read\`${N}: RETURN VALUE, le 0 de fin de fichier. \`man 7 pipe\`${N}: «${N}I/O on pipes and FIFOs${N}», pour les morceaux et la fin du pipe. En ligne, la version du banc${N}: [read(2)](https://manpages.ubuntu.com/manpages/jammy/man2/read.2.html), [pipe(7)](https://manpages.ubuntu.com/manpages/jammy/man7/pipe.7.html).`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'zero-operation', texte: 'Zéro opération' },
    {
      type: 'texte',
      texte: `Le «${N}Right test${N}» de la fiche${N}: \`./checker 0 1 2\`, puis CTRL+D tout de suite. \`< /dev/null\` donne la même entrée sans clavier. Prédis le premier \`read\` de \`lecture\`, puis ce qu'affiche le simulateur sur la pile \`0 1 2\`.`,
    },
    {
      type: 'prediction',
      id: 'aucune-operation',
      terminal: 'bash',
      commande: VIDE,
      placeholder: `Le premier read, puis l'état et le compte du simulateur`,
      sortie: SORTIE_VIDE.join('\n'),
      surligner: ['read -> 0 []', 'operations : 0 ( )'],
      explication: `Le **premier** \`read\` rend 0${N}: aucune opération, et c'est une entrée valide. La pile n'a pas bougé, \`a\` vaut \`0 1 2\` et \`b\` est vide${N}: la fiche attend \`OK\`. Si ton \`checker\` exige au moins une opération, ou n'affiche rien quand il n'en lit aucune, il échoue au premier «${N}Right test${N}».`,
      verif: { commande: VIDE, attendu: exacte(SORTIE_VIDE) },
    },

    { type: 'titre', id: 'ce-qui-arrive', texte: 'Une espace et une ligne vide' },
    {
      type: 'texte',
      texte: `L'entrée \`sa \` (une espace après), une ligne vide, puis \`pb\`. Qu'est-ce que \`lecture\` reçoit${N}? Et que fait le simulateur de la même entrée${N}?`,
    },
    {
      type: 'prediction',
      id: 'espaces-et-ligne-vide',
      terminal: 'bash',
      commande: ESPACES,
      placeholder: `Les octets reçus, puis la réponse du simulateur et son code de retour`,
      sortie: SORTIE_ESPACES.join('\n'),
      surligner: ['[sa \\n\\npb\\n]', 'code 2'],
      explication: `\`read\` rend les 8 octets tels quels${N}: l'espace, puis deux \`\\n\` collés, la ligne vide. Rien ne les signale${N}; c'est ton \`checker\` qui doit les voir. Le simulateur s'arrête à la ligne 1, mais sa phrase va sur la sortie **standard** et il rend 2${N}: le sujet veut \`Error\` sur la sortie d'**erreur**. La fiche attend \`Error\` pour l'espace${N}; pour la ligne vide, c'est ta lecture du sujet.`,
      verif: { commande: ESPACES, attendu: exacte(SORTIE_ESPACES) },
    },

    { type: 'titre', id: 'ctrl-d', texte: 'CTRL+D au milieu d\'une ligne' },
    {
      type: 'prediction',
      id: 'ctrl-d-en-milieu',
      terminal: 'bash',
      commande: CLAVIER,
      placeholder: `Tape \`pb\`, puis CTRL+D sans Entrée, puis CTRL+D encore. Que rend chaque read${N}?`,
      sortie: 'pbread -> 2 [pb]\nread -> 0 []',
      surligner: ['read -> 2 [pb]'],
      explication: `Le premier CTRL+D transmet ce qui est tapé, \`pb\`, **sans** \`\\n\`${N}: \`read\` rend 2. Le second, sur une ligne désormais vide, fait rendre 0. C'est l'entrée \`printf 'sa\\npb'\` de l'onglet Comprendre, fabriquée au clavier. Ce que ton \`checker\` en fait dépend de ton choix sur la dernière opération sans \`\\n\`.`,
      verif: null,
      noteVerif: `Saisie au clavier${N}: mesuré à travers \`script\` (pseudo-terminal) dans l'image amd64 du banc, retours 2 puis 0${N}; l'écho \`pb\` et la première ligne de \`lecture\` se collent, faute d'Entrée.`,
    },

    { type: 'titre', id: 'ton-checker', texte: 'Sur ton checker' },
    {
      type: 'texte',
      texte: `Dans le dossier de ton projet, après \`make bonus\`. Écris d'abord, pour chaque commande, ce que ton \`checker\` doit répondre, puis lance. \`2>/dev/null\` cache la sortie d'erreur${N}: un \`Error\` qui disparaît alors est bien sur la bonne sortie.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Les exemples du sujet', texte: `\`OK\`, \`KO\`, puis deux \`Error\`.`, commande: { terminal: 'bash', commande: `printf 'rra\\npb\\nsa\\nrra\\npa\\n' | ./checker 3 2 1 0\nprintf 'sa\\nrra\\npb\\n' | ./checker 3 2 1 0\n./checker 3 2 one 0 < /dev/null\n./checker "" 1 < /dev/null` } },
        { titre: 'Les bonnes sorties', texte: `Rien ne doit s'afficher pour la première ligne, \`OK\` pour la seconde.`, commande: { terminal: 'bash', commande: `printf 'sx\\n' | ./checker 2 1 2>/dev/null\nprintf 'sa\\n' | ./checker 2 1 2>/dev/null` } },
        { titre: 'Les opérations mal écrites', texte: `L'espace et la ligne vide, puis ton choix pour la dernière opération sans \`\\n\`.`, commande: { terminal: 'bash', commande: `printf 'sa \\n' | ./checker 2 1\nprintf 'sa\\n\\n' | ./checker 2 1\nprintf 'sa' | ./checker 2 1` } },
        { titre: 'Des morceaux', texte: `La même opération coupée en deux \`read\`${N}: la réponse doit être celle de \`printf 'pb\\npa\\n'\`.`, commande: { terminal: 'bash', commande: `(printf 'p'; sleep 0.3; printf 'b\\np'; sleep 0.3; printf 'a\\n') | ./checker 1 2 3\nprintf 'pb\\npa\\n' | ./checker 1 2 3` } },
        { titre: 'Au clavier', texte: `\`./checker 0 1 2\` puis CTRL+D tout de suite${N}: \`OK\`. La fiche donne aussi une suite de 8 opérations sur \`0 9 1 8 2\`, qui doit donner \`OK\`${N}; ton correcteur la tapera. Pour t'entraîner au clavier, tape une suite courte à toi, une opération par ligne, puis CTRL+D.` },
        { titre: 'Avec ton push_swap et la mémoire', texte: `Ton \`checker\` doit répondre comme celui de l'intra sur la même pile. Puis valgrind sur un chemin \`Error\` découvert en pleine lecture.`, commande: { terminal: 'bash', commande: `ARG=$(shuf -i 0-9999 -n 100 | tr '\\n' ' ')\n./push_swap $ARG | ./checker $ARG\n./push_swap $ARG | ./checker_linux $ARG\nprintf 'sa\\npb\\nxx\\npa\\n' | valgrind --leak-check=full --show-leak-kinds=all ./checker 3 2 1` } },
      ],
    },
  ],
  verifie: [
    {
      question: `\`./checker 0 1 2\`, puis CTRL+D tout de suite, sans aucune opération. Que doit-il répondre${N}?`,
      options: [`\`Error\`${N}: il faut au moins une opération`, `Rien`, `\`OK\``],
      bonne: 2,
      explication: `C'est le premier «${N}Right test${N}» de la fiche${N}: \`a\` est déjà triée et \`b\` vide, donc \`OK\`. Le premier \`read\` rend 0, et zéro opération est une entrée valide.`,
      revoir: 'verdicts',
    },
    {
      question: `Dans un pipe, \`read(0, buf, 4)\` sur \`sa\\npb\\npa\\n\`. Que rend le premier appel${N}?`,
      options: [`\`sa\\np\`${N}: 4 octets, sans souci des opérations`, `\`sa\\n\`${N}: \`read\` s'arrête au \`\\n\``, `\`sa\`${N}: une opération, sans son \`\\n\``],
      bonne: 0,
      explication: `\`read\` rend jusqu'à 4 octets, quels qu'ils soient. Mesuré au banc${N}: \`sa\\np\`, puis \`b\\npa\`, puis \`\\n\`.`,
      revoir: 'morceaux',
    },
    {
      question: `Après les opérations, \`a\` est triée mais un nombre est resté dans \`b\`. Que répond le checker${N}?`,
      options: [`\`OK\`${N}: \`a\` est triée`, `\`KO\``, `\`Error\``],
      bonne: 1,
      explication: `\`OK\` exige «${N}the stack a is actually sorted and the stack b is empty${N}». Sinon, «${N}In every other case${N}», \`KO\`. \`Error\` est réservé aux entrées invalides.`,
      revoir: 'verdicts',
    },
    {
      question: `\`./checker 2 1\`, puis \`sa \` (avec une espace) et Entrée. Que doit-il faire${N}?`,
      options: [`Appliquer \`sa\` en ignorant l'espace`, `Écrire \`KO\``, `Écrire \`Error\` sur la sortie d'erreur`],
      bonne: 2,
      explication: `La fiche attend \`Error\` pour «${N}an action with one or several spaces before and/or after the action${N}», et le sujet veut \`Error\` «${N}on the standard error${N}».`,
      revoir: 'verdicts',
    },
    {
      question: `Comment ton checker sait-il que les opérations sont finies${N}?`,
      options: [`\`read\` rend 0${N}: fin du pipe, ou CTRL+D au clavier`, `Une ligne vide marque la fin`, `\`read\` rend un morceau plus petit que la taille demandée`],
      bonne: 0,
      explication: `«${N}zero indicates end of file${N}». Un morceau court n'est pas une fin (l'écrivain lent rend 1 octet au milieu), et une ligne vide n'est pas une opération.`,
      revoir: 'fin',
    },
    {
      question: `L'entrée se termine par \`pb\` sans \`\\n\`. Que dit le sujet${N}?`,
      options: [`Qu'il faut l'accepter`, `Il ne tranche pas explicitement${N}: «${N}each instruction followed by '\\n'${N}» plaide pour \`Error\`, à toi de choisir et de défendre`, `Qu'il faut faire comme le binaire fourni`],
      bonne: 1,
      explication: `Le sujet dit même l'inverse de la troisième réponse${N}: «${N}You DO NOT have to reproduce the exact same behavior as the provided binary.${N}» Accepter ou refuser se défend${N}; ce qui compte, c'est de savoir pourquoi.`,
      revoir: 'dernier-n',
    },
    {
      question: `Que fait ton checker que le simulateur de ces pages ne fait pas${N}?`,
      options: [`Il applique les opérations aux deux piles`, `Il compte les opérations`, `Il découpe les octets de \`read\` en lignes, écrit \`Error\` sur la sortie d'erreur et juge \`OK\` ou \`KO\``],
      bonne: 2,
      explication: `Le simulateur applique et compte${N}; awk lui donne des lignes toutes faites, il signale une opération inconnue sur la sortie standard et ne rend aucun verdict.`,
      revoir: 'simulateur',
    },
  ],
  defi: `Modification de soutenance${N}: ton correcteur te demande une option \`-v\` qui affiche l'état des deux piles après chaque opération. Sur quelle sortie l'écris-tu, pour que \`OK\` ou \`KO\` reste la seule ligne de la sortie standard${N}? Variante${N}: fais accepter à ton \`checker\` une opération par ligne **ou** plusieurs séparées par des espaces (\`sa pb\`). Qu'est-ce qui change dans ta lecture, et que deviennent tes réponses à \`sa \` et à la ligne vide${N}?`,
  precedent: { slug: 'memoire-et-sorties', titre: 'Mémoire et sorties' },
  suivant: null,
}
