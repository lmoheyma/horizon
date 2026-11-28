// Page « BUFFER_SIZE » : matiere dans docs/ressources/get_next_line-carte.md, concept 6, §2.3 et §5.B.3-4.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Mesure aussi sur un Mac a puce Apple (Apple clang 17). Citations : manuel de gcc 11.4 (-D), read(2) et getrlimit(2) 5.10, N1570 6.7.6.2p1 et 6.10.1p5,
// feuille de correction (copie wormav), Tripouille (3993f23) et fsoares (francinette b828ca5) relus dans leur depot.
// §5.B.4 : -D et #ifndef expliques sur DEBUG, jamais sur BUFFER_SIZE. §5.B.3 : valeur nulle ou negative, rendre NULL est defendable, sans code. 10 Mo a 1 : ~2,6 s au banc, la verif lit 1 Mo.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const BS = `cd "$(mktemp -d)" && cat > bs.c <<'EOF'
#include <stdio.h>

int	main(void)
{
#ifdef BUFFER_SIZE
	printf("BUFFER_SIZE = %ld\\n", (long)(BUFFER_SIZE));
#else
	printf("BUFFER_SIZE non definie\\n");
#endif
	return (0);
}
EOF`

const SANS_VALEUR = `${BS}
cc -Wall -Wextra -Werror -D BUFFER_SIZE=42 bs.c && ./a.out
cc -Wall -Wextra -Werror -D BUFFER_SIZE bs.c && ./a.out
cc -Wall -Wextra -Werror -D BUFFER_SIZE=0 bs.c && ./a.out
cc -Wall -Wextra -Werror -D BUFFER_SIZE=-5 bs.c && ./a.out`

const DEBUG = `cd "$(mktemp -d)" && cat > debug.c <<'EOF'
#include <stdio.h>
#ifndef DEBUG
# define DEBUG 0
#endif

int	main(void)
{
	printf("DEBUG = %d\\n", DEBUG);
	return (0);
}
EOF
cc -Wall -Wextra -Werror debug.c && ./a.out
cc -Wall -Wextra -Werror -D DEBUG=2 debug.c && ./a.out
cc -Wall -Wextra -Werror -D DEBUG debug.c && ./a.out
cat > brut.c <<'EOF'
#include <stdio.h>
#define DEBUG 0

