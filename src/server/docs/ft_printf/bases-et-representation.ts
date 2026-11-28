// Page « Bases et représentation : %d %i %u %x %X » : matiere dans docs/ressources/ft_printf-carte.md, concept 5 et §2.3.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, clang 14, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Les resultats Linux arm64 et Mac a puce Apple cites en explication ont ete mesures pour cette page (gcc 11.4 arm64, Apple clang 17), pas par une verif.
// La representation s'explique par des valeurs mesurees avec printf et od, jamais par un algorithme de conversion.
// Les programmes appellent printf, dprintf ou write ; aucun ne parcourt un format ni ne convertit un nombre.
// Citations : printf(3) de manpages-dev 5.10-1ubuntu1 (Ubuntu 22.04) ; N1570 relu dans le PDF (6.2.6.2, 6.3.1.3 p2, 7.16.1.1 p2, 7.21.6.1 p8-p9).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const TABLE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	unsigned int	v[6] = {9, 10, 15, 16, 255, 256};
	int				i;

	i = 0;
	while (i < 6)
	{
		printf("%u %x %X\\n", v[i], v[i], v[i]);
		i++;
	}
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const OCTETS = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <limits.h>
#include <unistd.h>

int	main(void)
{
	int	n[3] = {42, -1, INT_MIN};

	write(1, n, sizeof(n));
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out | od -An -tx4`

const SIGNE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <limits.h>
#include <stdio.h>

int	main(void)
{
	int	n[7] = {0, 1, 42, INT_MAX, -1, -42, INT_MIN};
	int	i;

	i = 0;
	while (i < 7)
	{
		printf("%d %u %x\\n", n[i], (unsigned int)n[i], (unsigned int)n[i]);
		i++;
	}
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const HEX_SHELL = `printf '%x %X %u\\n' 255 255 42`
const PAPIER = `printf '%x %x %x\\n' 4096 65535 48879`

const LITTERAUX = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	printf("%d %i %d\\n", 052, 052, 0x2a);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const LONGUEURS = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <limits.h>
#include <stdio.h>

int	main(void)
{
	int	r[5];

	r[0] = printf("%x", 0u);
	r[1] = printf("%X", 255u);
	r[2] = printf("%x", (unsigned int)-1);
	r[3] = printf("%u", (unsigned int)-1);
	r[4] = printf("%d", INT_MIN);
	dprintf(2, "%d %d %d %d %d\\n", r[0], r[1], r[2], r[3], r[4]);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out > /dev/null`

const NEGATIF = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <limits.h>
#include <stdio.h>

int	main(void)
{
	printf("%x %u %x\\n", -1, -1, INT_MIN);
	return (0);
}
EOF`
const NEGATIF_WALL = `${NEGATIF}
cc -Wall -Wextra -Werror t.c && ./a.out`
const NEGATIF_SIGNEDNESS = `${NEGATIF}
cc -Wall -Wextra -Werror -Wformat-signedness t.c 2>&1 | grep 'error:'`

const CHAR = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	char			c;
	unsigned char	u;

	c = -1;
	u = -1;
	printf("%x %x\\n", c, u);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

export const basesEtRepresentation: DocsPage = {
  projet: 'ft_printf',
  slug: 'bases-et-representation',
  titre: `Bases et représentation${N}: %d %i %u %x %X`,
  intro: `Après cette page, tu sauras qu'un même nombre s'écrit en base 10 ou en base 16 sans changer, ce que \`%u\` et \`%x\` montrent d'un \`int\` négatif, ce que le standard garantit quand on leur passe \`-1\`, et pourquoi \`INT_MIN\` reste le cas à tester.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'promotions-et-types', titre: `Ce qui arrive dans ...${N}: promotions et types` },
  mans: ['man 3 printf'],
  comprendre: [
    { type: 'titre', id: 'ecritures', texte: 'Une valeur, plusieurs écritures' },
    {
      type: 'texte',
      texte: `Cinq conversions du sujet écrivent un entier. \`man 3 printf\` (5.10, celle d'Ubuntu 22.04) les range en deux paragraphes. Le premier, pour \`d\` et \`i\`${N}: «${N}The int argument is converted to signed decimal notation.${N}» Les deux lettres partagent ce paragraphe${N}: dans \`printf\`, elles font la même chose (elles ne diffèrent que dans \`scanf\`). Le second, pour \`o\`, \`u\`, \`x\` et \`X\`${N}: «${N}The unsigned int argument is converted to unsigned octal (o), unsigned decimal (u), or unsigned hexadecimal (x and X) notation. The letters abcdef are used for x conversions; the letters ABCDEF are used for X conversions.${N}» \`%o\` n'est pas au sujet.`,
    },
    {
      type: 'texte',
      texte: `Retiens le mot **notation**. Un nombre rangé dans une variable n'a pas d'écriture${N}: c'est \`printf\` qui en choisit une. En base 10, on écrit avec dix chiffres, \`0\` à \`9\`. En base 16, il en faut seize${N}: \`0\` à \`9\`, puis \`a\` à \`f\` pour \`%x\`, \`A\` à \`F\` pour \`%X\`. Le programme suivant passe six valeurs à \`printf\`, chacune trois fois${N}: en \`%u\`, \`%x\` et \`%X\`.`,
    },
    {
      type: 'prediction',
      id: 'table-hex',
      terminal: 'bash',
      commande: TABLE,
      placeholder: `Les six lignes${N}: %u, %x, %X`,
      sortie: '9 9 9\n10 a A\n15 f F\n16 10 10\n255 ff FF\n256 100 100',
      surligner: ['10 a A', '16 10 10'],
      explication: `Jusqu'à 9, les deux bases écrivent la même chose. Dix s'écrit \`a\` en base 16, quinze \`f\`. Seize s'écrit \`10\`${N}: le même texte que dix en base 10, pour une autre valeur. Lu seul, \`10\` ne dit pas sa base${N}; c'est la conversion qui la fixe. 255 s'écrit \`ff\`, 256 s'écrit \`100\`. La valeur dans \`v[i]\` n'a jamais changé${N}: seul le texte écrit change. \`%X\` ne diffère de \`%x\` que par la casse des lettres.`,
      verif: { commande: TABLE, attendu: '(?<![\\s\\S])9 9 9\\n10 a A\\n15 f F\\n16 10 10\\n255 ff FF\\n256 100 100\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Ton code source aussi peut écrire un nombre dans une autre base${N}: \`0x2a\` est 42 écrit en hexadécimal, et \`052\` est 42 écrit en octal (un \`0\` en tête suffit). Le **compilateur** les lit${N}; \`printf\` ne reçoit que la valeur 42 et ne sait pas comment tu l'as écrite. L'onglet Essaie le montre.`,
    },

    { type: 'titre', id: 'memes-bits', texte: 'Les mêmes 32 bits, lus avec ou sans signe' },
    {
      type: 'texte',
      texte: `Un \`int\` occupe 32 bits au cluster, sous Linux x86_64. Un \`unsigned int\` aussi. Ce qui les sépare, c'est la façon de **lire** ces 32 bits${N}: l'\`unsigned int\` va de 0 à 4294967295 (\`UINT_MAX\`), l'\`int\` de -2147483648 (\`INT_MIN\`) à 2147483647 (\`INT_MAX\`). Pour ranger les négatifs, le C11 en permet trois ([N1570](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf), 6.2.6.2)${N}; les machines du banc utilisent celle qu'on appelle le **complément à deux** (two's complement). [Binaire 001 sur codequoi](https://www.codequoi.com/binaire-001-compter-et-calculer-comme-un-ordinateur/) l'explique en français et sans code. Ici, on la regarde${N}: le programme écrit avec \`write\` les octets de trois \`int\`, et \`od -An -tx4\` les relit par paquets de 4, chacun affiché en hexadécimal.`,
    },
    {
      type: 'prediction',
      id: 'od-bits',
      terminal: 'bash',
      commande: OCTETS,
      placeholder: 'Ce que od lit pour 42, -1 et INT_MIN',
      sortie: ' 0000002a ffffffff 80000000',
      surligner: ['ffffffff', '80000000'],
      explication: `42, c'est \`2a\`, complété par des zéros jusqu'à 8 chiffres. -1, c'est \`ffffffff\`${N}: ses 32 bits sont tous à 1. \`INT_MIN\`, c'est \`80000000\`${N}: le bit le plus haut à 1, les 31 autres à 0. Ces trois valeurs sont ce que contient la mémoire${N}; aucun \`printf\` n'est intervenu. Garde-les en tête pour la suite.`,
      verif: { commande: OCTETS, attendu: '(?<![\\s\\S])\\s*0000002a ffffffff 80000000\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Et si l'on convertit un \`int\` négatif en \`unsigned int\`${N}? Le standard le définit par une règle sur les **valeurs**, pas sur les bits (N1570, 6.3.1.3 p2)${N}: «${N}if the new type is unsigned, the value is converted by repeatedly adding or subtracting one more than the maximum value that can be represented in the new type until the value is in the range of the new type.${N}» \`(unsigned int)-1\` vaut donc \`UINT_MAX\`, sur toutes les machines. En complément à deux, cette règle ne touche à aucun bit${N}: les 32 bits de -1 et de 4294967295 sont les mêmes. Le programme suivant affiche sept \`int\` en \`%d\`, puis convertis en \`unsigned int\` pour \`%u\` et \`%x\`.`,
    },
    {
      type: 'prediction',
      id: 'signe',
      terminal: 'bash',
      commande: SIGNE,
      placeholder: `Les sept lignes${N}: %d, puis %u et %x du même nombre converti`,
      sortie: '0 0 0\n1 1 1\n42 42 2a\n2147483647 2147483647 7fffffff\n-1 4294967295 ffffffff\n-42 4294967254 ffffffd6\n-2147483648 2147483648 80000000',
      surligner: ['-1 4294967295 ffffffff', '-2147483648 2147483648 80000000'],
      explication: `De 0 à \`INT_MAX\`, les trois colonnes disent la même valeur${N}: un \`int\` positif tient tel quel dans un \`unsigned int\`. Pour -1, -42 et \`INT_MIN\`, \`%u\` donne une autre valeur que \`%d\`, mais \`%x\` donne exactement ce que \`od\` lisait en mémoire${N}: \`ffffffff\` pour -1, \`80000000\` pour \`INT_MIN\`. Les trois colonnes décrivent les mêmes 32 bits${N}; seule la lecture change. Ici, chaque appel est **défini**${N}: \`%u\` et \`%x\` reçoivent bien un \`unsigned int\`.`,
      verif: { commande: SIGNE, attendu: '(?<![\\s\\S])0 0 0\\n1 1 1\\n42 42 2a\\n2147483647 2147483647 7fffffff\\n-1 4294967295 ffffffff\\n-42 4294967254 ffffffd6\\n-2147483648 2147483648 80000000\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'x-negatif', texte: `%x d'un int négatif${N}: ce qui est défini` },
    {
      type: 'texte',
      texte: `Un test écrit à la main contient plutôt \`printf("%x", -1)\`, sans conversion. \`-1\` est alors un \`int\`, et \`%x\` attend un \`unsigned int\`. Le standard dit, pour \`printf\` (N1570, 7.21.6.1 p9)${N}: «${N}If any argument is not the correct type for the corresponding conversion specification, the behavior is undefined.${N}» Pour \`va_arg\`, il tolère un seul échange entre types entiers (7.16.1.1 p2)${N}: «${N}one type is a signed integer type, the other type is the corresponding unsigned integer type, and the value is representable in both types${N}».`,
    },
    {
      type: 'texte',
      texte: `Lu ensemble (c'est une lecture${N}: le texte de \`printf\` ne renvoie pas à celui de \`va_arg\`), un \`int\` qui vaut 42, passé à \`%x\`, tient dans les deux types, et l'échange est toléré. -1 et \`INT_MIN\` ne tiennent pas dans un \`unsigned int\`${N}: pour eux, le standard ne garantit **rien**. La forme définie est celle de l'exemple précédent, \`printf("%x", (unsigned int)-1)\`.`,
    },
    {
      type: 'texte',
      texte: `En pratique, l'appel sans conversion donne les mêmes bits${N}: \`printf("%x %u %x\\n", -1, -1, INT_MIN)\` affiche \`ffffffff 4294967295 80000000\` au banc (Linux x86_64), sous Linux arm64 et sur un Mac à puce Apple. Et le compilateur ne dit rien${N}: gcc 11 et clang 14 l'acceptent sous \`-Wall -Wextra -Werror\`, car \`-Wformat\` ne compare pas le signe. gcc a une option pour ça, \`-Wformat-signedness\`, que ni \`-Wall\` ni \`-Wextra\` n'activent${N}; clang 14 ne la connaît pas. Tu le mesures dans l'onglet Essaie.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Ce que ton \`ft_printf\` affiche pour \`%x\` de -1 sera comparé à \`printf\`, qui donne \`ffffffff\` sur toutes les machines mesurées. C'est une réponse de plateforme, pas une garantie du langage${N}: si on te le demande en soutenance, sache dire ce que le standard définit (\`(unsigned int)-1\`) et ce qu'il laisse indéfini. Même chose pour un \`char\` négatif${N}: promu en \`int\` avec son signe (page [Promotions et types](/comprendre/ft_printf/promotions-et-types)), \`(char)-1\` passé à \`%x\` donne \`ffffffff\` au cluster, sous Linux x86_64, et \`ff\` sous Linux arm64, où \`char\` est non signé (page libft [Octets et classification](/comprendre/libft/octets-et-classification)).`,
    },

    { type: 'titre', id: 'int-min', texte: 'INT_MIN, le plus long des int' },
    {
      type: 'texte',
      texte: `\`printf("%d", INT_MIN)\` écrit \`-2147483648\`${N}: 11 caractères, le plus long des \`int\`. La copie publique de la feuille de correction demande de tester «${N}le plus petit int${N}». La page libft [Nombres et texte](/comprendre/libft/nombres-et-texte) a montré pourquoi il pose problème${N}: \`INT_MIN\` n'a pas d'opposé dans un \`int\`, et \`-n\` avec \`n = INT_MIN\` est un comportement indéfini. Ce qu'elle disait de \`ft_itoa\` et \`ft_putnbr_fd\` vaut pour ton \`%d\`${N}: compile tes tests avec \`-fsanitize=undefined\`, qui signale ce débordement même quand la sortie a l'air juste.`,
    },
    {
      type: 'texte',
      texte: `En \`%u\` et en \`%x\`, \`(unsigned int)INT_MIN\` donne \`2147483648\` et \`80000000\` (dernière ligne du tableau précédent). Côté longueurs${N}: \`%x\` écrit au plus 8 caractères, \`%u\` au plus 10, \`%d\` au plus 11. Et \`%x\` de 0 écrit \`0\`, pas une chaîne vide${N}: un caractère, compté dans le retour.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'shell', texte: 'Dans le shell, puis en C' },
    {
      type: 'texte',
      texte: `Le shell a sa propre commande \`printf\`, qui suit les mêmes conversions. Pratique pour vérifier une valeur sans compiler. Les programmes C s'écrivent dans un dossier vide créé par \`mktemp -d\`${N}: \`cd -\` te ramène ensuite où tu étais.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Trois conversions',
          texte: `Le \`printf\` du shell reçoit 255 deux fois, puis 42.`,
          prediction: {
            id: 'shell-hex',
            terminal: 'bash',
            commande: HEX_SHELL,
            placeholder: 'La ligne affichée',
            sortie: 'ff FF 42',
            surligner: ['ff FF'],
            explication: `Les mêmes lettres qu'en C${N}: minuscules pour \`%x\`, majuscules pour \`%X\`. Le résultat est identique en bash, en \`bash --posix\` et en dash.`,
            verif: { commande: HEX_SHELL, attendu: '(?<![\\s\\S])ff FF 42\\s*(?![\\s\\S])' },
          },
        },
        {
          titre: 'Sur papier',
          texte: `Écris 4096, 65535 et 48879 en base 16 sur une feuille, avec la méthode que tu veux. Puis compare avec le shell.`,
          prediction: {
            id: 'papier',
            terminal: 'bash',
            commande: PAPIER,
            placeholder: 'Tes trois réponses',
            sortie: '1000 ffff beef',
            surligner: ['beef'],
            explication: `4096 s'écrit \`1000\`, 65535 \`ffff\`, et 48879 forme un mot. Si une réponse diffère, cherche où, avant de relancer${N}: c'est la même lecture que ton \`%x\` devra produire.`,
            verif: { commande: PAPIER, attendu: '(?<![\\s\\S])1000 ffff beef\\s*(?![\\s\\S])' },
          },
        },
        {
          titre: 'Les littéraux du source',
          texte: `En C, maintenant${N}: trois arguments écrits \`052\`, \`052\` et \`0x2a\`, passés à \`%d\`, \`%i\` et \`%d\`.`,
          prediction: {
            id: 'litteraux',
            terminal: 'bash',
            commande: LITTERAUX,
            placeholder: 'Les trois nombres',
            sortie: '42 42 42',
            surligner: ['42 42 42'],
            explication: `Le compilateur a lu \`052\` (octal) et \`0x2a\` (hexadécimal)${N}: \`printf\` a reçu trois fois la valeur 42. \`%i\` se comporte comme \`%d\`. Ton \`ft_printf\` n'a donc jamais à lire \`0x\` ou un \`0\` en tête${N}: ces écritures n'existent que dans le source.`,
            verif: { commande: LITTERAUX, attendu: '(?<![\\s\\S])42 42 42\\s*(?![\\s\\S])' },
          },
        },
      ],
    },

    { type: 'titre', id: 'compter', texte: 'Compter les caractères' },
    {
      type: 'texte',
      texte: `Le programme garde le retour de cinq \`printf\`, puis les affiche sur le fd 2${N}; le texte de \`printf\` part dans \`/dev/null\`. \`%x\` de 0, \`%X\` de 255, \`%x\` et \`%u\` de \`(unsigned int)-1\`, \`%d\` de \`INT_MIN\`.`,
    },
    {
      type: 'prediction',
      id: 'longueurs',
      terminal: 'bash',
      commande: LONGUEURS,
      placeholder: 'Les cinq retours',
      sortie: '1 2 8 10 11',
      surligner: ['8 10 11'],
      explication: `\`0\`${N}: 1. \`FF\`${N}: 2. \`ffffffff\`${N}: 8. \`4294967295\`${N}: 10. \`-2147483648\`${N}: 11, le signe compris. Ce sont les maximums de chaque conversion pour 32 bits${N}: compare les retours de ton \`ft_printf\` sur ces cinq cas.`,
      verif: { commande: LONGUEURS, attendu: '(?<![\\s\\S])1 2 8 10 11\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'signe-et-compilateur', texte: 'Un int négatif passé à %x' },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Sans conversion',
          texte: `Le programme passe \`-1\`, \`-1\` et \`INT_MIN\`, trois \`int\`, à \`%x\`, \`%u\` et \`%x\`. Il compile avec \`-Wall -Wextra -Werror\`.`,
          prediction: {
            id: 'negatif-wall',
            terminal: 'bash',
            commande: NEGATIF_WALL,
            placeholder: `Compile-t-il, et que voit-on${N}?`,
            sortie: 'ffffffff 4294967295 80000000',
            surligner: [],
            explication: `Aucun diagnostic, et les mêmes chiffres que le tableau de Comprendre. C'est pourtant le cas que le standard ne définit pas${N}: -1 ne tient pas dans un \`unsigned int\`. La sortie est celle de cette plateforme, pas une garantie.`,
            verif: { commande: NEGATIF_WALL, attendu: '(?<![\\s\\S])ffffffff 4294967295 80000000\\s*(?![\\s\\S])' },
          },
        },
        {
          titre: 'Avec -Wformat-signedness',
          texte: `Le même source, compilé par gcc avec une option de plus. \`grep 'error:'\` ne garde que les lignes d'erreur.`,
          prediction: {
            id: 'negatif-signedness',
            terminal: 'bash',
            commande: NEGATIF_SIGNEDNESS,
            placeholder: `Combien d'erreurs, et sur quoi${N}?`,
            sortie: `t.c:6:18: error: format '%x' expects argument of type 'unsigned int', but argument 2 has type 'int' [-Werror=format=]\nt.c:6:21: error: format '%u' expects argument of type 'unsigned int', but argument 3 has type 'int' [-Werror=format=]\nt.c:6:24: error: format '%x' expects argument of type 'unsigned int', but argument 4 has type 'int' [-Werror=format=]`,
            surligner: ["expects argument of type 'unsigned int'"],
            explication: `Trois erreurs, une par argument${N}: gcc compare maintenant le signe. C'est ce que dit le man (\`%x\` et \`%u\` prennent un \`unsigned int\`), mais \`-Wall\` ne le vérifie pas. Rappel${N}: aucun de ces contrôles ne s'applique à \`ft_printf\`, que le compilateur ne connaît pas.`,
            verif: { commande: NEGATIF_SIGNEDNESS, attendu: "(?<![\\s\\S])t\\.c:6:18: error: format '%x' expects argument of type 'unsigned int', but argument 2 has type 'int' \\[-Werror=format=\\]\\nt\\.c:6:21: error: format '%u' [^\\n]*argument 3 has type 'int'[^\\n]*\\nt\\.c:6:24: error: format '%x' [^\\n]*argument 4 has type 'int'[^\\n]*\\s*(?![\\s\\S])" },
          },
        },
        {
          titre: 'Un char négatif',
          texte: `Deux variables de valeur -1 converties, un \`char\` et un \`unsigned char\`, passées à \`%x\`.`,
          prediction: {
            id: 'char-negatif',
            terminal: 'bash',
            commande: CHAR,
            placeholder: 'Les deux nombres',
            sortie: 'ffffffff ff',
            surligner: [],
            explication: `\`u\` vaut 255${N}: promu en \`int\` 255, il donne \`ff\` partout. \`c\` vaut -1 au cluster, sous Linux x86_64, où \`char\` est signé${N}: promu en \`int\` -1, il donne \`ffffffff\`, avec le même statut que \`%x\` de -1. Sous Linux arm64, où \`char\` est non signé, \`c\` vaut 255 et la ligne devient \`ff ff\`.`,
            verif: { commande: CHAR, attendu: '(?<![\\s\\S])ffffffff ff\\s*(?![\\s\\S])' },
          },
        },
      ],
    },
  ],
  verifie: [
    {
      question: `Qu'affiche \`printf("%u", (unsigned int)-1)\`${N}?`,
      options: ['`-1`', '`4294967295`', '`2147483647`', '`4294967296`'],
      bonne: 1,
      explication: `-1 converti en \`unsigned int\` vaut \`UINT_MAX\`, 4294967295 (N1570, 6.3.1.3 p2). En complément à deux, ce sont les mêmes 32 bits, tous à 1.`,
      revoir: 'memes-bits',
    },
    {
      question: `Qu'affiche \`printf("%x", (unsigned int)INT_MIN)\`${N}?`,
      options: ['`-80000000`', '`ffffffff`', '`80000000`', '`7fffffff`'],
      bonne: 2,
      explication: `\`INT_MIN\` a son bit le plus haut à 1 et les 31 autres à 0${N}: \`80000000\`. \`7fffffff\` est \`INT_MAX\`, \`ffffffff\` est -1.`,
      revoir: 'int-min',
    },
    {
      question: `Qu'affiche \`printf("%i", 052)\`${N}?`,
      options: ['`42`', '`52`', '`052`', '`2a`'],
      bonne: 0,
      explication: `\`052\` est un littéral octal du source${N}: le compilateur le lit comme 42, et \`printf\` reçoit 42. \`%i\` s'affiche comme \`%d\`.`,
      revoir: 'ecritures',
    },
    {
      question: `Combien de caractères écrit \`printf("%x", (unsigned int)-1)\`${N}?`,
      options: ['2', '10', '32', '8'],
      bonne: 3,
      explication: `\`ffffffff\`${N}: 8 caractères. 10 serait \`%u\` de la même valeur, 32 le nombre de bits.`,
      revoir: 'memes-bits',
    },
    {
      question: `\`printf("%x", -1)\` passe un \`int\`. Que garantit le standard C${N}?`,
      options: [
        '`ffffffff`, comme avec `(unsigned int)-1`',
        '`-1`, puisque l\'argument est un `int`',
        `Rien${N}: -1 ne tient pas dans un \`unsigned int\``,
        `Rien${N}: le code est refusé sous \`-Wall -Wextra -Werror\``,
      ],
      bonne: 2,
      explication: `L'échange signé / non signé n'est toléré que pour une valeur qui tient dans les deux types (7.16.1.1 p2)${N}; -1 n'y tient pas. \`ffffffff\` est ce qu'affichent les machines mesurées, pas une garantie. Et gcc comme clang acceptent ce code sous \`-Wall -Wextra -Werror\`${N}: seul \`-Wformat-signedness\` de gcc le refuse.`,
      revoir: 'x-negatif',
    },
  ],
  defi: `Ton correcteur te demande d'ajouter la conversion \`%o\` (octal), décrite dans le même paragraphe de \`man 3 printf\` que \`%u\` et \`%x\`. Fais-le dans ton ft_printf, sans IA, puis compare à \`printf\` sur 0, 8, 255 et \`(unsigned int)-1\`${N}: combien de lignes as-tu ajoutées, et quelle part de ton code pour \`%u\` et \`%x\` as-tu pu réutiliser${N}?`,
  precedent: { slug: 'ecrire-et-compter', titre: 'Écrire avec write et compter' },
  suivant: { slug: 'pointeurs-chaines-et-null', titre: '%p, %s et NULL' },
}
