// Page « Mémoire et fuites » : matiere dans docs/ressources/get_next_line-carte.md, concept 7, §2.3 et §5.B.2.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35, valgrind 3.18.1, sous Rosetta, ~1 s par lancement de valgrind) ;
// chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier). macOS : `leaks --atExit` (Apple clang 17), cite seulement quand il a ete lance.
// Citations : sujet v14.3, feuille de correction (copie wormav), malloc(3) et getline(3) 5.10, manuel Memcheck et manuel de valgrind (version en ligne ;
// le banc se comporte comme decrit). Tripouille (3993f23 : Makefile, utils/gnl.cpp, utils/leaks.cpp) et fsoares (francinette b828ca5 : file_utils.c,
// utils/malloc_mock.c, README) relus dans leur depot.
// §5.B.2 : still reachable = pas une fuite au sens strict, mais a eviter ; on dit QUAND un bloc reste atteignable, jamais COMMENT le code doit liberer son etat.
// Les exemples de fuites utilisent getline, fopen, un tableau de scores garde par une static (annexe A) ou un malloc quelconque.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const LIGNE = `cd "$(mktemp -d)" && printf 'un\\ndeux\\ntrois\\n' > f && cat > ligne.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>

int	main(void)
{
	FILE	*f;
	char	*ligne;
	size_t	cap;

	f = fopen("f", "r");
	if (f == NULL)
		return (1);
	ligne = NULL;
	cap = 0;
	getline(&ligne, &cap, f);
	printf("%s", ligne);
#ifdef LIBERER
	free(ligne);
#endif
	fclose(f);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -g ligne.c && valgrind -q --leak-check=full ./a.out 2>&1
echo "--- avec free"
cc -Wall -Wextra -Werror -g -D LIBERER ligne.c && valgrind -q --leak-check=full ./a.out 2>&1`

const DEUX_SRC = `cd "$(mktemp -d)" && cat > deux.c <<'EOF'
#include <stdlib.h>

static int	*scores(void)
{
	static int	*tableau;

	if (tableau == NULL)
		tableau = malloc(10 * sizeof(int));
	return (tableau);
}

int	main(void)
{
	char	*p;

	scores();
	p = malloc(42);
	p = malloc(43);
	free(p);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -g deux.c`

const DEUX = `${DEUX_SRC}
valgrind --leak-check=full --show-leak-kinds=all ./a.out 2>&1 | grep -E 'are (definitely|still)|definitely lost:|still reachable:' | sed 's/^==[0-9]*== *//'`

const CACHE = `${DEUX_SRC}
echo "--- -q"
valgrind -q --leak-check=full ./a.out 2>&1 | grep -E 'are (definitely|still)|definitely lost:|still reachable:|Reachable blocks|rerun with: --leak' | sed 's/^==[0-9]*== *//'
echo "--- sans -q"
valgrind --leak-check=full ./a.out 2>&1 | grep -E 'are (definitely|still)|definitely lost:|still reachable:|Reachable blocks|rerun with: --leak' | sed 's/^==[0-9]*== *//'`

const OUVRE = `cd "$(mktemp -d)" && printf 'un\\ndeux\\n' > f && cat > ouvre.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	FILE	*f;

	f = fopen("f", "r");
	if (f == NULL)
		return (1);
	if (fgetc(f) == EOF)
		return (1);
#ifdef FERMER
	fclose(f);
#endif
	return (0);
}
EOF
cc -Wall -Wextra -Werror -g ouvre.c && valgrind --leak-check=full --show-leak-kinds=all ./a.out 2>&1 | grep -E 'in use at exit|still reachable in|All heap' | sed 's/^==[0-9]*== *//'
echo "--- avec fclose"
cc -Wall -Wextra -Werror -g -D FERMER ouvre.c && valgrind --leak-check=full --show-leak-kinds=all ./a.out 2>&1 | grep -E 'in use at exit|still reachable in|All heap' | sed 's/^==[0-9]*== *//'`

const ECHEC = `cd "$(mktemp -d)" && cat > echec.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>

static char	*deux_blocs(size_t n)
{
	char	*a;
	char	*b;

	a = malloc(10);
	if (a == NULL)
		return (NULL);
	b = malloc(n);
	if (b == NULL)
		return (NULL);
	free(a);
	return (b);
}

int	main(int argc, char **argv)
{
	char	*r;

	if (argc != 2)
		return (1);
	r = deux_blocs(strtoul(argv[1], NULL, 10));
	printf("%s\\n", r == NULL ? "NULL" : "bloc");
	free(r);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -g echec.c -o echec
valgrind -q --leak-check=full ./echec 100 2>&1
valgrind -q --leak-check=full ./echec 100000000000000 2>&1`

const QUATRE = `cd "$(mktemp -d)" && printf 'un\\ndeux\\n' > f && cat > quatre.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>

static int	*scores(void)
{
	static int	*tableau;

	if (tableau == NULL)
		tableau = malloc(10 * sizeof(int));
	return (tableau);
}

int	main(int argc, char **argv)
{
	FILE	*f;
	char	*ligne;
	size_t	cap;

	f = fopen("f", "r");
	if (argc != 2 || f == NULL)
		return (1);
	ligne = NULL;
	cap = 0;
	if (argv[1][0] == 'B')
		free(scores());
	if (argv[1][0] == 'C')
		scores();
	if (argv[1][0] != 'B')
		getline(&ligne, &cap, f);
	if (argv[1][0] != 'D')
		free(ligne);
	if (argv[1][0] != 'A')
		fclose(f);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -g quatre.c -o quatre
for m in A B C D; do echo "$m"; valgrind --leak-check=full --show-leak-kinds=all ./quatre $m 2>&1 | grep -E 'definitely lost:|still reachable:|All heap' | sed 's/^==[0-9]*== *//'; done`

export const memoireEtFuites: DocsPage = {
  projet: 'get_next_line',
  slug: 'memoire-et-fuites',
  titre: 'Mémoire et fuites',
  intro: `Après cette page, tu sauras qui doit libérer la ligne que rend ta fonction, distinguer «${N}definitely lost${N}» et «${N}still reachable${N}» dans un rapport de valgrind, ce que la commande du tester de Tripouille ne te montre pas, et pourquoi nous te conseillons de ne laisser aucun bloc encore alloué. Tu verras aussi ce qu'un \`malloc\` qui échoue laisse derrière lui. Comment ta fonction gère sa mémoire reste ton travail.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'variables-static', titre: 'Les variables static' },
  mans: ['man 3 malloc', 'man 3 getline'],
  comprendre: [
    { type: 'titre', id: 'exigences', texte: 'Ce que disent le sujet et la fiche' },
    {
      type: 'texte',
      texte: `Le sujet autorise trois fonctions externes${N}: «${N}read, malloc, free${N}». Ses règles communes${N}: «${N}All heap-allocated memory must be properly freed when necessary. Memory leaks will not be tolerated.${N}» La feuille de correction, dans sa copie publique, demande au correcteur${N}: «${N}You must also verify the absence of memory leaks. Any memory allocated on the heap must be properly freed before the end of execution. You are allowed to use any of the different tools available on the computer, such as leaks, valgrind, or e_fence.${N}» Et, dans la gestion des erreurs${N}: «${N}Check the error returns for read and malloc.${N}» Le sujet dit «${N}when necessary${N}»${N}; la fiche est plus précise${N}: «${N}before the end of execution${N}».`,
    },

    { type: 'titre', id: 'appelant', texte: `La ligne appartient à l'appelant` },
    {
      type: 'texte',
      texte: `Le prototype rend un \`char *\`, et \`malloc\` est la seule fonction permise pour obtenir de la mémoire${N}: la ligne rendue est un bloc du tas, que ta fonction ne reverra plus. C'est donc l'appelant qui doit la libérer. Le sujet ne l'écrit pas en toutes lettres${N}; \`getline\`, la fonction de la libc la plus proche, suit la même règle, et son man le dit${N}: «${N}This buffer should be freed by the user program even if getline() failed.${N}» Les testers aussi${N}: Tripouille et fsoares appellent \`free\` sur chaque ligne qu'ils comparent au résultat attendu. La page [Allocation et propriété](/comprendre/libft/allocation-et-propriete) de libft explique cette règle et la lecture d'un rapport de valgrind (\`-g\`, la pile d'appels, «${N}definitely lost${N}» et «${N}indirectly lost${N}»). Ici, \`ligne.c\` lit la première ligne d'un fichier avec \`getline\`, l'affiche et ferme le fichier. Il est compilé deux fois${N}: sans, puis avec \`-D LIBERER\`, qui ajoute le \`free\`.`,
    },
    {
      type: 'prediction',
      id: 'ligne',
      terminal: 'bash',
      commande: LIGNE,
      placeholder: `Que signale valgrind sans le free, puis avec${N}?`,
      sortie: `un
==1== 120 bytes in 1 blocks are definitely lost in loss record 1 of 1
==1==    at 0x4848899: malloc (in /usr/libexec/valgrind/vgpreload_memcheck-amd64-linux.so)
==1==    by 0x48DE0E2: getdelim (iogetdelim.c:62)
==1==    by 0x109235: main (ligne.c:15)
==1==
--- avec free
un`,
      surligner: ['120 bytes in 1 blocks are definitely lost', 'main (ligne.c:15)'],
      explication: `Sans \`free\`, le bloc de la ligne est **definitely lost**${N}: sa seule adresse était dans \`ligne\`, qui disparaît à la fin de \`main\`. 120 octets pour \`un\\n\`${N}: c'est la taille du premier tampon que choisit la glibc, pas la longueur de la ligne. Avec \`free\`, plus rien. La pile désigne \`getdelim\`, que \`getline\` appelle, puis la ligne 15 de \`main\`${N}: valgrind montre où le bloc a été **alloué**, pas qui aurait dû le libérer. Un \`main\` de test qui oublie \`free\` donnera le même rapport, avec ta fonction dans la pile${N}: avant d'accuser ton code, relis le \`main\`.`,
      verif: { commande: LIGNE, attendu: '(?<![\\s\\S])un\\n==\\d+== 120 bytes in 1 blocks are definitely lost in loss record 1 of 1\\n==\\d+== +at 0x[0-9A-Fa-f]+: malloc \\([^)\\n]*\\)\\n==\\d+== +by 0x[0-9A-Fa-f]+: getdelim \\([^)\\n]*\\)\\n==\\d+== +by 0x[0-9A-Fa-f]+: main \\(ligne\\.c:15\\)\\n==\\d+== \\n--- avec free\\nun\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'categories', texte: 'definitely lost, still reachable' },
    {
      type: 'texte',
      texte: `À la fin du programme, valgrind cherche, pour chaque bloc encore alloué, s'il reste un pointeur qui y mène, dans les registres ou dans la mémoire du programme, pile comprise. Le [manuel de Memcheck](https://valgrind.org/docs/manual/mc-manual.html#mc-manual.leaks) en tire des catégories. **definitely lost**${N}: «${N}This means that no pointer to the block can be found.${N}» **still reachable**${N}: «${N}A start-pointer or chain of start-pointers to the block is found.${N}» \`deux.c\` produit les deux. \`scores\` garde l'adresse d'un tableau de 10 \`int\` dans une \`static\`, comme dans [Les variables static](/comprendre/get_next_line/variables-static)${N}; \`main\` écrase son seul pointeur vers un bloc de 42 octets. On lance valgrind avec \`--show-leak-kinds=all\`, et on ne garde que le titre de chaque bloc et le résumé (le \`sed\` retire le préfixe \`==numéro==\`).`,
    },
    {
      type: 'prediction',
      id: 'deux',
      terminal: 'bash',
      commande: DEUX,
      placeholder: `Quelle catégorie pour le tableau de scores, et pour les 42 octets${N}?`,
      sortie: '40 bytes in 1 blocks are still reachable in loss record 1 of 2\n42 bytes in 1 blocks are definitely lost in loss record 2 of 2\ndefinitely lost: 42 bytes in 1 blocks\nstill reachable: 40 bytes in 1 blocks',
      surligner: ['are still reachable', 'are definitely lost'],
      explication: `Le tableau est **still reachable**${N}: la \`static\` \`tableau\` pointe encore vers lui à la fin, même si plus personne ne s'en sert. Le bloc de 42 octets est **definitely lost**${N}: \`p\` pointe désormais vers le second bloc, et plus rien ne mène au premier. Le manuel ajoute, pour la première catégorie${N}: «${N}Since the block is still pointed at, the programmer could, at least in principle, have freed it before program exit.${N}» Pour la seconde, c'est impossible${N}: plus personne ne connaît son adresse.`,
      verif: { commande: DEUX, attendu: '(?<![\\s\\S])40 bytes in 1 blocks are still reachable in loss record 1 of 2\\n42 bytes in 1 blocks are definitely lost in loss record 2 of 2\\ndefinitely lost: 42 bytes in 1 blocks\\nstill reachable: 40 bytes in 1 blocks\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'cache', texte: 'Ce que cachent -q et le réglage par défaut' },
    {
      type: 'texte',
      texte: `Le même manuel, juste après${N}: «${N}"Still reachable" blocks are very common and arguably not a problem. So, by default, Memcheck won't report such blocks individually.${N}» C'est l'option \`--show-leak-kinds\` qui règle ce qu'on voit${N}: «${N}The default value for the leak kinds to show is --show-leak-kinds=definite,possible.${N}» Et \`-q\`, d'après le [manuel de valgrind](https://valgrind.org/docs/manual/manual-core.html)${N}: «${N}Run silently, and only print error messages.${N}» Or [gnlTester de Tripouille](https://github.com/Tripouille/gnlTester) lance ses tests sous valgrind, sous Linux seulement, avec exactement \`valgrind -q --leak-check=full\` (dans son \`Makefile\`). Voici \`deux.c\` avec cette commande, puis sans \`-q\`.`,
    },
    {
      type: 'prediction',
      id: 'q-et-defaut',
      terminal: 'bash',
      commande: CACHE,
      placeholder: `Les 40 octets du tableau apparaissent-ils avec -q${N}? Et sans${N}?`,
      sortie: '--- -q\n42 bytes in 1 blocks are definitely lost in loss record 2 of 2\n--- sans -q\n42 bytes in 1 blocks are definitely lost in loss record 2 of 2\ndefinitely lost: 42 bytes in 1 blocks\nstill reachable: 40 bytes in 1 blocks\nReachable blocks (those to which a pointer was found) are not shown.\nTo see them, rerun with: --leak-check=full --show-leak-kinds=all',
      surligner: ['still reachable: 40 bytes in 1 blocks', 'To see them, rerun with: --leak-check=full --show-leak-kinds=all'],
      explication: `Sans \`-q\`, le tableau n'est pas détaillé, mais le résumé compte ses 40 octets et dit comment les voir. Avec \`-q\`, le résumé disparaît${N}: il ne reste que le bloc definitely lost, parce que pour valgrind un bloc atteignable n'est pas une «${N}error${N}» (l'option \`--errors-for-leak-kinds\` vaut, elle aussi, \`definite,possible\` par défaut). Avec la commande valgrind de Tripouille, un programme qui ne laisse que des blocs still reachable n'affiche donc **rien** (son propre compteur, lui, les voit${N}: voir plus bas). Sur un Mac à puce Apple, \`leaks --atExit -- ./a.out\` ne les compte pas non plus${N}: sur \`deux.c\`, il trouve «${N}1 leak${N}», le bloc perdu seul (observé).`,
      verif: { commande: CACHE, attendu: '(?<![\\s\\S])--- -q\\n42 bytes in 1 blocks are definitely lost in loss record 2 of 2\\n--- sans -q\\n42 bytes in 1 blocks are definitely lost in loss record 2 of 2\\ndefinitely lost: 42 bytes in 1 blocks\\nstill reachable: 40 bytes in 1 blocks\\nReachable blocks \\(those to which a pointer was found\\) are not shown\\.\\nTo see them, rerun with: --leak-check=full --show-leak-kinds=all\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'a-eviter', texte: 'Pas une fuite au sens strict, mais à éviter' },
    {
      type: 'texte',
      texte: `Un bloc still reachable n'est pas une fuite au sens strict${N}: son adresse n'est pas perdue, et le programme aurait pu le libérer. Mais la fiche ne parle pas d'adresses perdues${N}: elle demande que la mémoire soit libérée «${N}before the end of execution${N}», et un bloc still reachable est, par définition, encore alloué à la fin. Ton correcteur choisit son outil${N}: rien ne l'oblige à reprendre la commande de Tripouille plutôt que \`--show-leak-kinds=all\`. Et les testers comptent aussi à leur façon. Tripouille remplace \`malloc\` et \`free\` par les siens et affiche \`LEAKS.KO\` s'il reste un bloc non libéré à la fin d'un groupe de tests, atteignable ou non (\`utils/leaks.cpp\`)${N}; fsoares signale «${N}Memory leak${N}» pour tout bloc non libéré au moment où il vérifie.`,
    },
    {
      type: 'texte',
      texte: `Avec get_next_line, deux moments comptent. L'appelant peut s'arrêter **avant la fin** du fichier${N}: il cherchait une seule ligne, ou il a rencontré une erreur de son côté. Ou ta fonction a rendu \`NULL\`, fin de fichier ou erreur, et le programme se termine. Ce que ta fonction garde à ces deux moments est encore alloué quand le programme s'arrête. Les groupes de tests de Tripouille lisent tous jusqu'au \`NULL\`${N}: le premier cas, c'est à toi de l'essayer.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `**Notre conseil${N}: n'en laisse aucun.** Lance \`valgrind --leak-check=full --show-leak-kinds=all\` dans les deux situations, et vise «${N}All heap blocks were freed -- no leaks are possible${N}». S'il reste un bloc, sache dire en soutenance lequel, d'où il vient et pourquoi${N}: «${N}Tripouille ne l'a pas vu${N}» n'est pas une réponse.`,
    },

    { type: 'titre', id: 'fopen', texte: 'fopen sans fclose' },
    {
      type: 'texte',
      texte: `La libc aussi garde de l'état entre deux lectures${N}: un \`FILE\` retient où en est la lecture, dont l'adresse du tampon de stdio (celui de \`printf\` est dans [Écrire et compter](/comprendre/ft_printf/ecrire-et-compter)). \`fopen\` l'alloue, \`fclose\` le libère. \`ouvre.c\` ouvre un fichier, lit un caractère, et ne le ferme qu'avec \`-D FERMER\`.`,
    },
    {
      type: 'prediction',
      id: 'ouvre',
      terminal: 'bash',
      commande: OUVRE,
      placeholder: `Reste-t-il de la mémoire sans fclose${N}? Dans quelle catégorie${N}?`,
      sortie: 'in use at exit: 472 bytes in 1 blocks\n472 bytes in 1 blocks are still reachable in loss record 1 of 1\n--- avec fclose\nin use at exit: 0 bytes in 0 blocks\nAll heap blocks were freed -- no leaks are possible',
      surligner: ['472 bytes in 1 blocks are still reachable', 'All heap blocks were freed'],
      explication: `Sans \`fclose\`, 472 octets alloués par \`fopen\` restent${N}: le \`FILE\` lui-même, encore atteignable, puisque la libc garde la trace de ses flux ouverts. Avec \`fclose\`, plus rien. Côté libc, l'interface a donc deux moitiés${N}: lire (\`fgetc\`, \`getline\`) et rendre (\`fclose\`). Celle de get_next_line n'a qu'une fonction, \`char *get_next_line(int fd);\`. Pose-toi la question avant d'écrire ton code${N}: si ta fonction garde de la mémoire entre deux appels, à quel moment cette mémoire est-elle rendue, et que reste-t-il si l'appelant s'arrête avant la fin${N}?`,
      verif: { commande: OUVRE, attendu: '(?<![\\s\\S])in use at exit: 472 bytes in 1 blocks\\n472 bytes in 1 blocks are still reachable in loss record 1 of 1\\n--- avec fclose\\nin use at exit: 0 bytes in 0 blocks\\nAll heap blocks were freed -- no leaks are possible\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'malloc-echoue', texte: 'Quand malloc échoue' },
    {
      type: 'texte',
      texte: `Le man de \`malloc\`, RETURN VALUE${N}: «${N}On error, these functions return NULL.${N}» C'est rare, pas impossible${N}: une taille énorme, une mémoire limitée, ou un tester qui le provoque. Le sujet ne distingue pas les sortes d'erreurs${N}: «${N}If there is nothing left to read or if an error occurs, it should return NULL.${N}» Et la fiche demande au correcteur «${N}Check the error returns for read and malloc.${N}»${N}: il peut le vérifier en lisant ton code. Mais rendre \`NULL\` ne règle pas tout. \`echec.c\` alloue deux blocs dans la même fonction et rend \`NULL\` si le second échoue${N}; \`main\` l'appelle avec 100 octets, puis avec 100${N}000 milliards.`,
    },
    {
      type: 'prediction',
      id: 'echec',
      terminal: 'bash',
      commande: ECHEC,
      placeholder: `Que rend deux_blocs dans chaque cas${N}? valgrind signale-t-il quelque chose${N}?`,
      sortie: `bloc
NULL
==1== 10 bytes in 1 blocks are definitely lost in loss record 1 of 1
==1==    at 0x4848899: malloc (in /usr/libexec/valgrind/vgpreload_memcheck-amd64-linux.so)
==1==    by 0x1091C2: deux_blocs (echec.c:9)
==1==    by 0x109249: main (echec.c:25)
==1== `,
      surligner: ['NULL', '10 bytes in 1 blocks are definitely lost', 'deux_blocs (echec.c:9)'],
      explication: `Le second appel rend bien \`NULL\`, comme l'exige le sujet. Mais le premier bloc, 10 octets alloués ligne 9, n'a plus aucun pointeur${N}: \`a\` a disparu avec la fonction. Une erreur rare devient une fuite, qu'aucun test ordinaire ne montre, puisque \`malloc\` ne rate presque jamais. C'est ce que regarde le «${N}Check the error returns${N}» de la fiche${N}: chaque retour de \`malloc\` testé, et ce qui était déjà alloué à ce moment-là.`,
      verif: { commande: ECHEC, attendu: '(?<![\\s\\S])bloc\\nNULL\\n==\\d+== 10 bytes in 1 blocks are definitely lost in loss record 1 of 1\\n==\\d+== +at 0x[0-9A-Fa-f]+: malloc \\([^)\\n]*\\)\\n==\\d+== +by 0x[0-9A-Fa-f]+: deux_blocs \\(echec\\.c:9\\)\\n==\\d+== +by 0x[0-9A-Fa-f]+: main \\(echec\\.c:25\\)\\n==\\d+== \\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Les tests de fsoares, dans [Francinette](https://github.com/xicodomingues/francinette) (archivé), ont un mode strict, \`francinette --strict\`. Son README${N}: «${N}This is a way to test if you are protecting your \`malloc\` calls. This means that it will make every call to \`malloc\` fail and return \`NULL\` instead of a newly allocated pointer.${N}» En pratique, il fait échouer les \`malloc\` de ta fonction un par un, lit le fichier, puis signale «${N}Memory leak${N}» pour tout bloc encore alloué, et «${N}Should exit early and return NULL${N}» si toutes les lignes sont quand même sorties. Ces attentes précises sont des **conventions de tester**${N}; le sujet, lui, dit seulement qu'une erreur rend \`NULL\` et qu'aucune fuite n'est tolérée.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** \`man 3 malloc\`${N}: RETURN VALUE. \`man 3 getline\`${N}: le premier paragraphe de DESCRIPTION, sur \`*lineptr\`. En ligne, les versions du banc${N}: [malloc(3)](https://manpages.ubuntu.com/manpages/jammy/man3/malloc.3.html), [getline(3)](https://manpages.ubuntu.com/manpages/jammy/man3/getline.3.html). Pour valgrind, la section «${N}Memory leak detection${N}» du [manuel de Memcheck](https://valgrind.org/docs/manual/mc-manual.html#mc-manual.leaks)${N}: les quatre catégories, puis \`--show-leak-kinds\`.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'quatre', texte: 'Quatre programmes, quatre résumés' },
    {
      type: 'texte',
      texte: `\`quatre.c\` reprend les pièces de cette page, et son argument choisit ce qu'il fait. A lit une ligne avec \`getline\`, la libère, et ne ferme pas le fichier. B libère le tableau de \`scores\` et ferme le fichier, sans rien lire. C appelle \`scores\`, lit une ligne, la libère et ferme le fichier. D lit une ligne et ferme le fichier, sans libérer la ligne. On ne garde que le résumé.`,
    },
    {
      type: 'prediction',
      id: 'quatre-resumes',
      terminal: 'bash',
      commande: QUATRE,
      placeholder: `Pour A, B, C et D${N}: combien d'octets definitely lost, combien still reachable${N}?`,
      sortie: 'A\ndefinitely lost: 0 bytes in 0 blocks\nstill reachable: 472 bytes in 1 blocks\nB\nAll heap blocks were freed -- no leaks are possible\nC\ndefinitely lost: 0 bytes in 0 blocks\nstill reachable: 40 bytes in 1 blocks\nD\ndefinitely lost: 120 bytes in 1 blocks\nstill reachable: 0 bytes in 0 blocks',
      surligner: ['still reachable: 472 bytes', 'still reachable: 40 bytes', 'definitely lost: 120 bytes'],
      explication: `A${N}: la ligne est libérée, mais le \`FILE\` reste, still reachable. B${N}: tout est rendu. \`tableau\` contient encore une adresse, mais le bloc est libéré${N}: valgrind classe des **blocs** encore alloués, pas des pointeurs. C${N}: le tableau de \`scores\`, still reachable. D${N}: la ligne, definitely lost. Avec \`valgrind -q --leak-check=full\`, seul D afficherait quelque chose.`,
      verif: { commande: QUATRE, attendu: '(?<![\\s\\S])A\\ndefinitely lost: 0 bytes in 0 blocks\\nstill reachable: 472 bytes in 1 blocks\\nB\\nAll heap blocks were freed -- no leaks are possible\\nC\\ndefinitely lost: 0 bytes in 0 blocks\\nstill reachable: 40 bytes in 1 blocks\\nD\\ndefinitely lost: 120 bytes in 1 blocks\\nstill reachable: 0 bytes in 0 blocks\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ton-code', texte: 'Sur ton propre code' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Un main qui libère', texte: `Ton \`main\` de test appelle \`free\` sur chaque ligne rendue, même quand il ne fait que l'afficher. Compile avec \`-g\`, lance \`valgrind --leak-check=full --show-leak-kinds=all ./a.out\` sur un fichier lu jusqu'au \`NULL\`, et lis la ligne «${N}in use at exit${N}» du HEAP SUMMARY.` },
        { titre: 'Arrêter avant la fin', texte: `Même commande, mais ton \`main\` ne lit que 2 lignes d'un fichier de 10, ferme le fd et se termine. Pour chaque bloc restant, la pile dit qui l'a alloué${N}: sais-tu dire pourquoi il est encore là${N}?` },
        { titre: 'Après une erreur', texte: `Appelle ta fonction sur le fd 42, puis lis un fichier jusqu'au \`NULL\`, et relance valgrind. Refais les trois étapes avec \`-D BUFFER_SIZE=1\` et \`=10000000\`.` },
        { titre: 'Sur un Mac à puce Apple', texte: `\`leaks --atExit -- ./a.out\` ne compte pas les blocs atteignables (sur \`deux.c\`${N}: «${N}1 leak${N}», le bloc perdu seul, observé). Et «${N}0 leaks${N}» ne prouve pas l'absence de bloc perdu${N}: nous l'avons vu manquer une ligne de \`getline\` jamais libérée. Pour les voir classés et détaillés, il faut valgrind sous Linux (le compteur \`LEAKS.KO\` de gnlTester signale déjà tout bloc encore alloué)${N}: gnlTester fournit \`make dockerm\`, qui lance ses tests obligatoires dans un conteneur Linux.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Ton \`main\` de test affiche chaque ligne rendue par get_next_line, puis passe à la suivante. valgrind signale un bloc definitely lost par ligne. Qui doit corriger${N}?`,
      options: [`get_next_line, qui doit libérer la ligne à l'appel suivant`, `Le \`main\`, qui doit appeler \`free\` sur chaque ligne`, `Personne, puisque le système rend tout à la fin`],
      bonne: 1,
      explication: `La ligne rendue appartient à l'appelant, comme le tampon de \`getline\`${N}: «${N}This buffer should be freed by the user program${N}». La fonction ne peut pas la libérer${N}: l'appelant s'en sert encore. Et la fiche veut tout libéré «${N}before the end of execution${N}».`,
      revoir: 'appelant',
    },
    {
      question: `À la fin du programme, une variable \`static\` contient encore l'adresse d'un bloc du tas, jamais libéré. Comment valgrind classe-t-il ce bloc${N}?`,
      options: ['definitely lost', 'indirectly lost', 'still reachable'],
      bonne: 2,
      explication: `Un pointeur mène encore au bloc${N}: «${N}A start-pointer or chain of start-pointers to the block is found.${N}» C'est le tableau de \`scores\` dans \`deux.c\`.`,
      revoir: 'categories',
    },
    {
      question: `Un programme ne laisse qu'un bloc still reachable de 40 octets. Qu'affiche \`valgrind -q --leak-check=full\`, la commande de Tripouille${N}?`,
      options: [`Rien, ni le bloc ni le résumé`, `Le résumé seul, avec ses 40 octets`, `Le bloc en détail, classé still reachable`],
      bonne: 0,
      explication: `Par défaut, valgrind ne détaille que \`definite,possible\`${N}; le résumé, lui, compte les 40 octets, mais \`-q\` le supprime. Pour voir le bloc${N}: \`--show-leak-kinds=all\`, sans \`-q\`.`,
      revoir: 'cache',
    },
    {
      question: `Au milieu d'un appel, un \`malloc\` de ta fonction rend \`NULL\`. Que doit rendre get_next_line${N}?`,
      options: [`Un pointeur vers le tampon de \`read\``, `\`NULL\`, sans mémoire pour la ligne`, `Une chaîne vide, \`""\`, pour continuer`],
      bonne: 1,
      explication: `Sans mémoire, la ligne ne peut pas être construite${N}: il n'y a rien de correct à rendre. \`getline\` fait pareil${N}: il rend -1 avec \`errno\` à ENOMEM («${N}Allocation or reallocation of the line buffer failed.${N}», \`man 3 getline\`). Le tampon de \`read\` n'est pas une ligne, et même une ligne vide se rend avec son \`\\n\`, jamais en \`""\`. Et ce qui était déjà alloué ne doit pas devenir definitely lost.`,
      revoir: 'malloc-echoue',
    },
  ],
  defi: `Modification de soutenance${N}: ton correcteur change ton \`main\` pour qu'il ne lise que les 2 premières lignes d'un fichier de 10, puis lance \`valgrind --leak-check=full --show-leak-kinds=all\`. Avant de lancer, dis-lui combien de blocs resteront et lesquels${N}; puis explique chaque bloc du rapport, ligne de ton code à l'appui. Fais-le sans IA, en quelques minutes, sans modifier ta fonction.`,
  precedent: { slug: 'buffer-size', titre: 'BUFFER_SIZE' },
  suivant: { slug: 'erreurs-et-fd-invalides', titre: 'Erreurs et fd invalides' },
}
