// Page « %p, %s et NULL » : matiere dans docs/ressources/ft_printf-carte.md, concept 6, §2.3 et §5.6.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, clang 14, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Les resultats macOS et Linux arm64 cites en explication viennent des mesures de la carte (§2.3), pas d'une verif.
// Citations : printf(3) et puts(3) de manpages-dev 5.10-1ubuntu1 (Ubuntu 22.04) ; N1570 relu dans le PDF (4 p2, 7.21.6.1 p8).
// Les programmes appellent printf ; aucun ne parcourt un format ni ne convertit un nombre.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const POINTEURS = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	void	*p[4] = {NULL, (void *)1, (void *)0x2a, (void *)-1};
	int		i;
	int		r;

	i = 0;
	while (i < 4)
	{
		r = printf("%p", p[i]);
		printf(" <- %d\\n", r);
		i++;
	}
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const DIESE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	void	*p;

	p = (void *)0x2a;
	printf("%#lx %p\\n", (unsigned long)p, p);
	p = NULL;
	printf("%#lx %p\\n", (unsigned long)p, p);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const S_NULL = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	char	*s;
	int		r[2];

	s = NULL;
	r[0] = printf("[%s]", s);
	r[1] = printf("[%s]", "");
	printf(" %d %d\\n", r[0], r[1]);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const PRECISION = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	char	*s;
	int		r[2];

	s = NULL;
	r[0] = printf("[%.3s]", s);
	r[1] = printf("[%.6s]", s);
	printf(" %d %d\\n", r[0], r[1]);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const EN_DUR = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	printf("%s\\n", NULL);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c 2>&1 | grep 'error:'`

const PUTS_SOURCE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	char	*s;

	s = NULL;
	printf("%s\\n", s);
	return (0);
}
EOF
`
const PUTS = `${PUTS_SOURCE}cc -Wall -Wextra -Werror t.c && ./a.out; echo "exit $?"`
const PUTS_OBJDUMP = `${PUTS_SOURCE}cc -Wall -Wextra -Werror t.c && objdump -d a.out | grep -E '<(puts|printf)@plt>$'`

const RETOUR = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	char	*s;
	int		r;

	s = NULL;
	r = printf("%s\\n", s);
	printf("%d\\n", r);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out; echo "exit $?"`

const P_INT_SOURCE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <limits.h>
#include <stdio.h>

int	main(void)
{
	printf("[%p] [%p] [%p]\\n", -1, INT_MIN, 16);
	return (0);
}
EOF
`
const P_INT_WERROR = `${P_INT_SOURCE}cc -Wall -Wextra -Werror t.c 2>&1 | grep 'error:'`
const P_INT = `${P_INT_SOURCE}cc -Wall -Wextra -Werror -Wno-format t.c && ./a.out`

