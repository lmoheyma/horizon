// Page « malloc, calloc et à qui appartient la mémoire » : matiere dans docs/ressources/libft-carte.md, section 4, concept 8.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35, valgrind 3.18.1) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Deux cas font planter l'emulation Rosetta (allocation geante, ulimit -v) : `verif: null`, mesures en arm64 (carte, en-tete).
// Les citations de man viennent de malloc(3) et strdup(3) de manpages-dev 5.10 (Ubuntu 22.04).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const STRDUP = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <string.h>

int	main(void)
{
	char	*s;

	s = strdup("coucou");
	printf("%s\\n", s);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -g t.c && valgrind -q --leak-check=full ./a.out`

const BOITE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdlib.h>
#include <string.h>

struct s_boite
{
	char	*nom;
};

int	main(void)
{
	struct s_boite	*b;
	char			*s;

	b = malloc(sizeof(*b));
	b->nom = strdup("tripouille");
	s = malloc(42);
	(void)s;
	return (0);
}
EOF
cc -Wall -Wextra -Werror -g t.c && valgrind --leak-check=full ./a.out 2>&1 | grep -E 'definitely|indirectly'`

const DOUBLE_FREE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdlib.h>
#include <string.h>

int	main(void)
{
	char	*s;
	char	*t;

	s = strdup("coucou");
	t = s;
	free(s);
	free(t);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out; echo "exit $?"`

const LIMITE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <errno.h>

int	main(void)
{
	void	*p;

	errno = 0;
	p = malloc(500000000);
	printf("%s, %s\\n", p ? "non-NULL" : "NULL", strerror(errno));
	free(p);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out && (ulimit -v 200000 && ./a.out)`

const ZERO = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>

int	main(void)
{
	void	*p;
	void	*q;

	p = calloc(0, 0);
	q = calloc(5, 0);
	printf("p %s, q %s\\n", p ? "non-NULL" : "NULL", q ? "non-NULL" : "NULL");
	printf("p == q vaut %d\\n", p == q);
	free(p);
	free(q);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const PRODUIT = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <stdint.h>

int	main(void)
{
	size_t	nmemb;
	size_t	size;

	nmemb = SIZE_MAX / 2 + 2;
	size = 2;
	printf("%zu\\n", nmemb * size);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const MALLOC_OU_CALLOC = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
#include <errno.h>

int	main(void)
{
	size_t	n;
	void	*p;

	n = SIZE_MAX / 2 + 2;
	p = malloc(n * 2);
	printf("malloc %s\\n", p ? "non-NULL" : "NULL");
	free(p);
	errno = 0;
	p = calloc(n, 2);
	printf("calloc %s, %s\\n", p ? "non-NULL" : "NULL", strerror(errno));
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const GEANT = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>
#include <limits.h>
#include <string.h>
#include <errno.h>

int	main(void)
{
	size_t	n;
	void	*p;

	n = INT_MAX;
	errno = 0;
	p = calloc(n, n);
	printf("%s, %s\\n", p ? "non-NULL" : "NULL", strerror(errno));
	free(p);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const UTILISABLE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>
#include <malloc.h>

int	main(void)
{
	void	*p;

	p = malloc(7);
	printf("%zu\\n", malloc_usable_size(p));
	free(p);
	p = malloc(25);
	printf("%zu\\n", malloc_usable_size(p));
	free(p);
	p = malloc(42000);
	printf("%zu\\n", malloc_usable_size(p));
	free(p);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const ECRASER = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdlib.h>
#include <string.h>

int	main(void)
{
	char	*s;

	s = strdup("abc");
	s = strdup("defgh");
	free(s);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -g t.c && valgrind -q --leak-check=full ./a.out`

const SOUS_VALGRIND = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>

int	main(void)
{
	int		moins_cinq;
	void	*p;

	moins_cinq = -5;
	p = calloc(0, moins_cinq);
	printf("%s\\n", p ? "non-NULL" : "NULL");
	free(p);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out && valgrind -q ./a.out`

export const allocationEtPropriete: DocsPage = {
  projet: 'libft',
  slug: 'allocation-et-propriete',
  titre: 'malloc, calloc et à qui appartient la mémoire',
  intro: `Après cette page, tu sauras qui doit libérer ce que renvoie une fonction qui alloue, lire un rapport de valgrind, ce que le sujet impose à \`calloc\` avec une taille nulle, pourquoi \`calloc\` ne se contente pas de \`malloc(nmemb * size)\`, et ce qui relève des conventions des testers plutôt que du sujet.`,
  duree: '25 min avec les tests',
  prerequis: { slug: 'memoire-et-pointeurs', titre: 'Mémoire, pointeurs, void * et size_t' },
  mans: ['man 3 malloc', 'man 3 strdup'],
  comprendre: [
    { type: 'titre', id: 'proprietaire', texte: 'Qui reçoit le pointeur libère' },
    {
      type: 'texte',
      texte: `Le chapitre II du sujet est court sur ce point${N}: «${N}All heap-allocated memory must be properly freed when necessary. Memory leaks will not be tolerated.${N}» Le **tas** (heap), c'est la mémoire que donne \`malloc\`${N}: elle reste réservée jusqu'au \`free\`, même après la fin de la fonction qui l'a demandée (la [page sur la mémoire](/comprendre/libft/memoire-et-pointeurs) l'oppose aux variables locales). Une fonction qui alloue un bloc et renvoie son adresse **donne** ce bloc à celui qui l'appelle${N}: c'est désormais à l'appelant de le libérer. Le man de \`strdup\` le dit pour l'original${N}: «${N}Memory for the new string is obtained with malloc(3), and can be freed with free(3).${N}» Dans le sujet, la plupart des fonctions qui allouent commencent leur description par «${N}Allocates memory (using malloc(3))${N}»${N}; \`ft_split\` précise même comment libérer ce qu'elle renvoie${N}: «${N}The returned structure will be released using: 1) free() on each string in the array; 2) free() the array itself.${N}»`,
    },
    {
      type: 'texte',
      texte: `Le programme appelle l'original, \`strdup("coucou")\`, affiche le résultat et oublie le \`free\`. On le lance sous [valgrind](https://valgrind.org/docs/manual/quick-start.html), avec \`-q\` pour ne garder que les problèmes et \`--leak-check=full\` pour le détail de chaque fuite. Combien d'octets valgrind déclare-t-il perdus${N}?`,
    },
    {
      type: 'prediction',
      id: 'strdup',
      terminal: 'bash',
      commande: STRDUP,
      placeholder: `Combien d'octets perdus, et alloués où${N}?`,
      sortie: `coucou
==1== 7 bytes in 1 blocks are definitely lost in loss record 1 of 1
==1==    at 0x4848899: malloc (in /usr/libexec/valgrind/vgpreload_memcheck-amd64-linux.so)
==1==    by 0x490654E: strdup (strdup.c:42)
==1==    by 0x109183: main (t.c:8)
==1== `,
      surligner: ['7 bytes in 1 blocks are definitely lost', 'main (t.c:8)'],
      explication: `**7** octets${N}: les 6 lettres de \`"coucou"\` et le \`\\0\`. valgrind remonte la pile de l'allocation${N}: \`malloc\`, appelé par \`strdup\`, appelé par \`main\` à la ligne 8 de \`t.c\`. Les numéros de ligne sont là grâce à \`-g\`${N}; sans lui, tu n'as que des adresses. Le nombre entre \`==\` est le PID du programme, et les adresses changent d'une machine à l'autre. La ligne \`strdup (strdup.c:42)\` suppose les symboles de débogage de la libc${N}: ailleurs, valgrind peut afficher \`strdup (in /usr/lib/…/libc.so.6)\`. La fuite est **dans \`main\`**, pas dans \`strdup\`${N}: \`strdup\` a fait son travail, c'est le propriétaire du bloc qui ne l'a pas rendu. Ce sera pareil pour ta libft${N}: un correcteur qui teste ta \`ft_strdup\` doit faire le \`free\` lui-même. Sous macOS, valgrind n'est en général pas disponible${N}: lance-le au cluster.`,
      verif: { commande: STRDUP, attendu: '(?<![\\s\\S])coucou\\n==\\d+== 7 bytes in 1 blocks are definitely lost in loss record 1 of 1\\n==\\d+== +at 0x[0-9A-Fa-f]+: malloc \\([^)\\n]*\\)\\n==\\d+== +by 0x[0-9A-Fa-f]+: strdup \\(strdup\\.c:\\d+\\)\\n==\\d+== +by 0x[0-9A-Fa-f]+: main \\(t\\.c:8\\)\\n==\\d+== \\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'valgrind', texte: 'definitely lost, indirectly lost' },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Sur papier',
          texte: `Le programme alloue une \`struct\` de 8 octets qui contient un seul champ, un pointeur, puis range dans ce champ le résultat de \`strdup("tripouille")\`. Il alloue aussi 42 octets à part. Il ne libère rien. Dessine les trois blocs du tas et les flèches${N}: qui pointe vers quoi, à la fin de \`main\`${N}?`,
        },
        {
          titre: 'Le rapport',
          texte: `On ne garde du rapport de valgrind que les lignes qui parlent de blocs perdus. Devine le classement des trois blocs, et les deux totaux.`,
          prediction: {
            id: 'boite',
            terminal: 'bash',
            commande: BOITE,
            placeholder: `Quels blocs «${N}definitely${N}», lesquels «${N}indirectly${N}»${N}?`,
            sortie: `==13== 19 (8 direct, 11 indirect) bytes in 1 blocks are definitely lost in loss record 2 of 3
==13== 42 bytes in 1 blocks are definitely lost in loss record 3 of 3
==13==    definitely lost: 50 bytes in 2 blocks
==13==    indirectly lost: 11 bytes in 1 blocks`,
            surligner: ['19 (8 direct, 11 indirect)', 'indirectly lost: 11 bytes in 1 blocks'],
            explication: `La \`struct\` (8 octets) et les 42 octets sont **definitely lost**${N}: plus aucun pointeur ne mène à eux, 8 + 42 = 50 octets en 2 blocs. La chaîne \`"tripouille"\` (11 octets avec le \`\\0\`) est **indirectly lost**${N}: un pointeur vers elle existe encore, mais il est rangé dans un bloc lui-même perdu. valgrind la compte avec son propriétaire${N}: \`19 (8 direct, 11 indirect)\`. C'est ce qu'affiche une liste chaînée ou un \`char **\` dont on a perdu le premier bloc${N}: libère ce qui est «${N}definitely${N}» correctement, et les «${N}indirectly${N}» disparaissent souvent avec. Le [manuel de Memcheck](https://valgrind.org/docs/manual/mc-manual.html) décrit les quatre catégories.`,
            verif: { commande: BOITE, attendu: '(?<![\\s\\S])==\\d+== 19 \\(8 direct, 11 indirect\\) bytes in 1 blocks are definitely lost in loss record 2 of 3\\n==\\d+== 42 bytes in 1 blocks are definitely lost in loss record 3 of 3\\n==\\d+== +definitely lost: 50 bytes in 2 blocks\\n==\\d+== +indirectly lost: 11 bytes in 1 blocks\\s*(?![\\s\\S])' },
          },
        },
      ],
    },

    { type: 'titre', id: 'double-free', texte: 'Deux pointeurs, un seul bloc' },
    {
      type: 'texte',
      texte: `L'inverse d'une fuite, c'est libérer deux fois. Le man de \`free\` est net${N}: le pointeur doit venir de \`malloc\`, \`calloc\` ou \`realloc\`, «${N}Otherwise, or if free(ptr) has already been called before, undefined behavior occurs.${N}» Le programme copie l'adresse renvoyée par \`strdup\` dans un second pointeur, puis libère les deux. Devine.`,
    },
    {
      type: 'prediction',
      id: 'deux-free',
      terminal: 'bash',
      commande: DOUBLE_FREE,
      placeholder: `Un message, un code de sortie${N}?`,
      sortie: 'free(): double free detected in tcache 2\nexit 134',
      surligner: ['double free detected', 'exit 134'],
      explication: `\`s\` et \`t\` sont deux noms pour **un seul** bloc${N}: copier un pointeur ne copie pas la mémoire. Le second \`free\` libère un bloc déjà rendu. C'est un comportement indéfini${N}: ce que tu vois n'est pas garanti. Ici, la glibc remarque l'erreur et arrête le programme (\`abort\`, 134 = 128 + 6, le signal \`SIGABRT\`)${N}; dans ton terminal, bash ajoute une ligne \`Aborted\` (parfois \`Aborted (core dumped)\`) avant \`exit 134\`${N}; une autre libc peut ne rien dire et corrompre le tas. Le sujet cite le «${N}double free${N}» parmi les arrêts inattendus que tes fonctions ne doivent pas provoquer. Quand deux pointeurs désignent le même bloc, un seul est le propriétaire. À l'inverse, «${N}If ptr is NULL, no operation is performed${N}»${N}: \`free(NULL)\` ne fait rien.`,
      verif: { commande: DOUBLE_FREE, attendu: '(?=[\\s\\S]*^free\\(\\): double free detected in tcache 2$)(?=[\\s\\S]*^exit 134$)' },
    },

    { type: 'titre', id: 'echec', texte: 'malloc peut renvoyer NULL' },
    {
      type: 'texte',
      texte: `Le man de \`malloc\`, dans RETURN VALUE${N}: «${N}On error, these functions return NULL.${N}» Et dans ERRORS${N}: \`ENOMEM\`, «${N}Out of memory. Possibly, the application hit the RLIMIT_AS or RLIMIT_DATA limit described in getrlimit(2).${N}» \`ulimit -v\` fixe justement \`RLIMIT_AS\`, la mémoire qu'un processus a le droit d'occuper, en kilo-octets. Le programme demande 500 Mo, d'abord normalement, puis dans un sous-shell limité à environ 200 Mo.`,
    },
    {
      type: 'prediction',
      id: 'limite',
      terminal: 'bash',
      commande: LIMITE,
      placeholder: 'Deux lignes, avec errno',
      sortie: 'non-NULL, Success\nNULL, Cannot allocate memory',
      surligner: ['NULL, Cannot allocate memory'],
      explication: `Sans limite, \`malloc\` réussit. Avec la limite, il renvoie \`NULL\` et met \`errno\` à \`ENOMEM\` («${N}Cannot allocate memory${N}»). Rien ne plante à cet endroit${N}: c'est l'appelant qui plante ensuite, s'il écrit dans \`NULL\` sans avoir regardé. Les parenthèses lancent \`ulimit\` dans un sous-shell${N}: ton propre shell garde sa limite. Pour \`strdup\`, le man le dit aussi${N}: «${N}It returns NULL if insufficient memory was available${N}». Lance-la au cluster.`,
      verif: null,
      noteVerif: `Mesuré dans l'image arm64 du banc seulement${N}: sous l'émulation Rosetta (image amd64), ulimit -v fait planter l'émulateur (rosetta error: mmap_anonymous_rw mmap failed). Le comportement de malloc face à RLIMIT_AS ne dépend pas de l'architecture.`,
    },
    {
      type: 'texte',
      texte: `Le sujet en tire la règle pour ta libft${N}: presque toutes les fonctions qui allouent ont «${N}NULL if the allocation fails${N}» dans leur Return Value (pas \`ft_lstnew\`, dont le Return Value ne le mentionne pas), et \`ft_split\` dit «${N}NULL if any allocation fails${N}». Combine-la avec la règle des fuites${N}: si une fonction a déjà réussi des allocations quand la suivante échoue, ces blocs-là sont toujours à elle, et personne d'autre ne connaît leur adresse. Comment tu t'organises pour les rendre, c'est ton choix de conception. Le mode \`--strict\` de [Francinette](https://github.com/xicodomingues/francinette) (outil archivé) fait échouer chaque \`malloc\` pour vérifier que tu renvoies \`NULL\` **sans** fuite.`,
    },

    { type: 'titre', id: 'calloc-zero', texte: 'calloc avec une taille nulle' },
    {
      type: 'texte',
      texte: `\`calloc\` est dans la partie 1${N}: même prototype et même comportement que l'original, le man le donne, \`void *calloc(size_t nmemb, size_t size);\`. Il «${N}allocates memory for an array of nmemb elements of size bytes each and returns a pointer to the allocated memory. The memory is set to zero.${N}» Pour une taille nulle, le man laisse le choix${N}: «${N}If nmemb or size is 0, then calloc() returns either NULL, or a unique pointer value that can later be successfully passed to free().${N}» Le sujet, lui, ne le laisse pas. Son encadré passe avant le man${N}: «${N}If nmemb or size is 0, then calloc() returns a unique pointer value that can be successfully passed to free().${N}» Le programme appelle l'original avec \`(0, 0)\` puis \`(5, 0)\`, compare les deux pointeurs, et les libère.`,
    },
    {
      type: 'prediction',
      id: 'zero',
      terminal: 'bash',
      commande: ZERO,
      placeholder: `NULL ou non-NULL, et p == q${N}?`,
      sortie: 'p non-NULL, q non-NULL\np == q vaut 0',
      surligner: ['p non-NULL, q non-NULL', 'p == q vaut 0'],
      explication: `La glibc fait ce que le sujet demande${N}: deux pointeurs non \`NULL\`, **différents** (c'est le sens de «${N}unique${N}»), que \`free\` accepte sans erreur. Tu ne dois rien écrire à ces adresses${N}: tu as demandé zéro octet, rien dans ces blocs n'est à toi. Ton \`ft_calloc\` doit avoir ce comportement-là, même sur un système dont la libc renverrait \`NULL\`.`,
      verif: { commande: ZERO, attendu: '(?<![\\s\\S])p non-NULL, q non-NULL\\np == q vaut 0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'debordement', texte: 'Le débordement de nmemb * size' },
    {
      type: 'texte',
      texte: `Le man continue${N}: «${N}If the multiplication of nmemb and size would result in integer overflow, then calloc() returns an error. By contrast, an integer overflow would not be detected in the following call to malloc(), with the result that an incorrectly sized block of memory would be allocated:${N}» \`malloc(nmemb * size);\`. Le produit est un \`size_t\`, et un calcul en \`size_t\` qui dépasse \`SIZE_MAX\` fait le tour sans erreur (la [page sur size_t](/comprendre/libft/memoire-et-pointeurs) le montre avec une soustraction).`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Le produit',
          texte: `\`nmemb\` vaut \`SIZE_MAX / 2 + 2\`, un peu plus de la moitié du maximum, et \`size\` vaut 2. Le vrai produit dépasse \`SIZE_MAX\`. Que vaut-il en \`size_t\`${N}?`,
          prediction: {
            id: 'produit',
            terminal: 'bash',
            commande: PRODUIT,
            placeholder: 'Un nombre',
            sortie: '2',
            surligner: ['2'],
            explication: `Le vrai produit vaut \`SIZE_MAX + 3\`${N}; modulo 2^64, il reste **2**. Aucun avertissement, aucune erreur à l'exécution${N}: le calcul non signé est défini ainsi.`,
            verif: { commande: PRODUIT, attendu: '(?<![\\s\\S])2\\s*(?![\\s\\S])' },
          },
        },
        {
          titre: 'malloc ou calloc',
          texte: `Même \`n\`, mêmes 2 octets par élément. Le programme appelle \`malloc(n * 2)\`, puis \`calloc(n, 2)\`, et affiche si chacun a renvoyé \`NULL\`.`,
          prediction: {
            id: 'malloc-ou-calloc',
            terminal: 'bash',
            commande: MALLOC_OU_CALLOC,
            placeholder: 'Deux lignes',
            sortie: 'malloc non-NULL\ncalloc NULL, Cannot allocate memory',
            surligner: ['malloc non-NULL', 'calloc NULL'],
            explication: `\`malloc\` reçoit 2, la taille après le tour, et réussit${N}: le programme croit avoir un tableau immense et n'a que 2 octets. Écrire dedans, c'est écrire hors du bloc. \`calloc\` reçoit les deux facteurs, voit que leur produit ne tient pas dans un \`size_t\` et renvoie \`NULL\` avec \`ENOMEM\`. C'est l'intérêt de passer les deux facteurs plutôt que leur produit, et c'est ce que ton \`ft_calloc\` doit reproduire. Même chose avec \`calloc(3, (size_t)-5)\`${N}: \`(size_t)-5\` vaut 2^64 - 5, et 3 fois ça déborde aussi.`,
            verif: { commande: MALLOC_OU_CALLOC, attendu: '(?<![\\s\\S])malloc non-NULL\\ncalloc NULL, Cannot allocate memory\\s*(?![\\s\\S])' },
          },
        },
      ],
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Ces programmes passent par une **variable**. Écris \`calloc(SIZE_MAX / 2 + 2, 2)\` en dur, et gcc refuse de compiler sous \`-Werror\`${N}: \`argument 1 value '9223372036854775809' exceeds maximum object size 9223372036854775807 [-Werror=alloc-size-larger-than=]\`. Cet avertissement est propre à gcc${N}: avec clang (\`cc --version\` te dit lequel tu as), le message change ou disparaît. Dans tes tests, mets les tailles extrêmes dans des variables.`,
    },
    {
      type: 'texte',
      texte: `Tout ce qui renvoie \`NULL\` n'est pas un débordement. \`INT_MAX * INT_MAX\` vaut environ 4,6 × 10^18${N}: c'est plus petit que \`SIZE_MAX\` (environ 1,8 × 10^19), le produit tient dans un \`size_t\` de 64 bits. Le programme appelle \`calloc(INT_MAX, INT_MAX)\` avec \`n\` en \`size_t\`.`,
    },
    {
      type: 'prediction',
      id: 'geant',
      terminal: 'bash',
      commande: GEANT,
      placeholder: `NULL ou non-NULL${N}? Pourquoi${N}?`,
      sortie: 'NULL, Cannot allocate memory',
      surligner: ['NULL, Cannot allocate memory'],
      explication: `\`NULL\`, mais pas pour la même raison que tout à l'heure${N}: le produit est juste, c'est la demande, plusieurs millions de téraoctets, qu'aucune machine ne peut satisfaire. \`calloc\` transmet l'échec de l'allocation, avec le même \`ENOMEM\`. Ton \`ft_calloc\` n'a rien de spécial à faire pour ce cas${N}: il lui suffit de ne pas cacher un \`NULL\` reçu de \`malloc\`. Lance-la au cluster.`,
      verif: null,
      noteVerif: `Mesuré dans l'image arm64 du banc seulement${N}: sous l'émulation Rosetta (image amd64), cette allocation géante fait planter l'émulateur (rosetta error: could not find free space for allocation). Sur un vrai x86_64, l'espace d'adressage (47 bits) est bien plus petit que 4,6 × 10^18 octets${N}: l'échec est attendu aussi.`,
    },

    { type: 'titre', id: 'taille', texte: `Combien d'octets${N}?` },
    {
      type: 'texte',
      texte: `Une chaîne de longueur L occupe **L + 1** octets${N}: le \`\\0\` compte. Allouer moins, c'est écrire hors du bloc, et valgrind le signale (\`Invalid write\`). Allouer plus ne casse rien à l'exécution. \`malloc_usable_size\`, une fonction propre à la glibc (\`<malloc.h>\`), dit combien d'octets un bloc peut vraiment contenir. Devine pour \`malloc(7)\`, \`malloc(25)\` et \`malloc(42000)\`.`,
    },
    {
      type: 'prediction',
      id: 'utilisable',
      terminal: 'bash',
      commande: UTILISABLE,
      placeholder: 'Trois nombres',
      sortie: '24\n40\n42008',
      surligner: ['24', '40'],
      explication: `La glibc sert les petits blocs par paliers${N}: 24 octets utilisables pour toute demande de 1 à 24, 40 de 25 à 40, et les gros blocs sont arrondis aussi. Ton programme ne doit compter que sur ce qu'il a demandé${N}: le reste n'est pas à lui. Ces valeurs sont celles de la glibc 2.35 en 64 bits${N}; \`malloc_usable_size\` n'est pas standard, lance ce programme au cluster.`,
      verif: { commande: UTILISABLE, attendu: '(?<![\\s\\S])24\\n40\\n42008\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Conventions des testers, pas règles du sujet.** Le [libftTester de Tripouille](https://github.com/Tripouille/libftTester) compare la taille de tes blocs, mesurée avec \`malloc_usable_size\`, à celle qu'il attend, pour \`ft_strdup\`, \`ft_substr\`, \`ft_strtrim\`, \`ft_split\`, \`ft_calloc\` et \`ft_lstnew\`${N}: \`MOK\` ou \`MKO\`. Un octet de trop passe souvent, à cause des paliers${N}; un gros écart donne \`MKO\`. Son README dit lui-même que ce test «${N}shouldn't be tested by moulinette${N}». De même, \`ft_substr\` avec un \`start\` après la fin de la chaîne${N}: le sujet ne dit rien de ce cas, les testers attendent une chaîne vide allouée, pas \`NULL\`. Choisis, et sache justifier ton choix en soutenance.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'ecraser', texte: 'Écraser son seul pointeur' },
    {
      type: 'texte',
      texte: `La fuite la plus fréquente ne vient pas d'un \`free\` oublié à la fin, mais d'un pointeur réutilisé au milieu. Le programme range \`strdup("abc")\` dans \`s\`, puis \`strdup("defgh")\` dans le même \`s\`, et libère \`s\` une fois. Devine le rapport.`,
    },
    {
      type: 'prediction',
      id: 'reaffecter',
      terminal: 'bash',
      commande: ECRASER,
      placeholder: `Quel bloc fuit, combien d'octets${N}?`,
      sortie: `==1== 4 bytes in 1 blocks are definitely lost in loss record 1 of 1
==1==    at 0x4848899: malloc (in /usr/libexec/valgrind/vgpreload_memcheck-amd64-linux.so)
==1==    by 0x490654E: strdup (strdup.c:42)
==1==    by 0x109183: main (t.c:8)
==1== `,
      surligner: ['4 bytes in 1 blocks are definitely lost', 'main (t.c:8)'],
      explication: `Le \`free\` final rend \`"defgh"\`. Le premier bloc, \`"abc"\` et son \`\\0\` (4 octets, ligne 8), a perdu sa seule adresse quand \`s\` a été réaffecté (la ligne \`strdup\` peut s'afficher \`(in …/libc.so.6)\` sans les symboles de débogage de la libc). C'est exactement ce qui arrive avec \`ft_strjoin(ft_strjoin(a, b), c)\`${N}: le résultat du premier appel n'est rangé nulle part, personne ne peut le libérer. Pour trouver ces fuites, regarde la ligne que valgrind désigne${N}: c'est là que le bloc a été **alloué**, pas là où il a été perdu.`,
      verif: { commande: ECRASER, attendu: '(?<![\\s\\S])==\\d+== 4 bytes in 1 blocks are definitely lost in loss record 1 of 1\\n==\\d+== +at 0x[0-9A-Fa-f]+: malloc \\([^)\\n]*\\)\\n==\\d+== +by 0x[0-9A-Fa-f]+: strdup \\(strdup\\.c:\\d+\\)\\n==\\d+== +by 0x[0-9A-Fa-f]+: main \\(t\\.c:8\\)\\n==\\d+== \\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'sous-valgrind', texte: `L'original change sous valgrind` },
    {
      type: 'texte',
      texte: `Pour savoir ce que doit faire ton \`ft_calloc\`, tu compares à l'original. Mais valgrind **remplace** \`malloc\`, \`calloc\` et \`free\` par les siens pour surveiller le tas. Le programme appelle \`calloc(0, moins_cinq)\`, avec \`moins_cinq\` un \`int\` qui vaut -5, une fois normalement, une fois sous valgrind.`,
    },
    {
      type: 'prediction',
      id: 'calloc-valgrind',
      terminal: 'bash',
      commande: SOUS_VALGRIND,
      placeholder: `Le même résultat deux fois${N}?`,
      sortie: `non-NULL
==1== Argument 'size' of function calloc has a fishy (possibly negative) value: -5
==1==    at 0x484DA83: calloc (in /usr/libexec/valgrind/vgpreload_memcheck-amd64-linux.so)
==1==    by 0x1091AD: main (in /tmp/tmp.mtkWM7sBls/a.out)
==1==
NULL`,
      surligner: ['non-NULL', 'fishy (possibly negative) value: -5', 'NULL'],
      explication: `\`-5\` converti en \`size_t\` vaut 2^64 - 5, mais \`nmemb\` vaut 0${N}: le produit est 0, pas de débordement. La glibc applique la règle de la taille nulle et renvoie un pointeur. Le \`calloc\` de valgrind, lui, trouve la taille suspecte («${N}fishy${N}»), le signale et renvoie \`NULL\`. Le sujet est clair («${N}If nmemb or size is 0${N}»)${N}: ici, c'est la glibc qu'il faut suivre. Compare donc ton \`ft_calloc\` à l'original **sans** valgrind, et garde valgrind pour chercher tes fuites.`,
      verif: { commande: SOUS_VALGRIND, attendu: "(?=[\\s\\S]*^non-NULL\\n(?:[\\s\\S]*\\n)?NULL$)(?=[\\s\\S]*^==\\d+== Argument 'size' of function calloc has a fishy \\(possibly negative\\) value: -5$)" },
    },

    { type: 'titre', id: 'tes-tests', texte: 'Tes tests' },
    {
      type: 'texte',
      texte: `Pour chaque fonction de ta libft qui alloue, écris un petit \`main\` qui l'appelle, affiche le résultat, puis le **libère** comme le ferait un utilisateur${N}: \`free\` pour une chaîne, chaque chaîne puis le tableau pour \`ft_split\`. Compile avec \`-g\` et lance \`valgrind --leak-check=full\`${N}: la dernière ligne doit dire \`ERROR SUMMARY: 0 errors\`. Pour \`ft_calloc\`${N}: \`(0, 0)\`, \`(0, n)\`, \`(n, 0)\`, un débordement (par des variables), et vérifie que le bloc est bien rempli de zéros. Pour \`ft_strdup\`${N}: une chaîne vide, qui demande 1 octet. Puis le [libftTester de Tripouille](https://github.com/Tripouille/libftTester), qui lance valgrind sous Linux, **après** tes propres tests.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** \`man 3 malloc\` couvre \`malloc\`, \`calloc\` et \`free\`${N}: lis DESCRIPTION (le paragraphe de \`calloc\`, avec le débordement et l'exemple \`malloc(nmemb * size)\`), RETURN VALUE et ERRORS. \`man 3 strdup\`${N}: DESCRIPTION et RETURN VALUE. Pour valgrind, le [Quick Start](https://valgrind.org/docs/manual/quick-start.html) suffit pour commencer. En français, [Allouer de la mémoire en C${N}: malloc, sur codequoi](https://www.codequoi.com/malloc-allouer-memoire-en-c/) reprend le tas, \`free\` et les fuites.`,
    },
  ],
  verifie: [
    {
      question: `Combien d'octets \`strdup("coucou")\` alloue-t-elle au minimum${N}?`,
      options: ['6', '7', '8, la taille d\'un pointeur'],
      bonne: 1,
      explication: `6 caractères plus le \`\\0\`. valgrind compte bien 7 octets perdus quand on oublie le \`free\`.`,
      revoir: 'proprietaire',
    },
    {
      question: `Une fonction de ta libft renvoie une chaîne allouée par \`malloc\`. Qui doit la libérer${N}?`,
      options: ['La fonction elle-même, avant de la renvoyer', 'Personne, la mémoire est rendue à la fin de la fonction', `Le code qui l'a appelée, quand il n'en a plus besoin`],
      bonne: 2,
      explication: `Renvoyer l'adresse, c'est donner le bloc. Le libérer avant de le renvoyer rendrait l'adresse inutilisable${N}; la mémoire du tas, elle, reste réservée jusqu'au \`free\`.`,
      revoir: 'proprietaire',
    },
    {
      question: `Un bloc perdu contient le seul pointeur vers une chaîne allouée. Comment valgrind classe-t-il la chaîne${N}?`,
      options: ['indirectly lost', 'definitely lost', 'still reachable'],
      bonne: 0,
      explication: `Un pointeur vers elle existe encore, mais dans un bloc lui-même perdu${N}: elle est **indirectly lost**, comptée avec son propriétaire.`,
      revoir: 'valgrind',
    },
    {
      question: `Après \`t = s; free(s);\`, que fait \`free(t)\`${N}?`,
      options: ['Rien, le bloc est déjà libéré', 'Libère la copie de la chaîne pointée par t', `Un double free${N}: comportement indéfini`],
      bonne: 2,
      explication: `\`t\` et \`s\` désignent le même bloc. Le man${N}: «${N}if free(ptr) has already been called before, undefined behavior occurs${N}». Seul \`free(NULL)\` est garanti sans effet.`,
      revoir: 'double-free',
    },
    {
      question: `D'après le sujet, que doit renvoyer \`calloc(0, 5)\`${N}?`,
      options: ['NULL', `Un pointeur unique, qu'on peut passer à free`, 'NULL ou un pointeur, au choix'],
      bonne: 1,
      explication: `Le man laisse le choix entre \`NULL\` et un pointeur unique${N}; l'encadré du sujet, qui passe avant le man, impose le pointeur unique.`,
      revoir: 'calloc-zero',
    },
    {
      question: `Pourquoi \`calloc(nmemb, size)\` ne se contente-t-il pas d'appeler \`malloc(nmemb * size)\`${N}?`,
      options: ['Le produit peut déborder et donner une petite taille, sans erreur', 'malloc ne sait pas allouer plus de INT_MAX octets', 'malloc ne peut pas renvoyer NULL'],
      bonne: 0,
      explication: `En \`size_t\`, \`(SIZE_MAX / 2 + 2) * 2\` vaut 2${N}: \`malloc\` réussirait avec 2 octets. Le man précise que \`calloc\` détecte ce débordement et renvoie une erreur.`,
      revoir: 'debordement',
    },
  ],
  defi: `Une fois ta libft écrite, ton correcteur te donne un \`main\` qui construit une phrase mot à mot${N}: \`phrase = ft_strdup("")\`, puis, pour chacun de 4 mots, \`phrase = ft_strjoin(phrase, mot)\`, puis il l'affiche. Il te demande de supprimer toutes les fuites **sans modifier \`ft_strjoin\`**, et de le montrer avec valgrind. Avant d'écrire, réponds sur papier${N}: sans aucun \`free\`, combien de blocs valgrind déclare-t-il perdus, et combien s'il n'y a qu'un \`free(phrase)\` à la fin${N}? Fais-le sans IA, dans un fichier à part, puis vérifie tes deux réponses avec valgrind. Enfin, supprime ce fichier${N}: le sujet interdit de rendre des fichiers qui ne servent pas.`,
  precedent: { slug: 'strlcpy-et-strlcat', titre: `Copie bornée${N}: strlcpy et strlcat` },
  suivant: { slug: 'tableaux-de-chaines', titre: 'char ** et ft_split' },
}
