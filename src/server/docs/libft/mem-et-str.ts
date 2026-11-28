// Page « La famille mem* et la famille str* » : matiere dans docs/ressources/libft-carte.md, section 4, concept 5.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35, libbsd 0.11.5) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Les resultats arm64 et clang cites dans les explications viennent du conteneur arm64 natif (meme Dockerfile) et de clang 14 dans l'image amd64, pas du verificateur.
// Les citations de man viennent de manpages-dev 5.10 (Ubuntu 22.04) et du strnstr.3bsd de libbsd-dev 0.11.5.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const OCTETS = `printf 'ab\\0cd' | od -c`

const LECTEURS = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <string.h>

int	main(void)
{
	char	s[] = "ab\\0cd";

	printf("%zu %zu %td %d\\n", strlen(s), sizeof(s),
		(char *)memchr(s, 'd', sizeof(s)) - s, strchr(s, 'd') == NULL);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const COMPARER = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <string.h>

int	main(void)
{
	printf("%d %d\\n", memcmp("a\\0b", "a\\0c", 3) < 0, strncmp("a\\0b", "a\\0c", 3) == 0);
	printf("%d %d\\n", strncmp("abc", "abd", 0), strncmp("abc", "ab", (size_t)-1) > 0);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const SIGNE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <string.h>

int	main(void)
{
	char	a[] = "\\200";

	printf("%d %d %d\\n", a[0], strncmp(a, "a", 1) > 0, memcmp(a, "a", 1) > 0);
	printf("%d %d\\n", strncmp("a", "b", 1), strncmp("a", "c", 1));
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const CONVERSION = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <string.h>

int	main(void)
{
	char	s[] = "tripouille";
	char	m[] = {0, 1, 2, 3, 4, 5};
	char	z[4];

	memset(z, 'A' + 256, 3);
	z[3] = '\\0';
	printf("%td %td %s\\n", strchr(s, 't' + 256) - s, (char *)memchr(m, 2 + 256, 3) - m, z);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const CHERCHER = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <string.h>

int	main(void)
{
	char	s[] = "tripouille";

	printf("%td %td %td\\n", strchr(s, 'l') - s, strrchr(s, 'l') - s, strchr(s, '\\0') - s);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const BORDS = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <string.h>

int	main(void)
{
	char	s[] = "tripouille";

	printf("%d %d\\n", strrchr(s, '\\0') == s + strlen(s), memchr(s, 'l', 0) == NULL);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const STRNSTR = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <bsd/string.h>
#include <stdio.h>

int	main(void)
{
	const char	*h = "aaabcabcd";

	printf("%d %td %d\\n", strnstr(h, "cd", 8) == NULL, strnstr(h, "abcd", 9) - h, strnstr(h, "", 0) == h);
	printf("%d\\n", strnstr("ab\\0cd", "cd", 5) == NULL);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c -lbsd && ./a.out`

const ZEROS = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <string.h>
#include <strings.h>

int	main(void)
{
	char	s[] = "abcdef";

	memset(s, 'x', 3);
	printf("%s\\n", s);
	bzero(s + 1, 2);
	printf("%s %zu %c\\n", s, strlen(s), s[3]);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const ARGUMENTS = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <string.h>

int	main(int argc, char **argv)
{
	if (argc != 4)
		return (1);
	printf("%d %d\\n", strncmp(argv[1], argv[2], 1), strncmp(argv[1], argv[3], 1));
	printf("%d %d\\n", memcmp(argv[1], argv[2], 1), memcmp(argv[1], argv[3], 1));
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out a b c && ./a.out "$(printf '\\200')" a b`

export const memEtStr: DocsPage = {
  projet: 'libft',
  slug: 'mem-et-str',
  titre: 'La famille mem* et la famille str*',
  intro: `Après cette page, tu sauras où s'arrête chaque fonction de recherche et de comparaison de la Part 1, au \`\\0\` ou après \`n\` octets, comment elle lit son paramètre \`c\`, pourquoi \`strncmp\` compare des \`unsigned char\`, et ce que garantit vraiment sa valeur de retour.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'memoire-et-pointeurs', titre: 'Mémoire, pointeurs, void * et size_t' },
  mans: ['man 3 memchr', 'man 3 memcmp', 'man 3 strchr', 'man 3 strncmp', 'man 3 bzero'],
  comprendre: [
    { type: 'titre', id: 'deux-lecteurs', texte: `Le \\0, ou une taille` },
    {
      type: 'texte',
      texte: `Un pointeur ne dit pas combien d'octets le suivent. Les deux familles de la Part 1 répondent de deux façons. Les fonctions \`str*\` suivent une convention${N}: la chaîne s'arrête au premier octet nul, \`\\0\`. Le man de \`strlen\` compte la longueur «${N}excluding the terminating null byte ('\\0')${N}». Les fonctions \`mem*\` reçoivent la taille dans un paramètre \`size_t n\`${N}: \`memchr\` «${N}scans the initial n bytes${N}», \`memset\` «${N}fills the first n bytes${N}». Pour elles, un \`\\0\` est un octet comme un autre.`,
    },
    {
      type: 'texte',
      texte: `Un \`\\0\` au milieu des données le montre bien. Devine ce qu'affiche \`od -c\`, qui écrit chaque octet reçu.`,
    },
    {
      type: 'prediction',
      id: 'octets',
      terminal: 'bash',
      commande: OCTETS,
      placeholder: `Combien d'octets${N}? Que devient le \\0${N}?`,
      sortie: '0000000   a   b  \\0   c   d\n0000005',
      surligner: ['\\0', '0000005'],
      explication: `Cinq octets passent dans le pipe, le \`\\0\` compris${N}: \`od\` l'affiche \`\\0\` et la dernière ligne donne le total, 5 en octal. \`c\` et \`d\` existent bien après le \`\\0\`. Une fonction \`str*\` ne les verra jamais${N}; une fonction \`mem*\`, si \`n\` va jusque-là.`,
      verif: { commande: OCTETS, attendu: '(?<![\\s\\S])0000000\\s+a\\s+b\\s+\\\\0\\s+c\\s+d\\n0000005\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Les programmes de cette page s'écrivent dans un dossier vide créé par \`mktemp -d\`${N}: à la fin, \`cd -\` te ramène où tu étais. Celui-ci range les mêmes cinq octets dans un tableau (le compilateur ajoute un \`\\0\` final), puis affiche \`strlen\`, \`sizeof\`, la position de \`d\` trouvée par \`memchr\` sur tout le tableau, et 1 si \`strchr\` ne trouve pas \`d\`.`,
    },
    {
      type: 'prediction',
      id: 'deux-lecteurs-c',
      terminal: 'bash',
      commande: LECTEURS,
      placeholder: 'strlen, sizeof, position de d, strchr échoue',
      sortie: '2 6 4 1',
      surligner: ['2 6 4 1'],
      explication: `\`strlen\` s'arrête au premier \`\\0\`${N}: 2. Le tableau fait 6 octets, les cinq écrits et le \`\\0\` final. \`memchr\`, à qui on donne \`sizeof(s)\`, passe le \`\\0\` et trouve \`d\` à l'index 4. \`strchr\` cherche dans la chaîne \`"ab"\` et renvoie NULL. Même tableau, deux lectures${N}: c'est la taille que tu passes qui décide de ce qu'une \`mem*\` voit.`,
      verif: { commande: LECTEURS, attendu: '(?<![\\s\\S])2 6 4 1\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Deux autres pages traitent des copies. \`memcpy\` et \`memmove\` copient \`n\` octets${N}: ce qui se passe quand la source et la destination se chevauchent est dans [memcpy, memmove et le chevauchement](/comprendre/libft/memcpy-et-memmove). \`strlcpy\` et \`strlcat\` mêlent les deux familles, une chaîne terminée par \`\\0\` et une taille de tampon${N}: voir [Copie bornée${N}: strlcpy et strlcat](/comprendre/libft/strlcpy-et-strlcat).`,
    },

    { type: 'titre', id: 'comparer', texte: 'Comparer, avec ou sans le \\0' },
    {
      type: 'texte',
      texte: `\`memcmp\` «${N}compares the first n bytes${N}» de deux zones. \`strncmp\`, d'après son man, «${N}compares only the first (at most) n bytes of s1 and s2${N}»${N}: au plus \`n\`, parce qu'elle compare des **chaînes** et que la comparaison finit avec elles. Le programme compare \`"a\\0b"\` et \`"a\\0c"\` sur 3 octets avec les deux fonctions, puis appelle \`strncmp\` avec \`n\` = 0 et avec le plus grand \`size_t\`. Devine les quatre nombres.`,
    },
    {
      type: 'prediction',
      id: 'comparer-zero',
      terminal: 'bash',
      commande: COMPARER,
      placeholder: 'memcmp < 0, strncmp == 0, puis strncmp(n = 0), strncmp(n énorme) > 0',
      sortie: '1 1\n0 1',
      surligner: ['1 1', '0 1'],
      explication: `\`memcmp\` passe le \`\\0\` et voit \`b\` contre \`c\`${N}: négatif. \`strncmp\` s'arrête au \`\\0\` commun, les deux chaînes valent \`"a"\`${N}: 0. Avec \`n\` = 0, il n'y a rien à comparer${N}: 0 (le man de \`memcmp\` le dit aussi${N}: «${N}If n is zero, the return value is zero.${N}»). Avec \`(size_t)-1\`, \`strncmp\` ne lit pas 2^64 - 1 octets${N}: elle compare \`c\` au \`\\0\` qui termine \`"ab"\`, trouve une différence et s'arrête. Résultat positif.`,
      verif: { commande: COMPARER, attendu: '(?<![\\s\\S])1 1\\n0 1\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'unsigned-char', texte: 'Des octets comparés sans signe' },
    {
      type: 'texte',
      texte: `Comparer deux octets, c'est dire lequel est le plus grand. Encore faut-il savoir s'ils ont un signe. Le man de \`strncmp\`${N}: «${N}The comparison is done using unsigned characters.${N}» Celui de \`memcmp\` compare les octets «${N}each interpreted as unsigned char${N}». La [page précédente](/comprendre/libft/octets-et-classification) a montré que sur x86_64 un \`char\` est signé. L'octet 0x80 (\`\\200\` en octal) est 128 en \`unsigned char\`. Le programme le compare à \`a\` (97), puis affiche deux résultats bruts de \`strncmp\`.`,
    },
    {
      type: 'prediction',
      id: 'signe',
      terminal: 'bash',
      commande: SIGNE,
      placeholder: `L'octet vu comme un char, deux comparaisons positives ou non, puis deux valeurs de strncmp`,
      sortie: '-128 1 1\n-1 -2',
      surligner: ['-128 1 1', '-1 -2'],
      explication: `Vu comme un \`char\` sur x86_64, l'octet vaut -128. Les deux fonctions le comparent pourtant comme 128, plus grand que 97${N}: résultat positif, sur toutes les architectures. Un code qui comparerait les \`char\` tels quels trouverait -128 < 97, le signe inverse, sur x86_64${N}; et le bon signe, par hasard, sur Linux arm64 où \`char\` est non signé. La deuxième ligne montre des valeurs, et elles ne sont pas garanties. Le RETURN VALUE du man promet seulement un entier «${N}less than, equal to, or greater than zero${N}». Compilé avec clang, le même programme affiche \`-1 -1\` en deuxième ligne${N}; compilé par gcc sur Linux arm64, \`-64 -128\`, calculés par le compilateur lui-même parce que les chaînes sont des constantes. Seul le **signe** compte.`,
      verif: { commande: SIGNE, attendu: '(?<![\\s\\S])-128 1 1\\n-1 -2\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Un correcteur qui exige que \`ft_strncmp("a", "b", 1)\` renvoie -1 exige plus que le man. Les NOTES de \`man 3 strncmp\` le disent${N}: POSIX ne fixe que le signe${N}; la glibc renvoie la différence entre les deux derniers octets comparés, ce qui reste un détail de la glibc. Pour la même raison, un test qui compare \`ft_strncmp(a, b, n) == strncmp(a, b, n)\` peut faire échouer une fonction correcte${N}: compare les signes. Dans ta \`ft_strncmp\` et ta \`ft_memcmp\`, ce que tu renvoies au-delà du signe est ton choix de conception, à savoir défendre en soutenance.`,
    },

    { type: 'titre', id: 'int-c', texte: 'Le paramètre c est un int' },
    {
      type: 'texte',
      texte: `\`memset\`, \`memchr\`, \`strchr\` et \`strrchr\` reçoivent l'octet à écrire ou à chercher dans un \`int c\`. Chacune le ramène à un octet. Le man de \`memchr\`${N}: «${N}Both c and the bytes of the memory area pointed to by s are interpreted as unsigned char.${N}» Pour \`memset\` et \`strchr\`, le man parle d'octet sans préciser la conversion${N}; le standard la donne ([N1570](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf), 7.24.6.1 et 7.24.5.2)${N}: \`memset\` copie «${N}the value of c (converted to an unsigned char)${N}», \`strchr\` cherche «${N}c (converted to a char)${N}». Un \`int\` qui dépasse 255 perd ses octets de poids fort. Devine les trois résultats${N}: \`'t' + 256\` vaut 372, \`2 + 256\` vaut 258, \`'A' + 256\` vaut 321.`,
    },
    {
      type: 'prediction',
      id: 'conversion',
      terminal: 'bash',
      commande: CONVERSION,
      placeholder: 'Index trouvé par strchr, index trouvé par memchr, contenu de z',
      sortie: '0 2 AAA',
      surligner: ['0 2 AAA'],
      explication: `372, 258 et 321 ramenés à un octet donnent \`'t'\`, 2 et \`'A'\`${N}: \`strchr\` trouve le \`t\` à l'index 0, \`memchr\` l'octet 2 à l'index 2, et \`memset\` écrit trois \`A\`. Le [libftTester de Tripouille](https://github.com/Tripouille/libftTester) appelle \`strchr\` et \`strrchr\` avec \`'t' + 256\`${N}: ta version doit trouver le \`t\`.`,
      verif: { commande: CONVERSION, attendu: '(?<![\\s\\S])0 2 AAA\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'terminateur', texte: 'Le \\0 fait partie de la chaîne' },
    {
      type: 'texte',
      texte: `\`strchr\` renvoie la **première** occurrence de \`c\`, \`strrchr\` la **dernière**. Le RETURN VALUE de leur man ajoute un cas que l'on oublie${N}: «${N}The terminating null byte is considered part of the string, so that if c is specified as '\\0', these functions return a pointer to the terminator.${N}»`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Premier, dernier, terminateur',
          texte: `Sur \`"tripouille"\` (10 lettres), le programme affiche l'index du premier \`l\`, du dernier \`l\`, et du \`\\0\` cherché par \`strchr\`.`,
          prediction: {
            id: 'chercher',
            terminal: 'bash',
            commande: CHERCHER,
            placeholder: 'Trois index',
            sortie: '7 8 10',
            surligner: ['7 8 10'],
            explication: `\`t r i p o u i l l e\`${N}: les \`l\` sont aux index 7 et 8. Le \`\\0\` est à l'index 10, c'est-à-dire \`strlen(s)\`${N}: \`strchr(s, '\\0')\` ne renvoie pas NULL.`,
            verif: { commande: CHERCHER, attendu: '(?<![\\s\\S])7 8 10\\s*(?![\\s\\S])' },
          },
        },
        {
          titre: 'Les bords',
          texte: `\`strrchr\` avec \`'\\0'\`, comparé à \`s + strlen(s)\`${N}; puis \`memchr\` avec \`n\` = 0, comparé à NULL. Deux nombres, 1 pour «${N}égal${N}».`,
          prediction: {
            id: 'bords',
            terminal: 'bash',
            commande: BORDS,
            placeholder: '1 ou 0, deux fois',
            sortie: '1 1',
            surligner: ['1 1'],
            explication: `\`strrchr\` trouve elle aussi le terminateur${N}: il n'y en a qu'un, c'est donc le dernier. \`memchr\` avec \`n\` = 0 ne lit aucun octet${N}: rien ne peut correspondre, elle renvoie NULL, même si \`l\` est dans la chaîne.`,
            verif: { commande: BORDS, attendu: '(?<![\\s\\S])1 1\\s*(?![\\s\\S])' },
          },
        },
      ],
    },

    { type: 'titre', id: 'strnstr', texte: 'strnstr, bornée des deux côtés' },
    {
      type: 'texte',
      texte: `\`strnstr\` vient de FreeBSD${N}: elle n'est pas dans la glibc. Sous Linux, l'original est dans la libbsd, avec \`#include <bsd/string.h>\` et \`-lbsd\` après le \`.c\` sur la ligne de compilation (pourquoi après${N}: voir [Makefile, ar et bibliothèque statique](/comprendre/libft/makefile-et-bibliotheque)). Son man «${N}locates the first occurrence of the null-terminated string little in the string big, where not more than len characters are searched. Characters that appear after a '\\0' character are not searched.${N}» Deux limites, donc${N}: \`len\`, et le \`\\0\` de \`big\`. Et «${N}If little is an empty string, big is returned${N}». Dans \`"aaabcabcd"\`, \`cd\` commence à l'index 7. Devine les quatre résultats.`,
    },
    {
      type: 'prediction',
      id: 'strnstr-len',
      terminal: 'bash',
      commande: STRNSTR,
      placeholder: `"cd" en 8 absent${N}? index de "abcd" en 9, "" en 0 renvoie h${N}? puis "cd" après un \\0 absent${N}?`,
      sortie: '1 5 1\n1',
      surligner: ['1 5 1', '1'],
      explication: `\`cd\` occupe les index 7 et 8${N}: il faut 9 octets pour qu'il tienne **en entier**, 8 ne suffisent pas, NULL. Avec 9, \`abcd\` est trouvé à l'index 5 (le premier \`abc\`, à l'index 2, n'est pas suivi de \`d\`). Une aiguille vide renvoie \`big\`, même avec \`len\` = 0. Dernière ligne${N}: dans \`"ab\\0cd"\`, \`len\` vaut 5 mais la recherche s'arrête au \`\\0\`${N}: NULL. Sous macOS, \`strnstr\` est dans la libc d'Apple${N}: ni \`<bsd/string.h>\` ni \`-lbsd\`.`,
      verif: { commande: STRNSTR, attendu: '(?<![\\s\\S])1 5 1\\n1\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'bzero', texte: 'memset et bzero' },
    {
      type: 'texte',
      texte: `\`memset\` remplit \`n\` octets avec \`c\` et renvoie \`s\`. \`bzero\`, déclarée dans \`<strings.h>\` (avec un s), «${N}erases the data in the n bytes of the memory starting at the location pointed to by s, by writing zeros${N}» et ne renvoie rien. Son man la dit «${N}deprecated (marked as LEGACY in POSIX.1-2001)${N}», retirée de POSIX.1-2008, et conseille \`memset\` dans les nouveaux programmes. Le sujet la demande quand même, et son encadré la range parmi les fonctions absentes de la glibc${N}: la [Vue d'ensemble](/comprendre/libft/vue-ensemble) montre qu'elle y est, sans \`-lbsd\`. Le programme remplit puis efface une partie de \`"abcdef"\`.`,
    },
    {
      type: 'prediction',
      id: 'zeros',
      terminal: 'bash',
      commande: ZEROS,
      placeholder: `La chaîne après memset, puis la chaîne, sa longueur et s[3] après bzero`,
      sortie: 'xxxdef\nx 1 d',
      surligner: ['xxxdef', 'x 1 d'],
      explication: `\`memset\` écrit trois \`x\`${N}: \`xxxdef\`. \`bzero\` met deux \`\\0\` aux index 1 et 2. Pour \`printf\` et \`strlen\`, la chaîne est désormais \`"x"\`, de longueur 1. Le \`d\` n'a pas bougé pour autant${N}: \`s[3]\` vaut toujours \`d\`, et une fonction \`mem*\` sur 7 octets verrait encore \`def\`. Écrire un \`\\0\` raccourcit la chaîne, sans effacer ce qui suit.`,
      verif: { commande: ZEROS, attendu: '(?<![\\s\\S])xxxdef\\nx 1 d\\s*(?![\\s\\S])' },
    },
  ],
  essaie: [
    { type: 'titre', id: 'valeurs', texte: 'Des valeurs qui ne sont pas des chaînes constantes' },
    {
      type: 'texte',
      texte: `Dans la section «${N}Des octets comparés sans signe${N}» de l'onglet Comprendre, les chaînes étaient écrites dans le code, et le compilateur peut calculer l'appel lui-même. Ici, elles arrivent par \`argv\`${N}: c'est la glibc qui répond. Le programme est lancé deux fois, avec \`a b c\`, puis avec l'octet 0x80, \`a\` et \`b\`. Devine les huit nombres.`,
    },
    {
      type: 'prediction',
      id: 'arguments',
      terminal: 'bash',
      commande: ARGUMENTS,
      placeholder: 'Deux lignes par lancement, strncmp puis memcmp',
      sortie: '-1 -2\n-1 -2\n31 30\n31 30',
      surligner: ['31 30'],
      explication: `Sur x86_64, la glibc renvoie la différence des octets${N}: \`'a' - 'b'\` = -1, \`'a' - 'c'\` = -2, puis 128 - 97 = 31 et 128 - 98 = 30. 31 et 30, positifs, prouvent la lecture en \`unsigned char\`${N}: en \`char\` signé, -128 - 97 donnerait -225. Avec des arguments, sur un Linux arm64, les nombres sont les mêmes, alors que des constantes y donnaient \`-64 -128\`. Ces valeurs sont un détail de la glibc, pas un contrat. Sous macOS, la libc d'Apple peut répondre autre chose${N}: lance-le au cluster.`,
      verif: { commande: ARGUMENTS, attendu: '(?<![\\s\\S])-1 -2\\n-1 -2\\n31 30\\n31 30\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'tes-tests', texte: 'Tes tests' },
    {
      type: 'texte',
      texte: `Pour chaque fonction des deux familles, écris des cas qui séparent une \`str*\` d'une \`mem*\`, et compare ta version à l'original. Un \`\\0\` au milieu des données, avec un \`n\` qui va au-delà. Un octet de 128 à 255 dans une comparaison, pour le signe. Un \`c\` plus grand que 255 pour \`memset\`, \`memchr\`, \`strchr\` et \`strrchr\`. \`'\\0'\` cherché par \`strchr\` et \`strrchr\`. \`n\` = 0, \`len\` = 0, et une aiguille vide pour \`strnstr\`. Pour \`strncmp\` et \`memcmp\`, compare les signes, pas les valeurs. Lance ensuite le libftTester de Tripouille, qui couvre une partie de ces cas.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** Dans \`man 3 strncmp\` (la page de \`strcmp\`), lis la section NOTES${N}: ce que POSIX garantit, puis ce que fait la glibc. Dans \`man 3 strchr\`, lis le RETURN VALUE jusqu'au terminateur. \`strnstr\` a son man sur ton poste si libbsd-dev est installé (\`man 3bsd strnstr\`)${N}; sinon, lis celui de [FreeBSD](https://man.freebsd.org/cgi/man.cgi?query=strnstr). Les textes sont aussi sur man7.org, par exemple [strchr(3)](https://man7.org/linux/man-pages/man3/strchr.3.html) et [memcmp(3)](https://man7.org/linux/man-pages/man3/memcmp.3.html).`,
    },
  ],
  verifie: [
    {
      question: `Que renvoie \`strchr("abc", '\\0')\`${N}?`,
      options: [`L'adresse du début de la chaîne`, 'NULL', `L'adresse du \\0 final, à l'index 3`],
      bonne: 2,
      explication: `Le terminateur fait partie de la chaîne${N}: \`strchr\` le trouve et renvoie son adresse.`,
      revoir: 'terminateur',
    },
    {
      question: `Quel est le signe de \`memcmp("a\\0b", "a\\0c", 3)\`${N}?`,
      options: ['Négatif', `Nul${N}: la comparaison s'arrête au \\0`, 'Positif'],
      bonne: 0,
      explication: `\`memcmp\` compare exactement 3 octets, \`\\0\` compris${N}: elle voit \`b\` contre \`c\`. C'est \`strncmp\` qui renverrait 0.`,
      revoir: 'comparer',
    },
    {
      question: `Que garantit le man pour \`strncmp("a", "b", 1)\`${N}?`,
      options: ['La valeur -1', 'Une valeur négative', `La valeur 'a' - 'b'`],
      bonne: 1,
      explication: `Seul le signe est garanti. Sur x86_64 tu verras -1, mais gcc sur Linux arm64 calcule -64 pour cet appel écrit avec des constantes. Les deux sont corrects.`,
      revoir: 'unsigned-char',
    },
    {
      question: `Avec \`char m[] = {0, 1, 2, 3}\`, que renvoie \`memchr(m, 2 + 256, 3)\`${N}?`,
      options: ['NULL, car 258 ne tient pas dans un octet', `L'adresse de m[2]`, 'Un comportement indéfini'],
      bonne: 1,
      explication: `\`c\` est «${N}interpreted as unsigned char${N}»${N}: 258 devient 2, que \`memchr\` trouve à l'index 2.`,
      revoir: 'int-c',
    },
    {
      question: `Que renvoie \`strnstr("abcdef", "cd", 3)\`${N}?`,
      options: [`Un pointeur sur "c"`, `Un pointeur sur "cdef"`, 'NULL'],
      bonne: 2,
      explication: `\`cd\` occupe les index 2 et 3${N}: il ne tient pas en entier dans les 3 premiers octets.`,
      revoir: 'strnstr',
    },
    {
      question: `Après \`char s[] = "abcdef"; bzero(s + 1, 2);\`, que vaut \`strlen(s)\`${N}?`,
      options: ['1', '4', '6'],
      bonne: 0,
      explication: `\`s[1]\` vaut maintenant \`\\0\`${N}: la chaîne s'arrête là. Les octets \`def\` sont toujours dans le tableau.`,
      revoir: 'bzero',
    },
  ],
  defi: `Une fois ta libft écrite, ton correcteur te demande une fonction de plus${N}: \`ft_memrchr\`, avec le prototype de \`memrchr\` (décrite dans \`man 3 memchr\`). Avant d'écrire, réponds${N}: où commence la recherche, que renvoie-t-elle avec \`n\` = 0, et s'arrête-t-elle à un \`\\0\`${N}? Fais-le sans IA, dans un fichier à part. Compare-la ensuite à l'original, sur un tableau qui contient un \`\\0\` et des octets au-delà de 127${N}; la section SYNOPSIS du man dit quelle macro définir pour que \`memrchr\` soit déclarée. Enfin, supprime ce fichier${N}: le sujet interdit de rendre des fichiers qui ne servent pas.`,
  precedent: { slug: 'octets-et-classification', titre: 'Octets, unsigned char et is*' },
  suivant: { slug: 'memcpy-et-memmove', titre: 'memcpy, memmove et le chevauchement' },
}