export const pointeursChainesEtNull: DocsPage = {
  projet: 'ft_printf',
  slug: 'pointeurs-chaines-et-null',
  titre: '%p, %s et NULL',
  intro: `Après cette page, tu sauras ce que \`%p\` écrit d'une adresse, pourquoi \`(nil)\`, \`0x0\` et \`(null)\` sont des choix de libc et pas des règles du C, pourquoi \`printf("%s\\n", s)\` peut planter avec \`NULL\` alors que \`printf("[%s]", s)\` ne plante pas, et ce que vaut un test qui passe un \`int\` à \`%p\`.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'bases-et-representation', titre: `Bases et représentation${N}: %d %i %u %x %X` },
  mans: ['man 3 printf', 'man 3 puts'],
  comprendre: [
    { type: 'titre', id: 'p-adresse', texte: '%p, une adresse en hexadécimal' },
    {
      type: 'texte',
      texte: `Le sujet dit seulement${N}: «${N}The void * pointer argument has to be printed in hexadecimal format.${N}» \`man 3 printf\` (5.10, celle d'Ubuntu 22.04) précise${N}: «${N}The void * pointer argument is printed in hexadecimal (as if by %#x or %#lx).${N}» \`%#lx\`, c'est l'hexadécimal d'un \`unsigned long\` précédé de \`0x\`. La [Vue d'ensemble](/comprendre/ft_printf/vue-ensemble) a déjà montré \`(nil)\` et \`0x2a\`${N}; regarde maintenant ce que \`printf\` **renvoie** pour quatre pointeurs.`,
    },
    {
      type: 'prediction',
      id: 'p-retours',
      terminal: 'bash',
      commande: POINTEURS,
      placeholder: `Chaque pointeur, puis le retour de son printf`,
      sortie: '(nil) <- 5\n0x1 <- 3\n0x2a <- 4\n0xffffffffffffffff <- 18',
      surligner: ['(nil) <- 5', '0xffffffffffffffff <- 18'],
      explication: `Pas de zéros à gauche${N}: \`(void *)1\` donne \`0x1\`, 3 caractères. \`(void *)-1\` a ses 64 bits à 1${N}: \`0xffffffffffffffff\`, 16 chiffres plus \`0x\`, 18 caractères. C'est deux fois plus que le maximum de \`%x\` (8 chiffres, page [Bases et représentation](/comprendre/ft_printf/bases-et-representation))${N}: une adresse ne tient pas dans un \`unsigned int\`. Et \`NULL\` donne \`(nil)\`, 5 caractères, sans aucun chiffre.`,
      verif: { commande: POINTEURS, attendu: '(?<![\\s\\S])\\(nil\\) <- 5\\n0x1 <- 3\\n0x2a <- 4\\n0xffffffffffffffff <- 18\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'nil', texte: `(nil), 0x0 ou 0${N}: trois réponses pour NULL` },
    {
      type: 'texte',
      texte: `Si \`%p\` faisait exactement «${N}as if by %#lx${N}», \`NULL\` donnerait ce que donne \`%#lx\` de 0. Le programme suivant met les deux côte à côte, pour \`0x2a\` puis pour \`NULL\`.`,
    },
    {
      type: 'prediction',
      id: 'diese-ou-p',
      terminal: 'bash',
      commande: DIESE,
      placeholder: `Deux lignes${N}: %#lx puis %p`,
      sortie: '0x2a 0x2a\n0 (nil)',
      surligner: ['0 (nil)'],
      explication: `Pour \`0x2a\`, les deux écritures coïncident. Pour \`NULL\`, \`%#lx\` écrit \`0\` (le \`#\` n'ajoute pas \`0x\` devant une valeur nulle) et \`%p\` écrit \`(nil)\`. La glibc ne suit donc pas à la lettre la phrase du man, qui ne nomme jamais \`(nil)\`. La libc d'Apple, sous macOS, écrit \`0x0\` (mesuré sur un Mac à puce Apple, pas par ce banc).`,
      verif: { commande: DIESE, attendu: '(?<![\\s\\S])0x2a 0x2a\\n0 \\(nil\\)\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Laquelle des trois est la bonne${N}? Aucune. Le standard ([N1570](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf), 7.21.6.1 p8) dit seulement${N}: «${N}The value of the pointer is converted to a sequence of printing characters, in an implementation-defined manner.${N}» Chaque libc choisit, et documente (ou pas) son choix. Le sujet ne parle pas de \`NULL\`${N}; tout passe par «${N}Your function will be compared against the original printf().${N}»`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Lis cette phrase comme une lecture, pas comme une règle écrite${N}: «${N}the original printf()${N}», c'est celui de la machine où l'on te corrige. Au cluster, sous Linux x86_64, c'est la glibc, donc \`(nil)\` (une déduction${N}: le sujet ne nomme ni la machine ni la libc). [printfTester de Tripouille](https://github.com/Tripouille/printfTester) fait la même chose${N}: il compare ton \`ft_printf\` au \`printf\` de la machine où il tourne, et n'attend donc pas la même sortie sous Linux et sous macOS. Si tu codes sous macOS, refais tes tests au cluster.`,
    },

    { type: 'titre', id: 's-null', texte: `%s de NULL${N}: un comportement indéfini` },
    {
      type: 'texte',
      texte: `Pour \`%s\`, le man 5.10 dit${N}: «${N}the const char * argument is expected to be a pointer to an array of character type (pointer to a string).${N}» \`NULL\` ne pointe vers aucun tableau. Le standard l'écrit avec un «${N}shall${N}» (7.21.6.1 p8)${N}: «${N}the argument shall be a pointer to the initial element of an array of character type.${N}» Et la clause 4 p2 règle le cas où l'on ne respecte pas un «${N}shall${N}»${N}: «${N}the behavior is undefined.${N}» \`printf("%s", NULL)\` est donc un comportement indéfini, et le man ne promet rien de plus.`,
    },
    {
      type: 'texte',
      texte: `Ce que fait la glibc en pratique${N}? Le programme suivant passe un \`char *\` nul, puis une chaîne vide, et affiche les deux retours. \`NULL\` est rangé dans une variable${N}: écrit en dur, \`printf("%s", NULL)\` ne compile pas sous \`-Wall -Wextra -Werror\` (tu le vois dans l'onglet Essaie).`,
    },
    {
      type: 'prediction',
      id: 's-null-glibc',
      terminal: 'bash',
      commande: S_NULL,
      placeholder: 'Les deux paires de crochets, puis les deux retours',
      sortie: '[(null)][] 8 2',
      surligner: [],
      explication: `La glibc écrit \`(null)\`${N}: 6 caractères, plus les deux crochets, 8. C'est une **extension**${N}: un choix de la libc, que la libc d'Apple fait aussi. La chaîne vide, elle, est un cas défini${N}: rien entre les crochets, 0 caractère pour \`%s\`, d'où le retour 2.`,
      verif: { commande: S_NULL, attendu: '(?<![\\s\\S])\\[\\(null\\)\\]\\[\\] 8 2\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Les deux libc ne s'accordent pourtant pas dès qu'il y a une précision (une notion du bonus)${N}: avec \`%.3s\`, la glibc n'écrit rien, macOS écrit \`(nu\` (mesuré sur un Mac à puce Apple). Deux extensions, deux réponses${N}: preuve que \`(null)\` n'est pas une règle du langage.`,
    },

    { type: 'titre', id: 'puts', texte: `printf("%s\\n", s) devient puts(s)` },
    {
      type: 'texte',
      texte: `Même la glibc n'écrit pas toujours \`(null)\`. Le programme suivant appelle \`printf("%s\\n", s)\` avec \`s\` nul, sans garder le retour, et \`echo "exit $?"\` affiche le code de sortie du programme.`,
    },
    {
      type: 'prediction',
      id: 'puts-plante',
      terminal: 'bash',
      commande: PUTS,
      placeholder: `(null), ou autre chose${N}?`,
      sortie: 'exit 139',
      surligner: [],
      explication: `Rien n'est écrit, et le code de sortie vaut 139, soit 128 + 11${N}: le programme a été tué par le signal 11, \`SIGSEGV\` (segmentation fault). Selon le shell, une ligne «${N}Segmentation fault${N}» peut s'afficher en plus. Le source n'appelle pourtant que \`printf\`.`,
      verif: { commande: PUTS, attendu: '(?<![\\s\\S])(?:[^\\n]*Segmentation fault[^\\n]*\\n)?exit 139\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `gcc **connaît** \`printf\`. Quand le format est exactement \`"%s\\n"\` et que le retour n'est pas utilisé, il remplace l'appel par \`puts(s)\`, qui fait le même travail${N}: \`man 3 puts\` (5.10)${N}: «${N}puts() writes the string s and a trailing newline to stdout.${N}» Mais \`puts\` n'a pas d'extension \`(null)\`${N}: il lit la chaîne à l'adresse 0, et le système tue le programme. gcc 11 le fait en \`-O0\`, sans aucune option d'optimisation (l'onglet Essaie te montre l'appel à \`puts\` dans le binaire). clang 14, sur ce banc, garde \`printf\` en \`-O0\` et affiche \`(null)\`, mais fait le même remplacement en \`-O2\` et plante aussi.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Ton \`ft_printf\`, le compilateur ne le connaît pas${N}: il ne le remplacera jamais. C'est ton **test de référence** qui peut planter, côté \`printf\`. Et le même source ne donne pas la même chose selon le compilateur${N}: gcc ou clang au cluster, on ne le sait pas. Lance \`cc --version\` sur le poste avant de te fier à l'un ou l'autre résultat.`,
    },

    { type: 'titre', id: 'p-int', texte: `%p avec un int${N}: un test qui repose sur un UB` },
    {
      type: 'texte',
      texte: `Le premier test de \`%p\` de printfTester est \`print(" %p ", -1)\`${N}: il passe un \`int\` là où \`%p\` attend un \`void *\`. Pour le standard, c'est un comportement indéfini (7.21.6.1 p9${N}: «${N}If any argument is not the correct type for the corresponding conversion specification, the behavior is undefined.${N}»). Le compilateur le refuse sous \`-Wall -Wextra -Werror\` (onglet Essaie)${N}; printfTester compile ses tests avec \`-Wno-everything\`, qui coupe ces diagnostics. Le programme suivant passe trois \`int\` à \`%p\`, compilé avec \`-Wno-format\`.`,
    },
    {
      type: 'prediction',
      id: 'p-int-banc',
      terminal: 'bash',
      commande: P_INT,
      placeholder: 'Les trois adresses',
      sortie: '[0xffffffff] [0x80000000] [0x10]',
      surligner: [],
      explication: `Sur ce banc (Linux x86_64), -1 donne \`0xffffffff\`${N}: 32 bits à 1, pas 64. Sous Linux arm64 aussi${N}; sur un Mac à puce Apple, la même ligne écrit \`0xffffffffffffffff\` et \`0xffffffff80000000\` (mesuré hors de ce banc). Ces valeurs dépendent de la façon dont chaque plateforme range un \`int\` dans un emplacement de 64 bits${N}: ce sont des exemples, pas des valeurs à retenir.`,
      verif: { commande: P_INT, attendu: '(?<![\\s\\S])\\[0xffffffff\\] \\[0x80000000\\] \\[0x10\\]\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Le test compare ton \`ft_printf\` au \`printf\` de la même machine, avec le même argument. S'ils lisent tous deux un \`void *\` là où le man dit qu'il y en a un, ils lisent les mêmes 64 bits et écrivent la même chose (une lecture, pas une mesure${N}: printfTester n'a pas été lancé pour cette page)${N}: le test passe, mais par accident, sur cette plateforme. C'est une **convention de tester**, comme les cas \`NULL\`${N}: sache l'expliquer en soutenance plutôt que de la présenter comme une exigence du sujet.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'compilateur', texte: 'Ce que le compilateur fait de NULL' },
    {
      type: 'texte',
      texte: `Les programmes s'écrivent dans un dossier vide créé par \`mktemp -d\`${N}: \`cd -\` te ramène ensuite où tu étais. Commence par savoir quel compilateur \`cc\` lance chez toi${N}: les résultats de cette section en dépendent.`,
    },
    { type: 'commande', terminal: 'bash', commande: 'cc --version | head -1' },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'NULL écrit en dur',
          texte: `\`printf("%s\\n", NULL)\` directement, sans variable. \`grep 'error:'\` ne garde que les lignes d'erreur de gcc.`,
          prediction: {
            id: 'null-en-dur',
            terminal: 'bash',
            commande: EN_DUR,
            placeholder: `Compile-t-il${N}?`,
            sortie: `t.c:5:18: error: format '%s' expects argument of type 'char *', but argument 2 has type 'void *' [-Werror=format=]`,
            surligner: ["has type 'void *'"],
            explication: `En C, \`NULL\` est ici un \`void *\`, pas un \`char *\`${N}: \`-Wformat\` le refuse. clang 14 refuse aussi. Pour tester \`%s\` de \`NULL\`, passe par une variable \`char *\`, comme dans Comprendre.`,
            verif: { commande: EN_DUR, attendu: "(?<![\\s\\S])t\\.c:5:18: error: format '%s' expects argument of type 'char \\*', but argument 2 has type 'void \\*' \\[-Werror=format=\\]\\s*(?![\\s\\S])" },
          },
        },
        {
          titre: 'Ce que gcc a compilé',
          texte: `Le programme qui plante, désassemblé par \`objdump -d\`${N}; \`grep\` ne garde que les appels à \`puts\` ou à \`printf\`.`,
          prediction: {
            id: 'objdump-puts',
            terminal: 'bash',
            commande: PUTS_OBJDUMP,
            placeholder: 'Quelle fonction est appelée',
            sortie: '    1164:\te8 e7 fe ff ff       \tcall   1050 <puts@plt>',
            surligner: ['<puts@plt>'],
            explication: `Un seul appel, à \`puts\`, et aucun à \`printf\`${N}: le remplacement a eu lieu à la compilation, en \`-O0\`. Les adresses peuvent changer d'une version à l'autre${N}; le nom de la fonction, non.`,
            verif: { commande: PUTS_OBJDUMP, attendu: '(?<![\\s\\S])\\s*[0-9a-f]+:[^\\n]*call[^\\n]*<puts@plt>\\s*(?![\\s\\S])' },
          },
        },
        {
          titre: 'En gardant le retour',
          texte: `Le même appel, mais le retour de \`printf\` est rangé dans \`r\` puis affiché, comme le fait un test qui compare les retours.`,
          prediction: {
            id: 'retour-garde',
            terminal: 'bash',
            commande: RETOUR,
            placeholder: `Plante-t-il encore${N}?`,
            sortie: '(null)\n7\nexit 0',
            surligner: [],
            explication: `gcc garde \`printf\`, et la glibc écrit son \`(null)\`${N}: le plantage venait bien du remplacement. Le standard ne garantit du retour de \`puts\` qu'une valeur positive ou nulle, pas le nombre de caractères écrits${N}: gcc ne peut donc pas remplacer l'appel quand ce nombre sert. 7, c'est \`(null)\` et le \`\\n\`.`,
            verif: { commande: RETOUR, attendu: '(?<![\\s\\S])\\(null\\)\\n7\\nexit 0\\s*(?![\\s\\S])' },
          },
        },
      ],
    },

    { type: 'titre', id: 'precision-et-int', texte: 'Une précision, puis un int' },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'NULL avec une précision',
          texte: `\`%.3s\` puis \`%.6s\` de \`NULL\`${N}: au plus 3, puis au plus 6 caractères. La précision est au bonus, mais le cas montre ce que vaut \`(null)\`.`,
          prediction: {
            id: 'precision-null',
            terminal: 'bash',
            commande: PRECISION,
            placeholder: 'Les deux paires de crochets, puis les retours',
            sortie: '[][(null)] 2 8',
            surligner: [],
            explication: `La glibc n'écrit rien quand la précision est plus petite que 6, et \`(null)\` sinon${N}: elle ne coupe pas \`(null)\`. macOS écrit \`(nu\` pour \`%.3s\`. Aucune des deux n'a tort, puisque le standard ne définit rien${N}; ton correcteur compare au \`printf\` de sa machine.`,
            verif: { commande: PRECISION, attendu: '(?<![\\s\\S])\\[\\]\\[\\(null\\)\\] 2 8\\s*(?![\\s\\S])' },
          },
        },
        {
          titre: `Un int passé à %p, sous -Werror`,
          texte: `Le programme de Comprendre (\`-1\`, \`INT_MIN\` et \`16\` passés à \`%p\`), compilé cette fois sans \`-Wno-format\`.`,
          prediction: {
            id: 'p-int-werror',
            terminal: 'bash',
            commande: P_INT_WERROR,
            placeholder: `Combien d'erreurs${N}?`,
            sortie: `t.c:6:19: error: format '%p' expects argument of type 'void *', but argument 2 has type 'int' [-Werror=format=]\nt.c:6:24: error: format '%p' expects argument of type 'void *', but argument 3 has type 'int' [-Werror=format=]\nt.c:6:29: error: format '%p' expects argument of type 'void *', but argument 4 has type 'int' [-Werror=format=]`,
            surligner: ["has type 'int'"],
            explication: `Une erreur par argument${N}: gcc sait que \`%p\` attend un \`void *\`. Il ne saura rien de tel pour \`ft_printf\`, que \`-Wformat\` ne connaît pas (page [Promotions et types](/comprendre/ft_printf/promotions-et-types))${N}: \`ft_printf("%p", -1)\` compile sans un mot.`,
            verif: { commande: P_INT_WERROR, attendu: "(?<![\\s\\S])t\\.c:6:19: error: format '%p' expects argument of type 'void \\*', but argument 2 has type 'int' \\[-Werror=format=\\]\\nt\\.c:6:24: error: [^\\n]*argument 3 has type 'int'[^\\n]*\\nt\\.c:6:29: error: [^\\n]*argument 4 has type 'int'[^\\n]*\\s*(?![\\s\\S])" },
          },
        },
      ],
    },
  ],
  verifie: [
    {
      question: `Qu'écrit le \`printf\` de la glibc pour \`printf("%p", p)\` avec \`p\` nul${N}?`,
      options: ['`0x0`', '`0`', '`(nil)`', '`(null)`'],
      bonne: 2,
      explication: `La glibc écrit \`(nil)\`. \`0x0\` est le choix de macOS, \`0\` ce que donnerait \`%#lx\` de 0, \`(null)\` ce que la glibc écrit pour \`%s\`. Le standard laisse la forme à l'implémentation.`,
      revoir: 'nil',
    },
    {
      question: `Que dit le standard C de \`printf("%s", s)\` avec \`s\` nul${N}?`,
      options: [
        `Le comportement est indéfini`,
        `La sortie est \`(null)\``,
        `La sortie est une chaîne vide`,
        `La forme est laissée à l'implémentation`,
      ],
      bonne: 0,
      explication: `\`%s\` exige un pointeur vers un tableau de caractères («${N}shall${N}», 7.21.6.1 p8)${N}; ne pas respecter un «${N}shall${N}» rend le comportement indéfini (clause 4 p2). \`(null)\` est une extension des libc. «${N}Implementation-defined${N}» est le statut de \`%p\`, pas celui de \`%s\` de \`NULL\`.`,
      revoir: 's-null',
    },
    {
      question: `Compilé par gcc 11 sous Linux, \`printf("%s\\n", s);\` avec \`s\` nul (retour ignoré) termine sur une segmentation fault. Pourquoi${N}?`,
      options: [
        `La glibc refuse \`NULL\` quand le format finit par \`\\n\``,
        `\`-Wall\` ajoute un contrôle de \`NULL\` à l'exécution`,
        `Le \`\\n\` force le vidage d'un tampon nul`,
        `gcc a compilé l'appel en \`puts(s)\``,
      ],
      bonne: 3,
      explication: `gcc reconnaît \`printf("%s\\n", s)\` et le remplace par \`puts(s)\`, qui n'a pas d'extension \`(null)\` et lit l'adresse 0. \`objdump -d\` montre l'appel à \`puts\`${N}; en gardant le retour, \`printf\` est appelé et écrit \`(null)\`.`,
      revoir: 'puts',
    },
    {
      question: `Combien de caractères écrit \`printf("%p", (void *)255)\` avec la glibc${N}?`,
      options: ['2', '4', '8', '18'],
      bonne: 1,
      explication: `\`0xff\`${N}: le préfixe \`0x\` et deux chiffres, sans zéros à gauche. 18 est le cas de \`(void *)-1\`, dont les 64 bits sont à 1.`,
      revoir: 'p-adresse',
    },
    {
      question: `printfTester passe \`-1\`, un \`int\`, à \`%p\`. Que vaut la sortie attendue${N}?`,
      options: [
        `\`0xffffffff\`, sur toutes les machines`,
        `\`0xffffffffffffffff\`, sur toutes les machines`,
        `Celle du \`printf\` local, selon la plateforme`,
        `\`(nil)\`, car -1 n'est pas une adresse valide`,
      ],
      bonne: 2,
      explication: `Passer un \`int\` à \`%p\` est un comportement indéfini (7.21.6.1 p9). Le tester compare au \`printf\` local${N}: \`0xffffffff\` sous Linux, \`0xffffffffffffffff\` sur un Mac à puce Apple. Le standard ne définit rien${N}; la valeur attendue change avec la plateforme.`,
      revoir: 'p-int',
    },
  ],
  defi: `Ton correcteur te demande que ton ft_printf écrive \`[vide]\` pour \`%s\` de \`NULL\`, au lieu de ce qu'écrit l'original. Fais-le sans IA, puis vérifie sur \`ft_printf("%s|%s", s, "ok")\` avec \`s\` nul${N}: quelle sortie, quel retour, et combien d'endroits de ton code as-tu dû toucher${N}?`,
  precedent: { slug: 'bases-et-representation', titre: `Bases et représentation${N}: %d %i %u %x %X` },
  suivant: { slug: 'libftprintf-et-makefile', titre: 'libftprintf.a, la libft et le Makefile' },
}
