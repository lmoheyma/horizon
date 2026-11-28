// Page « Pointeurs de fonction et listes chaînées » : matiere dans docs/ressources/libft-carte.md, section 4, concept 12.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35, valgrind 3.18.1) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Aucun programme n'ecrit une fonction ft_lst* : on observe qsort, atexit, strsep, des noeuds poses a la main dans main, et valgrind.
// Les citations de man viennent de qsort(3), atexit(3) et strsep(3) de man-pages 5.10 (Ubuntu 22.04, lues sur manpages.ubuntu.com/jammy : l'image n'a pas de man).
// Le sujet est cite au mot pres (PDF v19.3, IV.3 et IV.4), les lignes coupees par la mise en page du PDF sont recollees.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const TYPE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <ctype.h>

int	main(void)
{
	char	(*f)(unsigned int, char);

	f = toupper;
	(void)f;
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c`

const QSORT = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>

static int	croissant(const void *a, const void *b)
{
	int	x;
	int	y;

	x = *(const int *)a;
	y = *(const int *)b;
	return ((x > y) - (x < y));
}

static int	decroissant(const void *a, const void *b)
{
	int	x;
	int	y;

	x = *(const int *)a;
	y = *(const int *)b;
	return ((y > x) - (y < x));
}

int	main(void)
{
	int	t[] = {3, 1, 2};
	int	(*cmp)(const void *, const void *);

	cmp = croissant;
	qsort(t, 3, sizeof(int), cmp);
	printf("%d %d %d\\n", t[0], t[1], t[2]);
	cmp = decroissant;
	qsort(t, 3, sizeof(int), cmp);
	printf("%d %d %d\\n", t[0], t[1], t[2]);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const NOEUDS = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

typedef struct s_list
{
	void			*content;
	struct s_list	*next;
}	t_list;

int	main(void)
{
	t_list	a;
	t_list	b;
	t_list	c;
	t_list	*head;

	c.content = "trois";
	c.next = NULL;
	b.content = "deux";
	b.next = &c;
	a.content = "un";
	a.next = &b;
	head = &a;
	printf("sizeof(t_list) = %zu\\n", sizeof(t_list));
	printf("head = %p\\n", (void *)head);
	printf("a : %p  %-5s  next = %p\\n", (void *)&a, (char *)a.content, (void *)a.next);
	printf("b : %p  %-5s  next = %p\\n", (void *)&b, (char *)b.content, (void *)b.next);
	printf("c : %p  %-5s  next = %p\\n", (void *)&c, (char *)c.content, (void *)c.next);
	printf("%s\\n", (char *)head->next->next->content);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const STRSEP = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <string.h>

int	main(void)
{
	char	ligne[] = "un,deux";
	char	*s;
	char	*mot;

	s = ligne;
	printf("avant : s = %p\\n", (void *)s);
	mot = strsep(&s, ",");
	printf("mot = %s, s = %p %s\\n", mot, (void *)s, s);
	mot = strsep(&s, ",");
	printf("mot = %s, s = %p\\n", mot, (void *)s);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const SOURCE_DEUX = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdlib.h>
#include <string.h>

typedef struct s_list
{
	void			*content;
	struct s_list	*next;
}	t_list;

int	main(int argc, char **argv)
{
	t_list	*a;
	t_list	*b;

	(void)argv;
	a = malloc(sizeof(t_list));
	b = malloc(sizeof(t_list));
	a->content = strdup("un");
	a->next = b;
	b->content = strdup("deux");
	b->next = NULL;
	if (argc > 1)
	{
		free(a);
		free(b);
	}
	return (0);
}
EOF
cc -Wall -Wextra -Werror -g t.c`

const RIEN = `${SOURCE_DEUX} && valgrind --leak-check=full ./a.out 2>&1 | grep -E 'definitely|indirectly'`
const SEULS = `${SOURCE_DEUX} && valgrind --leak-check=full ./a.out noeuds 2>&1 | grep -E 'definitely|indirectly'`

const SIGNE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	unsigned int	n;
	int				i;

	n = 0;
	printf("%u\\n", n - 1);
	i = -1;
	if (i < n)
		printf("-1 < 0\\n");
	else
		printf("-1 >= 0\\n");
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c; echo ---; cc t.c && ./a.out`

const TABLEAU = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <ctype.h>
#include <stdio.h>

int	main(void)
{
	int	(*f[2])(int);

	f[0] = toupper;
	f[1] = tolower;
	printf("%c %c\\n", f[0]('a'), f[1]('B'));
	printf("%d %d\\n", f[0] == toupper, f[0] == f[1]);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const ATEXIT = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>

static void	un(void)
{
	printf("un\\n");
}

static void	deux(void)
{
	printf("deux\\n");
}

int	main(void)
{
	atexit(un);
	atexit(deux);
	printf("fin de main\\n");
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const LITTERAL = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdlib.h>

int	main(void)
{
	void	(*del)(void *);
	void	*content;

	content = "un";
	del = free;
	del(content);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -g t.c && valgrind -q ./a.out 2>&1 | grep -E 'Invalid|Address'`

export const pointeursDeFonctionEtListes: DocsPage = {
  projet: 'libft',
  slug: 'pointeurs-de-fonction-et-listes',
  titre: 'Pointeurs de fonction et listes chaînées',
  intro: `Après cette page, tu sauras lire \`void (*del)(void *)\`, ce que fait une fonction qui en reçoit une autre, dessiner une liste de \`t_list\` avec ses flèches, pourquoi certaines fonctions du sujet prennent un \`t_list **\`, ce que \`del\` doit libérer et ce que \`ft_lstmap\` doit rendre quand une allocation échoue en route.`,
  duree: '30 min avec les tests',
  prerequis: { slug: 'allocation-et-propriete', titre: 'malloc, calloc et à qui appartient la mémoire' },
  mans: ['man 3 qsort', 'man 3 atexit', 'man 3 strsep'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet demande' },
    {
      type: 'texte',
      texte: `La partie 3 (IV.4, «${N}Part 3 - linked list${N}») est **obligatoire** dans la v19.3. Comme pour la partie 2, le sujet donne lui-même les prototypes, et ici la structure${N}: «${N}add the following structure declaration to your libft.h file${N}»${N}: \`typedef struct s_list { void *content; struct s_list *next; } t_list;\`. Les deux membres${N}: «${N}content: The data contained in the node. Using void * allows you to store any type of data.${N}» et «${N}next: The address of the next node, or NULL if the current node is the last one.${N}» Un \`void *\` est une adresse sans type (la [page sur la mémoire](/comprendre/libft/memoire-et-pointeurs) le montre)${N}: la liste ne sait pas ce qu'elle contient.`,
    },
    {
      type: 'texte',
      texte: `Les neuf prototypes, tels que le sujet les écrit${N}: \`t_list *ft_lstnew(void *content);\`, \`void ft_lstadd_front(t_list **lst, t_list *new);\`, \`unsigned int ft_lstsize(t_list *lst);\`, \`t_list *ft_lstlast(t_list *lst);\`, \`void ft_lstadd_back(t_list **lst, t_list *new);\`, \`void ft_lstdelone(t_list *lst, void (*del)(void *));\`, \`void ft_lstclear(t_list **lst, void (*del)(void *));\`, \`void ft_lstiter(t_list *lst, void (*f)(void *));\` et \`t_list *ft_lstmap(t_list *lst, void *(*f)(void *), void (*del)(void *));\`. External Function${N}: \`malloc\` pour \`ft_lstnew\`, \`free\` pour \`ft_lstdelone\` et \`ft_lstclear\`, \`malloc, free\` pour \`ft_lstmap\`, «${N}None${N}» pour les cinq autres.`,
    },
    {
      type: 'texte',
      texte: `Trois descriptions comptent pour la mémoire. \`ft_lstdelone\`${N}: «${N}Takes a node as parameter and frees its content using the function 'del'. Free the node itself but does NOT free the next node.${N}» \`ft_lstclear\`${N}: «${N}Deletes and frees the given node and all its successors, using the function 'del' and free(3). Finally, set the pointer to the list to NULL.${N}» \`ft_lstmap\`${N}: «${N}Iterates through the list 'lst', applies the function 'f' to each node's content, and creates a new list resulting of the successive applications of the function 'f'. The 'del' function is used to delete the content of a node if needed.${N}» Son Return Value${N}: «${N}The new list. NULL if the allocation fails.${N}» Celui de \`ft_lstnew\` dit seulement «${N}A pointer to the new node${N}», sans parler d'échec.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Deux descriptions de paramètres ne collent pas à leur type. Pour \`ft_lstadd_front\` et \`ft_lstadd_back\`, \`new\` est décrit comme «${N}The address of a pointer to the node to be added${N}», alors qu'il est déclaré \`t_list *new\`${N}: c'est l'adresse **du nœud**. Pour \`ft_lstiter\` et \`ft_lstmap\`, \`lst\` est décrit comme «${N}The address of a pointer to a node${N}», alors qu'il est déclaré \`t_list *lst\`. Dans les deux cas, fie-toi au prototype${N}: c'est lui que le compilateur et les testers utilisent.`,
    },

    { type: 'titre', id: 'lire-le-type', texte: 'Lire un pointeur de fonction' },
    {
      type: 'texte',
      texte: `Une fonction a une adresse, comme une variable. Un **pointeur de fonction** range cette adresse, et on l'appelle comme la fonction elle-même${N}: \`f(i, c)\`. La partie 2 en a déjà deux${N}: \`char *ft_strmapi(char const *s, char (*f)(unsigned int, char));\` et \`void ft_striteri(char *s, void (*f)(unsigned int, char*));\`. Pour lire \`char (*f)(unsigned int, char)\`, pars du nom et sors des parenthèses${N}: \`f\` est un pointeur (\`*f\`), vers une fonction qui prend un \`unsigned int\` et un \`char\` (la liste qui suit), et qui renvoie un \`char\` (le type devant). Les parenthèses autour de \`*f\` comptent${N}: sans elles, \`char *f(unsigned int, char)\` déclare une fonction qui renvoie un \`char *\`. Même lecture pour \`void (*del)(void *)\`${N}: un pointeur vers une fonction qui prend un \`void *\` et ne renvoie rien. Et \`void *(*f)(void *)\`, dans \`ft_lstmap\`${N}: une fonction qui prend un \`void *\` et **renvoie** un \`void *\`.`,
    },
    {
      type: 'texte',
      texte: `Le type d'un pointeur de fonction, c'est tout cela à la fois${N}: le retour et chaque paramètre. Le programme range \`toupper\`, l'original de la libc, dans une variable du type que demande \`ft_strmapi\`. \`toupper\` transforme bien un caractère${N}; son prototype, d'après le man, est \`int toupper(int c);\`. Le compilateur l'accepte-t-il${N}?`,
    },
    {
      type: 'prediction',
      id: 'mauvais-type',
      terminal: 'bash',
      commande: TYPE,
      placeholder: `Ça compile${N}? Sinon, quel message${N}?`,
      sortie: `t.c: In function 'main':
t.c:7:11: error: assignment to 'char (*)(unsigned int,  char)' from incompatible pointer type 'int (*)(int)' [-Werror=incompatible-pointer-types]
    7 |         f = toupper;
      |           ^
cc1: all warnings being treated as errors`,
      surligner: [`'char (*)(unsigned int,  char)'`, `'int (*)(int)'`],
      explication: `Refusé. Le compilateur écrit les deux types${N}: \`char (*)(unsigned int, char)\` d'un côté, \`int (*)(int)\` de l'autre${N}; ce sont deux pointeurs de fonction, mais pas vers le même genre de fonction. Celui qui appellera \`f\` lui passera deux arguments et attendra un \`char\`${N}: avec \`toupper\`, rien ne collerait. C'est ce que vérifie le compilateur quand un correcteur passe sa propre fonction à ta \`ft_strmapi\`${N}: elle doit avoir exactement le type du prototype. La lettre \`f\` n'est qu'un nom de paramètre. Le message vient de gcc${N}; clang écrit \`incompatible function pointer types assigning to 'char (*)(unsigned int, char)' from 'int (int)'\`. Si ton \`cc\` est clang au cluster (\`cc --version\`), c'est ce texte que tu verras, toujours en erreur.`,
      verif: { commande: TYPE, attendu: "(?=[\\s\\S]*error: assignment to 'char \\(\\*\\)\\(unsigned int,\\s+char\\)' from incompatible pointer type 'int \\(\\*\\)\\(int\\)' \\[-Werror=incompatible-pointer-types\\])" },
    },

    { type: 'titre', id: 'strmapi-striteri', texte: 'Nouvelle chaîne ou sur place' },
    {
      type: 'texte',
      texte: `Les deux fonctions de la partie 2 reçoivent une fonction \`f\` et l'appliquent à chaque caractère, avec son index. La différence est dans ce qu'elles donnent à \`f\` et dans ce qu'elles produisent. \`ft_strmapi\`${N}: «${N}Applies the function f to each character of the string s, passing its index as the first argument and the character itself as the second. A new string is created (using malloc(3)) to store the results from the successive applications of f.${N}» \`ft_striteri\`${N}: «${N}Applies the function 'f' to each character of the string passed as argument, passing its index as the first argument. Each character is passed by address to 'f' so it can be modified if necessary.${N}» Lis les types${N}: \`f\` reçoit un \`char\` (une copie) et renvoie un \`char\` dans \`ft_strmapi\`${N}; elle reçoit un \`char*\` (une adresse) et ne renvoie rien dans \`ft_striteri\`. Une copie ne peut pas modifier la chaîne d'origine, une adresse le peut. D'où \`malloc\` dans la ligne External Function de \`ft_strmapi\`, «${N}None${N}» dans celle de \`ft_striteri\`. Qui devra libérer ce que renvoie \`ft_strmapi\`${N}? La [page sur l'allocation](/comprendre/libft/allocation-et-propriete) y répond.`,
    },

    { type: 'titre', id: 'callback', texte: 'Une fonction qui en appelle une autre' },
    {
      type: 'texte',
      texte: `Passer une fonction à une autre, c'est lui confier la partie qu'elle ne peut pas deviner. La libc le fait depuis toujours avec \`qsort\`, dont le man donne le prototype${N}: \`void qsort(void *base, size_t nmemb, size_t size, int (*compar)(const void *, const void *));\`. DESCRIPTION${N}: «${N}The contents of the array are sorted in ascending order according to a comparison function pointed to by compar, which is called with two arguments that point to the objects being compared.${N}» \`qsort\` sait trier, mais pas comparer${N}: elle reçoit des \`void *\` et ne sait pas ce qu'ils désignent. Celui qui l'appelle le sait. Le programme range une fonction de comparaison dans une variable \`cmp\`, trie \`{3, 1, 2}\`, puis recommence avec une autre fonction dans la même variable.`,
    },
    {
      type: 'prediction',
      id: 'qsort',
      terminal: 'bash',
      commande: QSORT,
      placeholder: 'Deux lignes de trois nombres',
      sortie: '1 2 3\n3 2 1',
      surligner: ['3 2 1'],
      explication: `Le même \`qsort\`, deux ordres. \`qsort\` appelle la fonction qu'on lui a donnée, sans savoir laquelle${N}: «${N}ascending order according to a comparison function${N}», c'est la fonction qui décide ce que veut dire «${N}plus petit${N}». Le man fixe ce qu'elle doit renvoyer${N}: «${N}an integer less than, equal to, or greater than zero if the first argument is considered to be respectively less than, equal to, or greater than the second.${N}» Les listes du sujet suivent la même idée${N}: \`ft_lstiter\` sait parcourir, \`f\` sait quoi faire d'un contenu${N}; \`ft_lstclear\` sait défaire les nœuds, \`del\` sait comment se débarrasser d'un contenu.`,
      verif: { commande: QSORT, attendu: '(?<![\\s\\S])1 2 3\\n3 2 1\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'noeuds', texte: 'Des nœuds et des flèches' },
    {
      type: 'texte',
      texte: `Une liste chaînée, ce sont des nœuds qui se désignent l'un l'autre${N}: chaque \`next\` contient l'adresse du nœud suivant. On tient toute la liste par une seule adresse, celle du premier nœud${N}; on l'appelle souvent la **tête** (head). Le programme reprend la \`struct\` du sujet et pose trois nœuds à la main, comme variables locales de \`main\`, sans \`malloc\`${N}: \`a\` vers \`b\`, \`b\` vers \`c\`, et \`c\` en dernier. Il affiche l'adresse de chaque nœud, son contenu et son \`next\`, puis lit le contenu du troisième en partant de la tête${N}: \`head->next->next->content\`. Avant de lancer, dessine les trois boîtes et leurs flèches.`,
    },
    {
      type: 'prediction',
      id: 'trois-noeuds',
      terminal: 'bash',
      commande: NOEUDS,
      placeholder: `La taille d'un nœud${N}? Que vaut le next de c${N}?`,
      sortie: `sizeof(t_list) = 16
head = 0x7ffffffc3ad0
a : 0x7ffffffc3ad0  un     next = 0x7ffffffc3ae0
b : 0x7ffffffc3ae0  deux   next = 0x7ffffffc3af0
c : 0x7ffffffc3af0  trois  next = (nil)
trois`,
      surligner: ['sizeof(t_list) = 16', 'next = (nil)'],
      explication: `Un nœud fait **16** octets en x86_64${N}: deux adresses de 8. Le contenu n'est pas dans le nœud${N}: \`content\` ne garde que l'adresse de \`"un"\`, rangée ailleurs. Suis les flèches${N}: \`head\` vaut l'adresse de \`a\`, \`a.next\` celle de \`b\`, \`b.next\` celle de \`c\`. Le \`next\` de \`c\` est \`NULL\`, que la glibc affiche \`(nil)\` (sous macOS, \`0x0\`)${N}: c'est lui qui dit «${N}fin de liste${N}». Ici, les trois nœuds se suivent à 16 octets d'écart, parce que ce sont trois variables voisines${N}; c'est un hasard de ce programme. Avec \`malloc\`, les nœuds sont où l'allocateur les met${N}: seule la flèche relie un nœud au suivant, jamais la place en mémoire. Les adresses changent d'une machine et d'un lancement à l'autre. Une liste vide, c'est une tête qui vaut \`NULL\`${N}: aucun nœud.`,
      verif: { commande: NOEUDS, attendu: '(?<![\\s\\S])sizeof\\(t_list\\) = 16\\nhead = (0x[0-9a-f]+)\\na : \\1  un     next = (0x[0-9a-f]+)\\nb : \\2  deux   next = (0x[0-9a-f]+)\\nc : \\3  trois  next = \\(nil\\)\\ntrois\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'double-pointeur', texte: 'Pourquoi un t_list **' },
    {
      type: 'texte',
      texte: `En C, une fonction reçoit des **copies** de ses arguments. Si tu passes \`head\` (un \`t_list *\`), la fonction reçoit une copie de l'adresse${N}: elle peut modifier les nœuds, mais pas ta variable \`head\`. Or ajouter en tête, ajouter dans une liste vide, ou tout supprimer change le premier nœud, donc la valeur de \`head\`. C'est pourquoi \`ft_lstadd_front\`, \`ft_lstadd_back\` et \`ft_lstclear\` reçoivent \`t_list **lst\`, l'adresse de ta variable. La libc a le même besoin avec \`strsep\`, dont le man donne le prototype \`char *strsep(char **stringp, const char *delim);\`${N}: «${N}*stringp is updated to point past the token. In case no delimiter was found, the token is taken to be the entire string *stringp, and *stringp is made NULL.${N}» Le programme découpe \`"un,deux"\` avec \`strsep(&s, ",")\` et affiche \`s\` avant et après chaque appel.`,
    },
    {
      type: 'prediction',
      id: 'strsep',
      terminal: 'bash',
      commande: STRSEP,
      placeholder: `De combien avance s${N}? Que vaut-il à la fin${N}?`,
      sortie: `avant : s = 0x7ffffffc3a50
mot = un, s = 0x7ffffffc3a53 deux
mot = deux, s = (nil)`,
      surligner: ['0x7ffffffc3a53', 's = (nil)'],
      explication: `\`strsep\` a changé la variable \`s\` de \`main\`${N}: d'abord 3 octets plus loin (après \`un,\`), puis \`NULL\`, parce qu'il ne restait plus de délimiteur. Elle le peut parce qu'elle a reçu \`&s\`, l'adresse de \`s\`, et qu'elle écrit dans \`*stringp\`. Le \`char **\` de \`strsep\` joue le même rôle que le \`t_list **\` du sujet${N}: «${N}Finally, set the pointer to the list to NULL${N}» ne peut marcher que si \`ft_lstclear\` connaît l'adresse de ce pointeur. À l'inverse, \`ft_lstsize\` et \`ft_lstlast\` ne changent pas la tête${N}: un \`t_list *\` leur suffit. Pour l'autre visage de \`strsep\` (les chaînes vides), voir la [page sur ft_split](/comprendre/libft/tableaux-de-chaines). Pour les pointeurs passés en paramètre, en anglais, le [chapitre Pointers du guide de Beej](https://beej.us/guide/bgc/html/split/pointers.html).`,
      verif: { commande: STRSEP, attendu: '(?<![\\s\\S])avant : s = 0x[0-9a-f]+\\nmot = un, s = 0x[0-9a-f]+ deux\\nmot = deux, s = \\(nil\\)\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'del', texte: 'del, et à qui est le contenu' },
    {
      type: 'texte',
      texte: `Une liste dont les nœuds viennent de \`malloc\` peut contenir des blocs de deux sortes${N}: les nœuds eux-mêmes, et ce que désignent leurs \`content\`. La liste ne sait rien du second${N}: un \`void *\` peut pointer vers une chaîne de \`strdup\`, vers une chaîne littérale, vers un \`int\` d'un tableau. Seul celui qui a rempli la liste sait si \`content\` doit être libéré, et comment${N}: c'est pourquoi c'est lui qui fournit \`del\`. Le programme suivant fait une liste de deux nœuds avec \`malloc\`, et des contenus faits par \`strdup\`.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Sur papier',
          texte: `Dessine les quatre blocs du tas${N}: deux nœuds de 16 octets, \`"un"\` (3 octets avec le \`\\0\`) et \`"deux"\` (5). Trace les flèches${N}: \`a\` vers \`b\` par \`next\`, chaque nœud vers sa chaîne par \`content\`. Puis réponds${N}: si \`main\` ne libère rien, quel bloc n'est plus désigné par personne, et lesquels ne le sont plus que par des blocs perdus${N}? La [page sur l'allocation](/comprendre/libft/allocation-et-propriete) explique «${N}definitely${N}» et «${N}indirectly${N}».`,
        },
        {
          titre: 'Rien libéré',
          texte: `Sans argument, le programme ne libère rien. On ne garde du rapport de valgrind que les lignes qui parlent de blocs perdus.`,
          prediction: {
            id: 'rien-libere',
            terminal: 'bash',
            commande: RIEN,
            placeholder: `Combien d'octets «${N}definitely${N}», combien «${N}indirectly${N}»${N}?`,
            sortie: `==13== 40 (16 direct, 24 indirect) bytes in 1 blocks are definitely lost in loss record 4 of 4
==13==    definitely lost: 16 bytes in 1 blocks
==13==    indirectly lost: 24 bytes in 3 blocks`,
            surligner: ['40 (16 direct, 24 indirect)', 'indirectly lost: 24 bytes in 3 blocks'],
            explication: `Seule la tête est **definitely lost**${N}: 16 octets, plus rien ne mène à elle. Les trois autres blocs (le nœud \`b\`, \`"un"\` et \`"deux"\`${N}: 16 + 3 + 5 = 24 octets) sont **indirectly lost**${N}: on ne les atteint que par la tête. valgrind compte tout avec la tête${N}: \`40 (16 direct, 24 indirect)\`. C'est la signature d'une liste qu'on a lâchée par son premier nœud. Sous macOS, valgrind n'est en général pas disponible${N}: lance-le au cluster.`,
            verif: { commande: RIEN, attendu: '(?<![\\s\\S])==\\d+== 40 \\(16 direct, 24 indirect\\) bytes in 1 blocks are definitely lost in loss record \\d+ of \\d+\\n==\\d+== +definitely lost: 16 bytes in 1 blocks\\n==\\d+== +indirectly lost: 24 bytes in 3 blocks\\s*(?![\\s\\S])' },
          },
        },
        {
          titre: 'Les nœuds seulement',
          texte: `Avec un argument, le programme fait \`free(a)\` puis \`free(b)\`, et rien d'autre.`,
          prediction: {
            id: 'noeuds-seuls',
            terminal: 'bash',
            commande: SEULS,
            placeholder: `Que reste-t-il de perdu${N}?`,
            sortie: `==15== 3 bytes in 1 blocks are definitely lost in loss record 1 of 2
==15== 5 bytes in 1 blocks are definitely lost in loss record 2 of 2
==15==    definitely lost: 8 bytes in 2 blocks
==15==    indirectly lost: 0 bytes in 0 blocks`,
            surligner: ['3 bytes in 1 blocks', '5 bytes in 1 blocks'],
            explication: `Les deux chaînes, 3 et 5 octets, et cette fois **definitely**${N}: leurs seules adresses étaient rangées dans les nœuds, et les nœuds sont rendus. \`free(a)\` libère les 16 octets du nœud, pas ce que désigne \`a->content\`${N}: \`free\` ne suit aucune flèche. C'est le travail de \`del\`. Une question, que la [page sur ft_split](/comprendre/libft/tableaux-de-chaines) pose pour un tableau de chaînes${N}: une fois le nœud rendu, où lirais-tu encore l'adresse de son contenu${N}? Et pourquoi \`ft_lstdelone\` ne doit-elle pas toucher à \`next\`${N}?`,
            verif: { commande: SEULS, attendu: '(?<![\\s\\S])==\\d+== 3 bytes in 1 blocks are definitely lost in loss record \\d+ of \\d+\\n==\\d+== 5 bytes in 1 blocks are definitely lost in loss record \\d+ of \\d+\\n==\\d+== +definitely lost: 8 bytes in 2 blocks\\n==\\d+== +indirectly lost: 0 bytes in 0 blocks\\s*(?![\\s\\S])' },
          },
        },
      ],
    },

    { type: 'titre', id: 'lstmap', texte: 'ft_lstmap échoue en route' },
    {
      type: 'texte',
      texte: `\`ft_lstmap\` fabrique une **nouvelle** liste${N}: de nouveaux nœuds (\`malloc\`), avec pour contenus ce que renvoie \`f\`. Le \`f\` de \`ft_lstmap\` renvoie un \`void *\`, et ce \`void *\` peut très bien venir d'un \`malloc\` fait par \`f\`${N}: le [libftTester de Tripouille](https://github.com/Tripouille/libftTester) passe une fonction \`addOne\` qui alloue un \`int\` neuf, et \`free\` comme \`del\`. Le sujet demande «${N}NULL if the allocation fails${N}», et le chapitre II, «${N}Memory leaks will not be tolerated.${N}» C'est le raisonnement de la [page sur ft_split](/comprendre/libft/tableaux-de-chaines), section «${N}Une allocation échoue au milieu${N}», avec une pièce de plus${N}: les contenus produits par \`f\`, que ta fonction n'a pas alloués elle-même mais dont elle est maintenant la seule à connaître l'adresse.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Sur papier',
          texte: `Prends une liste de trois nœuds et suppose que la troisième allocation d'un nœud échoue. Liste ce qui existe à ce moment-là${N}: combien de nouveaux nœuds, combien de contenus produits par \`f\`, et y en a-t-il un qui n'est encore rangé dans aucun nœud${N}?`,
        },
        {
          titre: 'Qui connaît quoi',
          texte: `Pour chacun de ces blocs, qui connaît son adresse${N}? L'appelant recevra \`NULL\`${N}: il ne connaîtra aucun d'eux. Lesquels se rendent avec \`del\`, lesquels avec \`free\`${N}? Et la liste d'origine${N}: as-tu le droit de la toucher${N}? (Tripouille vérifie qu'elle n'a pas changé après l'appel.)`,
        },
        {
          titre: 'Ton choix',
          texte: `Comment tu organises ta fonction pour tout rendre, c'est ton choix de conception${N}; explique-le à ton correcteur. Le test de \`ft_lstmap\` de Tripouille ne fait échouer aucune allocation${N}: c'est à toi de te convaincre que ce chemin ne fuit pas. La [page sur l'allocation](/comprendre/libft/allocation-et-propriete), section «${N}malloc peut renvoyer NULL${N}», présente le mode \`--strict\` de Francinette, qui fait échouer les \`malloc\`.`,
        },
      ],
    },

    { type: 'titre', id: 'lstsize', texte: 'unsigned int pour ft_lstsize' },
    {
      type: 'texte',
      texte: `Le sujet donne \`unsigned int ft_lstsize(t_list *lst);\`, avec pour Return Value «${N}The length of the list${N}». Un nombre de nœuds n'est jamais négatif, et le type le dit. Mais un \`unsigned int\` se mélange mal avec un \`int\`. Dans tes tests, tu écriras peut-être \`if (i < ft_lstsize(l))\` avec un \`int i\`. Le programme compare un \`int\` qui vaut -1 à un \`unsigned int\` qui vaut 0, et affiche \`0 - 1\` calculé en \`unsigned int\`. On le compile une fois avec les flags du sujet, puis sans aucun flag.`,
    },
    {
      type: 'prediction',
      id: 'signe',
      terminal: 'bash',
      commande: SIGNE,
      placeholder: `La première compilation passe-t-elle${N}? Et -1 < 0${N}?`,
      sortie: `t.c: In function 'main':
t.c:11:15: error: comparison of integer expressions of different signedness: 'int' and 'unsigned int' [-Werror=sign-compare]
   11 |         if (i < n)
      |               ^
cc1: all warnings being treated as errors
---
4294967295
-1 >= 0`,
      surligner: ['[-Werror=sign-compare]', '4294967295', '-1 >= 0'],
      explication: `Avec \`-Wall -Wextra -Werror\`, refusé${N}: en C, l'avertissement \`-Wsign-compare\` vient de \`-Wextra\`. Sans flags, le programme compile, et il affirme que -1 n'est pas plus petit que 0. Pour comparer, C convertit \`i\` en \`unsigned int\`${N}: -1 devient 4294967295, la même valeur que \`0 - 1\` sur la première ligne. Les flags du sujet t'évitent ce piège${N}; dans tes tests, compte avec un \`unsigned int\`. clang refuse aussi, avec \`comparison of integers of different signs\`.`,
      verif: { commande: SIGNE, attendu: "(?=[\\s\\S]*error: comparison of integer expressions of different signedness: 'int' and 'unsigned int' \\[-Werror=sign-compare\\])(?=[\\s\\S]*^---\\n4294967295\\n-1 >= 0$)" },
    },
  ],
  essaie: [
    { type: 'titre', id: 'tableau', texte: 'Un tableau de fonctions' },
    {
      type: 'texte',
      texte: `Un pointeur de fonction se range comme une autre valeur, y compris dans un tableau. \`int (*f[2])(int)\` se lit${N}: \`f\` est un tableau de 2 pointeurs vers des fonctions qui prennent un \`int\` et renvoient un \`int\`. Le programme y range \`toupper\` et \`tolower\`, les appelle par le tableau, puis compare les pointeurs.`,
    },
    {
      type: 'prediction',
      id: 'tableau-de-fonctions',
      terminal: 'bash',
      commande: TABLEAU,
      placeholder: 'Deux lettres, puis deux comparaisons',
      sortie: 'A b\n1 0',
      surligner: ['A b'],
      explication: `\`f[0]('a')\` appelle \`toupper\`, \`f[1]('B')\` appelle \`tolower\`. \`f[0] == toupper\` vaut 1${N}: c'est la même adresse. Deux fonctions différentes ont deux adresses différentes. Ici, \`toupper\` a le bon type${N}: \`int (*)(int)\`.`,
      verif: { commande: TABLEAU, attendu: '(?<![\\s\\S])A b\\n1 0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'atexit', texte: 'Appelée plus tard' },
    {
      type: 'texte',
      texte: `Une fonction qu'on passe n'est pas forcément appelée tout de suite. \`atexit\`, dont le man donne le prototype \`int atexit(void (*function)(void));\`, enregistre une fonction à appeler à la fin du programme. Le programme enregistre \`un\`, puis \`deux\`, puis affiche \`fin de main\`.`,
    },
    {
      type: 'prediction',
      id: 'atexit-ordre',
      terminal: 'bash',
      commande: ATEXIT,
      placeholder: 'Dans quel ordre',
      sortie: 'fin de main\ndeux\nun',
      surligner: ['deux\nun'],
      explication: `\`un\` et \`deux\` sont appelées après le \`return\` de \`main\`, et à l'envers${N}: «${N}Functions so registered are called in the reverse order of their registration; no arguments are passed.${N}» \`atexit\` a gardé deux adresses de fonctions et s'en est servi plus tard${N}; elle ne savait pas ce qu'elles feraient.`,
      verif: { commande: ATEXIT, attendu: '(?<![\\s\\S])fin de main\\ndeux\\nun\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'litteral', texte: 'Le même del, un autre contenu' },
    {
      type: 'texte',
      texte: `Un \`del\` qui convient à une liste ne convient pas forcément à une autre. Le programme range \`free\` dans une variable \`del\`, du type que demande le sujet, et l'appelle sur un \`content\` qui désigne une chaîne littérale, \`"un"\`, que personne n'a allouée. On le lance sous valgrind.`,
    },
    {
      type: 'prediction',
      id: 'del-litteral',
      terminal: 'bash',
      commande: LITTERAL,
      placeholder: `Que dit valgrind${N}?`,
      sortie: `==14== Invalid free() / delete / delete[] / realloc()
==14==  Address 0x10a004 is in a r-- mapped file /tmp/tmp.UcGx41WXU6/a.out segment`,
      surligner: ['Invalid free()', 'r-- mapped file'],
      explication: `\`Invalid free()\`${N}: l'adresse ne vient pas de \`malloc\`, elle est dans le fichier du programme lui-même, en lecture seule (\`r--\`), là où sont rangées les chaînes littérales. Le man de \`free\` en fait un comportement indéfini${N}: ce que tu vois n'est pas garanti${N}; sans valgrind, la glibc arrête ici le programme avec \`free(): invalid pointer\`. \`free\` était un bon \`del\` pour la liste de \`strdup\`, c'est un mauvais pour celle-ci. Ta \`ft_lstclear\` ne peut pas faire la différence${N}: elle appelle le \`del\` qu'on lui donne. C'est à l'appelant de choisir un \`del\` qui ne libère rien quand le contenu n'a pas été alloué.`,
      verif: { commande: LITTERAL, attendu: '(?=[\\s\\S]*^==\\d+== Invalid free\\(\\) / delete / delete\\[\\] / realloc\\(\\)$)(?=[\\s\\S]*^==\\d+== +Address 0x[0-9a-f]+ is in a r-- mapped file .* segment$)' },
    },

    { type: 'titre', id: 'tes-tests', texte: 'Tes tests' },
    {
      type: 'texte',
      texte: `Avant chaque test, dessine la liste${N}: les boîtes, les flèches, et la tête. Pars d'une liste vide (\`t_list *l = NULL;\`)${N}: ajoute en fin, puis en tête, et vérifie après chaque appel la taille, le dernier nœud et les contenus, dans l'ordre. Pour \`ft_lstclear\`, mets des contenus alloués, passe \`free\`, puis vérifie que \`l\` vaut \`NULL\`${N}; pour \`ft_lstdelone\`, un seul nœud. Lance tout avec \`-g\` sous \`valgrind --leak-check=full\`${N}: aucun bloc perdu. Pour \`ft_lstmap\`, vérifie que la liste d'origine n'a pas bougé, et libère les deux listes. Puis le [libftTester de Tripouille](https://github.com/Tripouille/libftTester), **après** tes propres tests${N}: son test de \`ft_lstclear\` construit 11 nœuds aux contenus \`malloc(1)\` et vérifie \`l == 0\`, celui de \`ft_lstmap\` passe un \`f\` qui alloue et \`free\` comme \`del\`. Le [manuel de Memcheck](https://valgrind.org/docs/manual/mc-manual.html) décrit chaque message de valgrind.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** \`man 3 qsort\`${N}: SYNOPSIS (le type de \`compar\`) et les deux premiers paragraphes de DESCRIPTION. \`man 3 atexit\`${N}: le premier paragraphe de DESCRIPTION. \`man 3 strsep\`${N}: DESCRIPTION, la phrase sur \`*stringp\`.`,
    },
  ],
  verifie: [
    {
      question: `Que déclare \`char (*f)(unsigned int, char)\`${N}?`,
      options: [`Une fonction f qui renvoie un char *`, `Un tableau f de deux char`, `Un pointeur f vers une fonction qui prend un unsigned int et un char, et renvoie un char`],
      bonne: 2,
      explication: `Les parenthèses autour de \`*f\` en font un pointeur${N}; la liste qui suit donne les paramètres, le type devant, le retour. Sans les parenthèses, ce serait une fonction qui renvoie un \`char *\`.`,
      revoir: 'lire-le-type',
    },
    {
      question: `Pourquoi \`ft_lstadd_front\` reçoit-il un \`t_list **\` et pas un \`t_list *\`${N}?`,
      options: [`Parce que la liste contient des pointeurs`, `Pour pouvoir changer la variable de tête de l'appelant`, `Pour pouvoir libérer le nouveau nœud`],
      bonne: 1,
      explication: `Une fonction reçoit une copie de ses arguments${N}: avec un \`t_list *\`, elle ne changerait que sa copie de la tête. Avec l'adresse de la variable, elle peut écrire dedans, comme \`strsep\` avec \`char **\`.`,
      revoir: 'double-pointeur',
    },
    {
      question: `\`ft_lstdelone\` libère-t-elle le nœud suivant${N}?`,
      options: ['Non, seulement le nœud donné et son contenu (avec del)', 'Oui, et tous les suivants', 'Seulement si next vaut NULL'],
      bonne: 0,
      explication: `«${N}Free the node itself but does NOT free the next node.${N}» Supprimer les successeurs, c'est \`ft_lstclear\`.`,
      revoir: 'sujet',
    },
    {
      question: `Une liste de deux nœuds alloués, aux contenus faits par \`strdup\`, n'est jamais libérée. Que classe valgrind en «${N}definitely lost${N}»${N}?`,
      options: ['Les deux nœuds', 'Les deux nœuds et les deux chaînes', 'Le premier nœud seulement'],
      bonne: 2,
      explication: `Seul le premier nœud n'est désigné par personne. Le second et les deux chaînes ne sont atteints que par lui${N}: «${N}indirectly lost${N}».`,
      revoir: 'del',
    },
    {
      question: `Une liste a pour contenus des chaînes littérales (\`"un"\`, \`"deux"\`). Quel \`del\` l'appelant doit-il passer à \`ft_lstclear\`${N}?`,
      options: ['free', 'Une fonction qui ne libère pas le contenu', 'ft_lstdelone'],
      bonne: 1,
      explication: `Ces chaînes n'ont pas été allouées${N}: \`free\` dessus est un comportement indéfini (valgrind${N}: \`Invalid free()\`). Seul l'appelant sait d'où vient le contenu. \`ft_lstdelone\` n'a pas le type \`void (*)(void *)\`.`,
      revoir: 'del',
    },
    {
      question: `Quelle fonction de la partie 2 modifie la chaîne qu'on lui passe${N}?`,
      options: ['ft_strmapi', 'ft_striteri', 'Les deux'],
      bonne: 1,
      explication: `\`ft_striteri\` passe l'adresse de chaque caractère à \`f\`${N}; \`ft_strmapi\` passe une copie et range les résultats dans une nouvelle chaîne allouée.`,
      revoir: 'strmapi-striteri',
    },
    {
      question: `Avec \`-Wall -Wextra -Werror\`, que donne \`if (i < ft_lstsize(l))\` avec \`int i\`${N}?`,
      options: ['Une erreur de compilation (sign-compare)', 'Rien, ça compile', 'Une erreur à l\'exécution'],
      bonne: 0,
      explication: `\`ft_lstsize\` renvoie un \`unsigned int\`${N}: comparer un \`int\` et un \`unsigned int\` déclenche \`-Wsign-compare\`, qui fait partie de \`-Wextra\` en C, et \`-Werror\` en fait une erreur.`,
      revoir: 'lstsize',
    },
  ],
  defi: `Une fois ta libft écrite, ton correcteur te demande une fonction de plus${N}: \`t_list *ft_lstfind(t_list *lst, int (*cmp)(void *, void *), void *ref);\`, qui renvoie le premier nœud dont le contenu est «${N}égal${N}» à \`ref\` selon \`cmp\`, ou \`NULL\`. Avant d'écrire, réponds sur papier${N}: comme pour \`qsort\`, que doit renvoyer \`cmp\` quand les deux sont égaux${N}? Que renvoies-tu pour une liste vide${N}? Faut-il un \`t_list **\`${N}? L'appelant doit-il libérer le nœud renvoyé${N}? Fais-le sans IA, dans un fichier à part, teste-le sur une liste de chaînes avec une fonction qui appelle \`strcmp\`, sous valgrind, puis supprime ce fichier${N}: le sujet interdit de rendre des fichiers qui ne servent pas.`,
  precedent: { slug: 'file-descriptors-et-write', titre: 'File descriptors et write' },
  suivant: null,
}
