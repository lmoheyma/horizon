// Page « Octets, unsigned char et is* » : matiere dans docs/ressources/libft-carte.md, section 4, concept 4.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Les resultats arm64 cites dans les explications viennent d'un conteneur arm64 natif (meme Dockerfile), pas du verificateur.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const SIGNE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	char	s[] = "é";

	printf("%d %d\\n", s[0], s[1]);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const FIN = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	char	s[] = "\\xff";

	printf("%d %d\\n", s[0], s[0] == EOF);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const DOMAINE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <ctype.h>
#include <stdio.h>

int	main(void)
{
	char	s[] = "é";

	printf("%d %d %d\\n", isalpha(EOF), isalpha(200), isalpha((unsigned char)s[0]));
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const HORS = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <ctype.h>
#include <stdio.h>

int	main(void)
{
	char	s[] = "é";

	printf("%d %d %d\\n", s[0], toupper(s[0]), toupper((unsigned char)s[0]));
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const VALEURS = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <ctype.h>
#include <stdio.h>

int	main(void)
{
	printf("%d %d %d %d\\n", isalnum('z'), isprint(' '), isascii('a'), isalpha('a'));
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const BORNES = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <ctype.h>
#include <stdio.h>

int	main(void)
{
	printf("%d %d %d\\n", isprint(' '), isprint('~'), isprint(127));
	printf("%d %d %d\\n", isascii(0), isascii(127), isascii(128));
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const CASSE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <ctype.h>
#include <stdio.h>

int	main(void)
{
	printf("%c %c %c\\n", toupper('a'), toupper('A'), toupper('5'));
	printf("%c %d\\n", tolower('Z'), toupper(EOF));
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const COMPTE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <ctype.h>
#include <stdio.h>

int	main(void)
{
	int	c;
	int	n[4];

	n[0] = 0;
	n[1] = 0;
	n[2] = 0;
	n[3] = 0;
	c = 0;
	while (c <= 255)
	{
		n[0] += (isalpha(c) != 0);
		n[1] += (isdigit(c) != 0);
		n[2] += (isalnum(c) != 0);
		n[3] += (isprint(c) != 0);
		c++;
	}
	printf("%d %d %d %d\\n", n[0], n[1], n[2], n[3]);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

export const octetsEtClassification: DocsPage = {
  projet: 'libft',
  slug: 'octets-et-classification',
  titre: 'Octets, unsigned char et is*',
  intro: `Après cette page, tu sauras pourquoi \`isalpha\` et \`toupper\` prennent un \`int\`, quelles valeurs elles acceptent, pourquoi un \`char\` n'a pas le même signe sur toutes les machines, et pourquoi ta \`ft_isalpha\` renvoie 1 là où la glibc renvoie 1024.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'memoire-et-pointeurs', titre: 'Mémoire, pointeurs, void * et size_t' },
  mans: ['man 3 isalpha', 'man 3 toupper', 'man 7 ascii'],
  comprendre: [
    { type: 'titre', id: 'prototype', texte: 'Un int pour un octet, ou EOF' },
    {
      type: 'texte',
      texte: `Les sept fonctions de la Part 1 qui travaillent sur un caractère (\`isalpha\`, \`isdigit\`, \`isalnum\`, \`isascii\`, \`isprint\`, \`toupper\`, \`tolower\`) ont le même prototype dans leur man${N}: \`int isalpha(int c);\`, \`int toupper(int c);\`. Elles reçoivent un \`int\`, pas un \`char\`. Elles sont faites pour classer ce que renvoient \`getchar\` ou \`fgetc\`${N}: soit un octet lu, donné comme une valeur d'\`unsigned char\` (0 à 255), soit \`EOF\` à la fin du fichier. \`EOF\` est une constante négative de \`<stdio.h>\`, qui vaut -1 sur la glibc. Cela fait 257 valeurs possibles${N}: un \`char\` n'en contient que 256.`,
    },
    {
      type: 'texte',
      texte: `Le man d'\`isalpha\` fixe donc le domaine de \`c\`${N}: «${N}which must have the value of an unsigned char or EOF${N}». En dehors, le comportement est **indéfini**. Le man de \`toupper\` l'écrit en toutes lettres${N}: «${N}If c is neither an unsigned char value nor EOF, the behavior of these functions is undefined.${N}» Le standard dit la même chose pour toutes les fonctions de \`<ctype.h>\` ([N1570, 7.4](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf)). Les programmes de cette page s'écrivent dans un dossier vide créé par \`mktemp -d\`${N}: à la fin, \`cd -\` te ramène où tu étais.`,
    },

    { type: 'titre', id: 'signe-char', texte: `Un char a-t-il un signe${N}?` },
    {
      type: 'texte',
      texte: `Le standard C laisse chaque plateforme choisir si un \`char\` se comporte comme un \`signed char\` (-128 à 127) ou comme un \`unsigned char\` (0 à 255). En UTF-8, \`é\` s'écrit avec deux octets${N}: 0xC3 et 0xA9, soit 195 et 169. Le programme range \`"é"\` dans un tableau de \`char\` et affiche ses deux octets avec \`%d\`. Devine les deux nombres sur un Linux x86_64, la machine du cluster.`,
    },
    {
      type: 'prediction',
      id: 'e-accent',
      terminal: 'bash',
      commande: SIGNE,
      placeholder: 'Les deux octets de é, vus comme des char',
      sortie: '-61 -87',
      surligner: ['-61 -87'],
      explication: `Sur x86_64, \`char\` est **signé**${N}: un octet de 128 à 255 y vaut sa valeur moins 256. 195 devient -61, 169 devient -87. Le même programme, lancé sur un Linux arm64, affiche \`195 169\`${N}: sur Linux arm64, \`char\` est non signé. Ton code doit donner le même résultat sur les deux. Sous macOS, \`char\` est signé, Mac Apple Silicon compris${N}: lance-le quand même au cluster, c'est la machine de référence.`,
      verif: { commande: SIGNE, attendu: '(?<![\\s\\S])-61 -87\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `L'octet 0xFF vaut 255 (c'est \`ÿ\` en Latin-1). Le programme le range dans un \`char\`, l'affiche, puis le compare à \`EOF\`. Devine les deux nombres sur x86_64.`,
    },
    {
      type: 'prediction',
      id: 'octet-ff',
      terminal: 'bash',
      commande: FIN,
      placeholder: `La valeur de l'octet, puis 1 s'il est égal à EOF`,
      sortie: '-1 1',
      surligner: ['-1 1'],
      explication: `Dans un \`char\` signé, 0xFF vaut -1, exactement la valeur d'\`EOF\`${N}: un octet de données devient impossible à distinguer de la fin du fichier. C'est la raison pour laquelle \`getchar\` renvoie un \`int\`, et pour laquelle les fonctions \`is*\` et \`to*\` en reçoivent un. Sur un Linux arm64, le programme ne compile même pas${N}: gcc y voit qu'un \`char\` non signé ne vaut jamais -1 (\`comparison is always false due to limited range of data type [-Werror=type-limits]\`).`,
      verif: { commande: FIN, attendu: '(?<![\\s\\S])-1 1\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'unsigned-char', texte: 'Convertir en unsigned char' },
    {
      type: 'texte',
      texte: `Un \`char\` passé à \`isalpha\` est converti en \`int\`. Sur x86_64, un octet de 128 à 255 devient alors négatif, et sort du domaine. Les NOTES de \`man 3 isalpha\` le disent${N}: «${N}If the argument c is of type char, it must be cast to unsigned char${N}», et donnent l'exemple \`res = toupper((unsigned char) c);\`. La raison suit${N}: «${N}char may be the equivalent of signed char, in which case a byte where the top bit is set would be sign extended when converting to int, yielding a value that is outside the range of unsigned char.${N}»`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Dans le domaine',
          texte: `Trois appels dont l'argument est permis${N}: \`EOF\`, 200, et le premier octet de \`é\` converti en \`unsigned char\` (195).`,
          prediction: {
            id: 'dans-le-domaine',
            terminal: 'bash',
            commande: DOMAINE,
            placeholder: 'Les trois résultats',
            sortie: '0 0 0',
            surligner: ['0 0 0'],
            explication: `Les trois valent 0, et les trois sont définis. \`EOF\` n'est pas une lettre. 200 et 195 non plus${N}: un programme qui n'appelle pas \`setlocale\` tourne dans la locale «${N}C${N}», où seules les 52 lettres ASCII sont alphabétiques. En UTF-8, \`é\` est fait de deux octets, et aucun des deux n'est une lettre pour \`isalpha\`.`,
            verif: { commande: DOMAINE, attendu: '(?<![\\s\\S])0 0 0\\s*(?![\\s\\S])' },
          },
        },
        {
          titre: 'Hors du domaine',
          texte: `Le programme affiche le premier octet de \`é\` vu comme un \`char\`, puis \`toupper\` de cet octet, sans conversion et avec. Le man dit que \`toupper\` renvoie \`c\` quand ce n'est pas une minuscule.`,
          prediction: {
            id: 'hors-du-domaine',
            terminal: 'bash',
            commande: HORS,
            placeholder: `Trois nombres. Le deuxième vaut-il -61${N}?`,
            sortie: '-61 195 195',
            surligner: ['-61 195'],
            explication: `\`toupper(-61)\` ne renvoie pas -61${N}: il renvoie 195. Le man ne s'est pas trompé${N}: -61 n'est ni \`EOF\` ni une valeur d'\`unsigned char\`, l'appel est **indéfini**, et ce que tu vois n'est pas garanti. La glibc tolère ces valeurs, son \`/usr/include/ctype.h\` le dit${N}: «${N}we also support negative 'signed char' values for broken old programs${N}». Une autre libc peut lire hors de sa table. Avec la conversion en \`unsigned char\`, l'appel est défini et renvoie 195, inchangé. Sur un Linux arm64, la première valeur est déjà 195 et les trois appels sont définis.`,
            verif: { commande: HORS, attendu: '(?<![\\s\\S])-61 195 195\\s*(?![\\s\\S])' },
          },
        },
      ],
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Ta \`ft_isalpha\` reçoit un \`int\`, comme l'original, et ce que l'original fait d'une valeur hors domaine (-61, 300) est indéfini. Les valeurs qui comptent sont \`EOF\` et 0 à 255${N}: c'est ce que balaient les tests \`ctype\` de [Francinette](https://github.com/xicodomingues/francinette). Pour le reste, c'est ton choix de conception, à savoir expliquer en soutenance. Et quand ton propre code passe un \`char\` à une de ces fonctions, la règle du man s'applique à toi aussi.`,
    },

    { type: 'titre', id: 'un-ou-zero', texte: `1 ou 0, pas «${N}non nul${N}»` },
    {
      type: 'texte',
      texte: `Le man promet seulement ceci${N}: «${N}The values returned are nonzero if the character c falls into the tested class, and zero if not.${N}» Le sujet est plus strict, et il passe avant le man${N}: «${N}For the character classification functions (isalpha, isdigit, isalnum, isascii, isprint), the return value must be:${N}», puis deux puces${N}: «${N}1 if the character matches the tested class${N}» et «${N}0 if the character does not match${N}». L'onglet Essaie de la [Vue d'ensemble](/comprendre/libft/vue-ensemble) montre \`isalpha('a')\` à 1024. Va plus loin${N}: devine ce que renvoient quatre fonctions pour un caractère de leur classe.`,
    },
    {
      type: 'prediction',
      id: 'valeurs-glibc',
      terminal: 'bash',
      commande: VALEURS,
      placeholder: `isalnum('z'), isprint(' '), isascii('a'), isalpha('a')`,
      sortie: '8 16384 1 1024',
      surligner: ['8 16384 1 1024'],
      explication: `8, 16384 et 1024 sont des puissances de 2${N}: la glibc range chaque classe dans un bit d'une table, et renvoie ce bit. \`isascii\` renvoie 1 parce que la glibc ne passe pas par cette table pour elle${N}; ne conclus rien de ce 1, le man ne promet qu'une valeur non nulle pour les cinq. Pour ta libft, la règle est celle du sujet${N}: 1 ou 0 pour ces cinq fonctions, et seulement pour elles. Conséquence pour tes tests${N}: comparer \`ft_isalpha(c) == isalpha(c)\` fait échouer une \`ft_isalpha\` correcte. Compare la vérité (les deux nuls ou les deux non nuls), et vérifie à part que tu renvoies 1. Sous macOS, la libc d'Apple renvoie d'autres valeurs non nulles${N}: lance-le au cluster.`,
      verif: { commande: VALEURS, attendu: '(?<![\\s\\S])8 16384 1 1024\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'classes', texte: 'Les classes, case par case' },
    {
      type: 'texte',
      texte: `Les classes de la locale «${N}C${N}» suivent la table ASCII. Le man d'\`isalpha\` en donne la définition en une ligne par fonction${N}: lis celles d'\`isprint\` et d'\`isascii\` avant la deuxième étape.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Ouvre la table ASCII',
          texte: `\`man 7 ascii\` liste les 128 caractères ASCII, en octal, décimal et hexadécimal. Repère 32 (l'espace), 48 (\`0\`), 65 (\`A\`), 97 (\`a\`), 126 (\`~\`) et 127 (DEL). Quitte avec \`q\`.`,
          commande: { terminal: 'bash', commande: 'man 7 ascii' },
        },
        {
          titre: 'Les bornes',
          texte: `Six appels sur les bords des classes${N}: l'espace, \`~\` et 127 pour \`isprint\`${N}; 0, 127 et 128 pour \`isascii\`.`,
          prediction: {
            id: 'bornes',
            terminal: 'bash',
            commande: BORNES,
            placeholder: 'Six valeurs, nulles ou non',
            sortie: '16384 16384 0\n1 1 0',
            surligner: ['16384 16384 0', '1 1 0'],
            explication: `\`isprint\` «${N}checks for any printable character including space${N}»${N}: dans la locale «${N}C${N}», c'est 32 à 126, l'espace compris. 127 (DEL) est un caractère de contrôle. \`isascii\` «${N}checks whether c is a 7-bit unsigned char value${N}»${N}: 0 à 127, 0 compris. \`isascii\` n'est d'ailleurs pas dans le standard C${N}: POSIX.1-2001 la spécifie «${N}as an XSI extension${N}», et POSIX.1-2008 la marque obsolète (section CONFORMING TO du man).`,
            verif: { commande: BORNES, attendu: '(?<![\\s\\S])16384 16384 0\\n1 1 0\\s*(?![\\s\\S])' },
          },
        },
      ],
    },

    { type: 'titre', id: 'to', texte: 'toupper et tolower' },
    {
      type: 'texte',
      texte: `\`toupper\` et \`tolower\` ont le même domaine que les \`is*\`, et la règle 1 / 0 du sujet ne les concerne pas. Le man de \`toupper\`${N}: «${N}If c is a lowercase letter, toupper() returns its uppercase equivalent, if an uppercase representation exists in the current locale. Otherwise, it returns c.${N}» Devine les cinq résultats.`,
    },
    {
      type: 'prediction',
      id: 'casse',
      terminal: 'bash',
      commande: CASSE,
      placeholder: `toupper('a'), toupper('A'), toupper('5'), puis tolower('Z'), toupper(EOF)`,
      sortie: 'A A 5\nz -1',
      surligner: ['A A 5', '-1'],
      explication: `\`'A'\` et \`'5'\` ne sont pas des minuscules${N}: \`toupper\` les renvoie inchangés. \`toupper(EOF)\` renvoie \`EOF\`, -1. C'est pour ça qu'elle renvoie un \`int\`${N}: le \`ctype.h\` de la glibc le rappelle, «${N}tolower (EOF) must be EOF, which doesn't fit into an 'unsigned char'${N}».`,
      verif: { commande: CASSE, attendu: '(?<![\\s\\S])A A 5\\nz -1\\s*(?![\\s\\S])' },
    },
  ],
  essaie: [
    { type: 'titre', id: 'compter', texte: 'Compter les cases de la table' },
    {
      type: 'texte',
      texte: `Ce programme appelle les quatre fonctions de la libc sur chaque valeur de 0 à 255, et compte combien répondent «${N}vrai${N}». Avant de lancer, donne les quatre nombres${N}: \`isalpha\`, \`isdigit\`, \`isalnum\`, \`isprint\`.`,
    },
    {
      type: 'prediction',
      id: 'compte',
      terminal: 'bash',
      commande: COMPTE,
      placeholder: 'isalpha, isdigit, isalnum, isprint',
      sortie: '52 10 62 95',
      surligner: ['52 10 62 95'],
      explication: `52 lettres (26 minuscules, 26 majuscules), 10 chiffres, 62 alphanumériques (les deux ensembles réunis), 95 caractères imprimables (32 à 126). Aucune valeur de 128 à 255 n'est comptée${N}: dans la locale «${N}C${N}», ces octets n'appartiennent à aucune de ces classes. Ta libft doit donner les mêmes comptes.`,
      verif: { commande: COMPTE, attendu: '(?<![\\s\\S])52 10 62 95\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'tes-tests', texte: 'Tester sur les 257 valeurs' },
    {
      type: 'texte',
      texte: `Les testers ne vérifient pas tout. Les tests \`ctype\` de Francinette balaient \`EOF\` et 0 à 255, mais comparent seulement la vérité avec la libc${N}; le [libftTester de Tripouille](https://github.com/Tripouille/libftTester) ne vérifie pas non plus que tu renvoies exactement 1. Écris ton propre test${N}: pour \`EOF\` et chaque valeur de 0 à 255, compare la vérité de ta fonction à celle de l'original, puis vérifie que ton résultat vaut 1 ou 0. Pour \`ft_toupper\` et \`ft_tolower\`, compare les valeurs exactes${N}: là, l'original est la référence.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** Dans \`man 3 isalpha\`, lis la DESCRIPTION de \`isalnum\`${N}: quels caractères teste-t-elle${N}? Dans la section NOTES, retrouve l'exemple avec \`(unsigned char) c\`. Le texte complet est aussi sur [man7.org](https://man7.org/linux/man-pages/man3/isalpha.3.html), et [cppreference](https://en.cppreference.com/w/c/string/byte/isalpha) donne ce que garantit le standard.`,
    },
  ],
  verifie: [
    {
      question: `Que doit renvoyer \`ft_isdigit('7')\`${N}?`,
      options: ['1', '2048, comme la glibc', "N'importe quelle valeur non nulle"],
      bonne: 0,
      explication: `Le sujet impose 1 si le caractère est dans la classe, 0 sinon, pour les cinq fonctions de classification. La glibc renvoie 2048, mais cette règle du sujet passe avant le man.`,
      revoir: 'un-ou-zero',
    },
    {
      question: `Pourquoi \`isalpha\` reçoit-elle un \`int\` et non un \`char\`${N}?`,
      options: ["Pour recevoir les 256 valeurs d'un octet et EOF", "Parce qu'on ne peut pas passer un char à une fonction", 'Pour accepter les caractères Unicode'],
      bonne: 0,
      explication: `\`c\` doit valoir \`EOF\` ou une valeur d'\`unsigned char\`${N}: 257 valeurs, une de plus que ce que contient un \`char\`.`,
      revoir: 'prototype',
    },
    {
      question: `Sur Linux x86_64, \`char s[] = "\\xff";\`. Que vaut \`s[0] == EOF\`${N}?`,
      options: ['0', '1', 'Le programme ne compile pas'],
      bonne: 1,
      explication: `\`char\` est signé sur x86_64${N}: 0xFF y vaut -1, la valeur d'\`EOF\`. Sur Linux arm64, où \`char\` est non signé, gcc refuse de compiler cette comparaison avec \`-Wextra -Werror\`.`,
      revoir: 'signe-char',
    },
    {
      question: `\`char c\` contient le premier octet de \`é\` (0xC3). Pourquoi \`isalpha(c)\` pose-t-il problème sur x86_64${N}?`,
      options: [`c vaut -61, ni EOF ni une valeur d'unsigned char${N}: le comportement est indéfini`, 'isalpha plante sur tout octet au-delà de 127', `Il ne pose pas de problème${N}: la glibc renvoie 0`],
      bonne: 0,
      explication: `Le \`char\` est converti en \`int\` avec son signe, et -61 sort du domaine. La glibc tolère ces valeurs, ce qui ne les rend pas définies. On convertit d'abord en \`unsigned char\`.`,
      revoir: 'unsigned-char',
    },
    {
      question: `Que vaut \`isprint(' ')\` dans la locale «${N}C${N}»${N}?`,
      options: ['Zéro', 'Non nul', 'Un comportement indéfini'],
      bonne: 1,
      explication: `\`isprint\` «${N}checks for any printable character including space${N}»${N}: l'espace (32) est imprimable.`,
      revoir: 'classes',
    },
    {
      question: `Que renvoie \`toupper('5')\`${N}?`,
      options: [`'5', inchangé`, '0', 'EOF'],
      bonne: 0,
      explication: `\`'5'\` n'est pas une minuscule${N}: \`toupper\` le renvoie tel quel.`,
      revoir: 'to',
    },
  ],
  defi: `Une fois ta libft écrite, ton correcteur te demande une fonction de plus${N}: \`ft_isxdigit\`, avec le prototype d'\`isxdigit\` (\`man 3 isxdigit\`) et les règles des cinq fonctions de classification du sujet, 1 ou 0. Avant d'écrire, réponds${N}: quelles valeurs de \`c\` sont permises, et que renvoie l'original pour \`'F'\` et pour \`'g'\`${N}? Fais-le sans IA, dans un fichier à part. Compare ensuite sa vérité à celle d'\`isxdigit\` sur \`EOF\` et 0 à 255, et vérifie qu'elle ne renvoie que 1 ou 0. Enfin, supprime ce fichier${N}: le sujet interdit de rendre des fichiers qui ne servent pas.`,
  precedent: { slug: 'makefile-et-bibliotheque', titre: 'Makefile, ar et bibliothèque statique' },
  suivant: { slug: 'mem-et-str', titre: 'La famille mem* et la famille str*' },
}
