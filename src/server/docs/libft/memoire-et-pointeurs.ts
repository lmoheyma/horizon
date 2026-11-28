// Page « Mémoire, pointeurs, void * et size_t » : matiere dans docs/ressources/libft-carte.md, section 4, concept 2.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Le verifier met tout stdout avant tout stderr : les regex des erreurs de compilation ne supposent pas l'ordre du terminal.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const OCTETS = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	int				x;
	unsigned char	*o;

	x = 258;
	o = (unsigned char *)&x;
	printf("%d %d %d %d\\n", o[0], o[1], o[2], o[3]);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const TAILLES = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	printf("%zu %zu %zu %zu %zu\\n", sizeof(char), sizeof(int),
		sizeof(long), sizeof(size_t), sizeof(void *));
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const PAS = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	int				t[3];
	unsigned char	*o;

	o = (unsigned char *)t;
	printf("%td\\n", (char *)(t + 1) - (char *)t);
	printf("%td\\n", (char *)(o + 1) - (char *)o);
	printf("%td\\n", &t[2] - &t[0]);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const DEREF = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
int	main(void)
{
	int		x;
	void	*p;

	x = 42;
	p = &x;
	return (*p);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const ARITH = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	char	s[] = "abc";
	void	*p;

	p = s;
	printf("%c\\n", *(char *)(p + 1));
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out; cc -Wall -Wextra -Werror -Wpointer-arith t.c`

const NEGATIF = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	size_t	n;

	n = 0;
	printf("%zu\\n", (size_t)-5);
	printf("%zu\\n", n - 1);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const JAMAIS = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <string.h>

int	main(int argc, char **argv)
{
	if (argc > 1 && strlen(argv[1]) - 2 < 0)
		printf("trop court\\n");
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out a`

const FORMAT = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <string.h>

int	main(void)
{
	printf("%d\\n", strlen("libft"));
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const CHAINE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <string.h>

int	main(void)
{
	char	s[] = "libft";
	char	*p;

	p = s;
	printf("%zu %zu %zu\\n", strlen(s), sizeof(s), sizeof(p));
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

export const memoireEtPointeurs: DocsPage = {
  projet: 'libft',
  slug: 'memoire-et-pointeurs',
  titre: 'Mémoire, pointeurs, void * et size_t',
  intro: `Après cette page, tu sauras ce qu'est une adresse, de combien avance \`p + 1\`, pourquoi les fonctions \`mem*\` prennent des \`void *\`, et pourquoi un \`size_t\` n'est jamais négatif.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  mans: ['man 3 memset', 'man 3 memchr', 'man 3 malloc'],
  comprendre: [
    { type: 'titre', id: 'octets', texte: "Une rangée d'octets" },
    {
      type: 'texte',
      texte: `La mémoire d'un process est une longue rangée d'**octets**, et chaque octet a un numéro${N}: son **adresse**. Une variable occupe un ou plusieurs octets qui se suivent${N}; \`&x\` donne l'adresse du premier. Un **pointeur** est une variable qui contient une adresse. Son **type** dit comment lire ce qu'il y a à cette adresse${N}: combien d'octets, et comment les interpréter. Pour reprendre les bases (\`&\`, \`*\`, \`NULL\`), lis le chapitre [Pointers du Beej's Guide to C](https://beej.us/guide/bgc/html/split/pointers.html).`,
    },
    {
      type: 'texte',
      texte: `Les programmes de cette page s'écrivent dans un dossier vide créé par \`mktemp -d\`${N}: à la fin, \`cd -\` te ramène où tu étais. Celui-ci range 258 dans un \`int\`, puis lit ses octets un par un avec un \`unsigned char *\`. 258 vaut 1 × 256 + 2. Devine les quatre nombres.`,
    },
    {
      type: 'prediction',
      id: 'octets-int',
      terminal: 'bash',
      commande: OCTETS,
      placeholder: 'Les quatre octets, dans l\'ordre des adresses',
      sortie: '2 1 0 0',
      surligner: ['2 1 0 0'],
      explication: `Un \`int\` fait 4 octets, et le premier, à l'adresse la plus basse, contient les **poids faibles**${N}: 2, puis 1, puis deux 0. C'est l'ordre «${N}little-endian${N}» du processeur. La même zone mémoire se lit comme un \`int\` (258) ou comme quatre \`unsigned char\` (2, 1, 0, 0)${N}: c'est le type du pointeur qui décide. Les fonctions \`mem*\` voient toujours la mémoire de la seconde façon${N}: une suite d'octets, quel que soit le type de ce qui y est rangé.`,
      verif: { commande: OCTETS, attendu: '(?<![\\s\\S])2 1 0 0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'tailles', texte: 'La taille des types' },
    {
      type: 'texte',
      texte: `\`sizeof\` donne la taille d'un type ou d'une variable, en octets. Le standard C fixe seulement \`sizeof(char)\` à 1${N}; le reste dépend du système. Devine les cinq tailles sur un Linux 64 bits.`,
    },
    {
      type: 'prediction',
      id: 'sizeof',
      terminal: 'bash',
      commande: TAILLES,
      placeholder: 'char, int, long, size_t, void *',
      sortie: '1 4 8 8 8',
      surligner: ['1 4 8 8 8'],
      explication: `Un \`char\` fait 1 octet, un \`int\` 4, un \`long\` 8. Un pointeur fait 8 octets${N}: une adresse sur 64 bits, quel que soit le type pointé. \`size_t\` fait 8 octets aussi${N}: il doit pouvoir compter tous les octets qu'on peut adresser. Le résultat de \`sizeof\` est lui-même un \`size_t\`, d'où le format \`%zu\`. Écris \`sizeof\` dans ton code plutôt qu'un 4 ou un 8 en dur${N}: c'est le compilateur qui sait.`,
      verif: { commande: TAILLES, attendu: '(?<![\\s\\S])1 4 8 8 8\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'arithmetique', texte: 'p + 1 avance de sizeof(*p)' },
    {
      type: 'texte',
      texte: `Ajouter 1 à un pointeur ne l'avance pas d'un octet, mais d'**un élément**${N}: de \`sizeof(*p)\` octets. C'est ce qui rend \`t[i]\` et \`*(t + i)\` équivalents. Le programme pose un \`int *\` (le tableau \`t\`) et un \`unsigned char *\` sur la même adresse. Les deux premières lignes mesurent de combien d'octets chacun avance avec \`+ 1\`${N}; la troisième soustrait deux adresses de \`t\`. Devine les trois nombres.`,
    },
    {
      type: 'prediction',
      id: 'pas',
      terminal: 'bash',
      commande: PAS,
      placeholder: `De combien d'octets avance chaque pointeur${N}?`,
      sortie: '4\n1\n2',
      surligner: ['4', '1', '2'],
      explication: `\`t + 1\` avance de 4 octets, la taille d'un \`int\`${N}; \`o + 1\` d'un seul, la taille d'un \`unsigned char\`. Pour compter les octets, le programme convertit les deux adresses en \`char *\` avant de les soustraire. Sans cette conversion, la différence de deux pointeurs se compte **en éléments**${N}: \`&t[2] - &t[0]\` vaut 2, pas 8. Elle est de type \`ptrdiff_t\`, signé, qui s'affiche avec \`%td\`.`,
      verif: { commande: PAS, attendu: '(?<![\\s\\S])4\\n1\\n2\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'void', texte: 'void *, une adresse sans type' },
    {
      type: 'texte',
      texte: `Le prototype de \`memset\`, dans son man${N}: \`void *memset(void *s, int c, size_t n);\`. \`memset\`, \`bzero\`, \`memcpy\`, \`memmove\`, \`memchr\` et \`memcmp\` reçoivent des \`void *\`, parce qu'elles doivent accepter un tableau de \`char\`, d'\`int\` ou de structures. Un \`void *\` est une adresse **sans type**${N}: n'importe quel pointeur vers une donnée s'y convertit sans cast, et en revient sans cast. En échange, le compilateur ne sait ni combien d'octets lire à cette adresse, ni, en C standard, de combien avancer.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Lire à travers un void *',
          texte: `\`p\` contient l'adresse de \`x\`. Le programme lit ce qu'il y a à cette adresse.`,
          prediction: {
            id: 'deref-void',
            terminal: 'bash',
            commande: DEREF,
            placeholder: `Il compile${N}? Il renvoie 42${N}?`,
            sortie: [
              "t.c: In function 'main':",
              "t.c:8:17: error: dereferencing 'void *' pointer [-Werror]",
              '    8 |         return (*p);',
              '      |                 ^~',
              't.c:8:17: error: void value not ignored as it ought to be',
              '    8 |         return (*p);',
              '      |                ~^~~',
              'cc1: all warnings being treated as errors',
            ].join('\n'),
            surligner: ["dereferencing 'void *' pointer", 'void value not ignored'],
            explication: `Il ne compile pas. \`*p\` sur un \`void *\` n'a pas de sens${N}: \`void\` n'a pas de taille, le compilateur ne sait pas quoi lire. Il faut d'abord convertir l'adresse vers un type complet, par exemple \`int *\` ou \`unsigned char *\`. Avec clang, celui de macOS, les messages diffèrent (\`ISO C does not allow indirection on operand of type 'void *'\`), mais le refus est le même.`,
            verif: { commande: DEREF, attendu: "error: dereferencing 'void \\*' pointer" },
          },
        },
        {
          titre: 'Avancer un void *',
          texte: `Cette fois, le programme avance \`p\` de 1 avant de convertir. Il compile deux fois${N}: avec les flags du sujet, puis avec \`-Wpointer-arith\` en plus.`,
          prediction: {
            id: 'arith-void',
            terminal: 'bash',
            commande: ARITH,
            placeholder: `Ce qu'affiche le premier, ce que dit le second`,
            sortie: [
              'b',
              "t.c: In function 'main':",
              "t.c:9:36: error: pointer of type 'void *' used in arithmetic [-Werror=pointer-arith]",
              '    9 |         printf("%c\\n", *(char *)(p + 1));',
              '      |                                    ^',
              'cc1: all warnings being treated as errors',
            ].join('\n'),
            surligner: ['b', "pointer of type 'void *' used in arithmetic"],
            explication: `Le premier compile et affiche \`b\`${N}: gcc avance un \`void *\` d'un octet. Ce n'est **pas du C standard**${N}: le standard interdit l'arithmétique sur un \`void *\`, et gcc l'accepte comme une extension GNU. \`-Wall -Wextra -Werror\` ne la signale pas${N}; \`-Wpointer-arith\` la refuse. clang fait de même (\`arithmetic on a pointer to void is a GNU extension\`). Ton code compile donc, mais il dépend d'une extension${N}: passer par un \`unsigned char *\` pour avancer octet par octet reste du C standard. Le man de \`memchr\` dit d'ailleurs que les octets sont lus comme des \`unsigned char\`${N}: «${N}Both c and the bytes of the memory area pointed to by s are interpreted as unsigned char.${N}»`,
            verif: { commande: ARITH, attendu: "(?<![\\s\\S])b\\n[\\s\\S]*error: pointer of type 'void \\*' used in arithmetic \\[-Werror=pointer-arith\\]" },
          },
        },
      ],
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** Compare les prototypes de \`man 3 memchr\` et de \`man 3 strchr\`${N}: \`memchr\` prend un \`void *\` et une longueur \`size_t n\`, \`strchr\` prend un \`char *\` et s'arrête au \`\\0\`. Dans \`man 3 memchr\`, lis les deux premières phrases de DESCRIPTION. La page [La famille mem* et la famille str*](/comprendre/libft/mem-et-str) revient sur cette différence.`,
    },

    { type: 'titre', id: 'size-t', texte: "size_t, un entier qui n'est jamais négatif" },
    {
      type: 'texte',
      texte: `\`size_t\` est le type des tailles${N}: c'est ce que renvoient \`sizeof\` et \`strlen\`, et le type du paramètre \`n\` des \`mem*\`. C'est un entier **non signé**${N}: sur 8 octets, il va de 0 à \`SIZE_MAX\`, soit 2^64 - 1. Une valeur négative convertie en \`size_t\` ne reste pas négative${N}: le standard dit qu'on lui ajoute 2^64 jusqu'à tomber dans l'intervalle ([N1570, 6.3.1.3](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf)). Deux expériences.`,
    },
    {
      type: 'prediction',
      id: 'moins-cinq',
      terminal: 'bash',
      commande: NEGATIF,
      placeholder: '(size_t)-5, puis 0 - 1 en size_t',
      sortie: '18446744073709551611\n18446744073709551615',
      surligner: ['18446744073709551611', '18446744073709551615'],
      explication: `\`(size_t)-5\` vaut 2^64 - 5. Et \`n - 1\` avec \`n\` à 0 ne vaut pas -1${N}: il «${N}fait le tour${N}» et vaut \`SIZE_MAX\`, 18446744073709551615. Ce n'est pas un comportement indéfini${N}: le calcul non signé est défini modulo 2^64. Une longueur à 0 dont on retire 1 devient donc une longueur immense. Garde ce cas en tête pour les \`n\` à 0 de la libft.`,
      verif: { commande: NEGATIF, attendu: '(?<![\\s\\S])18446744073709551611\\n18446744073709551615\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Le programme suivant veut savoir si son argument fait moins de 2 caractères, en testant si \`strlen(argv[1]) - 2\` est négatif. Avec \`a\`, une lettre${N}: devine ce qui se passe.`,
    },
    {
      type: 'prediction',
      id: 'jamais-negatif',
      terminal: 'bash',
      commande: JAMAIS,
      placeholder: `«${N}trop court${N}», rien, ou une erreur${N}?`,
      sortie: [
        "t.c: In function 'main':",
        "t.c:6:45: error: comparison of unsigned expression in '< 0' is always false [-Werror=type-limits]",
        '    6 |         if (argc > 1 && strlen(argv[1]) - 2 < 0)',
        '      |                                             ^',
        'cc1: all warnings being treated as errors',
      ].join('\n'),
      surligner: ["comparison of unsigned expression in '< 0' is always false"],
      explication: `Le programme ne compile pas. \`strlen\` renvoie un \`size_t\`, donc \`strlen(argv[1]) - 2\` aussi${N}: avec \`a\`, il vaut \`SIZE_MAX\`, pas -1, et ne peut jamais être \`< 0\`. gcc le voit avec \`-Wextra\` (\`-Wtype-limits\`), et \`-Werror\` en fait une erreur. clang, celui de macOS et peut-être ton \`cc\` (\`cc --version\` te le dit), compile sans rien dire${N}: le test est faux, en silence. Compare plutôt les longueurs elles-mêmes, sans soustraction.`,
      verif: { commande: JAMAIS, attendu: "(?=[\\s\\S]*error: comparison of unsigned expression in '< 0' is always false \\[-Werror=type-limits\\])(?![\\s\\S]*trop court)" },
    },

    { type: 'titre', id: 'const-et-duree', texte: 'const, et combien de temps vit la mémoire' },
    {
      type: 'texte',
      texte: `\`const\` dans \`const char *s\` est une promesse${N}: la fonction ne modifiera pas ce qui est pointé. \`strlen\` et \`memchr\` reçoivent ainsi des pointeurs \`const\`. Pourtant \`strchr\` reçoit un \`const char *\` et renvoie un \`char *\`${N}: c'est un choix historique du standard, que ton prototype reprend tel quel, comme le demande le sujet.`,
    },
    {
      type: 'texte',
      texte: `Une adresse n'est utile que tant que la mémoire qu'elle désigne existe. Une variable locale disparaît à la fin de sa fonction${N}: renvoyer son adresse, c'est renvoyer une adresse qui ne désigne plus rien. Ce que \`malloc\` alloue reste jusqu'au \`free\`. [Allouer de la mémoire en C${N}: malloc, sur codequoi](https://www.codequoi.com/malloc-allouer-memoire-en-c/) explique la pile et le tas en français${N}; la page [malloc, calloc et à qui appartient la mémoire](/comprendre/libft/allocation-et-propriete) y revient pour la libft.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'printf-size-t', texte: 'Afficher un size_t' },
    {
      type: 'texte',
      texte: `Pour tester tes fonctions, tu vas afficher beaucoup de \`size_t\`. Ce programme affiche la longueur de \`"libft"\` avec \`%d\`. Devine ce que dit le compilateur.`,
    },
    {
      type: 'prediction',
      id: 'format-d',
      terminal: 'bash',
      commande: FORMAT,
      placeholder: `5, ou une erreur${N}?`,
      sortie: [
        "t.c: In function 'main':",
        "t.c:6:18: error: format '%d' expects argument of type 'int', but argument 2 has type 'size_t' {aka 'long unsigned int'} [-Werror=format=]",
        '    6 |         printf("%d\\n", strlen("libft"));',
        '      |                 ~^     ~~~~~~~~~~~~~~~',
        '      |                  |     |',
        '      |                  int   size_t {aka long unsigned int}',
        '      |                 %ld',
        'cc1: all warnings being treated as errors',
      ].join('\n'),
      surligner: ["format '%d' expects argument of type 'int'"],
      explication: `\`-Wall\` vérifie les formats de \`printf\`${N}: \`%d\` attend un \`int\` de 4 octets, et reçoit un \`size_t\` de 8. gcc propose \`%ld\`, parce que \`size_t\` est ici un \`unsigned long\`${N}; le format fait pour \`size_t\`, sur tous les systèmes, est \`%zu\`. Avec clang, le message est \`format specifies type 'int' but the argument has type 'unsigned long'\`.`,
      verif: { commande: FORMAT, attendu: "(?=[\\s\\S]*error: format '%d' expects argument of type 'int', but argument 2 has type 'size_t')" },
    },

    { type: 'titre', id: 'tableau-ou-pointeur', texte: 'Un tableau, ou un pointeur' },
    {
      type: 'texte',
      texte: `\`s\` est un tableau initialisé avec \`"libft"\`, \`p\` un pointeur sur son premier octet. Avant de lancer, donne les trois nombres${N}: \`strlen(s)\`, \`sizeof(s)\`, \`sizeof(p)\`.`,
    },
    {
      type: 'prediction',
      id: 'sizeof-chaine',
      terminal: 'bash',
      commande: CHAINE,
      placeholder: 'strlen(s), sizeof(s), sizeof(p)',
      sortie: '5 6 8',
      surligner: ['5 6 8'],
      explication: `\`strlen\` compte 5 lettres. Le tableau fait 6 octets${N}: les 5 lettres et le \`\\0\` final. \`sizeof(p)\` vaut 8${N}: c'est la taille d'une adresse, pas celle de la chaîne. Dans une fonction qui reçoit \`const char *s\`, \`sizeof(s)\` vaudra toujours 8, quelle que soit la chaîne passée${N}: seule \`strlen\` donne sa longueur.`,
      verif: { commande: CHAINE, attendu: '(?<![\\s\\S])5 6 8\\s*(?![\\s\\S])' },
    },
  ],
  verifie: [
    {
      question: `\`p\` est un \`void *\`. Peut-on écrire \`*p\`${N}?`,
      options: ['Oui, on lit un octet', `Non${N}: il faut d'abord convertir p vers un type complet`, 'Oui, on lit un int'],
      bonne: 1,
      explication: `\`void\` n'a pas de taille${N}: le compilateur ne sait pas quoi lire, et gcc refuse de compiler. On convertit d'abord l'adresse, par exemple en \`unsigned char *\`.`,
      revoir: 'void',
    },
    {
      question: `\`int *p\` vaut l'adresse 1000. Que vaut \`p + 1\`${N}?`,
      options: ['1001', '1004', '1008'],
      bonne: 1,
      explication: `\`p + 1\` avance d'un élément, soit \`sizeof(int)\` octets${N}: 4 sur Linux 64 bits.`,
      revoir: 'arithmetique',
    },
    {
      question: `\`size_t n = 0;\` Que vaut \`n - 1\`${N}?`,
      options: ['-1', '0', '`SIZE_MAX`, la plus grande valeur de size_t', 'Un comportement indéfini'],
      bonne: 2,
      explication: `\`size_t\` est non signé${N}: le calcul se fait modulo 2^64, et \`0 - 1\` donne 18446744073709551615. C'est défini par le standard.`,
      revoir: 'size-t',
    },
    {
      question: `Pourquoi \`memset\` et \`memcpy\` prennent-elles des \`void *\`${N}?`,
      options: ['Pour aller plus vite que les fonctions str*', "Pour accepter l'adresse de n'importe quel type de données, vue comme des octets", 'Parce que la mémoire allouée par malloc est de type void'],
      bonne: 1,
      explication: `Tout pointeur vers une donnée se convertit en \`void *\` sans cast. Ces fonctions travaillent sur des octets, quel que soit le type rangé à l'adresse.`,
      revoir: 'void',
    },
    {
      question: `Sur Linux 64 bits, que vaut \`sizeof(size_t)\`${N}?`,
      options: ['4', '8', 'La longueur de la plus longue chaîne'],
      bonne: 1,
      explication: `8 octets, comme un pointeur${N}: \`size_t\` doit pouvoir compter tous les octets adressables.`,
      revoir: 'tailles',
    },
    {
      question: `Avec \`a\` en argument, que vaut le test \`strlen(argv[1]) - 2 < 0\`${N}?`,
      options: ['Vrai', 'Faux, toujours', 'Un comportement indéfini'],
      bonne: 1,
      explication: `La soustraction est non signée${N}: le résultat vaut \`SIZE_MAX\`, jamais un nombre négatif. gcc le signale avec \`-Wextra\`.`,
      revoir: 'size-t',
    },
  ],
  defi: `Une fois ta libft écrite, ton correcteur te demande que ton \`ft_memcpy\` renvoie non plus \`dest\`, mais l'adresse de l'octet qui suit le dernier octet copié, comme \`mempcpy\` de la glibc (\`man 3 mempcpy\`). Combien de lignes changent, et de quel type est l'adresse que tu calcules${N}? Fais-le sans IA, puis recompile tout avec \`-Wpointer-arith\` en plus des flags du sujet${N}: s'il refuse, tu as avancé un \`void *\`. Compare ensuite avec \`mempcpy\` dans un programme de test, qui demande \`#define _GNU_SOURCE\` avant les \`#include\`. \`mempcpy\` est une extension de la glibc${N}: fais cette comparaison au cluster, la libc de macOS ne l'a pas. Enfin, remets ton \`ft_memcpy\` comme le veut le sujet.`,
  precedent: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  suivant: { slug: 'makefile-et-bibliotheque', titre: 'Makefile, ar et bibliothèque statique' },
}
