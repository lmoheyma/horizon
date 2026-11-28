// Page « Ce qui arrive dans ... : promotions et types » : matiere dans docs/ressources/ft_printf-carte.md, concept 3 et §2.3 (promotions, va_arg, -Wformat, UB de type).
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Les valeurs arm64 (horizon-libft-verif:22.04), clang et macOS viennent de la carte §2.3 : elles restent hors des `verif`.
// Les cas d'UB volontaires : soit l'erreur du compilateur est le resultat attendu, soit la commande coupe -Wformat et le dit (-Wno-format).
// Les valeurs affichees par un UB sont des exemples (banc emule par Rosetta, carte §5.3) : les `verif` n'en fixent aucune.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const SOMME = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdarg.h>
#include <stdio.h>

long	somme(int n, ...)
{
	va_list	ap;
	long	total;

	total = 0;
	va_start(ap, n);
	while (n-- > 0)
		total += va_arg(ap, int);
	va_end(ap);
	return (total);
}

int	main(void)
{
	char			c;
	unsigned char	uc;
	short			sh;

	c = -3;
	uc = 200;
	sh = -1000;
	printf("%zu %zu\\n", sizeof('a'), sizeof(c));
	printf("%ld\\n", somme(4, c, uc, sh, 'A'));
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const MOYENNE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdarg.h>
#include <stdio.h>

double	moyenne(int n, ...)
{
	va_list	ap;
	double	total;
	int		i;

	total = 0;
	i = 0;
	va_start(ap, n);
	while (i++ < n)
		total += va_arg(ap, double);
	va_end(ap);
	return (total / n);
}

int	main(void)
{
	float	f;

	f = 1.5f;
	printf("%g\\n", moyenne(2, f, 2.5f));
	printf("%g\\n", moyenne(2, 1, 2));
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const PREMIER = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdarg.h>
#include <stdio.h>

int	premier(int n, ...)
{
	va_list	ap;
	int		r;

	va_start(ap, n);
	r = va_arg(ap, char);
	va_end(ap);
	return (r);
}

int	main(void)
{
	printf("%d\\n", premier(1, 'A'));
	return (0);
}
EOF
`
const CHAR_WERROR = `${PREMIER}cc -Wall -Wextra -Werror t.c && ./a.out`
const CHAR_SANS_WERROR = `${PREMIER}cc -Wall -Wextra t.c 2>/dev/null; ./a.out; echo "exit $?"`

const AVEUGLE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	ft_printf(const char *format, ...);

void	tests(void)
{
	ft_printf("%d\\n");
	ft_printf("%s\\n", 42);
	printf("%d\\n");
	printf("%s\\n", 42);
}
EOF
cc -Wall -Wextra -Werror -c t.c`

const UB = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	printf("%d %d\\n", 7);
	printf("%d\\n", 3.0);
	printf("%d\\n", (1L << 32) + 5);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -Wno-format t.c && ./a.out`

export const promotionsEtTypes: DocsPage = {
  projet: 'ft_printf',
  slug: 'promotions-et-types',
  titre: `Ce qui arrive dans ...${N}: promotions et types`,
  intro: `Après cette page, tu sauras ce que devient un \`char\` ou un \`float\` passé dans \`...\`, quel type donner à \`va_arg\`, pourquoi un argument du mauvais type est un comportement indéfini, et pourquoi le compilateur, qui surveille tes \`printf\`, ne voit rien de tes \`ft_printf\`.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'fonctions-variadiques', titre: 'Fonctions variadiques et va_*' },
  mans: ['man 3 stdarg', 'man 3 printf'],
  comprendre: [
    { type: 'titre', id: 'promotions', texte: 'Les petits types arrivent agrandis' },
    {
      type: 'texte',
      texte: `La page précédente s'arrêtait sur une parenthèse de \`man 3 stdarg\`${N}: le type lu doit correspondre à l'argument «${N}as promoted according to the default argument promotions${N}». Ces **default argument promotions** sont une règle du langage${N}: pour les arguments qui tombent dans \`...\`, le compilateur ne connaît aucun type de paramètre, alors il les convertit selon une règle fixe. Le standard C le dit en une phrase${N}: «${N}The default argument promotions are performed on trailing arguments.${N}» (N1570, 6.5.2.2 p7).`,
    },
    {
      type: 'texte',
      texte: `La règle tient en deux lignes${N}:
- un entier plus petit qu'un \`int\` (\`char\`, \`signed char\`, \`unsigned char\`, \`short\`, \`unsigned short\`, \`_Bool\`) arrive comme un **\`int\`**${N};
- un \`float\` arrive comme un **\`double\`**.

Le reste (\`int\`, \`unsigned int\`, \`long\`, \`double\`, les pointeurs) arrive tel quel. La page [conversions implicites de cppreference](https://en.cppreference.com/w/c/language/conversion) détaille les cas, et le [brouillon du standard C11](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf) donne le texte exact.`,
    },
    {
      type: 'texte',
      texte: `Conséquence directe pour ton projet${N}: \`%c\` ne reçoit jamais un \`char\`. La section de \`man 3 printf\` sur la conversion \`c\` le dit${N}: «${N}the int argument is converted to an unsigned char, and the resulting character is written.${N}» Et un littéral comme \`'a'\` est **déjà** un \`int\` en C, avant toute promotion${N}: tu le mesures dans l'onglet Essaie.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Un \`char\` promu garde son signe, et ce signe dépend de la machine. \`char c = -3\` arrive comme \`-3\` au cluster, sous Linux x86_64, et sur un Mac à puce Apple${N}; sous Linux arm64, où \`char\` est non signé, \`c\` vaut déjà \`253\` et arrive comme \`253\`. La page libft [Octets et classification](/comprendre/libft/octets-et-classification) explique ce signe${N}; ici, retiens seulement que la promotion ne l'efface pas.`,
    },

    { type: 'titre', id: 'va-arg-promu', texte: 'va_arg veut le type promu' },
    {
      type: 'texte',
      texte: `Puisqu'un \`char\` arrive comme un \`int\`, c'est un \`int\` qu'il faut lire${N}: \`va_arg(ap, int)\`. Écrire \`va_arg(ap, char)\`, \`va_arg(ap, short)\` ou \`va_arg(ap, float)\` demande un type que la liste ne peut pas contenir${N}: c'est un comportement indéfini. Le compilateur le sait, parce que le type est écrit en dur dans l'appel de la macro. gcc 11.4 le dit ainsi${N}:`,
    },
    {
      type: 'texte',
      texte: `- avec \`-Werror\`, c'est une erreur${N}: «${N}'char' is promoted to 'int' when passed through '...'${N}», suivie de la note «${N}(so you should pass 'int' not 'char' to 'va_arg')${N}»${N};
- sans \`-Werror\`, gcc compile quand même, mais il ajoute une troisième note${N}: «${N}if this code is reached, the program will abort${N}». À cet endroit, il place une instruction qui arrête le programme. Au banc, la sortie est \`exit 132\` (128 + 4, le signal \`SIGILL\`) en Linux x86_64${N}; mesuré sous Linux arm64, c'est \`133\` (\`SIGTRAP\`).`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `clang ne fait pas pareil (mesuré avec clang 14 sous Ubuntu et Apple clang 17 sur un Mac à puce Apple)${N}: il refuse aussi avec \`-Werror\` (\`second argument to 'va_arg' is of promotable type 'char'\`, option \`-Wvarargs\`), mais sans \`-Werror\` il ne pose aucun piège${N}: le programme tourne, rend \`65\` pour un \`char\`, et \`0\` pour un \`float\` lu avec \`va_arg(ap, float)\`. Un résultat juste par hasard ne rend pas le code correct. On ne sait pas si \`cc\` est gcc ou clang sur les postes du cluster${N}: vérifie avec \`cc --version\`.`,
    },

    { type: 'titre', id: 'mauvais-type', texte: 'Le mauvais type, un comportement indéfini' },
    {
      type: 'texte',
      texte: `Même avec le bon \`va_arg\`, l'appelant peut mentir. \`printf("%d", 3.0)\` passe un \`double\` là où le format annonce un \`int\`${N}; \`printf("%d %d\\n", 7)\` annonce deux arguments et n'en passe qu'un. Le standard tranche${N}: «${N}If any argument is not the correct type for the corresponding conversion specification, the behavior is undefined.${N}» (N1570, 7.21.6.1 p9). Pour l'argument manquant, la page précédente a déjà cité le «${N}random errors${N}» du man.`,
    },
    {
      type: 'texte',
      texte: `Pourquoi les résultats sont-ils si étranges${N}? Sur Linux x86_64 comme sur arm64, les premiers arguments voyagent dans des registres, et les entiers et les flottants n'utilisent pas les mêmes. \`%d\` va chercher un entier là où il n'y a rien eu de rangé pour lui${N}: il lit ce qui traîne. Un cas «${N}marche${N}» pourtant${N}: un \`long\` lu comme un \`int\` donne souvent ses 32 bits du bas. Le test de Tripouille qui passe \`LONG_MAX\` à \`%d\` repose sur ce comportement indéfini${N}: un tester peut lui aussi contenir des UB.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Les valeurs affichées par un comportement indéfini sont des **exemples**, jamais des valeurs à retenir. Au banc de cette page, le même programme a donné \`7 -246536\`, puis \`7 -246600\`, puis \`7 -246920\`${N}; un autre programme a donné \`7 0\` sous Linux (x86_64 et arm64), et \`7 -149910064\` sur un Mac à puce Apple. De plus, le banc est une machine x86_64 **émulée**${N}: un poste du cluster peut afficher autre chose.`,
    },

    { type: 'titre', id: 'wformat', texte: '-Wformat voit printf, pas ft_printf' },
    {
      type: 'texte',
      texte: `Avec \`printf\`, tu as un filet${N}: gcc et clang **connaissent** \`printf\`. Ils lisent le format littéral, comptent les conversions, comparent chaque type aux arguments, et refusent \`printf("%d\\n")\` ou \`printf("%s\\n", 42)\` sous \`-Wall -Wextra -Werror\` (\`-Wformat\` fait partie de \`-Wall\`). Ce filet ne vient pas du langage, il vient de ce que le compilateur sait de cette fonction-là.`,
    },
    {
      type: 'texte',
      texte: `\`ft_printf\`, lui, est une fonction variadique comme une autre${N}: pour le compilateur, son premier paramètre est une chaîne et le reste ne se vérifie pas. \`ft_printf("%d\\n")\` et \`ft_printf("%s\\n", 42)\` compilent sans un mot, même avec \`-Werror\`, puis lisent un argument absent ou un \`int\` pris pour une adresse. Tes propres tests peuvent donc contenir des comportements indéfinis sans que tu le saches.`,
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Si tu écris chaque test en double, une ligne \`printf\` et une ligne \`ft_printf\` avec exactement les mêmes arguments, la ligne \`printf\` profite du filet pour les deux${N}: une erreur de type y est refusée à la compilation.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'experiences', texte: 'Prédis, puis compile' },
    {
      type: 'texte',
      texte: `Six expériences, à prédire avant de les lancer. Ils s'écrivent dans un dossier vide créé par \`mktemp -d\`${N}: \`cd -\` te ramène ensuite où tu étais. Les fonctions variadiques sont des sommes et des moyennes${N}; les seuls printf appelés sont ceux de la libc. Les sorties sont celles de Linux x86_64 avec gcc 11.4.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Des petits types dans une somme',
          texte: `\`somme\` lit ses arguments avec \`va_arg(ap, int)\`. On lui passe un \`char\` (-3), un \`unsigned char\` (200), un \`short\` (-1000) et le littéral \`'A'\`. Le programme affiche d'abord \`sizeof('a')\` et \`sizeof(c)\`.`,
          prediction: {
            id: 'somme-promue',
            terminal: 'bash',
            commande: SOMME,
            placeholder: 'Les deux tailles, puis la somme',
            sortie: '4 1\n-738',
            surligner: ['4', '-738'],
            explication: `\`'a'\` est un \`int\` (4 octets), \`c\` un \`char\` (1 octet). Les quatre arguments arrivent comme des \`int\`, donc \`va_arg(ap, int)\` les lit correctement${N}: \`-3 + 200 - 1000 + 65 = -738\`. Sous Linux arm64, le même programme affiche \`-482\`${N}: \`c\` y vaut \`253\`, pas \`-3\`.`,
            verif: { commande: SOMME, attendu: '(?<![\\s\\S])4 1\\n-738\\s*(?![\\s\\S])' },
          },
        },
        {
          titre: 'Des float, puis des int, dans une moyenne',
          texte: `\`moyenne\` lit ses arguments avec \`va_arg(ap, double)\`. Le premier appel lui passe deux \`float\`, \`1.5f\` et \`2.5f\`. Le second lui passe deux \`int\`, \`1\` et \`2\`. Les deux compilent sous \`-Werror\`${N}: prédis les deux lignes.`,
          prediction: {
            id: 'float-et-int',
            terminal: 'bash',
            commande: MOYENNE,
            placeholder: 'Les deux moyennes',
            sortie: '2\n2',
            surligner: [],
            explication: `Première ligne${N}: les \`float\` arrivent comme des \`double\`, la lecture est définie, \`(1.5 + 2.5) / 2 = 2\`. Seconde ligne${N}: des \`int\` lus comme des \`double\`, comportement indéfini, et pas un mot du compilateur, qui ne sait pas ce que \`moyenne\` va lire. Ce \`2\` ne vient pas de \`1\` et \`2\`${N}: au banc, en remplaçant le premier appel par \`moyenne(2, 10.0, 20.0)\` (et en retirant \`f\`, devenu inutile), la seconde ligne devient \`8.5\`${N}; sans premier appel, \`0\`. Mesurée sous Linux arm64, elle valait \`4.76641e-130\`. Un UB qui affiche une valeur plausible est le plus dangereux.`,
            verif: { commande: MOYENNE, attendu: '(?<![\\s\\S])2\\n\\S+\\s*(?![\\s\\S])' },
          },
        },
        {
          titre: 'va_arg(ap, char) sous -Werror',
          texte: `\`premier\` lit son premier argument avec \`va_arg(ap, char)\`, et \`main\` lui passe \`'A'\`. Compile avec les options du sujet.`,
          prediction: {
            id: 'va-arg-char-werror',
            terminal: 'bash',
            commande: CHAR_WERROR,
            placeholder: 'Ce que dit gcc',
            sortie: `In file included from t.c:1:
t.c: In function 'premier':
t.c:10:24: error: 'char' is promoted to 'int' when passed through '...' [-Werror]
   10 |         r = va_arg(ap, char);
      |                        ^
t.c:10:24: note: (so you should pass 'int' not 'char' to 'va_arg')
t.c:10:24: note: if this code is reached, the program will abort
cc1: all warnings being treated as errors`,
            surligner: ["'char' is promoted to 'int'", 'the program will abort'],
            explication: `gcc reconnaît un type qui ne survit pas à la promotion et refuse de compiler. La première note te donne la correction, la seconde annonce ce qui se passerait sans \`-Werror\`${N}: c'est l'étape suivante. clang refuse aussi, avec un autre message (\`-Wvarargs\`).`,
            verif: { commande: CHAR_WERROR, attendu: "error: 'char' is promoted to 'int' when passed through '\\.\\.\\.' \\[-Werror\\][\\s\\S]*note: if this code is reached, the program will abort" },
          },
        },
        {
          titre: 'Le même programme sans -Werror',
          texte: `On retire \`-Werror\` (et on cache l'avertissement avec \`2>/dev/null\`), puis on affiche le code de sortie du programme avec \`echo "exit $?"\`. Le programme devait afficher \`65\`${N}: que se passe-t-il${N}?`,
          prediction: {
            id: 'va-arg-char-piege',
            terminal: 'bash',
            commande: CHAR_SANS_WERROR,
            placeholder: 'Ce que le programme affiche, puis son code de sortie',
            sortie: 'exit 132',
            surligner: ['exit 132'],
            explication: `Rien ne s'affiche${N}: le programme meurt sur l'instruction que gcc a placée à la ligne de \`va_arg\`. 132 = 128 + 4, le signal \`SIGILL\`${N}; dans un terminal, ton shell ajoute un message du genre «${N}Illegal instruction${N}». Compilé par clang, le même programme afficherait \`65\`, sans rien de plus correct pour autant. Si \`cc\` n'est pas gcc sur ton poste (\`cc --version\`), ta sortie sera différente.`,
            verif: { commande: CHAR_SANS_WERROR, attendu: '(?<![\\s\\S])exit 132\\s*(?![\\s\\S])' },
          },
        },
        {
          titre: 'printf contre ft_printf',
          texte: `Ce fichier déclare \`ft_printf\` sans la définir et ne fait que la compilation (\`-c\`)${N}: on regarde seulement ce que voit le compilateur. Les deux premières lignes de \`tests\` appellent \`ft_printf\`, les deux suivantes \`printf\`, avec les mêmes erreurs. Quelles lignes gcc signale-t-il${N}?`,
          prediction: {
            id: 'wformat-aveugle',
            terminal: 'bash',
            commande: AVEUGLE,
            placeholder: 'Les numéros de ligne signalés',
            sortie: `t.c:9:18: error: format '%d' expects a matching 'int' argument [-Werror=format=]
t.c:10:18: error: format '%s' expects argument of type 'char *', but argument 2 has type 'int' [-Werror=format=]
cc1: all warnings being treated as errors`,
            surligner: ['t.c:9:18', 't.c:10:18'],
            explication: `Seules les lignes 9 et 10, celles de \`printf\`, sont signalées (la vraie sortie ajoute sous chaque erreur un dessin de la ligne fautive). Les lignes 7 et 8 ont les mêmes erreurs, mais \`ft_printf\` n'est pour gcc qu'une fonction qui prend une chaîne puis \`...\`${N}: il n'a aucune raison de lire la chaîne comme un format.`,
            verif: { commande: AVEUGLE, attendu: "(?<![\\s\\S])(?![\\s\\S]*t\\.c:[78]:)[\\s\\S]*t\\.c:9:18: error: format '%d' expects a matching 'int' argument[\\s\\S]*t\\.c:10:18: error: format '%s' expects argument of type 'char \\*', but argument 2 has type 'int'" },
          },
        },
        {
          titre: 'Trois comportements indéfinis',
          texte: `Ces trois \`printf\` sont refusés par \`-Wformat\`. Pour les voir s'exécuter, on coupe **volontairement** ce filet avec \`-Wno-format\`, et seulement pour cette expérience. Un argument manquant, un \`double\` lu par \`%d\`, un \`long\` qui vaut \`(1L << 32) + 5\` lu par \`%d\`.`,
          prediction: {
            id: 'ub-exemples',
            terminal: 'bash',
            commande: UB,
            placeholder: 'Trois lignes',
            sortie: '7 -246536\n1431658509\n5',
            surligner: [],
            explication: `Les deux premières valeurs sont celles d'un passage au banc${N}: chez toi, elles seront autres, et elles peuvent changer d'un lancement à l'autre. Le \`5\` est les 32 bits du bas du \`long\`${N}: un UB qui semble marcher, exactement ce qu'exploite le test \`LONG_MAX\` de Tripouille. Aucune de ces trois lignes n'est une sortie «${N}correcte${N}» que ton ft_printf devrait reproduire.`,
            verif: { commande: UB, attendu: '(?<![\\s\\S])7 -?\\d+\\n-?\\d+\\n5\\s*(?![\\s\\S])' },
          },
        },
      ],
    },
  ],
  verifie: [
    {
      question: `Une fonction variadique reçoit un argument passé comme \`char\`. Quel type donner à \`va_arg\` pour le lire${N}?`,
      options: ['`char`', '`unsigned char`', '`int`', '`long`'],
      bonne: 2,
      explication: `Dans \`...\`, un \`char\` subit les promotions par défaut et arrive comme un \`int\`. \`va_arg(ap, char)\` est un comportement indéfini${N}: gcc le refuse sous \`-Werror\` et, sans \`-Werror\`, place un piège qui arrête le programme.`,
      revoir: 'va-arg-promu',
    },
    {
      question: `Un \`float\` passé à une fonction variadique arrive comme quoi${N}?`,
      options: ['Un `double`', 'Un `float`', 'Un `int`, arrondi', 'Un `long double`'],
      bonne: 0,
      explication: `Les promotions par défaut convertissent un \`float\` en \`double\`. C'est pourquoi \`moyenne(2, 1.5f, 2.5f)\` lue avec \`va_arg(ap, double)\` donne \`2\`, sans comportement indéfini.`,
      revoir: 'promotions',
    },
    {
      question: `\`printf("%d", 3.0)\` affiche une valeur différente sur deux machines. Qu'en conclure${N}?`,
      options: [
        `Une des deux libc a un bug`,
        `Rien sur la libc${N}: un \`double\` lu par \`%d\` est un comportement indéfini, toute sortie est permise`,
        `Il faut un cast en \`float\``,
        `Que \`%d\` arrondit le \`double\` différemment selon la machine`,
      ],
      bonne: 1,
      explication: `«${N}If any argument is not the correct type for the corresponding conversion specification, the behavior is undefined.${N}» Sous Linux x86_64, le \`double\` voyage dans un registre flottant, \`%d\` lit un registre entier${N}: la valeur n'a rien à voir avec \`3.0\`.`,
      revoir: 'mauvais-type',
    },
    {
      question: `\`ft_printf("%s\\n", 42);\` compile sans aucun message sous \`-Wall -Wextra -Werror\`, alors que la même ligne avec \`printf\` est refusée. Pourquoi${N}?`,
      options: [
        `\`-Wformat\` ne vérifie que les fonctions de la libc compilées avec \`-O2\``,
        `\`42\` est converti en \`char *\` par les promotions`,
        `Ton prototype de \`ft_printf\` est faux`,
        `Le compilateur ne sait pas que \`ft_printf\` lit son premier argument comme un format`,
      ],
      bonne: 3,
      explication: `\`-Wformat\` vient de ce que gcc et clang connaissent \`printf\`. Pour eux, \`ft_printf\` est une fonction qui prend une chaîne puis \`...\`${N}: rien à vérifier. L'erreur passe la compilation et devient un comportement indéfini à l'exécution.`,
      revoir: 'wformat',
    },
    {
      question: `Sous gcc, sans \`-Werror\`, un programme qui fait \`va_arg(ap, char)\` compile. Que se passe-t-il quand il atteint cette ligne${N}?`,
      options: [
        `Il lit le caractère correctement`,
        `Il s'arrête sur une instruction que gcc a placée là`,
        `Il lit toujours 0`,
        `L'édition de liens échoue`,
      ],
      bonne: 1,
      explication: `gcc l'annonce dans sa note («${N}if this code is reached, the program will abort${N}»)${N}: au banc, exit 132 (\`SIGILL\`) en Linux x86_64. clang, lui, ne pose pas de piège${N}: d'où l'intérêt de vérifier \`cc --version\` sur ton poste.`,
      revoir: 'va-arg-promu',
    },
  ],
  defi: `Ton correcteur te demande que \`%c\` affiche aussi, entre parenthèses, le code du caractère écrit${N}: \`ft_printf("%c", 'A')\` doit écrire \`A(65)\`. Fais-le dans ton ft_printf, sans IA${N}: quel type as-tu lu avec \`va_arg\`, et quel nombre affiches-tu pour \`ft_printf("%c", 256 + 'A')\`, sachant que \`printf("%c", 256 + 'A')\` écrit \`A\`${N}?`,
  precedent: { slug: 'fonctions-variadiques', titre: 'Fonctions variadiques et va_*' },
  suivant: { slug: 'ecrire-et-compter', titre: 'Écrire avec write et compter' },
}
