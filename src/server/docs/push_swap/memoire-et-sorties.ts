// Page « Mémoire et sorties » : matiere dans docs/ressources/push_swap-carte.md, concept 9, §1.6, §2.1, §2.2 (gemartin99), §2.3 et annexe A (fuite.c, §10 valgrind).
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35, valgrind 3.18.1, sous Rosetta) ;
// chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier) et lance UN SEUL valgrind :
// sous charge (plusieurs bancs en parallele), deux ou trois valgrind sous Rosetta dans une meme `verif` depassaient les 20 s.
// Une etape compile fuite.c (FUITE) ; les suivantes se lancent dans le meme dossier, leur `verif` recompile. Les numeros ==PID== sont remplaces par ==1== dans les sorties affichees.
// Citations : sujet v10.1 (chapitre IV), feuille de correction (copie wormav), manuel de valgrind (R6, version en ligne ; le banc se comporte comme decrit).
// Anti-corrige (carte 5.C) : fuite.c (annexe A, recopie tel quel) alloue un tableau d'int sans rapport avec une pile ; aucune struct, aucune fonction
// de liberation du projet, aucune lecture d'argument : le chemin « Error » est celui d'un programme jouet (cas 2). On dit QUAND un bloc reste alloue,
// jamais COMMENT le projet doit liberer. still reachable : meme decision que get_next_line, n'en laisser aucun. top est cite, pas mesure.
import type { DocsPage } from '../../../partage/docs.js'
import { exacte } from './sim.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const FUITE = `cd "$(mktemp -d)" && cat > fuite.c <<'EOF'
/* fuite.c : ce que valgrind voit selon la facon de quitter, et son code de retour.
   Cas 1 : malloc puis return 0 sans free.
   Cas 2 : malloc puis exit(1) depuis une autre fonction (sortie sur erreur).
   Cas 3 : malloc, pointeur ecrase, return 0.
   Cas 4 : malloc et free, return 0.  Rien a voir avec un tri. */
#include <stdlib.h>
#include <unistd.h>

static void	sortir_sur_erreur(void)
{
	write(2, "Error\\n", 6);
	exit(1);
}