int	main(void)
{
	printf("DEBUG = %d\\n", DEBUG);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -D DEBUG=2 brut.c 2>&1
echo "exit $?"`

const COMPTE = `cd "$(mktemp -d)" && cat > compte.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

int	main(int argc, char **argv)
{
	size_t	n;
	char	*buf;
	ssize_t	r;
	long	appels;

	if (argc != 2)
		return (1);
	n = strtoul(argv[1], NULL, 10);
	buf = malloc(n);
	if (buf == NULL)
		return (1);
	appels = 0;
	r = 1;
	while (r > 0)
	{
		r = read(0, buf, n);
		appels++;
	}
	printf("%s : appels = %ld\\n", argv[1], appels);
	free(buf);
	return (0);
}
EOF
cc -Wall -Wextra -Werror compte.c -o compte
head -c 1000000 /dev/zero | tr '\\0' 'a' > gros
./compte 1 < gros
./compte 9999 < gros
./compte 10000000 < gros`

const PILE = `cd "$(mktemp -d)" && cat > pile.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static void	sur_la_pile(void)
{
	char	t[TAILLE];

	memset(t, 'x', sizeof(t));
	printf("pile : %c\\n", t[TAILLE - 1]);
}

int	main(int argc, char **argv)
{
	char	*p;

	if (argc > 1 && argv[1][0] == 'p')
	{
		sur_la_pile();
		return (0);
	}
	p = malloc(TAILLE);
	if (p == NULL)
		return (1);
	memset(p, 'x', TAILLE);
	printf("tas : %c\\n", p[TAILLE - 1]);
	free(p);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -D TAILLE=9999 pile.c -o pile
./pile tas; ./pile pile; echo "exit $?"
cc -Wall -Wextra -Werror -D TAILLE=10000000 pile.c -o pile
./pile tas; ./pile pile; echo "exit $?"`

const ZERO = `cd "$(mktemp -d)" && cat > zero.c <<'EOF'
#include <fcntl.h>
#include <stdio.h>
#include <unistd.h>

int	main(void)
{
	char	buf[16];
	int		fd;
	ssize_t	r;

	fd = open("zero.c", O_RDONLY);
	r = read(fd, buf, 0);
	printf("read(fichier, buf, 0) -> %zd\\n", r);
	r = read(fd, buf, 0);
	printf("read(fichier, buf, 0) -> %zd\\n", r);
	r = read(fd, buf, 5);
	printf("read(fichier, buf, 5) -> %zd\\n", r);
	close(fd);
	return (0);
}
EOF
cc -Wall -Wextra -Werror zero.c -o zero && ./zero`

const TABLEAU = `cd "$(mktemp -d)" && cat > tab.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	char	t[BUFFER_SIZE];

	(void)t;
	printf("compile\\n");
	return (0);
}
EOF
cc -Wall -Wextra -Werror -D BUFFER_SIZE=0 tab.c -o tab 2>&1 && ./tab
cc -Wall -Wextra -Werror -D BUFFER_SIZE=-5 tab.c -o tab 2>&1
echo "exit $?"
cc -Wall -Wextra -Werror -pedantic -D BUFFER_SIZE=0 tab.c -o tab 2>&1
echo "exit $?"`

const PLUS_MOINS = `cd "$(mktemp -d)" && cat > bloc.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

int	main(int argc, char **argv)
{
	size_t	n;
	char	*buf;
	ssize_t	r;

	if (argc != 2)
		return (1);
	n = strtoul(argv[1], NULL, 10);
	buf = malloc(n);
	if (buf == NULL)
		return (1);
	r = 1;
	while (r > 0)
	{
		r = read(0, buf, n);
		printf("read -> %zd [%.*s]\\n", r, (int)(r > 0 ? r : 0), buf);
	}
	free(buf);
	return (0);
}
EOF
cc -Wall -Wextra -Werror bloc.c -o bloc
printf 'abcd\\nef\\n' > f
for n in 4 5 6; do echo "BUFFER_SIZE=$n"; ./bloc $n < f; done`

export const bufferSize: DocsPage = {
  projet: 'get_next_line',
  slug: 'buffer-size',
  titre: 'BUFFER_SIZE',
  intro: `Après cette page, tu sauras ce que fait \`-D\` sur la ligne de compilation, avec et sans valeur, comment une macro reçoit une valeur par défaut, ce que changent 1, 9999 et 10000000, et ce que deviennent 0 et les valeurs négatives. Tu sauras aussi quels cas la feuille de correction et les testers essaient. Comment ta fonction s'en sert reste ton travail.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'fd-et-read', titre: 'File descriptors et read' },
  mans: ['man 2 read', 'man 2 getrlimit'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que dit le sujet' },
    {
      type: 'texte',
      texte: `Le sujet${N}: «${N}Because you will have to read files in get_next_line(), add this option to your compiler call: -D BUFFER_SIZE=n${N}» puis «${N}It will define the buffer size for read(). The buffer size value will be adjusted by your peer evaluators and the Moulinette to test your code.${N}» Un encadré ajoute${N}: «${N}We must be able to compile this project with and without the -D BUFFER_SIZE flag in addition to the usual flags. You may choose any default value you prefer.${N}» Et un autre pose la question de soutenance${N}: «${N}Does your function still work if the BUFFER_SIZE value is 9999? If it is 1? 10000000? Do you know why?${N}»`,
    },

    { type: 'titre', id: 'option-d', texte: 'Ce que fait -D, avec et sans valeur' },
    {
      type: 'texte',
      texte: `La [Vue d'ensemble](/comprendre/get_next_line/vue-ensemble) a montré que, sans \`-D\`, la macro \`BUFFER_SIZE\` n'existe pas du tout. \`-D\` définit une **macro** du préprocesseur, comme un \`#define\` placé avant la première ligne de chaque fichier compilé. Le manuel de gcc 11.4 (section Preprocessor Options) donne deux formes. \`-D name=definition\`${N}: «${N}The contents of definition are tokenized and processed as if they appeared during translation phase three in a '#define' directive.${N}» Et \`-D name\`, sans \`=\`${N}: «${N}Predefine name as a macro, with definition 1.${N}» Le programme \`bs\` affiche ce que vaut \`BUFFER_SIZE\`, si elle existe. Il est compilé quatre fois.`,
    },
    {
      type: 'prediction',
      id: 'sans-valeur',
      terminal: 'bash',
      commande: SANS_VALEUR,
      placeholder: `Que vaut BUFFER_SIZE pour chacune des quatre compilations${N}?`,
      sortie: 'BUFFER_SIZE = 42\nBUFFER_SIZE = 1\nBUFFER_SIZE = 0\nBUFFER_SIZE = -5',
      surligner: ['BUFFER_SIZE = 1'],
      explication: `\`-D BUFFER_SIZE\`, sans \`=n\`, ne veut pas dire «${N}sans le flag${N}»${N}: la macro existe, et vaut **1**, collée (\`-DBUFFER_SIZE\`) ou non. Quand la feuille de correction demande de compiler «${N}with and without this flag${N}», «${N}without${N}» veut dire ne pas écrire \`-D BUFFER_SIZE\` du tout. Et le compilateur accepte 0 et -5 sans broncher${N}: \`-D\` ne vérifie rien, il recopie. Ce que ces deux valeurs deviennent dans ton code est plus bas. Enfin, \`-D BUFFER_SIZE=\`, suivi de rien, définit une macro **vide**, et \`bs.c\` ne compile plus («${N}expected expression before ')' token${N}», observé). Toutes les sorties de cette page sont les mêmes sur un Mac à puce Apple, sauf mention contraire${N}; seuls les messages d'Apple clang diffèrent.`,
      verif: { commande: SANS_VALEUR, attendu: '(?<![\\s\\S])BUFFER_SIZE = 42\\nBUFFER_SIZE = 1\\nBUFFER_SIZE = 0\\nBUFFER_SIZE = -5\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'defaut', texte: 'Une valeur par défaut, sur une autre macro' },
    {
      type: 'texte',
      texte: `Le sujet te laisse choisir la valeur par défaut. Le mécanisme se montre sur n'importe quelle macro${N}; ici, \`DEBUG\`, qui n'a rien à voir avec get_next_line. \`#ifndef\` teste si une macro n'est **pas** définie. N1570 6.10.1p5${N}: les directives \`#ifdef\` et \`#ifndef\` «${N}check whether the identifier is or is not currently defined as a macro name.${N}» Dans \`debug.c\`, le \`#define\` entre \`#ifndef\` et \`#endif\` n'est lu que si personne n'a défini \`DEBUG\` avant. \`brut.c\` est le même programme, avec le \`#define\` seul, compilé avec \`-D DEBUG=2\`.`,
    },
    {
      type: 'prediction',
      id: 'debug',
      terminal: 'bash',
      commande: DEBUG,
      placeholder: `Que vaut DEBUG pour les trois compilations de debug.c${N}? Et brut.c compile-t-il${N}?`,
      sortie: "DEBUG = 0\nDEBUG = 2\nDEBUG = 1\nbrut.c:2: error: \"DEBUG\" redefined [-Werror]\n    2 | #define DEBUG 0\n      | \n<command-line>: note: this is the location of the previous definition\ncc1: all warnings being treated as errors\nexit 1",
      surligner: ['DEBUG = 0', 'DEBUG = 1', '"DEBUG" redefined'],
      explication: `Sans flag, \`DEBUG\` n'existe pas quand le préprocesseur arrive au \`#ifndef\`${N}: il lit le \`#define\`, et \`DEBUG\` vaut 0. Avec \`-D DEBUG=2\`, la macro existe déjà${N}: le bloc est sauté, elle garde 2. Avec \`-D DEBUG\` seul, elle existe aussi, et vaut 1, comme \`BUFFER_SIZE\` plus haut. \`brut.c\`, lui, écrit \`#define DEBUG 0\` sans \`#ifndef\`${N}: avec \`-D DEBUG=2\`, la macro est définie deux fois, avec deux valeurs, et \`-Werror\` fait de l'avertissement une erreur. C'est ce qui arriverait, avec \`-D BUFFER_SIZE=42\`, à un code qui écrit sa valeur en dur. Apple clang dit «${N}'DEBUG' macro redefined${N}».`,
      verif: { commande: DEBUG, attendu: '(?<![\\s\\S])DEBUG = 0\\nDEBUG = 2\\nDEBUG = 1\\n[\\s\\S]*"DEBUG" redefined[\\s\\S]*\\nexit 1\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Cette page n'écrit pas la ligne pour \`BUFFER_SIZE\`${N}: transposer \`debug.c\` est à toi. Pose-toi deux questions avant de le faire. Où mettre ces lignes pour que **chacun** de tes \`.c\` les voie${N}? Et quelle valeur choisir, sachant que le sujet dit «${N}any default value you prefer${N}»${N}: sauras-tu dire pourquoi celle-là${N}?`,
    },

    { type: 'titre', id: 'appels', texte: `1 contre 9999${N}: le nombre de read` },
    {
      type: 'texte',
      texte: `Chaque \`read\` est un appel système${N}: le programme passe la main au noyau, qui copie les octets, puis la lui rend. \`compte\` lit tout le fd 0 par \`read(0, buf, n)\`, et affiche le nombre d'appels, celui qui rend 0 compris. Le fichier \`gros\` contient 1${N}000${N}000 octets \`a\`, sans aucun \`\\n\`.`,
    },
    {
      type: 'prediction',
      id: 'compte',
      terminal: 'bash',
      commande: COMPTE,
      placeholder: `Combien d'appels à read pour n = 1, 9999, 10000000${N}?`,
      sortie: '1 : appels = 1000001\n9999 : appels = 102\n10000000 : appels = 2',
      surligner: ['appels = 1000001', 'appels = 102'],
      explication: `Avec 1, un appel par octet, plus le dernier qui rend 0${N}: 1${N}000${N}001. Avec 9999, 100 blocs pleins, un bloc de 100 octets, puis 0${N}: 102. Avec 10000000, tout arrive en un appel, puis 0. Les trois lisent le même million d'octets${N}: \`BUFFER_SIZE=1\` est **correct**, seulement lent. Sur un fichier de 10${N}Mo, il faut 10${N}000${N}001 appels avec 1 contre 1${N}002 avec 9999${N}; nous avons observé environ 2,6${N}s au banc contre 0,03${N}s, et 4,9${N}s contre moins de 0,01${N}s sur un Mac à puce Apple. Ces durées changent d'une machine à l'autre${N}: retiens l'ordre de grandeur, pas le chiffre. C'est ce genre de réponse qu'attend le «${N}Do you know why?${N}» du sujet${N}: avec 1, chaque octet coûte un appel système.`,
      verif: { commande: COMPTE, attendu: '(?<![\\s\\S])1 : appels = 1000001\\n9999 : appels = 102\\n10000000 : appels = 2\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'pile', texte: `10000000${N}: la pile contre le tas` },
    {
      type: 'texte',
      texte: `Pour \`read\`, 10000000 n'a rien de spécial. Le man, section NOTES${N}: «${N}On Linux, read() (and similar system calls) will transfer at most 0x7ffff000 (2,147,479,552) bytes, returning the number of bytes actually transferred.${N}» Ce qui peut casser, c'est l'endroit où tu ranges ces octets. Un tableau déclaré dans une fonction, \`char t[TAILLE];\`, vit sur la **pile**, une zone de taille limitée. Un bloc rendu par \`malloc\` vit sur le **tas**. \`pile.c\` remplit \`TAILLE\` octets de \`x\` de chaque façon (\`./pile pile\` ou \`./pile tas\`) et affiche le dernier. Il est compilé avec \`TAILLE\` = 9999, puis 10000000${N}; \`echo "exit $?"\` affiche le code de retour du dernier lancement.`,
    },
    {
      type: 'prediction',
      id: 'pile-tas',
      terminal: 'bash',
      commande: PILE,
      placeholder: `Quelles lignes pour 9999, puis pour 10000000${N}?`,
      sortie: 'tas : x\npile : x\nexit 0\ntas : x\nexit 139',
      surligner: ['exit 139'],
      explication: `Avec 9999, les deux marchent. Avec 10000000, le tas marche, et la pile tue le programme avant tout affichage${N}: 139, c'est 128 + 11, et 11 est le numéro de SIGSEGV. Le banc n'affiche rien de plus${N}; dans un terminal, le shell ajoute souvent «${N}Segmentation fault${N}» (observé sur un Mac à puce Apple). Le man de \`getrlimit\`, pour \`RLIMIT_STACK\`${N}: «${N}This is the maximum size of the process stack, in bytes. Upon reaching this limit, a SIGSEGV signal is generated.${N}» La commande \`ulimit -s\` affiche cette limite en Kio${N}: 8192 au banc, 8176 sur un Mac à puce Apple. 10${N}000${N}000 octets, c'est plus de 9${N}500 Kio. Voilà la réponse au «${N}10000000? Do you know why?${N}» du sujet${N}: tout dépend d'où vit ton tampon.`,
      verif: { commande: PILE, attendu: '(?<![\\s\\S])tas : x\\npile : x\\nexit 0\\ntas : x\\n(?:(?!pile : )[^\\n]*\\n)?exit 139\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'zero-negatif', texte: 'Zéro et les valeurs négatives' },
    {
      type: 'texte',
      texte: `Le sujet cite 1, 42, 9999 et 10000000, et rien d'autre${N}: il ne dit pas ce que doit faire ta fonction avec 0 ou une valeur négative. Voici d'abord ce que fait \`read\` avec un \`count\` de 0. Le man${N}: «${N}If count is zero, read() may detect the errors described below. In the absence of any errors, or if read() does not check for errors, a read() with a count of 0 returns zero and has no other effects.${N}»`,
    },
    {
      type: 'prediction',
      id: 'read-zero',
      terminal: 'bash',
      commande: ZERO,
      placeholder: `Que rend chaque read${N}?`,
      sortie: 'read(fichier, buf, 0) -> 0\nread(fichier, buf, 0) -> 0\nread(fichier, buf, 5) -> 5',
      surligner: ['read(fichier, buf, 0) -> 0'],
      explication: `Sur un fichier non vide, \`read\` avec 0 rend **0**, et encore 0${N}: rien n'est consommé, puisque le \`read\` de 5 qui suit trouve ses 5 octets. Or 0 est aussi ce que rend \`read\` à la fin d'un fichier. Avec \`BUFFER_SIZE=0\`, un \`read\` réussi ne se distingue donc pas d'une fin de fichier. Sur un fd invalide, en revanche, l'erreur est détectée${N}: \`read(-1, buf, 0)\` rend -1 (EBADF), c'est le «${N}may detect the errors${N}» du man.`,
      verif: { commande: ZERO, attendu: '(?<![\\s\\S])read\\(fichier, buf, 0\\) -> 0\\nread\\(fichier, buf, 0\\) -> 0\\nread\\(fichier, buf, 5\\) -> 5\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `**Un choix à défendre.** Le sujet ne dit rien de \`BUFFER_SIZE\` à 0 ou négatif, et ni Tripouille ni fsoares ne compilent avec ces valeurs. Rendre \`NULL\` est un choix défendable. D'autres réponses existent${N}; aucune n'est imposée. Ce qui compte en soutenance${N}: savoir dire ce que fait **ta** fonction avec 0 et avec -5, pourquoi tu l'as voulu ainsi, et l'avoir **essayé**, sur ta machine et, si tu peux, sous Linux. «${N}Personne ne compile avec 0${N}» n'est pas une justification.`,
    },

    { type: 'titre', id: 'plus-moins-un', texte: 'La longueur de la ligne, plus ou moins 1' },
    {
      type: 'texte',
      texte: `Parmi les combinaisons de la feuille de correction${N}: «${N}Large BUFFER_SIZE (>1024)${N}», «${N}Small BUFFER_SIZE (< 8, and 1)${N}», «${N}BUFFER_SIZE exactly the length of the line to read${N}» et «${N}1 byte variant (+/-) between the line and the BUFFER_SIZE${N}». Pourquoi ces trois derniers cas${N}? Parce qu'ils changent la place du \`\\n\` dans ce que rend \`read\`. Le programme \`bloc\`, déjà vu dans [Lire peu, sans revenir en arrière](/comprendre/get_next_line/lire-sans-revenir-en-arriere), affiche chaque bloc rendu, tel quel, entre crochets. Le fichier \`f\` contient \`abcd\\nef\\n\`${N}: une première ligne de 4 caractères, 5 octets avec son \`\\n\`. On le lit avec 4, 5 et 6.`,
    },
    {
      type: 'prediction',
      id: 'plus-moins',
      terminal: 'bash',
      commande: PLUS_MOINS,
      placeholder: `Où tombe le \\n dans le premier bloc, pour 4, 5 et 6${N}?`,
      sortie: 'BUFFER_SIZE=4\nread -> 4 [abcd]\nread -> 4 [\nef\n]\nread -> 0 []\nBUFFER_SIZE=5\nread -> 5 [abcd\n]\nread -> 3 [ef\n]\nread -> 0 []\nBUFFER_SIZE=6\nread -> 6 [abcd\ne]\nread -> 2 [f\n]\nread -> 0 []',
      surligner: ['[abcd]', '[abcd\n]', '[abcd\ne]'],
      explication: `Trois situations, une par taille. Avec 4, le premier bloc n'a pas de \`\\n\`${N}: il arrive en **tête** du bloc suivant. Avec 5, le \`\\n\` est le **dernier** octet du bloc, et rien de la ligne suivante n'est lu. Avec 6, le bloc contient le \`\\n\` **et** le premier octet de la ligne suivante. «${N}La longueur de la ligne${N}», avec ou sans son \`\\n\`${N}? La feuille ne le dit pas${N}: 4, 5 et 6 couvrent les deux lectures. Ce sont ces cas qu'il faut tester, avec une ligne suivante, sans ligne suivante, et sur un fichier qui ne finit pas par \`\\n\`.`,
      verif: { commande: PLUS_MOINS, attendu: '(?<![\\s\\S])BUFFER_SIZE=4\\nread -> 4 \\[abcd\\]\\nread -> 4 \\[\\nef\\n\\]\\nread -> 0 \\[\\]\\nBUFFER_SIZE=5\\nread -> 5 \\[abcd\\n\\]\\nread -> 3 \\[ef\\n\\]\\nread -> 0 \\[\\]\\nBUFFER_SIZE=6\\nread -> 6 \\[abcd\\ne\\]\\nread -> 2 \\[f\\n\\]\\nread -> 0 \\[\\]\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'testers', texte: 'Les BUFFER_SIZE des testers' },
    {
      type: 'texte',
      texte: `[gnlTester de Tripouille](https://github.com/Tripouille/gnlTester) compile tes fichiers avec \`-D BUFFER_SIZE=1\`, \`=42\` et \`=10000000\`. Ses fichiers \`41_with_nl\`, \`42_with_nl\` et \`43_with_nl\` ont une première ligne de 41, 42 et 43 octets, \`\\n\` compris, suivie d'un caractère${N}; les \`_no_nl\` font 41, 42 et 43 octets sans aucun \`\\n\`. À \`BUFFER_SIZE=42\`, ce sont exactement les cas «${N}plus ou moins 1${N}» de la feuille. Avec 10000000, un tampon sur la pile ne passe pas${N}: tu sais maintenant pourquoi. Chaque test a un délai d'une seconde${N}; sa plus longue ligne fait 10${N}000 caractères, ce qui laisse de la marge même à \`BUFFER_SIZE=1\`. Les tests de fsoares, dans [Francinette](https://github.com/xicodomingues/francinette) (archivé), compilent avec 1, 10 et 1000000. À 10, un test «${N}limits${N}» crée des fichiers aux lignes de 9, 10, 11, 19, 20 et 21 caractères, entre autres, avec et sans \`\\n\`${N}; son commentaire${N}: «${N}This tests what happens when newlines are close to the BUFFER_SIZE.${N}» fsoares remplace aussi \`read\` par sa propre version, qui arrête le test si la taille demandée n'est ni \`BUFFER_SIZE\` ni 0 («${N}Please use the read size provided by the compile variable BUFFER_SIZE${N}»). C'est une **convention de tester**${N}: le sujet dit que \`BUFFER_SIZE\` définit «${N}the buffer size for read()${N}», pas que chaque \`read\` doit demander exactement cette taille.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** Dans \`man 2 read\`, lis le paragraphe sur \`count\` égal à 0 et la section NOTES. Dans \`man 2 getrlimit\`, cherche \`RLIMIT_STACK\`. En ligne, les versions du banc${N}: [read(2)](https://manpages.ubuntu.com/manpages/jammy/man2/read.2.html), [getrlimit(2)](https://manpages.ubuntu.com/manpages/jammy/man2/getrlimit.2.html). \`-D\` est décrit dans le [manuel de gcc](https://gcc.gnu.org/onlinedocs/gcc-11.4.0/gcc/Preprocessor-Options.html), \`#ifndef\` dans [N1570](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf), section 6.10.1.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'tableau-taille', texte: 'Un tableau de BUFFER_SIZE octets' },
    {
      type: 'prediction',
      id: 'tableau',
      terminal: 'bash',
      commande: TABLEAU,
      placeholder: `tab.c déclare char t[BUFFER_SIZE]. Lesquelles des trois compilations réussissent${N}?`,
      sortie: "compile\ntab.c: In function 'main':\ntab.c:5:17: error: size of array 't' is negative\n    5 |         char    t[BUFFER_SIZE];\n      |                 ^\nexit 1\ntab.c: In function 'main':\ntab.c:5:17: error: ISO C forbids zero-size array 't' [-Werror=pedantic]\n    5 |         char    t[BUFFER_SIZE];\n      |                 ^\ncc1: all warnings being treated as errors\nexit 1",
      surligner: ["size of array 't' is negative", 'ISO C forbids zero-size array'],
      explication: `N1570 6.7.6.2p1, pour la taille d'un tableau${N}: «${N}If the expression is a constant expression, it shall have a value greater than zero.${N}» Avec -5, gcc refuse. Avec 0, il compile pourtant${N}: gcc, clang 14 et Apple clang acceptent \`t[0]\` comme une **extension**, pas comme du C standard${N}: avec \`-pedantic\`, gcc le refuse («${N}ISO C forbids zero-size array${N}»). La compilation imposée n'a pas \`-pedantic\`. Avec Apple clang, -5 est refusé aussi («${N}'t' declared as an array with a negative size${N}»). Et un \`malloc(BUFFER_SIZE)\` écrit tel quel, avec -5${N}? La valeur, convertie en \`size_t\`, devient énorme${N}: gcc 11 refuse de compiler (\`-Werror=alloc-size-larger-than=\`), Apple clang compile, et \`malloc\` rend \`NULL\` (observé). Deux machines, deux comportements.`,
      verif: { commande: TABLEAU, attendu: "(?<![\\s\\S])compile\\n[\\s\\S]*error: size of array 't' is negative[\\s\\S]*\\nexit 1\\n[\\s\\S]*ISO C forbids zero-size array 't'[\\s\\S]*\\nexit 1\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'ton-code', texte: 'Sur ton propre code' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Toutes les compilations', texte: `Compile ta fonction et ton \`main\` de test sans \`-D\`, avec \`-D BUFFER_SIZE\`, puis avec \`=1\`, \`=42\`, \`=9999\` et \`=10000000\`, toujours avec \`-Wall -Wextra -Werror\`. Chacune doit compiler, et ton \`main\` doit afficher les mêmes lignes à chaque fois.` },
        { titre: 'Le gros fichier', texte: `Crée un fichier de 10${N}Mo avec \`head -c 10000000 /dev/zero | tr '\\0' 'a' > gros\` (sur un Mac à puce Apple, \`LC_ALL=C tr\`), ajoute quelques \`\\n\`, et lance ton programme compilé avec 1 puis avec 9999, en mettant \`time\` devant. Avec 10000000, regarde le code de retour (\`echo $?\`)${N}: 139 veut dire SIGSEGV.` },
        { titre: 'Plus ou moins 1', texte: `Choisis une longueur de ligne L. Crée les fichiers avec \`printf\`${N}: une ligne de L octets suivie d'une autre, la même seule, la même sans \`\\n\` final. Compile avec L - 1, L et L + 1, et compare ce que rend ta fonction avec \`cat -e\` sur le fichier.` },
        { titre: 'Zéro et négatif', texte: `Compile avec \`-D BUFFER_SIZE=0\` puis \`=-5\`. Note ce qui se passe, à la compilation et à l'exécution, puis écris en une phrase pourquoi c'est ce que tu veux. Ton correcteur peut te la demander.` },
      ],
    },
  ],
  verifie: [
    {
      question: `\`cc -Wall -Wextra -Werror -D BUFFER_SIZE get_next_line.c …\`${N}: que vaut \`BUFFER_SIZE\`${N}?`,
      options: [`0`, `1`, `42`],
      bonne: 1,
      explication: `Le manuel de gcc${N}: \`-D name\` «${N}Predefine name as a macro, with definition 1.${N}» Ce n'est pas «${N}sans le flag${N}»${N}: sans le flag, la macro n'existe pas.`,
      revoir: 'option-d',
    },
    {
      question: `\`char buf[10000000];\` déclaré dans une fonction fait mourir le programme (exit 139), alors qu'un \`malloc(10000000)\` marche. Pourquoi${N}?`,
      options: [`Le tableau dépasse la taille maximale de la pile`, `\`read\` refuse un \`count\` aussi grand sur un fichier`, `Le compilateur réduit le tableau à 65${N}536 octets`],
      bonne: 0,
      explication: `La pile est limitée (\`ulimit -s\`${N}: 8192 Kio au banc)${N}; un tableau local de 10${N}000${N}000 octets la dépasse, et le noyau envoie SIGSEGV. Pour \`read\`, la limite sous Linux est 0x7ffff000 octets, bien au-delà. Le compilateur, lui, ne réduit rien.`,
      revoir: 'pile',
    },
    {
      question: `Que rend \`read(fd, buf, 0)\` sur un fichier ouvert, non vide, sans erreur${N}?`,
      options: [`-1, et \`errno\` vaut EINVAL`, `Le nombre d'octets restant à lire`, `0, comme à la fin du fichier`],
      bonne: 2,
      explication: `«${N}a read() with a count of 0 returns zero and has no other effects.${N}» Rien n'est consommé${N}; c'est pourquoi, avec \`BUFFER_SIZE=0\`, un \`read\` réussi ressemble à une fin de fichier.`,
      revoir: 'zero-negatif',
    },
    {
      question: `Le fichier contient \`abcd\\nef\\n\`. Avec \`BUFFER_SIZE=6\`, que contient le premier bloc rendu par \`read\`${N}?`,
      options: [`\`abcd\`, sans le \`\\n\``, `\`abcd\\ne\``, `\`abcd\\n\`, et rien de plus`],
      bonne: 1,
      explication: `\`read\` rend 6 octets sans s'arrêter au \`\\n\`${N}: la ligne entière, et le premier octet de la suivante. \`abcd\\n\` seul, c'est le cas \`BUFFER_SIZE=5\`${N}; \`abcd\` sans \`\\n\`, le cas 4.`,
      revoir: 'plus-moins-un',
    },
  ],
  defi: `Modification de soutenance${N}: ton correcteur te demande de changer ta valeur par défaut, puis de recompiler trois fois, sans \`-D\`, avec \`-D BUFFER_SIZE\` et avec \`-D BUFFER_SIZE=0\`. Avant de lancer quoi que ce soit, dis-lui quelle taille ta fonction utilisera dans chaque cas et ce qu'elle rendra avec 0, puis prouve-le. Fais-le sans IA, en quelques minutes, sans toucher à autre chose que la valeur par défaut.`,
  precedent: { slug: 'variables-static', titre: 'Les variables static' },
  suivant: { slug: 'memoire-et-fuites', titre: 'Mémoire et fuites' },
}
