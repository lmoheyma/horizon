// Page « char ** et ft_split » : matiere dans docs/ressources/libft-carte.md, section 4, concept 9.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35, valgrind 3.18.1) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Aucun programme ne decoupe une chaine : on observe des char ** deja faits (argv, environ, tableau rempli par strdup), le decoupage du shell, strtok et strsep.
// Les citations de man viennent de exec(3), strtok(3), strsep(3) et environ(7) de man-pages 5.10 (Ubuntu 22.04).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const ARGV = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(int argc, char **argv)
{
	printf("argc = %d\\n", argc);
	printf("argv[1] = [%s]\\n", argv[1]);
	printf("argv[2] = [%s]\\n", argv[2]);
	printf("argv[3] == NULL vaut %d\\n", argv[3] == NULL);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out   tripouille    42`

const TABLEAU = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int	main(void)
{
	char	**t;

	t = malloc(3 * sizeof(char *));
	t[0] = strdup("tripouille");
	t[1] = strdup("42");
	t[2] = NULL;
	printf("%zu %s %s\\n", sizeof(char *), t[0], t[1]);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -g t.c && valgrind --leak-check=full ./a.out 2>&1 | grep -E '^[^=]|definitely|indirectly'`

const TABLEAU_SEUL = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdlib.h>
#include <string.h>

int	main(void)
{
	char	**t;

	t = malloc(3 * sizeof(char *));
	t[0] = strdup("tripouille");
	t[1] = strdup("42");
	t[2] = NULL;
	free(t);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -g t.c && valgrind --leak-check=full ./a.out 2>&1 | grep -E 'definitely|indirectly'`

const ORDRE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdlib.h>
#include <string.h>

int	main(void)
{
	char	**t;

	t = malloc(3 * sizeof(char *));
	t[0] = strdup("tripouille");
	t[1] = strdup("42");
	t[2] = NULL;
	free(t);
	free(t[0]);
	free(t[1]);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -g t.c && valgrind -q ./a.out 2>&1 | grep -E 'Invalid read|bytes inside'`

const SHELL = `(s="  tripouille  42  "; set -f; set -- $s; echo "$#"; printf "[%s]" "$@"; echo)
(IFS=","; s=",,a,,b,,"; set -f; set -- $s; echo "$#"; printf "[%s]" "$@"; echo)`

const STRTOK = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int	main(void)
{
	char	*s;
	char	*a;
	char	*b;
	char	*c;

	s = strdup(",,tripouille,,42,,");
	a = strtok(s, ",");
	b = strtok(NULL, ",");
	c = strtok(NULL, ",");
	printf("[%s] [%s] %s\\n", a, b, c == NULL ? "NULL" : c);
	printf("a - s = %td, b - s = %td\\n", a - s, b - s);
	printf("[%s]\\n", s + 2);
	free(s);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const STRSEP = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int	main(void)
{
	char	*s;
	char	*p;
	char	*a;
	char	*b;
	char	*c;

	s = strdup("a,,b");
	p = s;
	a = strsep(&p, ",");
	b = strsep(&p, ",");
	c = strsep(&p, ",");
	printf("[%s] [%s] [%s]\\n", a, b, c);
	free(s);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const ENVIRON = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

extern char	**environ;

int	main(void)
{
	printf("[%s] [%s] %d\\n", environ[0], environ[1], environ[2] == NULL);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && env -i LOGIN=marvin CAMPUS=paris ./a.out`

export const tableauxDeChaines: DocsPage = {
  projet: 'libft',
  slug: 'tableaux-de-chaines',
  titre: 'char ** et ft_split',
  intro: `Après cette page, tu sauras dessiner un \`char **\` terminé par \`NULL\` et les blocs qu'il désigne, dans quel ordre on le libère, ce que le sujet exige quand une allocation échoue au milieu, et pourquoi «${N}pas de chaîne vide${N}» est une convention des testers, pas une règle du sujet.`,
  duree: '25 min avec les tests',
  prerequis: { slug: 'allocation-et-propriete', titre: 'malloc, calloc et à qui appartient la mémoire' },
  mans: ['man 3 exec', 'man 3 strtok', 'man 7 environ'],
  comprendre: [
    { type: 'titre', id: 'argv', texte: 'argv, le premier char ** que tu connais' },
    {
      type: 'texte',
      texte: `Tu utilises un tableau de chaînes depuis ton premier \`main\`${N}: \`char **argv\`. C'est un tableau de **pointeurs**${N}; chaque case contient l'adresse d'une chaîne terminée par \`\\0\`. Pour savoir où il s'arrête, il y a \`argc\`, mais aussi une dernière case qui vaut \`NULL\`. Le man de \`exec\` le dit pour celui qui lance le programme${N}: «${N}The array of pointers must be terminated by a null pointer.${N}» Le standard C le garantit côté \`main\` (C11, 5.1.2.2.1, dans le [brouillon N1570](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf))${N}: «${N}argv[argc] shall be a null pointer.${N}» Le programme affiche \`argc\`, les deux arguments entre crochets, puis compare \`argv[3]\` à \`NULL\`. Regarde bien les espaces de la ligne de commande.`,
    },
    {
      type: 'prediction',
      id: 'argv-null',
      terminal: 'bash',
      commande: ARGV,
      placeholder: `Que vaut argc${N}? Que contiennent les crochets${N}?`,
      sortie: 'argc = 3\nargv[1] = [tripouille]\nargv[2] = [42]\nargv[3] == NULL vaut 1',
      surligner: ['argc = 3', 'argv[3] == NULL vaut 1'],
      explication: `\`argc\` vaut **3**${N}: \`./a.out\`, \`tripouille\` et \`42\`. Les espaces en trop n'ont produit aucun argument vide${N}: c'est le shell qui a découpé la ligne avant de lancer le programme, et il traite une suite d'espaces comme un seul séparateur. \`argv\` a donc **4** cases, la dernière à \`NULL\`. Un code qui parcourt \`argv\` peut s'arrêter sur ce \`NULL\` sans connaître \`argc\`${N}: c'est à ça que sert la terminaison. Le même programme lancé avec un seul argument lirait \`argv[2]\`, qui serait alors \`NULL\`, puis \`argv[3]\`, hors du tableau${N}: ne le fais pas.`,
      verif: { commande: ARGV, attendu: '(?<![\\s\\S])argc = 3\\nargv\\[1\\] = \\[tripouille\\]\\nargv\\[2\\] = \\[42\\]\\nargv\\[3\\] == NULL vaut 1\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet demande à ft_split' },
    {
      type: 'texte',
      texte: `Le prototype vient du sujet${N}: \`char **ft_split(char const *s, char c);\`. Sa description, au mot près${N}: «${N}Allocates memory (using malloc(3)) and returns an array of strings obtained by splitting 's' using the character 'c' as a delimiter. Each string in the returned array is allocated independently. The array of pointers itself is also allocated dynamically. The returned array must be NULL terminated.${N}» Le Return Value ajoute${N}: «${N}NULL if any allocation fails.${N}» puis «${N}The returned structure will be released using: 1) free() on each string in the array; 2) free() the array itself.${N}»`,
    },
    {
      type: 'texte',
      texte: `Trois choses à lire dans ces phrases. **Un bloc par chaîne, plus un bloc pour le tableau**${N}: pour N mots, N + 1 allocations, et le tableau a N + 1 cases, la dernière à \`NULL\`, comme \`argv\`. **La chaîne reçue est constante**${N}: \`s\` est un \`char const *\`, tu n'as pas le droit d'écrire dedans, et les chaînes du résultat sont des blocs à part, pas des morceaux de \`s\`. **free est autorisée**${N}: les External Function sont «${N}malloc, free${N}». Dans la partie 2, \`ft_split\` est la seule fonction à qui le sujet donne \`free\`. Le sujet ne dit pas comment découper (ce qu'est un mot, ce que donnent deux délimiteurs collés)${N}: on y revient dans la section «${N}Délimiteurs collés et chaînes vides${N}».`,
    },

    { type: 'titre', id: 'memoire', texte: 'Le dessin en mémoire' },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Sur papier',
          texte: `Le programme suivant ne découpe rien. Il alloue un tableau de 3 pointeurs, range dans les deux premières cases le résultat de \`strdup("tripouille")\` et \`strdup("42")\`, met \`NULL\` dans la troisième, et ne libère rien. Dessine les blocs du tas et les flèches. Un pointeur occupe \`sizeof(char *)\` octets${N}: combien d'octets pour chaque bloc${N}?`,
        },
        {
          titre: 'Rien n\'est libéré',
          texte: `Le programme affiche \`sizeof(char *)\` et les deux chaînes. On ne garde du rapport de valgrind que cette ligne et les lignes qui parlent de blocs perdus. Devine les tailles, et le classement des blocs.`,
          prediction: {
            id: 'tableau',
            terminal: 'bash',
            commande: TABLEAU,
            placeholder: `Quel bloc «${N}definitely${N}», lesquels «${N}indirectly${N}»${N}?`,
            sortie: `8 tripouille 42
==1== 38 (24 direct, 14 indirect) bytes in 1 blocks are definitely lost in loss record 3 of 3
==1==    definitely lost: 24 bytes in 1 blocks
==1==    indirectly lost: 14 bytes in 2 blocks`,
            surligner: ['38 (24 direct, 14 indirect)', 'indirectly lost: 14 bytes in 2 blocks'],
            explication: `Le tableau fait 3 × 8 = **24** octets${N}: il ne contient que des adresses, pas les lettres. Les chaînes font 11 et 3 octets (\`\\0\` compris), **14** en 2 blocs. Seul le tableau est «${N}definitely lost${N}»${N}: les chaînes ont encore un pointeur, mais rangé dans un bloc perdu, d'où «${N}indirectly lost${N}» (la [page sur l'allocation](/comprendre/libft/allocation-et-propriete) détaille ces catégories). \`sizeof(char *)\` vaut 8 sur toute machine 64 bits, x86_64 comme arm64. valgrind n'est en général pas disponible sous macOS${N}: lance-la au cluster.`,
            verif: { commande: TABLEAU, attendu: '(?<![\\s\\S])8 tripouille 42\\n==\\d+== 38 \\(24 direct, 14 indirect\\) bytes in 1 blocks are definitely lost in loss record 3 of 3\\n==\\d+== +definitely lost: 24 bytes in 1 blocks\\n==\\d+== +indirectly lost: 14 bytes in 2 blocks\\s*(?![\\s\\S])' },
          },
        },
        {
          titre: 'Seul le tableau est libéré',
          texte: `Même tableau, mais le programme fait \`free(t)\` avant de finir. Que devient le classement${N}?`,
          prediction: {
            id: 'tableau-seul',
            terminal: 'bash',
            commande: TABLEAU_SEUL,
            placeholder: 'Combien de blocs perdus, de quelle sorte',
            sortie: `==1== 3 bytes in 1 blocks are definitely lost in loss record 1 of 2
==1== 11 bytes in 1 blocks are definitely lost in loss record 2 of 2
==1==    definitely lost: 14 bytes in 2 blocks
==1==    indirectly lost: 0 bytes in 0 blocks`,
            surligner: ['definitely lost: 14 bytes in 2 blocks'],
            explication: `\`free(t)\` rend les 24 octets du tableau, **et seulement eux**${N}: \`free\` ne sait pas que ce bloc contient des adresses, il ne suit aucune flèche. Les deux chaînes n'ont plus aucun pointeur valide${N}: elles passent en «${N}definitely lost${N}». Libérer un \`char **\`, c'est N + 1 appels à \`free\`, pas un.`,
            verif: { commande: TABLEAU_SEUL, attendu: '(?<![\\s\\S])==\\d+== 3 bytes in 1 blocks are definitely lost in loss record 1 of 2\\n==\\d+== 11 bytes in 1 blocks are definitely lost in loss record 2 of 2\\n==\\d+== +definitely lost: 14 bytes in 2 blocks\\n==\\d+== +indirectly lost: 0 bytes in 0 blocks\\s*(?![\\s\\S])' },
          },
        },
      ],
    },

    { type: 'titre', id: 'echec', texte: 'Une allocation échoue au milieu' },
    {
      type: 'texte',
      texte: `«${N}NULL if any allocation fails${N}»${N}: **any**, n'importe laquelle, y compris la dernière chaîne, quand d'autres blocs (chaînes, tableau) sont déjà alloués. Relis le premier rapport${N}: si \`ft_split\` renvoie \`NULL\` à ce moment-là sans rien rendre, des blocs comme ces 38 octets sont perdus, et personne ne pourra les libérer${N}: l'appelant reçoit \`NULL\`, il ne connaît aucune de ces adresses. Le chapitre II du sujet dit «${N}Memory leaks will not be tolerated.${N}» La règle qui en sort${N}: avant de renvoyer \`NULL\`, ta fonction rend tout ce qu'elle a déjà alloué, chaînes **et** tableau. Comment tu le garantis, c'est ton choix de conception.`,
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Une allocation qui échoue ne s'observe pas en lançant ton programme normalement. Le mode \`--strict\` de [Francinette](https://github.com/xicodomingues/francinette) (outil archivé) fait échouer chaque \`malloc\` tour à tour et vérifie que tu renvoies \`NULL\` sans fuite${N}: la [page sur l'allocation](/comprendre/libft/allocation-et-propriete) le présente, dans la section «${N}malloc peut renvoyer NULL${N}». Avant de le lancer, fais l'exercice sur papier${N}: pour 3 mots, liste, pour chaque allocation qui pourrait échouer, les blocs déjà alloués à ce moment-là.`,
    },

    { type: 'titre', id: 'liberation', texte: 'Dans quel ordre libérer' },
    {
      type: 'texte',
      texte: `Le sujet donne l'ordre${N}: «${N}1) free() on each string in the array; 2) free() the array itself.${N}» Le programme fait l'inverse${N}: \`free(t)\`, puis \`free(t[0])\` et \`free(t[1])\`. On le lance sous valgrind, en ne gardant que les erreurs et leur adresse. Qu'est-ce qui cloche${N}?`,
    },
    {
      type: 'prediction',
      id: 'ordre',
      terminal: 'bash',
      commande: ORDRE,
      placeholder: `Quelle erreur, à quel endroit du bloc${N}?`,
      sortie: `==1== Invalid read of size 8
==1==  Address 0x4a8a040 is 0 bytes inside a block of size 24 free'd
==1== Invalid read of size 8
==1==  Address 0x4a8a048 is 8 bytes inside a block of size 24 free'd`,
      surligner: ['Invalid read of size 8', "0 bytes inside a block of size 24 free'd", '8 bytes inside'],
      explication: `Pour faire \`free(t[0])\`, il faut d'abord **lire** \`t[0]\`, une adresse de 8 octets rangée dans le tableau. Or le tableau vient d'être rendu${N}: c'est une lecture dans un bloc libéré, au début du bloc (\`0 bytes inside\`), puis 8 octets plus loin pour \`t[1]\`. Sous valgrind, le programme va quand même au bout. Lance-le ensuite sans valgrind${N}: c'est un comportement indéfini, ce que tu vois n'est pas garanti. Chez nous, il plante${N}: la glibc range ses propres données de gestion au début d'un bloc libéré, là où se trouvaient \`t[0]\` et \`t[1]\`. D'où l'ordre du sujet${N}: les chaînes d'abord, tant que le tableau qui contient leurs adresses existe encore.`,
      verif: { commande: ORDRE, attendu: "(?<![\\s\\S])==\\d+== Invalid read of size 8\\n==\\d+== +Address 0x[0-9A-Fa-f]+ is 0 bytes inside a block of size 24 free'd\\n==\\d+== Invalid read of size 8\\n==\\d+== +Address 0x[0-9A-Fa-f]+ is 8 bytes inside a block of size 24 free'd\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'conventions', texte: 'Délimiteurs collés et chaînes vides' },
    {
      type: 'texte',
      texte: `Que donne \`"a,,b"\` découpé par \`','\`${N}: deux mots, ou \`"a"\`, \`""\` et \`"b"\`${N}? Le sujet ne le dit pas. Les outils Unix ne sont pas d'accord entre eux. Le shell découpe le résultat d'une expansion non quotée (\`$s\`) selon la variable \`IFS\`${N}; \`set --\` range les champs obtenus dans \`$1\`, \`$2\`… et \`$#\` les compte${N}; \`set -f\` évite qu'un \`*\` soit remplacé par des noms de fichiers. D'abord avec \`IFS\` par défaut, qui sépare sur les espaces, puis avec \`IFS=","\`. Les parenthèses lancent chaque ligne dans un sous-shell${N}: ton shell garde son \`IFS\` et ses paramètres.`,
    },
    {
      type: 'prediction',
      id: 'shell',
      terminal: 'bash',
      commande: SHELL,
      placeholder: 'Deux nombres de champs, et les champs',
      sortie: '2\n[tripouille][42]\n6\n[][][a][][b][]',
      surligner: ['2', '6', '[][][a][][b][]'],
      explication: `Avec des **espaces**, les séparateurs collés, en tête et en fin ne produisent aucun champ vide${N}: **2** champs (c'est ce qui a donné \`argc = 3\` plus haut). Avec une **virgule**, chaque virgule sépare${N}: deux virgules collées encadrent un champ vide, d'où **6** champs, dont 4 vides. Après \`b\`, la première virgule ferme \`b\`, la seconde ferme un champ vide (le dernier \`[]\`) sans en ouvrir un septième${N}: c'est la règle POSIX, 6 champs et pas 7. Même découpage, deux conventions selon le délimiteur. Sous macOS, le terminal lance zsh, qui ne découpe pas \`$s\` de cette façon${N}: tape \`bash --posix\` avant d'essayer.`,
      verif: { commande: SHELL, attendu: '(?<![\\s\\S])2\\n\\[tripouille\\]\\[42\\]\\n6\\n\\[\\]\\[\\]\\[a\\]\\[\\]\\[b\\]\\[\\]\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `La libc a sa propre fonction de découpage, \`strtok\`, qui n'est **pas** \`ft_split\`. Son man${N}: «${N}a sequence of two or more contiguous delimiter bytes in the parsed string is considered to be a single delimiter, and that delimiter bytes at the start or end of the string are ignored. Put another way: the tokens returned by strtok() are always nonempty strings.${N}» Le programme appelle \`strtok\` trois fois sur une copie de \`",,tripouille,,42,,"\`, affiche les trois résultats, la position des deux mots dans la chaîne d'origine, puis la chaîne qui commence à l'indice 2.`,
    },
    {
      type: 'prediction',
      id: 'strtok',
      terminal: 'bash',
      commande: STRTOK,
      placeholder: `Les trois résultats, et que reste-t-il de la chaîne${N}?`,
      sortie: '[tripouille] [42] NULL\na - s = 2, b - s = 14\n[tripouille]',
      surligner: ['[tripouille] [42] NULL', 'a - s = 2, b - s = 14', '[tripouille]'],
      explication: `Deux mots, puis \`NULL\`${N}: aucune chaîne vide, comme le shell avec des espaces. Mais \`strtok\` n'alloue rien${N}: \`a\` et \`b\` pointent **dans** \`s\`, aux indices 2 et 14. Pour terminer chaque mot, elle écrit un \`\\0\` à la place du délimiteur qui le suit${N}: \`s + 2\` affiche maintenant \`tripouille\` seul. Son man le dit${N}: «${N}These functions modify their first argument.${N}» C'est pour ça qu'on lui donne une copie faite par \`strdup\`. \`ft_split\` reçoit un \`char const *\` et doit allouer chaque mot${N}: le résultat de \`strtok\` n'est ni de la même forme ni de la même provenance. \`strtok\` garde aussi la chaîne en cours dans un état interne entre deux appels (le man parle d'un «${N}static buffer${N}»)${N}: une seule chaîne à la fois.`,
      verif: { commande: STRTOK, attendu: '(?<![\\s\\S])\\[tripouille\\] \\[42\\] NULL\\na - s = 2, b - s = 14\\n\\[tripouille\\]\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Conventions des testers, pas règles du sujet.** Le [libftTester de Tripouille](https://github.com/Tripouille/libftTester) attend la convention de \`strtok\`${N}: \`"  tripouille  42  "\` découpé par \`' '\` donne \`{"tripouille", "42", NULL}\`, des délimiteurs collés, en tête ou en fin ne produisent **pas** de chaîne vide, \`""\` et \`"     "\` donnent un tableau qui ne contient que \`NULL\` (pas \`NULL\` tout court), et avec \`c = '\\0'\`, toute la chaîne est un seul mot. Le sujet ne dit rien de ces cas${N}: c'est une convention partagée par les testers, un correcteur peut en attendre une autre, et tu viens de voir des outils qui en suivent une autre. Choisis, et sache justifier ton choix en soutenance.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'strsep', texte: 'strsep, l\'autre convention' },
    {
      type: 'texte',
      texte: `La glibc a une seconde fonction de découpage, \`strsep\`, venue de BSD. Son man explique pourquoi${N}: elle a été «${N}introduced as a replacement for strtok(3), since the latter cannot handle empty fields.${N}» Le programme l'appelle trois fois sur une copie de \`"a,,b"\`.`,
    },
    {
      type: 'prediction',
      id: 'champs-vides',
      terminal: 'bash',
      commande: STRSEP,
      placeholder: 'Trois champs entre crochets',
      sortie: '[a] [] [b]',
      surligner: ['[a] [] [b]'],
      explication: `\`strsep\` garde le champ vide entre les deux virgules${N}: trois champs, comme le shell avec \`IFS=","\`. Dans la même libc, deux fonctions, deux conventions. Elle modifie aussi la chaîne qu'on lui donne. Elle existe sous macOS${N}; \`strtok\` et elle sont des fonctions de la libc, à ne pas appeler dans ta libft.`,
      verif: { commande: STRSEP, attendu: '(?<![\\s\\S])\\[a\\] \\[\\] \\[b\\]\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'environ', texte: 'environ, un autre tableau terminé par NULL' },
    {
      type: 'texte',
      texte: `Le man de \`environ\`${N}: «${N}The variable environ points to an array of pointers to strings called the "environment". The last pointer in this array has the value NULL.${N}» \`env -i\` lance le programme avec un environnement vide, auquel on ajoute deux variables. Le programme affiche \`environ[0]\`, \`environ[1]\`, et compare \`environ[2]\` à \`NULL\`.`,
    },
    {
      type: 'prediction',
      id: 'env-vide',
      terminal: 'bash',
      commande: ENVIRON,
      placeholder: `Deux chaînes et un 0 ou un 1${N}?`,
      sortie: '[LOGIN=marvin] [CAMPUS=paris] 1',
      surligner: ['[LOGIN=marvin] [CAMPUS=paris] 1'],
      explication: `Deux chaînes \`NOM=valeur\`, dans l'ordre donné à \`env\`, puis \`NULL\`${N}: la même forme que \`argv\` et que le résultat de \`ft_split\`. Sans \`env -i\`, ton environnement a des dizaines d'entrées, et rien d'autre que le \`NULL\` final ne dit où il s'arrête${N}: il n'y a pas d'\`envc\`. La variable globale \`environ\` sert ici à observer${N}; la norme interdit les globales dans ta libft.`,
      verif: { commande: ENVIRON, attendu: '(?<![\\s\\S])\\[LOGIN=marvin\\] \\[CAMPUS=paris\\] 1\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'tes-tests', texte: 'Tes tests' },
    {
      type: 'texte',
      texte: `Écris un petit \`main\` qui appelle ton \`ft_split\`, affiche chaque chaîne entre crochets (pour voir une chaîne vide ou un espace en trop) jusqu'au \`NULL\`, puis libère dans l'ordre du sujet. Compile avec \`-g\` et lance \`valgrind --leak-check=full\`${N}: \`ERROR SUMMARY: 0 errors\` et aucun bloc perdu. Avant chaque cas, écris sur papier le tableau attendu, la case \`NULL\` comprise${N}: une chaîne sans délimiteur, \`""\`, une chaîne faite seulement de délimiteurs, des délimiteurs en tête, en fin et collés, \`c = '\\0'\`. Compare ensuite au shell${N}: \`(s="ta chaîne"; set -f; set -- $s; echo "$#")\` compte les mots séparés par des espaces (\`set -f\` évite qu'un \`*\` soit remplacé par des noms de fichiers). Puis le [libftTester de Tripouille](https://github.com/Tripouille/libftTester), qui mesure aussi la taille de tes blocs (\`MOK\`), **après** tes propres tests.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** \`man 3 exec\`${N}: DESCRIPTION, les paragraphes sur \`argv\` et \`envp\`. \`man 3 strtok\`${N}: DESCRIPTION (la phrase sur «${N}nonempty tokens${N}») et BUGS. \`man 7 environ\`${N}: le premier paragraphe. En français, [Allouer de la mémoire en C${N}: malloc, sur codequoi](https://www.codequoi.com/malloc-allouer-memoire-en-c/) alloue un tableau de chaînes et le libère, sans rien découper.`,
    },
  ],
  verifie: [
    {
      question: `Dans \`main(int argc, char **argv)\`, que vaut \`argv[argc]\`${N}?`,
      options: ['Une chaîne vide', 'Un pointeur NULL', `N'importe quoi, la case est hors du tableau`],
      bonne: 1,
      explication: `Le standard C le garantit${N}: «${N}argv[argc] shall be a null pointer.${N}» \`argv\` a \`argc + 1\` cases.`,
      revoir: 'argv',
    },
    {
      question: `Le résultat de \`ft_split\` contient 4 chaînes. Combien d'appels à \`free\` faut-il pour tout libérer${N}?`,
      options: ['5', '4', '1'],
      bonne: 0,
      explication: `Chaque chaîne est «${N}allocated independently${N}», et le tableau aussi${N}: 4 + 1. La case \`NULL\` n'est pas un bloc.`,
      revoir: 'sujet',
    },
    {
      question: `Le tableau \`{"tripouille", "42", NULL}\` en x86_64${N}: combien d'octets pour le bloc du tableau lui-même${N}?`,
      options: ['14', '38', '24'],
      bonne: 2,
      explication: `3 pointeurs de 8 octets. Les 14 octets des chaînes sont dans deux autres blocs${N}; 38 est le total des trois.`,
      revoir: 'memoire',
    },
    {
      question: `Ton \`ft_split\` a déjà réussi trois allocations quand la quatrième échoue. D'après le sujet, que doit-il faire${N}?`,
      options: ['Renvoyer NULL tout de suite', `Libérer les deux chaînes et le tableau, puis renvoyer NULL`, 'Renvoyer le tableau avec les deux chaînes déjà faites'],
      bonne: 1,
      explication: `«${N}NULL if any allocation fails${N}», et les fuites ne sont pas tolérées${N}: personne d'autre ne connaît l'adresse de ces trois blocs.`,
      revoir: 'echec',
    },
    {
      question: `Pourquoi \`free(t)\` puis \`free(t[0])\` est-il faux${N}?`,
      options: ['free(t) a déjà libéré les chaînes', 'Il manque free(t[2])', `Il faut lire t[0] dans un bloc déjà libéré`],
      bonne: 2,
      explication: `\`free(t)\` ne rend que le tableau${N}; lire une case ensuite est une lecture dans un bloc libéré (valgrind${N}: \`Invalid read\`). \`t[2]\` vaut \`NULL\`, rien à libérer.`,
      revoir: 'liberation',
    },
    {
      question: `D'après la convention des testers, combien de chaînes contient \`ft_split("a,,b", ',')\`${N}?`,
      options: ['2', '3', '4'],
      bonne: 0,
      explication: `\`"a"\` et \`"b"\`${N}: pas de chaîne vide entre deux délimiteurs collés. Le sujet ne le précise pas${N}; \`strsep\` ou le shell avec \`IFS=","\` en trouveraient 3.`,
      revoir: 'conventions',
    },
    {
      question: `Que fait \`strtok\` à la chaîne qu'on lui passe${N}?`,
      options: ['Rien, elle alloue une copie de chaque mot', `Elle écrit des \\0 à la place de délimiteurs`, 'Elle la libère quand elle renvoie NULL'],
      bonne: 1,
      explication: `«${N}These functions modify their first argument.${N}» Les mots renvoyés pointent dans la chaîne d'origine.`,
      revoir: 'conventions',
    },
  ],
  defi: `Une fois ta libft écrite, ton correcteur te demande de changer la convention de ton \`ft_split\`${N}: garder les champs vides, comme \`strsep\`, pour que \`ft_split("a,,b", ',')\` donne \`{"a", "", "b", NULL}\`. Avant d'écrire, réponds sur papier${N}: combien de cases et combien d'allocations pour \`",a,"\`, et pour \`""\` (décide, et justifie)${N}? Ta libération en cas d'échec au milieu marche-t-elle encore quand une chaîne vide a été allouée${N}? Fais-le sans IA, dans une copie de \`ft_split.c\` à part, vérifie chaque cas avec valgrind, puis supprime ce fichier${N}: le sujet interdit de rendre des fichiers qui ne servent pas.`,
  precedent: { slug: 'allocation-et-propriete', titre: 'malloc, calloc et à qui appartient la mémoire' },
  suivant: { slug: 'nombres-et-texte', titre: `Nombres et texte${N}: atoi, itoa, putnbr_fd` },
}