int	main(int argc, char **argv)
{
	int	*t;

	if (argc < 2)
		return (0);
	t = malloc(100 * sizeof(int));
	if (!t)
		return (1);
	t[0] = 1;
	if (argv[1][0] == '2')
		sortir_sur_erreur();
	if (argv[1][0] == '3')
		t = NULL;
	if (argv[1][0] == '4')
		free(t);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -g fuite.c -o fuite`

const resume = (cas: string) => `echo "-- cas ${cas}"; valgrind --leak-check=full ./fuite ${cas} 2>&1 | grep -E 'Error|definitely lost:|still reachable:|All heap' | sed 's/^==[0-9]*== *//'`
// Commande affichee et sa verif : la verif repart d'un dossier neuf et recompile.
const lancer = (ligne: string, compiler: boolean) => ({ commande: compiler ? `${FUITE}\n${ligne}` : ligne, verif: `${FUITE}\n${ligne}` })

const CAS_1 = lancer(resume('1'), true)
const CAS_2 = lancer(resume('2'), false)
const CAS_3 = lancer(resume('3'), true)
const CAS_4 = lancer(resume('4'), false)
const CODE_SANS = lancer(`valgrind -q --leak-check=full ./fuite 1 2>/dev/null; echo "sans option : $?"`, false)
const CODE_AVEC = lancer(`valgrind -q --leak-check=full --error-exitcode=42 ./fuite 1 2>/dev/null; echo "avec --error-exitcode=42 : $?"`, false)
const ATTEINT_1 = lancer(`valgrind -q --leak-check=full --error-exitcode=42 ./fuite 2 2>&1; echo "code : $?"`, false)
const ATTEINT_2 = lancer(`valgrind -q --leak-check=full --errors-for-leak-kinds=all --error-exitcode=42 ./fuite 2 2>&1; echo "code : $?"`, false)
const ATTEINT_3 = lancer(`valgrind -q --leak-check=full --show-leak-kinds=all --errors-for-leak-kinds=all --error-exitcode=42 ./fuite 2 2>&1; echo "code : $?"`, false)

const SORTIE_CAS_1 = ['-- cas 1', 'definitely lost: 400 bytes in 1 blocks', 'still reachable: 0 bytes in 0 blocks']
const SORTIE_CAS_2 = ['-- cas 2', 'Error', 'definitely lost: 0 bytes in 0 blocks', 'still reachable: 400 bytes in 1 blocks']
const SORTIE_CAS_3 = ['-- cas 3', 'definitely lost: 400 bytes in 1 blocks', 'still reachable: 0 bytes in 0 blocks']
const SORTIE_CAS_4 = ['-- cas 4', 'All heap blocks were freed -- no leaks are possible']
const SORTIE_CODE_SANS = ['sans option : 0']
const SORTIE_CODE_AVEC = ['avec --error-exitcode=42 : 42']
const SORTIE_ATTEINT_1 = ['Error', 'code : 1']
const SORTIE_ATTEINT_2 = ['Error', 'code : 42']

const SORTIE_ATTEINT_3 = `Error
==1== 400 bytes in 1 blocks are still reachable in loss record 1 of 1
==1==    at 0x4848899: malloc (in /usr/libexec/valgrind/vgpreload_memcheck-amd64-linux.so)
==1==    by 0x1091FD: main (fuite.c:21)
==1==
code : 42`

const ATTENDU_ATTEINT_3 =
  '(?<![\\s\\S])Error\\n==\\d+== 400 bytes in 1 blocks are still reachable in loss record 1 of 1\\n==\\d+== +at 0x[0-9A-Fa-f]+: malloc \\([^)\\n]*\\)\\n==\\d+== +by 0x[0-9A-Fa-f]+: main \\(fuite\\.c:21\\)\\n==\\d+== *\\ncode : 42\\s*(?![\\s\\S])'

export const memoireEtSorties: DocsPage = {
  projet: 'push_swap',
  slug: 'memoire-et-sorties',
  titre: 'Mémoire et sorties',
  intro: `Après cette page, tu sauras compter les chemins par lesquels ton programme se termine, \`Error\` compris, ce que valgrind dit d'un bloc oublié selon que tu quittes par \`return\` ou par \`exit\`, et pourquoi un script qui ne regarde que le code de retour de valgrind ne voit aucune fuite. Comment ton programme libère sa mémoire reste ton travail.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'arguments-et-erreurs', titre: 'Lire les arguments' },
  mans: ['man 3 malloc', 'man 3 exit'],
  comprendre: [
    {
      type: 'encadre',
      ton: 'note',
      texte: `Le programme de cette page, \`fuite.c\`, alloue un tableau de 100 \`int\` et le perd de quatre façons. Il n'a **aucun** rapport avec une pile${N}: pas de liste, pas de lecture d'arguments, pas de fonction de libération à recopier. Son \`Error\` est celui d'un programme jouet. Les catégories de valgrind sont expliquées en détail dans [Mémoire et fuites](/comprendre/get_next_line/memoire-et-fuites) (get_next_line)${N}; ici, on ne garde que ce qui change quand un programme **s'arrête** sur une erreur.`,
    },

    { type: 'titre', id: 'exigences', texte: 'Ce que disent le sujet et la fiche' },
    {
      type: 'texte',
      texte: `Les règles communes du sujet${N}: «${N}All heap-allocated memory must be properly freed when necessary. Memory leaks will not be tolerated.${N}» La [feuille de correction](https://github.com/wormav/42_eval/tree/main/Cursus/Push_swap), dans sa copie publique, est plus sèche${N}: «${N}If there is one memory leak (or more), the final grade is 0.${N}» Elle demande aussi au correcteur de vérifier que «${N}Any memory allocated on the heap must be properly freed before the end of execution${N}», avec l'outil de son choix${N}: «${N}such as leaks, valgrind, or e_fence${N}». Et elle ajoute une consigne propre à push_swap${N}: «${N}Throughout the defence, pay attention to the amount of memory used by push_swap (using the command top for example) in order to detect any anomalies and ensure that allocated memory is properly freed.${N}»`,
    },
    {
      type: 'texte',
      texte: `Deux remarques. La fiche n'impose **pas** valgrind${N}: ton correcteur peut prendre \`top\`, \`leaks\` sur Mac, ou valgrind avec les options qu'il veut. Et \`top\` montre la mémoire d'un processus **pendant** qu'il tourne${N}: \`push_swap\` sur 500 nombres se termine trop vite pour qu'on l'y voie longtemps, et 400 octets oubliés ne s'y remarquent pas (une déduction, nous ne l'avons pas mesuré). \`top\` repère une anomalie grossière, une mémoire qui grimpe, ou ton \`checker\` qui attend sur l'entrée standard pendant que le correcteur tape. Pour un bloc oublié, il faut un outil qui compte à la fin.`,
    },

    { type: 'titre', id: 'chemins', texte: 'Tous les chemins de sortie' },
    {
      type: 'texte',
      texte: `Un programme qui lit des arguments ne se termine pas d'une seule façon. Fais la liste des tiens. **Aucun argument**${N}: rien à afficher, et sans doute rien d'alloué. **Fin normale**${N}: les opérations sont affichées, tout ce qui a servi doit être rendu. **\`Error\`**${N}: un argument refusé, un doublon, un dépassement${N}; souvent découvert **au milieu** de la lecture, quand une partie des nombres est déjà rangée en mémoire. **\`malloc\` qui rend \`NULL\`**${N}: rare, mais possible à chaque allocation${N}; si tu alloues un maillon par nombre, c'est 500 endroits pour 500 nombres (voir [Représenter une pile](/comprendre/push_swap/representer-une-pile)).`,
    },
    {
      type: 'texte',
      texte: `La règle tient en une phrase${N}: **chaque sortie libère ce qui a été alloué avant elle**. Le chemin \`Error\` n'est pas une exception, c'est un chemin comme un autre, et c'est celui que la fiche fait tester${N}: un paramètre non numérique, un doublon, un nombre «${N}greater than MAXINT${N}». Ce que deviennent les blocs déjà alloués quand \`malloc\` échoue en route, la page get_next_line le montre sur un exemple${N}; qui possède quel bloc, la page libft [Allocation et propriété](/comprendre/libft/allocation-et-propriete).`,
    },

    { type: 'titre', id: 'exit-ou-return', texte: 'Quitter par return ou par exit' },
    {
      type: 'texte',
      texte: `\`exit\` fait partie des fonctions autorisées. Il arrête le programme là où il est appelé, même au fond d'une fonction. C'est commode pour \`Error\`${N}: pas besoin de remonter les appels un par un. Mais \`exit\` ne libère rien de ce que tu as alloué. \`fuite.c\` compare deux sorties sans \`free\`${N}: le cas 1 revient de \`main\` par \`return (0)\`, le cas 2 appelle \`sortir_sur_erreur\`, qui écrit \`Error\` et fait \`exit(1)\`. On ne garde que le résumé de valgrind (le \`sed\` retire le préfixe \`==numéro==\`).`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: `Cas 1${N}: return sans free`,
          texte: `Compile \`fuite.c\`, puis lance le cas 1.`,
          prediction: {
            id: 'return-ou-exit',
            terminal: 'bash',
            commande: CAS_1.commande,
            placeholder: `Combien d'octets definitely lost, combien still reachable${N}?`,
            sortie: SORTIE_CAS_1.join('\n'),
            surligner: ['definitely lost: 400 bytes in 1 blocks'],
            explication: `Après \`return\`, la fonction \`main\` est finie${N}: \`t\` a disparu avec elle, plus aucun pointeur ne mène au bloc, il est **definitely lost**.`,
            verif: { commande: CAS_1.verif, attendu: exacte(SORTIE_CAS_1) },
          },
        },
        {
          titre: `Cas 2${N}: exit depuis une fonction`,
          texte: `Dans le même dossier, le cas 2${N}: le même oubli, mais la sortie passe par \`sortir_sur_erreur\`.`,
          prediction: {
            id: 'exit-sans-free',
            terminal: 'bash',
            commande: CAS_2.commande,
            placeholder: `Et maintenant${N}: definitely lost ou still reachable${N}?`,
            sortie: SORTIE_CAS_2.join('\n'),
            surligner: ['still reachable: 400 bytes in 1 blocks'],
            explication: `Les mêmes 400 octets, jamais libérés, rangés dans une autre catégorie. Après \`exit(1)\` appelé dans \`sortir_sur_erreur\`, \`main\` n'est jamais revenue${N}: \`t\` est encore sur la pile et pointe toujours vers le bloc, que valgrind trouve **still reachable**. C'est notre lecture des définitions du manuel de Memcheck (un pointeur vers le bloc existe encore, ou plus aucun), et ces deux mesures la confirment. Ce n'est pas mieux${N}: le bloc est toujours alloué à la fin, et la fiche veut tout libéré «${N}before the end of execution${N}». \`exit\` n'est pas le problème${N}; le problème, c'est ce qui n'a pas été rendu avant de l'appeler.`,
            verif: { commande: CAS_2.verif, attendu: exacte(SORTIE_CAS_2) },
          },
        },
      ],
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `«${N}Still reachable, ce n'est pas une fuite${N}»${N}: tu l'entendras. Au sens strict de valgrind, c'est vrai, l'adresse n'est pas perdue. Mais ton correcteur ne lit pas forcément la ligne «${N}definitely lost${N}» seule, et la page get_next_line montre des testers qui signalent tout bloc non libéré, atteignable ou non. Notre conseil, le même que pour get_next_line${N}: **n'en laisse aucun**, et vise «${N}All heap blocks were freed -- no leaks are possible${N}» sur chaque chemin.`,
    },

    { type: 'titre', id: 'code-de-retour', texte: 'Le code de retour de valgrind' },
    {
      type: 'texte',
      texte: `Un script qui lance valgrind sur ton programme veut souvent un verdict sans lire le rapport${N}: il regarde \`$?\`. Or le [manuel de valgrind](https://valgrind.org/docs/manual/manual-core.html), à l'option \`--error-exitcode\`${N}: «${N}When set to the default value (zero), the return value from Valgrind will always be the return value of the process being simulated.${N}» Par défaut, valgrind rend donc le code de **ton** programme, fuite ou pas. Le cas 1 rend 0 et perd 400 octets. On le lance deux fois avec \`-q\`, rapport jeté, en n'affichant que \`$?\`.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Sans option',
          texte: `Dans le dossier de \`fuite.c\`, le cas 1, rapport jeté.`,
          prediction: {
            id: 'code-sans-option',
            terminal: 'bash',
            commande: CODE_SANS.commande,
            placeholder: `Le code de retour de valgrind, sans option`,
            sortie: SORTIE_CODE_SANS.join('\n'),
            surligner: ['sans option : 0'],
            explication: `0${N}: le code de \`return (0)\`, comme si de rien n'était.`,
            verif: { commande: CODE_SANS.verif, attendu: exacte(SORTIE_CODE_SANS) },
          },
        },
        {
          titre: 'Avec --error-exitcode',
          texte: `Le même cas, avec \`--error-exitcode=42\`.`,
          prediction: {
            id: 'code-de-valgrind',
            terminal: 'bash',
            commande: CODE_AVEC.commande,
            placeholder: `Et avec \`--error-exitcode=42\`${N}?`,
            sortie: SORTIE_CODE_AVEC.join('\n'),
            surligner: [': 42'],
            explication: `Avec \`--error-exitcode=42\`, valgrind rend 42 dès qu'il a vu une erreur, et une fuite definitely lost en est une. C'est le piège du tester [gemartin99](https://github.com/gemartin99/Push-Swap-Tester)${N}: ses tests de fuite lancent \`valgrind --leak-check=full\` et lisent \`$?\` **sans** \`--error-exitcode\`, si bien qu'ils ne détectent rien${N}; une partie lance même valgrind sur \`checker_linux\` plutôt que sur ton \`push_swap\`. Un tester vert sur la mémoire ne prouve donc rien.`,
            verif: { commande: CODE_AVEC.verif, attendu: exacte(SORTIE_CODE_AVEC) },
          },
        },
      ],
    },
    {
      type: 'texte',
      texte: `Et sur le chemin \`Error\`${N}? Le cas 2 rend 1 lui-même, par \`exit(1)\`. Son bloc est still reachable, et pour valgrind, par défaut, ce n'est pas une «${N}error${N}»${N}: l'option \`--errors-for-leak-kinds\` vaut \`definite,possible\` (manuel de Memcheck, voir la page get_next_line). Trois lancements${N}: \`--error-exitcode=42\` seul, puis avec \`--errors-for-leak-kinds=all\`, puis en ajoutant \`--show-leak-kinds=all\`.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Premier lancement',
          texte: `\`--error-exitcode=42\` seul, sur le cas 2.`,
          prediction: {
            id: 'error-et-reachable',
            terminal: 'bash',
            commande: ATTEINT_1.commande,
            placeholder: `Le code de retour, et ce que valgrind affiche`,
            sortie: SORTIE_ATTEINT_1.join('\n'),
            surligner: ['code : 1'],
            explication: `1, le code du programme. Ce 1 est celui du programme, pas un verdict de valgrind${N}: avec \`--error-exitcode\` seul, un chemin \`Error\` qui ne libère rien rend le même code qu'un chemin \`Error\` qui libère tout.`,
            verif: { commande: ATTEINT_1.verif, attendu: exacte(SORTIE_ATTEINT_1) },
          },
        },
        {
          titre: 'Deuxième lancement',
          texte: `On ajoute \`--errors-for-leak-kinds=all\`.`,
          prediction: {
            id: 'reachable-compte',
            terminal: 'bash',
            commande: ATTEINT_2.commande,
            placeholder: `Le code de retour, et ce que valgrind affiche`,
            sortie: SORTIE_ATTEINT_2.join('\n'),
            surligner: ['code : 42'],
            explication: `42, le bloc compte enfin comme une erreur, mais \`-q\` n'affiche rien${N}: un échec sans explication.`,
            verif: { commande: ATTEINT_2.verif, attendu: exacte(SORTIE_ATTEINT_2) },
          },
        },
        {
          titre: 'Troisième lancement',
          texte: `On ajoute encore \`--show-leak-kinds=all\`.`,
          prediction: {
            id: 'reachable-affiche',
            terminal: 'bash',
            commande: ATTEINT_3.commande,
            placeholder: `Le code de retour, et ce que valgrind affiche`,
            sortie: SORTIE_ATTEINT_3,
            surligner: ['are still reachable', 'code : 42'],
            explication: `42 et le bloc, avec la ligne de son \`malloc\` (\`fuite.c:21\`, grâce à \`-g\`). Pour juger tes chemins de sortie avec un script, c'est cette combinaison qu'il te faut.`,
            verif: { commande: ATTEINT_3.verif, attendu: ATTENDU_ATTEINT_3 },
          },
        },
      ],
    },
    {
      type: 'texte',
      texte: `Le \`checker\` du bonus a un chemin de plus${N}: il lit les opérations sur l'entrée standard, et ce qu'il alloue pour les lire compte aussi, y compris quand une opération inconnue l'arrête sur \`Error\` en pleine lecture. Voir [Bonus${N}: le checker](/comprendre/push_swap/bonus-checker).`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'tableau', texte: 'Le tableau des sorties' },
    {
      type: 'texte',
      texte: `Avant de lancer valgrind sur ton programme, fais ce tableau sur papier. Il ne demande aucun code, seulement de relire le tien.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Les lignes', texte: `Une ligne par endroit où ton programme peut s'arrêter${N}: chaque \`return\` de \`main\`, chaque \`exit\`, chaque \`Error\`, chaque \`malloc\` dont tu testes le retour. Pour le bonus, ajoute les sorties du \`checker\`.` },
        { titre: 'Les colonnes', texte: `Pour chaque ligne${N}: ce qui est **déjà alloué** à ce moment (rien${N}? une partie des nombres${N}? les deux piles${N}?), et ce qui est **libéré** avant de sortir. Une case où les deux colonnes diffèrent est une fuite, definitely lost ou still reachable selon la façon de sortir.` },
        { titre: 'Le cas du milieu', texte: `Prends un \`Error\` découvert au troisième argument sur cinq${N}: qu'as-tu alloué pour les deux premiers${N}? Et si c'est le \`malloc\` du troisième qui rend \`NULL\`${N}?` },
      ],
    },

    { type: 'titre', id: 'deux-cas', texte: 'Les deux derniers cas de fuite.c' },
    {
      type: 'texte',
      texte: `Le cas 3 met \`t\` à \`NULL\` sans \`free\`, puis revient de \`main\`. Le cas 4 fait \`free(t)\` avant de revenir. Prédis le résumé de chacun, puis lance.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: `Cas 3${N}: pointeur écrasé`,
          texte: `Recompile \`fuite.c\` si tu as changé de dossier, puis lance le cas 3.`,
          prediction: {
            id: 'ecrase-ou-libere',
            terminal: 'bash',
            commande: CAS_3.commande,
            placeholder: `Le résumé de valgrind pour le cas 3`,
            sortie: SORTIE_CAS_3.join('\n'),
            surligner: ['definitely lost: 400 bytes in 1 blocks'],
            explication: `Mettre un pointeur à \`NULL\` ne libère rien${N}: le bloc reste alloué et plus personne ne connaît son adresse, definitely lost.`,
            verif: { commande: CAS_3.verif, attendu: exacte(SORTIE_CAS_3) },
          },
        },
        {
          titre: `Cas 4${N}: free`,
          texte: `Dans le même dossier, le cas 4.`,
          prediction: {
            id: 'libere',
            terminal: 'bash',
            commande: CAS_4.commande,
            placeholder: `Le résumé de valgrind pour le cas 4`,
            sortie: SORTIE_CAS_4.join('\n'),
            surligner: ['All heap blocks were freed'],
            explication: `Seul \`free\` rend la mémoire${N}; le cas 4 obtient la phrase que tu vises sur chaque chemin. L'ordre compte aussi${N}: \`free\` d'abord, puis \`NULL\` si tu veux, jamais l'inverse.`,
            verif: { commande: CAS_4.verif, attendu: exacte(SORTIE_CAS_4) },
          },
        },
      ],
    },

    { type: 'titre', id: 'ton-programme', texte: 'Sur ton push_swap' },
    {
      type: 'texte',
      texte: `Dans le dossier de ton projet, après \`make\` (avec \`-g\` si tu veux les numéros de ligne). Chaque commande doit finir sur «${N}All heap blocks were freed -- no leaks are possible${N}», ou sur «${N}in use at exit: 0 bytes in 0 blocks${N}».`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Fin normale', texte: `Une pile courte, puis une plus longue.`, commande: { terminal: 'bash', commande: `valgrind --leak-check=full --show-leak-kinds=all ./push_swap 3 2 1\nvalgrind --leak-check=full --show-leak-kinds=all ./push_swap $(shuf -i 0-999 -n 100)` } },
        { titre: 'Les chemins Error', texte: `Un doublon, un mot, un dépassement, chacun placé **après** des nombres valides, pour que ton programme ait déjà alloué quelque chose.`, commande: { terminal: 'bash', commande: `valgrind --leak-check=full --show-leak-kinds=all ./push_swap 4 2 7 1 1\nvalgrind --leak-check=full --show-leak-kinds=all ./push_swap 4 2 7 abc\nvalgrind --leak-check=full --show-leak-kinds=all ./push_swap 4 2 7 2147483648` } },
        { titre: 'Sans argument, et tes choix', texte: `Rien à afficher, rien à perdre. Puis tes cas ouverts de [Lire les arguments](/comprendre/push_swap/arguments-et-erreurs), quel que soit ton choix.`, commande: { terminal: 'bash', commande: `valgrind --leak-check=full --show-leak-kinds=all ./push_swap\nvalgrind --leak-check=full --show-leak-kinds=all ./push_swap "3 2 1"\nvalgrind --leak-check=full --show-leak-kinds=all ./push_swap ""` } },
        { titre: 'Un verdict par code de retour', texte: `Si tu écris ton propre script, voilà la ligne qui ne se laisse pas tromper${N}: 42 signifie un bloc encore alloué, quelle que soit sa catégorie.`, commande: { terminal: 'bash', commande: `valgrind -q --leak-check=full --errors-for-leak-kinds=all --error-exitcode=42 ./push_swap 4 2 7 1 1 2>/dev/null; echo $?` } },
      ],
    },
    {
      type: 'texte',
      texte: `**Ouvre le man.** \`man 3 exit\`${N}: DESCRIPTION, ce qu'\`exit\` fait avant de terminer (et ce qu'il ne fait pas). \`man 3 malloc\`${N}: RETURN VALUE. Pour valgrind, l'option \`--error-exitcode\` dans le [manuel de valgrind](https://valgrind.org/docs/manual/manual-core.html), et les catégories dans le [manuel de Memcheck](https://valgrind.org/docs/manual/mc-manual.html).`,
    },
  ],
  verifie: [
    {
      question: `Un programme fuit 400 octets et rend 0. Que rend \`valgrind --leak-check=full ./prog\`${N}?`,
      options: [
        `0, le code du programme`,
        `1, parce qu'une fuite a été trouvée`,
        `42, le code d'erreur par défaut de valgrind`,
      ],
      bonne: 0,
      explication: `«${N}When set to the default value (zero), the return value from Valgrind will always be the return value of the process being simulated.${N}» Sans \`--error-exitcode\`, valgrind rend le code du programme, ici 0. 42 n'est qu'une valeur choisie sur cette page.`,
      revoir: 'code-de-retour',
    },
    {
      question: `\`exit(1)\` est appelé dans une fonction alors qu'une variable de \`main\` pointe encore vers un bloc non libéré. Que dit valgrind${N}?`,
      options: [
        `Rien${N}: \`exit\` libère toute la mémoire du programme`,
        `«${N}still reachable${N}»${N}: le pointeur de \`main\` existe encore, mais le bloc n'est pas libéré`,
        `«${N}definitely lost${N}», comme après un \`return\``,
      ],
      bonne: 1,
      explication: `\`main\` n'est jamais revenue, sa variable pointe toujours vers le bloc${N}: still reachable. Au banc, le même oubli suivi d'un \`return\` de \`main\` donne definitely lost. Dans les deux cas, le bloc n'a pas été libéré.`,
      revoir: 'exit-ou-return',
    },
    {
      question: `La feuille de correction impose-t-elle valgrind pour chercher les fuites${N}?`,
      options: [
        `Oui, avec \`--leak-check=full\``,
        `Oui, mais seulement pour le bonus`,
        `Non${N}: elle cite \`top\`, et «${N}leaks, valgrind, or e_fence${N}» au choix du correcteur`,
      ],
      bonne: 2,
      explication: `Le correcteur choisit son outil. Une seule fuite trouvée, par n'importe lequel, et «${N}the final grade is 0${N}».`,
      revoir: 'exigences',
    },
    {
      question: `Ton programme trouve un doublon après avoir rangé trois nombres en mémoire. Faut-il libérer avant d'afficher \`Error\` et de quitter${N}?`,
      options: [
        `Non${N}: l'OS rend la mémoire de toute façon, donc ce n'est pas une fuite`,
        `Oui${N}: aucune fuite n'est tolérée, chemin \`Error\` compris`,
        `Seulement si tu quittes par \`return\` plutôt que par \`exit\``,
      ],
      bonne: 1,
      explication: `La fiche veut la mémoire libérée «${N}before the end of execution${N}», et le sujet ne tolère aucune fuite. Quitter par \`exit\` ne change que la catégorie dans le rapport${N}: still reachable au lieu de definitely lost.`,
      revoir: 'chemins',
    },
    {
      question: `Un script lance \`valgrind -q --leak-check=full --error-exitcode=42\` sur le chemin \`Error\` d'un programme qui quitte par \`exit(1)\` sans libérer. Quel code voit-il${N}?`,
      options: [
        `42, une fuite a été trouvée`,
        `0, parce que \`-q\` cache tout`,
        `1${N}: le bloc est still reachable, ce n'est pas une «${N}error${N}» par défaut`,
      ],
      bonne: 2,
      explication: `Par défaut, \`--errors-for-leak-kinds\` vaut \`definite,possible\`${N}: un bloc still reachable ne déclenche pas \`--error-exitcode\`, et valgrind rend le code du programme. Avec \`--errors-for-leak-kinds=all\`, il rend 42.`,
      revoir: 'code-de-retour',
    },
    {
      question: `Que fait \`t = NULL;\` sur un bloc alloué par \`malloc\`${N}?`,
      options: [
        `Rien sur le bloc${N}: il reste alloué, et son adresse est perdue`,
        `Il le libère, comme \`free(t)\``,
        `Il le rend still reachable`,
      ],
      bonne: 0,
      explication: `Le cas 3 de \`fuite.c\`${N}: «${N}definitely lost: 400 bytes in 1 blocks${N}». Seul \`free\` rend la mémoire.`,
      revoir: null,
    },
  ],
  defi: `Modification de soutenance${N}: ton correcteur te demande qu'un argument invalide n'arrête plus le programme, mais soit **ignoré**, avec un avertissement sur la sortie d'erreur${N}; les autres nombres sont triés normalement. Quels \`free\` changent de place${N}? Ce qui était alloué pour l'argument refusé, qui le libère maintenant, et quand${N}? Refais ton tableau des sorties${N}: quelles lignes disparaissent, lesquelles apparaissent${N}? Variante${N}: on te demande de quitter avec le code 2 sur un doublon et 3 sur un dépassement. Où se décide le code, et est-ce le même endroit que celui où tu libères${N}?`,
  precedent: { slug: 'representer-une-pile', titre: 'Représenter une pile' },
  suivant: { slug: 'bonus-checker', titre: `Bonus${N}: le checker` },
}
