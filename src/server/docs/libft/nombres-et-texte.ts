// Page « Nombres et texte : atoi, itoa, putnbr_fd » : matiere dans docs/ressources/libft-carte.md, section 4, concept 10.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Aucun programme ne convertit un nombre lui-meme : on observe atoi, strtol, printf, snprintf et write de la libc.
// Les citations de man viennent de atoi(3), strtol(3) et printf(3) de man-pages 5.10 (Ubuntu 22.04) ; celles du standard du brouillon N1570.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const ATOI = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>

int	main(void)
{
	printf("%d %d %d\\n", atoi(" \\t\\n\\v\\f\\r42"), atoi("+42"), atoi("-42"));
	printf("%d %d %d %d\\n", atoi("+-42"), atoi("--42"), atoi("- 42"), atoi("4 2"));
	printf("%d %d %d\\n", atoi("42abc"), atoi("abc42"), atoi("  -0012ab"));
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const ARRET = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>

static void	lire(const char *s)
{
	char	*fin;
	long	n;

	n = strtol(s, &fin, 10);
	printf("[%s] -> %ld, arret a l'indice %td [%s]\\n", s, n, fin - s, fin);
}

int	main(void)
{
	lire("  -0012ab");
	lire("4 2");
	lire("- 42");
	lire("+-42");
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const DEBORDEMENT = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <errno.h>
#include <stdio.h>
#include <stdlib.h>

int	main(void)
{
	long	l;

	printf("%d %d\\n", atoi("2147483647"), atoi("-2147483648"));
	printf("%d %d\\n", atoi("2147483648"), atoi("9999999999"));
	printf("%d %d\\n", atoi("9223372036854775807"), atoi("-9223372036854775808"));
	errno = 0;
	l = strtol("99999999999999999999", NULL, 10);
	printf("%ld %d\\n", l, errno == ERANGE);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const OPPOSE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <limits.h>
#include <stdio.h>

int	main(void)
{
	volatile int	n;

	n = INT_MIN;
	printf("%d %d\\n", INT_MIN, INT_MAX);
	printf("%d\\n", -n);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out
cc -Wall -Wextra -Werror -fsanitize=undefined t.c && ./a.out > /dev/null`

const TAILLE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <limits.h>
#include <stdio.h>

int	main(void)
{
	char			buf[4];
	volatile int	n;
	int				r;

	printf("%d %d %d\\n", snprintf(NULL, 0, "%d", 0), snprintf(NULL, 0, "%d", 42), snprintf(NULL, 0, "%d", -42));
	printf("%d %d\\n", snprintf(NULL, 0, "%d", INT_MAX), snprintf(NULL, 0, "%d", INT_MIN));
	n = -2024;
	r = snprintf(buf, sizeof(buf), "%d", n);
	printf("%d [%s]\\n", r, buf);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const OCTETS = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <unistd.h>

int	main(void)
{
	int	n;

	n = 42;
	write(1, &n, sizeof(n));
	dprintf(1, "%d", n);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out | od -An -c -tu1`

const SHELL = `printf '%d\\n' -2147483648 2147483648`

export const nombresEtTexte: DocsPage = {
  projet: 'libft',
  slug: 'nombres-et-texte',
  titre: `Nombres et texte${N}: atoi, itoa, putnbr_fd`,
  intro: `Après cette page, tu sauras prédire où \`atoi\` arrête sa lecture, pourquoi un nombre trop grand pour un \`int\` n'a pas de «${N}bonne${N}» réponse, pourquoi \`INT_MIN\` est le cas qui casse \`ft_itoa\` et \`ft_putnbr_fd\`, et combien d'octets il faut pour écrire un \`int\` en texte.`,
  duree: '25 min avec les tests',
  prerequis: { slug: 'octets-et-classification', titre: 'Octets, unsigned char et is*' },
  mans: ['man 3 atoi', 'man 3 strtol', 'man 3 printf'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet demande' },
    {
      type: 'texte',
      texte: `Trois fonctions passent d'un nombre à du texte ou l'inverse. \`atoi\` est dans la partie 1${N}: «${N}Your version will have the same prototypes and behaviors as the originals, adhering strictly to their definitions in the man page.${N}» Le sujet ne donne que son nom${N}; le man donne le prototype, \`int atoi(const char *nptr);\`, et le comportement. \`ft_itoa\` et \`ft_putnbr_fd\` sont dans la partie 2, avec leur prototype dans le sujet.`,
    },
    {
      type: 'texte',
      texte: `\`char *ft_itoa(int n);\`${N}: «${N}Allocates memory (using malloc(3)) and returns a string representing the integer received as an argument. Negative numbers must be handled.${N}» Return Value${N}: «${N}The string representing the integer. NULL if the allocation fails.${N}» External Function${N}: \`malloc\`. \`void ft_putnbr_fd(int n, int fd);\`${N}: «${N}Outputs the integer 'n' to the specified file descriptor.${N}» External Function${N}: \`write\`. Les deux reçoivent n'importe quel \`int\`, y compris le plus petit${N}: c'est lui qui pose problème, on y vient.`,
    },

    { type: 'titre', id: 'atoi', texte: 'Ce que lit atoi' },
    {
      type: 'texte',
      texte: `Le man d'\`atoi\` renvoie à une autre fonction${N}: «${N}The behavior is the same as strtol(nptr, NULL, 10); except that atoi() does not detect errors.${N}» C'est donc le man de \`strtol\` qui décrit la lecture${N}: «${N}The string may begin with an arbitrary amount of white space (as determined by isspace(3)) followed by a single optional '+' or '-' sign.${N}» Puis les chiffres sont lus «${N}stopping at the first character which is not a valid digit in the given base.${N}» Les blancs d'\`isspace\`, dans la locale «${N}C${N}» (celle d'un programme qui n'appelle pas \`setlocale\`), sont six${N}: l'espace, \`\\t\`, \`\\n\`, \`\\v\`, \`\\f\` et \`\\r\`. \`isspace\` n'est pas une fonction du sujet${N}: son man (\`man 3 isspace\`) donne cette liste.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Blancs, signe, chiffres',
          texte: `Le programme appelle l'original sur dix chaînes. Pour chacune, écris sur papier la valeur que tu attends en suivant les trois phrases du man, une à une${N}: les blancs, **un** signe facultatif, les chiffres jusqu'au premier qui n'en est pas un.`,
          prediction: {
            id: 'atoi-cas',
            terminal: 'bash',
            commande: ATOI,
            placeholder: 'Dix nombres, sur trois lignes',
            sortie: '42 42 -42\n0 0 0 4\n42 0 -12',
            surligner: ['0 0 0 4', '-12'],
            explication: `Les six blancs sont sautés, \`+\` et \`-\` sont lus. \`"+-42"\` et \`"--42"\` donnent **0**${N}: un seul signe, le second est un caractère qui n'est pas un chiffre, la lecture s'arrête avant d'avoir lu un chiffre. \`"- 42"\` donne 0 pour la même raison${N}: les blancs ne sont permis **qu'avant** le signe. \`"4 2"\` donne **4**, \`"42abc"\` **42**${N}: la lecture s'arrête au premier non-chiffre, sans erreur. \`"abc42"\` donne 0, rien n'est lu. Les zéros de tête de \`"  -0012ab"\` ne changent pas la valeur${N}: -12. Le man le résume${N}: «${N}The converted value or 0 on error.${N}» Tu ne peux pas distinguer \`atoi("0")\` d'une chaîne illisible${N}: c'est écrit dans ses BUGS.`,
            verif: { commande: ATOI, attendu: '(?<![\\s\\S])42 42 -42\\n0 0 0 4\\n42 0 -12\\s*(?![\\s\\S])' },
          },
        },
        {
          titre: 'Où la lecture s\'arrête',
          texte: `\`atoi\` ne dit pas où elle s'est arrêtée${N}; \`strtol\` le dit, par son deuxième argument${N}: «${N}If endptr is not NULL, strtol() stores the address of the first invalid character in *endptr.${N}» Le programme affiche, pour quatre chaînes, la valeur lue, l'indice du premier caractère non lu, et ce qui reste entre crochets. Devine les quatre indices.`,
          prediction: {
            id: 'arret',
            terminal: 'bash',
            commande: ARRET,
            placeholder: `À quel indice chaque lecture s'arrête-t-elle${N}?`,
            sortie: `[  -0012ab] -> -12, arret a l'indice 7 [ab]
[4 2] -> 4, arret a l'indice 1 [ 2]
[- 42] -> 0, arret a l'indice 0 [- 42]
[+-42] -> 0, arret a l'indice 0 [+-42]`,
            surligner: ["arret a l'indice 7 [ab]", "arret a l'indice 0 [- 42]", "arret a l'indice 0 [+-42]"],
            explication: `Pour \`"  -0012ab"\`, sept caractères sont lus${N}: deux blancs, le signe, quatre chiffres. Pour \`"- 42"\` et \`"+-42"\`, l'indice est **0**, pas 1${N}: «${N}If there were no digits at all, strtol() stores the original value of nptr in *endptr (and returns 0).${N}» Le signe lu seul ne compte pas comme une lecture. \`strtol\` sert ici à observer${N}: elle n'est pas autorisée dans ta libft.`,
            verif: { commande: ARRET, attendu: "(?<![\\s\\S])\\[  -0012ab\\] -> -12, arret a l'indice 7 \\[ab\\]\\n\\[4 2\\] -> 4, arret a l'indice 1 \\[ 2\\]\\n\\[- 42\\] -> 0, arret a l'indice 0 \\[- 42\\]\\n\\[\\+-42\\] -> 0, arret a l'indice 0 \\[\\+-42\\]\\s*(?![\\s\\S])" },
          },
        },
      ],
    },

    { type: 'titre', id: 'debordement', texte: 'Un nombre trop grand pour un int' },
    {
      type: 'texte',
      texte: `Un \`int\` fait 32 bits sur ta machine${N}: il va de \`INT_MIN\`, -2147483648, à \`INT_MAX\`, 2147483647 (\`<limits.h>\`). Que fait \`atoi\` avec \`"2147483648"\`${N}? Les BUGS de son man${N}: «${N}No checks for overflow or underflow are done.${N}» Le standard va plus loin ([N1570](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf), 7.22.1)${N}: «${N}If the value of the result cannot be represented, the behavior is undefined.${N}» \`strtol\`, elle, détecte le débordement${N}: elle renvoie \`LONG_MAX\` ou \`LONG_MIN\` et met \`errno\` à \`ERANGE\`. Le programme appelle \`atoi\` sur les deux bornes, puis sur quatre nombres hors de l'intervalle (les deux derniers sont \`LONG_MAX\` et \`LONG_MIN\` écrits en décimal), et \`strtol\` sur un nombre de vingt chiffres.`,
    },
    {
      type: 'prediction',
      id: 'hors-limites',
      terminal: 'bash',
      commande: DEBORDEMENT,
      placeholder: 'Les bornes, puis quatre valeurs hors limites, puis strtol',
      sortie: '2147483647 -2147483648\n-2147483648 1410065407\n-1 0\n9223372036854775807 1',
      surligner: ['-2147483648 1410065407', '-1 0', '9223372036854775807 1'],
      explication: `Les bornes passent. Les quatre suivantes sont **indéfinies**${N}: ce que tu vois n'est pas garanti. Ici, la glibc lit la valeur dans un \`long\` (64 bits) puis la range dans un \`int\`, qui n'en garde que les 32 bits du bas${N}: 2147483648 «${N}fait le tour${N}» et devient -2147483648, 9999999999 devient 1410065407, \`LONG_MAX\` devient -1 et \`LONG_MIN\` 0. Une autre libc peut donner autre chose. **Ni le sujet ni le standard n'imposent ces valeurs**${N}: le man de référence n'en promet aucune. Un tester les attend pourtant${N}: le [libft-unit-test d'alelievr](https://github.com/alelievr/libft-unit-test) (que Francinette lance aussi) compare ton \`ft_atoi\` à l'\`atoi\` de ta machine sur \`LONG_MAX\` et \`LONG_MIN\` écrits en décimal, et affiche KO s'ils diffèrent. C'est une **convention de ce tester**, pas une règle${N}: si tu choisis de la suivre, sache dire en soutenance que tu reproduis la glibc sur un cas indéfini. \`strtol\` renvoie \`LONG_MAX\` et \`errno\` vaut \`ERANGE\`${N}: c'est la fonction à utiliser quand il faut détecter l'erreur, pas \`atoi\`. En soutenance, «${N}c'est un comportement indéfini, le man ne promet rien${N}» est une réponse juste.`,
      verif: { commande: DEBORDEMENT, attendu: '(?<![\\s\\S])2147483647 -2147483648\\n-2147483648 1410065407\\n-1 0\\n9223372036854775807 1\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'int-min', texte: 'INT_MIN n\'a pas d\'opposé' },
    {
      type: 'texte',
      texte: `Il y a un nombre négatif de plus que de nombres positifs${N}: 2147483648 valeurs de -2147483648 à -1, 2147483647 de 1 à 2147483647. L'opposé de \`INT_MIN\`, 2147483648, n'existe pas dans un \`int\`. Le standard ([N1570](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf), 6.5)${N}: «${N}If an exceptional condition occurs during the evaluation of an expression (that is, if the result is not mathematically defined or not in the range of representable values for its type), the behavior is undefined.${N}» Le programme affiche les deux bornes, puis \`-n\` avec \`n = INT_MIN\` (\`volatile\` empêche le compilateur de calculer \`-n\` à l'avance). On le compile deux fois${N}: normalement, puis avec \`-fsanitize=undefined\`, qui ajoute des contrôles pendant l'exécution${N}; la sortie de ce second lancement part dans \`/dev/null\`, on ne garde que ses messages d'erreur.`,
    },
    {
      type: 'prediction',
      id: 'oppose',
      terminal: 'bash',
      commande: OPPOSE,
      placeholder: `Que vaut -n${N}? Que dit le second lancement${N}?`,
      sortie: `-2147483648 2147483647
-2147483648
t.c:10:2: runtime error: negation of -2147483648 cannot be represented in type 'int'; cast to an unsigned type to negate this value to itself`,
      surligner: ['runtime error: negation of -2147483648 cannot be represented'],
      explication: `Sans contrôle, \`-n\` affiche **-2147483648**${N}: sur ta machine, le calcul «${N}fait le tour${N}» et retombe sur \`INT_MIN\`. Rien ne le garantit${N}: c'est un comportement indéfini, et le compilateur a le droit de supposer qu'il n'arrive jamais quand il optimise. Le second lancement le dit en clair. \`ft_itoa(INT_MIN)\` doit renvoyer \`"-2147483648"\` et \`ft_putnbr_fd(INT_MIN, 1)\` écrire ces onze caractères${N}: le sujet ne fait pas d'exception, et les testers essaient ce cas. La règle qui en sort${N}: ton code ne calcule jamais une valeur qu'un \`int\` ne peut pas contenir. Comment tu le garantis, c'est ton choix de conception. Avec clang (le \`cc\` de macOS, et peut-être celui du cluster${N}: \`cc --version\`), la colonne change et une ligne \`SUMMARY: UndefinedBehaviorSanitizer\` s'ajoute${N}; le message est le même.`,
      verif: { commande: OPPOSE, attendu: "(?<![\\s\\S])-2147483648 2147483647\\n-2147483648\\nt\\.c:\\d+:\\d+: runtime error: negation of -2147483648 cannot be represented in type 'int'.*\\s*(?![\\s\\S])" },
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Compile tes propres tests avec \`-fsanitize=undefined\`${N}: un calcul qui déborde dans ton \`ft_itoa\` ou ton \`ft_putnbr_fd\` s'affiche avec son numéro de ligne, même quand le résultat a l'air juste. Pour comprendre le complément à deux et pourquoi le minimum n'a pas d'opposé, [Binaire 001 sur codequoi](https://www.codequoi.com/binaire-001-compter-et-calculer-comme-un-ordinateur/), en français et sans code.`,
    },

    { type: 'titre', id: 'taille', texte: 'Combien de caractères pour un int' },
    {
      type: 'texte',
      texte: `\`ft_itoa\` alloue sa chaîne${N}: il faut connaître sa taille **avant** d'écrire dedans. \`snprintf\` de la libc peut la mesurer. Le man de \`printf\` (section RETURN VALUE)${N}: «${N}If the output was truncated due to this limit, then the return value is the number of characters (excluding the terminating null byte) which would have been written to the final string if enough space had been available.${N}» Avec une taille 0, \`snprintf\` n'écrit rien et renvoie le nombre de caractères. Le programme le mesure pour 0, 42, -42, \`INT_MAX\` et \`INT_MIN\`, puis écrit -2024 dans un tableau de 4 octets.`,
    },
    {
      type: 'prediction',
      id: 'longueurs',
      terminal: 'bash',
      commande: TAILLE,
      placeholder: 'Cinq longueurs, puis ce que contient le tableau de 4 octets',
      sortie: '1 2 3\n10 11\n5 [-20]',
      surligner: ['10 11', '5 [-20]'],
      explication: `Un caractère par chiffre, plus un pour le \`-\`${N}: 0 s'écrit avec **un** chiffre, pas zéro. \`INT_MIN\` est le plus long${N}: **11** caractères, donc 12 octets avec le \`\\0\`. Le tableau de 4 octets reçoit 3 caractères et le \`\\0\`${N}: \`[-20]\`, tronqué, mais \`snprintf\` renvoie 5, la longueur qu'il aurait fallu. \`ft_itoa(-42)\` occupe donc 4 octets${N}: \`-\`, \`4\`, \`2\`, \`\\0\`. Ici, \`volatile\` sert à autre chose${N}: avec la valeur écrite en dur, gcc voit la troncature dès la compilation (\`-Werror=format-truncation\`) et refuse de compiler${N}; clang 14 ne le signale pas, une version plus récente peut le faire (\`cc --version\`). \`snprintf\` mesure${N}; elle n'est pas autorisée dans ta libft, à toi de compter.`,
      verif: { commande: TAILLE, attendu: '(?<![\\s\\S])1 2 3\\n10 11\\n5 \\[-20\\]\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'texte', texte: 'putnbr_fd écrit du texte' },
    {
      type: 'texte',
      texte: `\`ft_putnbr_fd\` n'a que \`write\`, qui envoie des **octets** vers un file descriptor (la page [File descriptors et write](/comprendre/libft/file-descriptors-et-write) les présente). Un \`int\` en mémoire, ce sont 4 octets${N}; le nombre écrit en décimal, ce sont des caractères. Le programme envoie les deux sur la sortie standard${N}: d'abord les 4 octets de \`n = 42\` avec \`write\`, puis \`"%d"\` avec \`dprintf\`, qui écrit directement sur un fd. \`od -An -c -tu1\` montre chaque octet deux fois${N}: comme caractère, puis comme nombre de 0 à 255.`,
    },
    {
      type: 'prediction',
      id: 'octets',
      terminal: 'bash',
      commande: OCTETS,
      placeholder: `Combien d'octets en tout${N}? Lesquels${N}?`,
      sortie: '   *  \\0  \\0  \\0   4   2\n  42   0   0   0  52  50',
      surligner: ['42   0   0   0', '52  50'],
      explication: `Six octets. Les 4 premiers sont l'\`int\`${N}: 42, puis trois zéros. 42 est le code ASCII de \`*\`${N}: un terminal afficherait une étoile, pas «${N}42${N}». Les zéros viennent après parce que x86_64 range l'octet de poids faible en premier (little-endian, comme arm64). Les 2 derniers sont le texte${N}: les caractères \`'4'\` et \`'2'\`, codes 52 et 50. C'est ce que \`ft_putnbr_fd(42, 1)\` doit envoyer${N}: les codes des chiffres, pas les octets du nombre. \`ft_putnbr_fd\` n'a pas le droit d'allouer${N}: \`malloc\` n'est pas dans ses External Function.`,
      verif: { commande: OCTETS, attendu: '(?<![\\s\\S])\\s*\\*\\s+\\\\0\\s+\\\\0\\s+\\\\0\\s+4\\s+2\\n\\s*42\\s+0\\s+0\\s+0\\s+52\\s+50\\s*(?![\\s\\S])' },
    },
  ],
  essaie: [
    { type: 'titre', id: 'shell-64', texte: 'La limite est celle du type' },
    {
      type: 'texte',
      texte: `Le \`printf\` du shell accepte un format \`%d\` comme celui du C. Il reçoit -2147483648 et 2147483648, l'un dans l'intervalle d'un \`int\`, l'autre juste au-dessus.`,
    },
    {
      type: 'prediction',
      id: 'shell-printf',
      terminal: 'bash',
      commande: SHELL,
      placeholder: `2147483648 fait-il le tour${N}?`,
      sortie: '-2147483648\n2147483648',
      surligner: ['\n2147483648'],
      explication: `Les deux s'affichent tels quels${N}: bash calcule sur 64 bits. 2147483648 n'a rien de spécial${N}; c'est le type \`int\`, 32 bits, qui ne peut pas le contenir. En C, \`printf("%d", 2147483648)\` ne compile même pas avec \`-Wall -Wextra -Werror\`${N}: la constante est un \`long\`, et \`%d\` attend un \`int\`.`,
      verif: { commande: SHELL, attendu: '(?<![\\s\\S])-2147483648\\n2147483648\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'tes-tests', texte: 'Tes tests' },
    {
      type: 'texte',
      texte: `Écris un petit \`main\` qui compare ton \`ft_atoi\` à l'original sur les chaînes de cette page, plus les tiennes${N}: une chaîne vide, un blanc qui n'est pas un espace devant le signe, \`"2147483647"\` et \`"-2147483648"\`. **Seulement des cas définis**${N}: hors de l'intervalle d'un \`int\`, il n'y a rien à comparer. Pour \`ft_itoa\`, compare au texte que produit \`snprintf\` pour 0, -1, 42, \`INT_MAX\` et \`INT_MIN\`, puis libère${N}; valgrind te dit si le bloc est trop petit (\`Invalid write\`). Pour \`ft_putnbr_fd\`, écris les mêmes nombres sur le fd 1, puis compare avec \`printf\` dans un autre programme${N}: \`./a.out > a.txt\`, \`./b.out > b.txt\`, \`diff a.txt b.txt\`. Compile avec \`-fsanitize=undefined\`. Puis le [libftTester de Tripouille](https://github.com/Tripouille/libftTester), qui teste \`INT_MIN\` pour \`ft_itoa\` et \`ft_putnbr_fd\`, **après** tes propres tests.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** \`man 3 atoi\`${N}: DESCRIPTION et BUGS. \`man 3 strtol\`${N}: les deux premiers paragraphes de DESCRIPTION, puis RETURN VALUE. \`man 3 printf\`${N}: RETURN VALUE, pour \`snprintf\`. En ligne, [atoi(3) sur man7](https://man7.org/linux/man-pages/man3/atoi.3.html) et [atoi sur cppreference](https://en.cppreference.com/w/c/string/byte/atoi), qui dit ce que garantit le standard et non la glibc.`,
    },
  ],
  verifie: [
    {
      question: `Que renvoie \`atoi("  -0012ab")\`${N}?`,
      options: ['0', '-0012', '-12'],
      bonne: 2,
      explication: `Les blancs sont sautés, le signe lu, puis les chiffres jusqu'à \`a\`. Les zéros de tête ne changent pas la valeur${N}; \`atoi\` renvoie un \`int\`, pas du texte.`,
      revoir: 'atoi',
    },
    {
      question: `Que renvoie \`atoi("- 5")\`${N}?`,
      options: ['-5', '0', '5'],
      bonne: 1,
      explication: `Les blancs ne sont permis qu'avant le signe. Après \`-\`, l'espace n'est pas un chiffre${N}: aucun chiffre lu, 0.`,
      revoir: 'atoi',
    },
    {
      question: `Que doit renvoyer ton \`ft_atoi("2147483648")\`${N}?`,
      options: [`Rien d'imposé${N}: le comportement est indéfini`, '-2147483648, comme la glibc', '2147483647, la plus grande valeur possible'],
      bonne: 0,
      explication: `«${N}If the value of the result cannot be represented, the behavior is undefined.${N}» La valeur de la glibc est un effet de son code, pas une règle${N}; c'est \`strtol\`, pas \`atoi\`, qui borne à la valeur maximale.`,
      revoir: 'debordement',
    },
    {
      question: `Pourquoi \`n = -n\` est-il faux quand \`n\` vaut \`INT_MIN\`${N}?`,
      options: ['Le résultat est 0', `Le compilateur refuse de compiler`, `2147483648 n'existe pas dans un int${N}: débordement, comportement indéfini`],
      bonne: 2,
      explication: `Un \`int\` va de -2147483648 à 2147483647. Le programme compile, et affiche souvent -2147483648, mais \`-fsanitize=undefined\` montre que c'est un débordement.`,
      revoir: 'int-min',
    },
    {
      question: `Combien d'octets faut-il allouer pour la chaîne de \`ft_itoa(INT_MIN)\`${N}?`,
      options: ['12', '11', '10'],
      bonne: 0,
      explication: `\`-2147483648\`${N}: un signe, dix chiffres, plus le \`\\0\`. \`snprintf\` mesure 11 caractères, \`\\0\` non compris.`,
      revoir: 'taille',
    },
    {
      question: `Que doit envoyer \`ft_putnbr_fd(42, 1)\` sur le fd 1${N}?`,
      options: [`Les 4 octets de l'int 42`, `Deux octets, les codes de '4' et de '2'`, `Un octet, le code 42`],
      bonne: 1,
      explication: `Le nombre est écrit en texte${N}: deux caractères, 52 et 50. Les 4 octets de l'\`int\` (42, 0, 0, 0) s'afficheraient comme \`*\` suivi de trois octets nuls.`,
      revoir: 'texte',
    },
  ],
  defi: `Une fois ta libft écrite, ton correcteur te demande une variante${N}: \`ft_putnbr_fd\` pour un \`long\`, avec le prototype \`void ft_putlnbr_fd(long n, int fd);\`. Avant d'écrire, réponds sur papier${N}: combien de caractères pour \`LONG_MIN\` (mesure-le avec \`snprintf\` et \`%ld\`)${N}? Le problème de \`INT_MIN\` existe-t-il encore, et pour quelle valeur${N}? Ce que tu as fait pour \`INT_MIN\` marche-t-il encore${N}? Fais-le sans IA, dans un fichier à part, compare ta sortie à celle de \`printf("%ld")\` sur 0, -1, \`LONG_MAX\` et \`LONG_MIN\`, avec \`-fsanitize=undefined\`. Enfin, supprime ce fichier${N}: le sujet interdit de rendre des fichiers qui ne servent pas.`,
  precedent: { slug: 'tableaux-de-chaines', titre: 'char ** et ft_split' },
  suivant: { slug: 'file-descriptors-et-write', titre: 'File descriptors et write' },
}
