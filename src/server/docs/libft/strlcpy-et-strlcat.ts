// Page « Copie bornée : strlcpy et strlcat » : matiere dans docs/ressources/libft-carte.md, section 4, concept 7.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35, libbsd 0.11.5) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Les citations de man viennent du strlcpy.3bsd de libbsd-dev 0.11.5 (Ubuntu 22.04) : man-pages 5.10 n'a pas de strlcpy(3).
// La forme strnlen(dst, dstsize) + strlen(src) est celle de POSIX.1-2024 (carte, R4).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const SANS_LBSD = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <bsd/string.h>

int	main(void)
{
	char	d[10];

	printf("%zu\\n", strlcpy(d, "coucou", sizeof(d)));
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const STRLCPY = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <bsd/string.h>

int	main(void)
{
	char	d[10];
	size_t	r;

	r = strlcpy(d, "coucou", 10);
	printf("%zu \\"%s\\"\\n", r, d);
	r = strlcpy(d, "coucou", 4);
	printf("%zu \\"%s\\"\\n", r, d);
	r = strlcpy(d, "coucou", 1);
	printf("%zu \\"%s\\"\\n", r, d);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c -lbsd && ./a.out`

const ZERO = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <string.h>
#include <bsd/string.h>

int	main(void)
{
	char	d[10];
	size_t	r;

	memset(d, 'A', sizeof(d));
	r = strlcpy(d, "coucou", 0);
	printf("%zu %c\\n", r, d[0]);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c -lbsd && ./a.out`

const STRLCAT = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <bsd/string.h>

int	main(void)
{
	char	a[30] = "abc";
	char	b[30] = "abc";
	size_t	r;

	r = strlcat(a, "def", sizeof(a));
	printf("%zu \\"%s\\"\\n", r, a);
	r = strlcat(b, "def", 5);
	printf("%zu \\"%s\\"\\n", r, b);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c -lbsd && ./a.out`

const TROP_LONG = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <bsd/string.h>

int	main(void)
{
	char	d[30] = "BBBB";
	size_t	r;

	r = strlcat(d, "AAAAAAAAA", 3);
	printf("%zu \\"%s\\"\\n", r, d);
	r = strlcat(d, "AAAAAAAAA", 0);
	printf("%zu \\"%s\\"\\n", r, d);
	r = strlcat(d, "AAAAAAAAA", 6);
	printf("%zu \\"%s\\"\\n", r, d);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c -lbsd && ./a.out`

const CHEMIN = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <bsd/string.h>

int	main(void)
{
	char	chemin[8];

	printf("%zu\\n", strlcpy(chemin, "src", sizeof(chemin)));
	printf("%zu\\n", strlcat(chemin, "/", sizeof(chemin)));
	printf("%zu\\n", strlcat(chemin, "libft.h", sizeof(chemin)));
	printf("\\"%s\\"\\n", chemin);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c -lbsd && ./a.out`

export const strlcpyEtStrlcat: DocsPage = {
  projet: 'libft',
  slug: 'strlcpy-et-strlcat',
  titre: `Copie bornée${N}: strlcpy et strlcat`,
  intro: `Après cette page, tu sauras ce que \`size\` mesure pour \`strlcpy\` et \`strlcat\`, ce que renvoient les deux fonctions et comment ce retour signale une copie tronquée, y compris dans les cas que les tests oublient${N}: \`size\` = 0, et un \`dst\` déjà plus long que \`size\`.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'mem-et-str', titre: 'La famille mem* et la famille str*' },
  mans: ['man 3bsd strlcpy'],
  comprendre: [
    { type: 'titre', id: 'taille', texte: 'size, la taille du tampon' },
    {
      type: 'texte',
      texte: `Le sujet demande les mêmes prototypes que les originaux${N}; le man les donne${N}: \`size_t strlcpy(char *dst, const char *src, size_t size);\` et \`size_t strlcat(char *dst, const char *src, size_t size);\`. Leur man (celui de la libbsd, que tu ouvres avec \`man 3bsd strlcpy\` si libbsd-dev est installé) les présente comme des remplaçants de \`strncpy\` et \`strncat\`, «${N}safer, more consistent, and less error prone${N}». La différence tient en une phrase${N}: «${N}Unlike those functions, strlcpy() and strlcat() take the full size of the buffer (not just the length) and guarantee to NUL-terminate the result (as long as size is larger than 0 or, in the case of strlcat(), as long as there is at least one byte free in dst). Note that a byte for the NUL should be included in size.${N}»`,
    },
    {
      type: 'texte',
      texte: `\`size\` n'est donc pas un nombre de caractères à copier${N}: c'est la taille totale du tampon \`dst\`, \`\\0\` compris. \`strlcpy\` «${N}copies up to size - 1 characters from the NUL-terminated string src to dst, NUL-terminating the result${N}». \`strlcat\` ajoute \`src\` à la fin de \`dst\`, et «${N}will append at most size - strlen(dst) - 1 bytes${N}»${N}: pour elle, \`size\` compte aussi ce que \`dst\` contient déjà. Pourquoi \`strncpy\` ne suffisait pas (pas de \`\\0\` garanti, des zéros ajoutés jusqu'au bout)${N}: [string_copying(7)](https://man7.org/linux/man-pages/man7/string_copying.7.html) compare toutes les fonctions de copie de chaînes.`,
    },

    { type: 'titre', id: 'libbsd', texte: 'Les essayer sous Linux' },
    {
      type: 'texte',
      texte: `Sur Ubuntu 22.04, la glibc (2.35) n'a ni \`strlcpy\` ni \`strlcat\`${N}: la [Vue d'ensemble](/comprendre/libft/vue-ensemble) le montre avec \`nm -D\`. Pour appeler les originaux, il faut l'en-tête \`<bsd/string.h>\` **et** \`-lbsd\` sur la ligne de compilation, après le \`.c\` (pourquoi après${N}: voir [Makefile, ar et bibliothèque statique](/comprendre/libft/makefile-et-bibliotheque)). Les deux fonctions sont arrivées dans la glibc 2.38${N}: si \`ldd --version\` t'affiche 2.38 ou plus, ta glibc les a. Les commandes de cette page supposent une glibc plus ancienne, avec la libbsd. Le programme a l'en-tête, mais la commande oublie \`-lbsd\`. Devine.`,
    },
    {
      type: 'prediction',
      id: 'sans-lbsd',
      terminal: 'bash',
      commande: SANS_LBSD,
      placeholder: `Compile, se lie, affiche${N}?`,
      sortie: `/usr/bin/ld: /tmp/ccBz577y.o: in function \`main':
t.c:(.text+0x32): undefined reference to \`strlcpy'
collect2: error: ld returned 1 exit status`,
      surligner: ["undefined reference to `strlcpy'"],
      explication: `La compilation passe${N}: \`<bsd/string.h>\` **déclare** \`strlcpy\`, le compilateur connaît son prototype. C'est l'éditeur de liens (\`ld\`) qui échoue${N}: le **code** de \`strlcpy\` est dans la libbsd, pas dans la glibc 2.35, et rien ne lui a demandé de la chercher. Le nom du \`.o\` change à chaque lancement. Avec clang, la dernière ligne est différente${N}; \`cc --version\` te dit lequel tu as. Sans l'en-tête, l'erreur arrive plus tôt${N}: \`implicit declaration of function 'strlcpy'\`. Sous macOS, les deux fonctions sont dans la libc d'Apple${N}: \`<string.h>\` suffit, sans \`-lbsd\`, et \`<bsd/string.h>\` n'y existe pas${N}: les programmes de cette page sont écrits pour le Linux du cluster, lance-les là-bas. Les programmes de cette page s'écrivent dans un dossier vide créé par \`mktemp -d\`${N}: à la fin, \`cd -\` te ramène où tu étais.`,
      verif: { commande: SANS_LBSD, attendu: '(?<![\\s\\S])/usr/bin/ld: \\S+\\.o: in function `main\':\\nt\\.c:\\(\\.text\\+0x[0-9a-f]+\\): undefined reference to `strlcpy\'\\ncollect2: error: ld returned 1 exit status\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'retour', texte: 'Le retour, ce qu\'elle a essayé de créer' },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Sur papier',
          texte: `Dessine un tampon \`char d[10]\`. On y copie \`"coucou"\` (6 caractères) trois fois, avec \`size\` = 10, puis 4, puis 1. Pour chaque appel, écris ce que contient \`d\` ensuite, \`\\0\` compris, en suivant la phrase du man${N}: au plus \`size - 1\` caractères, puis \`\\0\`.`,
        },
        {
          titre: 'Contenu et retour',
          texte: `Le programme fait les trois appels et affiche, à chaque fois, la valeur renvoyée puis \`d\`. Tu as le contenu${N}; reste à deviner le retour.`,
          prediction: {
            id: 'strlcpy',
            terminal: 'bash',
            commande: STRLCPY,
            placeholder: `Trois lignes${N}: retour puis contenu`,
            sortie: '6 "coucou"\n6 "cou"\n6 ""',
            surligner: ['6 "cou"', '6 ""'],
            explication: `Le retour vaut 6 à chaque fois, même quand \`d\` ne garde que \`"cou"\` ou rien. Avec \`size\` = 4, il reste 3 cases pour les caractères et une pour \`\\0\`. Avec \`size\` = 1, la seule case reçoit \`\\0\`${N}: \`d\` est une chaîne vide, mais bien terminée.`,
            verif: { commande: STRLCPY, attendu: '(?<![\\s\\S])6 "coucou"\\n6 "cou"\\n6 ""\\s*(?![\\s\\S])' },
          },
        },
      ],
    },
    {
      type: 'texte',
      texte: `Le man l'annonce dans RETURN VALUES${N}: «${N}The strlcpy() and strlcat() functions return the total length of the string they tried to create. For strlcpy() that means the length of src. For strlcat() that means the initial length of dst plus the length of src. While this may seem somewhat confusing, it was done to make truncation detection simple.${N}» Le retour ne dit pas combien d'octets ont été copiés${N}: il dit la longueur qu'il **aurait fallu**. Si elle tient dans le tampon, \`\\0\` compris, rien n'a été coupé${N}; sinon, la copie est tronquée. Le man l'écrit dans ses EXAMPLES${N}: \`if (strlcpy(pname, dir, sizeof(pname)) >= sizeof(pname))\`, alors le résultat est trop long. Un retour **supérieur ou égal** à \`size\` signale la troncature${N}: avec \`size\` = 6 et \`"coucou"\`, le retour 6 veut dire qu'il manquait la place du \`\\0\`.`,
    },

    { type: 'titre', id: 'taille-zero', texte: 'size = 0' },
    {
      type: 'texte',
      texte: `Le man garantit le \`\\0\` final «${N}as long as size is larger than 0${N}». Et si \`size\` vaut 0${N}? Le programme remplit \`d\` de \`A\`, appelle \`strlcpy(d, "coucou", 0)\`, puis affiche le retour et le premier octet de \`d\`.`,
    },
    {
      type: 'prediction',
      id: 'zero',
      terminal: 'bash',
      commande: ZERO,
      placeholder: 'Le retour, et d[0]',
      sortie: '6 A',
      surligner: ['6 A'],
      explication: `Avec \`size\` = 0, le tampon n'a aucune case${N}: \`strlcpy\` n'écrit **rien**, pas même \`\\0\`, et \`d[0]\` vaut toujours \`A\`. Le retour, lui, reste la longueur de \`src\`${N}: 6. Si ta fonction écrit quoi que ce soit dans \`d\` avec \`size\` = 0, elle diffère de l'original.`,
      verif: { commande: ZERO, attendu: '(?<![\\s\\S])6 A\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'strlcat', texte: 'strlcat, la taille compte ce qui est déjà là' },
    {
      type: 'texte',
      texte: `Deux tampons de 30 octets contiennent \`"abc"\`. On ajoute \`"def"\` au premier avec \`size\` = 30, puis au second avec \`size\` = 5. Rappel du man${N}: au plus \`size - strlen(dst) - 1\` octets ajoutés. Devine les deux lignes.`,
    },
    {
      type: 'prediction',
      id: 'concat',
      terminal: 'bash',
      commande: STRLCAT,
      placeholder: 'Retour puis contenu, deux fois',
      sortie: '6 "abcdef"\n6 "abcd"',
      surligner: ['6 "abcd"'],
      explication: `Avec \`size\` = 5${N}: 5 - 3 - 1 = 1 octet ajouté, \`"abcd"\`, puis \`\\0\`, cinq cases en tout. Le tampon fait 30 octets, mais \`strlcat\` ne le sait pas${N}: elle ne connaît que \`size\`. Le retour vaut 6 dans les deux cas, la longueur initiale de \`dst\` (3) plus celle de \`src\` (3)${N}; 6 ≥ 5, la seconde est tronquée.`,
      verif: { commande: STRLCAT, attendu: '(?<![\\s\\S])6 "abcdef"\\n6 "abcd"\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'dst-trop-long', texte: 'Quand dst est déjà plus long que size' },
    {
      type: 'texte',
      texte: `«${N}The initial length of dst plus the length of src${N}», sauf dans un cas, que le man décrit juste après${N}: «${N}if strlcat() traverses size characters without finding a NUL, the length of the string is considered to be size and the destination string will not be NUL-terminated (since there was no space for the NUL).${N}» \`strlcat\` ne cherche la fin de \`dst\` que dans les \`size\` premiers octets. Si elle ne la trouve pas, elle compte \`size\` comme longueur de \`dst\`, n'écrit rien, et renvoie \`size + strlen(src)\`. [POSIX.1-2024](https://pubs.opengroup.org/onlinepubs/9799919799/functions/strlcpy.html) écrit le retour en une formule qui couvre les deux cas${N}: \`strnlen(dst, dstsize) + strlen(src)\`. Le programme part de \`"BBBB"\` et ajoute 9 \`A\` avec \`size\` = 3, puis 0, puis 6.`,
    },
    {
      type: 'prediction',
      id: 'trop-long',
      terminal: 'bash',
      commande: TROP_LONG,
      placeholder: `Trois lignes${N}: retour puis contenu`,
      sortie: '12 "BBBB"\n9 "BBBB"\n13 "BBBBA"',
      surligner: ['12 "BBBB"', '9 "BBBB"'],
      explication: `\`size\` = 3${N}: pas de \`\\0\` dans les 3 premiers octets, \`dst\` compte pour 3, retour 3 + 9 = 12, rien n'est ajouté. \`size\` = 0${N}: 0 + 9 = 9, toujours rien. \`size\` = 6${N}: la fin de \`dst\` est à l'index 4, donc 4 + 9 = 13, et 6 - 4 - 1 = 1 \`A\` ajouté. Un code qui renverrait \`strlen(dst) + strlen(src)\` donnerait 13 trois fois${N}: c'est le cas que tout le monde rate. Les tests 3 et 4 de \`strlcat\` du [libftTester de Tripouille](https://github.com/Tripouille/libftTester) le vérifient. Avec \`size\` = 4 ou 5, le retour est aussi 13 et rien n'est ajouté, pour deux raisons différentes${N}: à 4, pas de \`\\0\` dans les 4 premiers octets, 4 + 9${N}; à 5, la fin est à l'index 4, 4 + 9, et la seule case libre est celle du \`\\0\` déjà là.`,
      verif: { commande: TROP_LONG, attendu: '(?<![\\s\\S])12 "BBBB"\\n9 "BBBB"\\n13 "BBBBA"\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Le man rappelle que les deux fonctions «${N}only operate on true “C” strings${N}»${N}: \`src\` doit être terminée par \`\\0\` pour \`strlcpy\`, \`src\` **et** \`dst\` pour \`strlcat\`. Le cas «${N}\`dst\` plus long que \`size\`${N}» n'est pas une permission de passer n'importe quoi${N}: c'est une limite pour ne pas lire au-delà de \`size\` octets de \`dst\`, et le man précise qu'en pratique, il ne devrait pas arriver («${N}either size is incorrect or that dst is not a proper “C” string${N}»).`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'detecter', texte: 'Construire un chemin, détecter la coupure' },
    {
      type: 'texte',
      texte: `Comme dans les EXAMPLES du man, on construit un chemin dans un tampon trop petit${N}: \`char chemin[8]\`, \`"src"\`, puis \`"/"\`, puis \`"libft.h"\`. Le programme affiche chaque retour, puis le chemin obtenu. Devine les quatre lignes, et lequel des trois appels a été tronqué.`,
    },
    {
      type: 'prediction',
      id: 'chemin',
      terminal: 'bash',
      commande: CHEMIN,
      placeholder: 'Trois retours, puis le chemin',
      sortie: '3\n4\n11\n"src/lib"',
      surligner: ['11', '"src/lib"'],
      explication: `Les deux premiers retours (3 et 4) sont plus petits que 8${N}: rien de coupé. Le troisième vaut 11, la longueur de \`"src/libft.h"\`${N}; 11 ≥ 8, le chemin est tronqué à 7 caractères plus \`\\0\`. Le retour te dit aussi la taille qu'il aurait fallu${N}: 12 octets. C'est tout l'intérêt de renvoyer ce qu'on a essayé de créer plutôt que ce qu'on a copié.`,
      verif: { commande: CHEMIN, attendu: '(?<![\\s\\S])3\\n4\\n11\\n"src/lib"\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'tes-tests', texte: 'Tes tests' },
    {
      type: 'texte',
      texte: `Compare \`ft_strlcpy\` et \`ft_strlcat\` aux originaux de la libbsd, sur le contenu de \`dst\` **et** sur le retour. Pour \`strlcpy\`${N}: \`size\` = 0 (remplis \`dst\` avant, pour voir qu'il n'est pas touché), 1, plus petit que \`strlen(src)\`, égal, plus grand, et une \`src\` vide. Pour \`strlcat\`${N}: un \`dst\` vide, une \`size\` qui laisse de la place, juste assez, pas assez, et toutes les \`size\` de 0 à \`strlen(dst) + 1\`. Le [libftTester de Tripouille](https://github.com/Tripouille/libftTester) teste les deux fonctions, mais lance-le **après** tes propres tests.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** \`strlcpy\` a son man sur ton poste si libbsd-dev est installé${N}: \`man 3bsd strlcpy\` (il couvre \`strlcat\`). Lis DESCRIPTION, RETURN VALUES, y compris le paragraphe «${N}Note, however${N}», puis EXAMPLES, et sa dernière phrase. Sinon, lis la page d'origine sur [OpenBSD](https://man.openbsd.org/strlcpy.3), où les fonctions sont nées. Les man pages Linux récentes ont aussi une page [strlcpy(3)](https://man7.org/linux/man-pages/man3/strlcpy.3.html), que ton poste n'a peut-être pas. Ce que fournit \`-lbsd\` est décrit sur le site de la [libbsd](https://libbsd.freedesktop.org/wiki/).`,
    },
  ],
  verifie: [
    {
      question: `Après \`char d[10]; r = strlcpy(d, "hello", 3);\`, que valent \`d\` et \`r\`${N}?`,
      options: ['d = "he", r = 2', 'd = "hel", r = 3', 'd = "he", r = 5'],
      bonne: 2,
      explication: `Au plus \`size - 1\` = 2 caractères, puis \`\\0\`${N}: \`"he"\`. Le retour est la longueur de la chaîne que \`strlcpy\` a essayé de créer, \`strlen("hello")\`${N}: 5.`,
      revoir: 'retour',
    },
    {
      question: `Comment savoir, après un appel à \`strlcpy\` ou \`strlcat\`, que le résultat a été tronqué${N}?`,
      options: ['dst ne se termine pas par \\0', 'Le retour est supérieur ou égal à size', 'Le retour vaut 0'],
      bonne: 1,
      explication: `Le retour est la longueur voulue. Pour qu'elle tienne, il faut \`retour + 1\` octets, \`\\0\` compris${N}; dès que \`retour ≥ size\`, il en manquait. Avec \`size\` > 0, \`strlcpy\` termine toujours \`dst\`${N}: le \`\\0\` ne dit rien de la troncature.`,
      revoir: 'retour',
    },
    {
      question: `\`d\` est rempli de \`A\`. Après \`strlcpy(d, "coucou", 0)\`, que vaut \`d[0]\`${N}?`,
      options: [`'A'`, `'\\0'`, `'c'`],
      bonne: 0,
      explication: `Avec \`size\` = 0, \`strlcpy\` n'écrit rien du tout, pas même \`\\0\`. Elle renvoie quand même 6.`,
      revoir: 'taille-zero',
    },
    {
      question: `\`char dst[30] = "abcd";\`. Que renvoie \`strlcat(dst, "xy", 2)\`${N}?`,
      options: ['6', '4', '2'],
      bonne: 1,
      explication: `Pas de \`\\0\` dans les 2 premiers octets de \`dst\`${N}: sa longueur compte pour \`size\`, 2. Retour 2 + \`strlen("xy")\` = 4, et \`dst\` reste \`"abcd"\`. 6, ce serait \`strlen(dst) + strlen(src)\`, qui ne vaut que lorsque la fin de \`dst\` est dans les \`size\` premiers octets.`,
      revoir: 'dst-trop-long',
    },
    {
      question: `Sur Ubuntu 22.04, ton test inclut \`<bsd/string.h>\` mais tu oublies \`-lbsd\`. Que se passe-t-il${N}?`,
      options: ['Le compilateur signale une implicit declaration', 'Tout marche, la glibc fournit strlcpy', `La compilation passe, l'édition de liens échoue${N}: undefined reference to strlcpy`],
      bonne: 2,
      explication: `L'en-tête déclare la fonction, son code est dans la libbsd. La glibc 2.35 ne l'a pas${N}; l'\`implicit declaration\`, c'est quand l'en-tête manque.`,
      revoir: 'libbsd',
    },
  ],
  defi: `Une fois ta libft écrite, ton correcteur te donne \`char buf[12]\` et te demande un petit programme qui y construit \`"<dossier>/<fichier>"\` à partir de deux chaînes passées en arguments, avec ta \`ft_strlcpy\` et ta \`ft_strlcat\`, et qui affiche \`trop long\` quand le résultat a été coupé, sans appeler \`strlen\` ni \`ft_strlen\`. Avant d'écrire, réponds sur papier${N}: avec \`"src"\` et \`"libft.h"\`, puis \`"includes"\` et \`"libft.h"\`, que renvoie chaque appel, et lequel déclenche \`trop long\`${N}? Fais-le sans IA, dans un fichier à part, puis compare tes réponses avec la même chose écrite avec \`strlcpy\` et \`strlcat\` de la libbsd. Enfin, supprime ce fichier${N}: le sujet interdit de rendre des fichiers qui ne servent pas.`,
  precedent: { slug: 'memcpy-et-memmove', titre: 'memcpy, memmove et le chevauchement' },
  suivant: { slug: 'allocation-et-propriete', titre: 'malloc, calloc et à qui appartient la mémoire' },
}
