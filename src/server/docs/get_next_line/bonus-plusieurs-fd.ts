// Page « Bonus : plusieurs fd » : matiere dans docs/ressources/get_next_line-carte.md, concept 9, §1.4, §2.2, §2.3 et §5.B.7.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Citations : sujet v14.3 (chapitre VI), feuille de correction (partie bonus), open(2), getrlimit(2) et sysconf(3) de man-pages 5.10 (extraits au banc).
// Testers relus dans leur depot : Tripouille (3993f23 : tests/bonus.cpp, Makefile regle bonus_start), fsoares (francinette b828ca5 : bonus.c).
// Sous Rosetta, des fd sont deja ouverts dans chaque process : numeros.c compare les fd entre eux (==) et n'en affiche aucun.
// Les numeros 3, 4, 3 sont mesures sur un Mac a puce Apple et donnes en explication. 1024 et 200 dans `limites` sont des limites
// fixees par la commande (ulimit -n), pas des numeros de fd ; aucun numero de fd n'est affiche.
// Limite : la page pose les contraintes (une seule static, numeros recycles, limite par process) et la reference (getline sur deux FILE).
// Elle ne propose ni ne suggere aucune facon de ranger l'etat par fd, et ne dit pas quoi faire d'un etat quand un fd est ferme (§5.B.7 : renvoi).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const DEUX = `cd "$(mktemp -d)" && printf 'A1\\nA2\\nA3\\n' > a && printf 'B1\\nB2\\n' > b && cat > deux.c <<'EOF'
#define _GNU_SOURCE
#include <stdio.h>
#include <stdlib.h>

int	main(void)
{
	FILE	*f[2];
	char	*l;
	size_t	cap;
	int		i;

	f[0] = fopen("a", "r");
	f[1] = fopen("b", "r");
	if (f[0] == NULL || f[1] == NULL)
		return (1);
	l = NULL;
	cap = 0;
	i = 0;
	while (i < 6)
	{
		if (getline(&l, &cap, f[i % 2]) == -1)
			printf("%c : EOF\\n", "ab"[i % 2]);
		else
			printf("%c : %s", "ab"[i % 2], l);
		i++;
	}
	free(l);
	fclose(f[0]);
	fclose(f[1]);
	return (0);
}
EOF
cc -Wall -Wextra -Werror deux.c -o deux && ./deux`

const NUMEROS = `cd "$(mktemp -d)" && printf 'A1\\nA2\\n' > a && printf 'B1\\n' > b && cat > numeros.c <<'EOF'
#include <stdio.h>
#include <fcntl.h>
#include <unistd.h>

int	main(void)
{
	int		x;
	int		y;
	int		z;
	char	buf[3];

	x = open("a", O_RDONLY);
	y = open("a", O_RDONLY);
	if (x < 0 || y < 0)
		return (1);
	printf("x == y : %s\\n", x == y ? "oui" : "non");
	if (read(x, buf, 3) != 3)
		return (1);
	printf("read(x) : %.2s\\n", buf);
	if (read(y, buf, 3) != 3)
		return (1);
	printf("read(y) : %.2s\\n", buf);
	close(x);
	z = open("b", O_RDONLY);
	if (z < 0)
		return (1);
	printf("close(x) ; z = open(\\"b\\") ; z == x : %s\\n", z == x ? "oui" : "non");
	if (read(z, buf, 3) != 3)
		return (1);
	printf("read(z) : %.2s\\n", buf);
	close(y);
	close(z);
	return (0);
}
EOF
cc -Wall -Wextra -Werror numeros.c -o numeros && ./numeros`

const LIMITES = `cd "$(mktemp -d)" && cat > limites.c <<'EOF'
#include <stdio.h>
#include <string.h>
#include <errno.h>
#include <fcntl.h>
#include <limits.h>
#include <unistd.h>
#include <sys/resource.h>

int	main(void)
{
	struct rlimit	rl;
	int				fd;

#ifdef OPEN_MAX
	printf("OPEN_MAX              : %d\\n", OPEN_MAX);
#else
	printf("OPEN_MAX              : non defini\\n");
#endif
	if (getrlimit(RLIMIT_NOFILE, &rl) != 0)
		return (1);
	printf("RLIMIT_NOFILE souple  : %llu\\n", (unsigned long long)rl.rlim_cur);
	printf("sysconf(_SC_OPEN_MAX) : %ld\\n", sysconf(_SC_OPEN_MAX));
	fd = open("limites.c", O_RDONLY);
	while (fd >= 0)
		fd = open("limites.c", O_RDONLY);
	printf("open finit par echouer : %s\\n", strerror(errno));
	return (0);
}
EOF
cc -Wall -Wextra -Werror limites.c -o limites && (ulimit -n 1024 && ./limites) && echo "--- ulimit -n 200" && (ulimit -n 200 && ./limites)`

const COMPTER = `cd "$(mktemp -d)" && cat > jouet_bonus.c <<'EOF'
static int	compter(void);

static int	compter(void)
{
	static int	n;

	return (++n);
}

int	main(void)
{
	return (compter() - 1);
}
EOF
cc -Wall -Wextra -Werror -c jouet_bonus.c -o jouet_bonus.o
echo "grep : $(cat ./*bonus.c | grep -E 'static.*;' | wc -l)"
nm jouet_bonus.o`

export const bonusPlusieursFd: DocsPage = {
  projet: 'get_next_line',
  slug: 'bonus-plusieurs-fd',
  titre: `Bonus${N}: plusieurs fd`,
  intro: `Après cette page, tu sauras ce que demande le bonus (une seule variable \`static\`, plusieurs fd lus en alternance), quel comportement prendre pour référence, ce que deviennent les numéros de fd quand on ferme et rouvre, combien de fd un process peut avoir ouverts et où se décide cette limite, et comment compter tes \`static\`. La page pose les contraintes${N}: la façon d'y répondre est la tienne, et c'est elle que tu défendras.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'variables-static', titre: 'Les variables static' },
  mans: ['man 2 open', 'man 2 getrlimit', 'man 3 sysconf'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que demande le bonus' },
    {
      type: 'texte',
      texte: `Le chapitre VI a deux lignes. La première${N}: «${N}Develop get_next_line() using only one static variable.${N}» La seconde${N}: «${N}Your get_next_line() can manage multiple file descriptors at the same time. For example, if you are reading from file descriptors 3, 4, and 5, you should be able to read from a different file descriptor with each call, without losing track of the reading state of each file descriptor or returning a line from a different one.${N}» Le sujet le redit aussitôt${N}: fd 3, puis 4, puis 5, puis de nouveau 3, puis 4, «${N}and so forth${N}». Les fichiers bonus s'ajoutent aux fichiers obligatoires (la [Vue d'ensemble](/comprendre/get_next_line/vue-ensemble) en donne la liste), et le bonus n'est évalué que si l'obligatoire est parfait.`,
    },
    {
      type: 'texte',
      texte: `La feuille de correction en tire deux contrôles. «${N}Multiple fd reading${N}»${N}: refaire les tests de la partie obligatoire avec plusieurs fd, et «${N}Combine with a non-existing fd to check for errors.${N}» «${N}Single static variable${N}»${N}: «${N}Check the code and verify if there is indeed only one static variable.${N}» Le correcteur **lit** ton code. Rien, dans le sujet ni dans la feuille, ne fixe un nombre maximal de fd. Et ta fonction reçoit toujours la même chose qu'avant${N}: un seul \`int\`.`,
    },

    { type: 'titre', id: 'reference', texte: 'La référence : deux FILE lus en alternance' },
    {
      type: 'texte',
      texte: `La libc sait déjà lire plusieurs fichiers en alternance. \`deux.c\` ouvre deux fichiers avec \`fopen\`${N}: \`a\` contient \`A1\`, \`A2\`, \`A3\`${N}; \`b\` contient \`B1\`, \`B2\`. Il appelle \`getline\` six fois, une fois sur \`a\`, une fois sur \`b\`, et ainsi de suite, et affiche chaque ligne rendue (ou \`EOF\` quand \`getline\` rend -1).`,
    },
    {
      type: 'prediction',
      id: 'deux-file',
      terminal: 'bash',
      commande: DEUX,
      placeholder: `Quelles lignes sortent, dans quel ordre${N}? Que rend le sixième appel${N}?`,
      sortie: 'a : A1\nb : B1\na : A2\nb : B2\na : A3\nb : EOF',
      surligner: ['a : A2', 'b : EOF'],
      explication: `Chaque fichier reprend là où il s'était arrêté${N}: lire \`b\` entre deux lectures de \`a\` ne fait ni sauter ni répéter une ligne de \`a\`. Et la fin de \`b\` n'empêche pas \`a\` de continuer. C'est exactement le comportement que demande le bonus, et c'est ta référence pour tes tests${N}: ce qui sort de ta fonction, appelée dans le même ordre sur les mêmes fichiers, doit être ce qui sort ici (avec \`NULL\` à la place de \`EOF\`). Même sortie sur un Mac à puce Apple (observée). La différence${N}: \`getline\` reçoit un \`FILE *\`, un objet distinct pour chaque fichier ouvert. Ta fonction, elle, ne reçoit qu'un numéro.`,
      verif: { commande: DEUX, attendu: '(?<![\\s\\S])a : A1\\nb : B1\\na : A2\\nb : B2\\na : A3\\nb : EOF\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'numeros', texte: 'Un numéro de fd, et ce qu\'il désigne' },
    {
      type: 'texte',
      texte: `Ce numéro, d'où vient-il${N}? \`numeros.c\` ouvre **deux fois** le même fichier \`a\` (fd \`x\` et \`y\`), lit 3 octets sur chacun, ferme \`x\`, puis ouvre un autre fichier, \`b\` (fd \`z\`). Il n'affiche aucun numéro${N}: il les compare entre eux, avec \`==\`, et affiche ce que \`read\` a lu.`,
    },
    {
      type: 'prediction',
      id: 'meme-numero',
      terminal: 'bash',
      commande: NUMEROS,
      placeholder: `x et y sont-ils égaux${N}? Que lit y${N}? z a-t-il le numéro de x${N}?`,
      sortie: 'x == y : non\nread(x) : A1\nread(y) : A1\nclose(x) ; z = open("b") ; z == x : oui\nread(z) : B1',
      surligner: ['read(y) : A1', 'z == x : oui'],
      explication: `Deux \`open\` du même fichier donnent deux fd différents, chacun avec sa propre position${N}: \`y\` lit \`A1\` à son tour, pas \`A2\`. Pour ta fonction, ce sont deux sources distinctes${N}; le nom du fichier, elle ne le connaît pas. Ensuite, \`z\` reçoit le **même** numéro que \`x\`, pour un autre fichier. Le man de \`open\`${N}: le fd rendu «${N}will be the lowest-numbered file descriptor not currently open for the process${N}». Sur un Mac à puce Apple, \`x\` vaut 3, \`y\` 4, et \`z\` de nouveau 3 (mesuré, même sortie). Au banc, sous émulation, d'autres fd sont déjà ouverts au démarrage et les numéros sont plus grands${N}: c'est pour ça que le programme compare au lieu d'afficher.`,
      verif: { commande: NUMEROS, attendu: '(?<![\\s\\S])x == y : non\\nread\\(x\\) : A1\\nread\\(y\\) : A1\\nclose\\(x\\) ; z = open\\("b"\\) ; z == x : oui\\nread\\(z\\) : B1\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Un numéro ne désigne donc pas un fichier pour toujours${N}: entre deux appels de ta fonction, l'appelant peut fermer un fd et en obtenir un autre avec le même numéro, sans que ta fonction en soit prévenue. Ce que doit rendre ta fonction au premier appel sur ce nouveau fichier, le sujet ne le dit pas${N}; le test «${N}open, error, open${N}» de fsoares en fait une exigence, qui est une **convention de tester**. La page [Erreurs et fd invalides](/comprendre/get_next_line/erreurs-et-fd-invalides) détaille ce test et te propose de mesurer ce que fait ta propre fonction${N}: c'est le même cas, avec plusieurs fd ouverts en même temps.`,
    },

    { type: 'titre', id: 'limite', texte: 'Combien de fd un process peut-il ouvrir ?' },
    {
      type: 'texte',
      texte: `Le man de \`getrlimit\` décrit la limite \`RLIMIT_NOFILE\`${N}: «${N}This specifies a value one greater than the maximum file descriptor number that can be opened by this process. Attempts (open(2), pipe(2), dup(2), etc.) to exceed this limit yield the error EMFILE.${N}» Elle a deux valeurs${N}: la limite souple, «${N}the value that the kernel enforces${N}», et la limite dure, son plafond. Dans le shell, \`ulimit -n\` affiche la limite souple, et \`ulimit -n 1024\` la change pour ce shell et les programmes qu'il lance${N}; entre parenthèses, elle ne touche qu'un sous-shell, pas ton terminal.`,
    },
    {
      type: 'texte',
      texte: `\`limites.c\` affiche si la macro \`OPEN_MAX\` est définie par \`<limits.h>\`, la limite souple lue par \`getrlimit\`, et ce que rend \`sysconf(_SC_OPEN_MAX)\`. Puis il ouvre le même fichier jusqu'à ce que \`open\` échoue, et affiche pourquoi. Il est lancé deux fois, avec \`ulimit -n 1024\` puis \`ulimit -n 200\`${N}: ces deux nombres sont des limites choisies par la commande, pas des numéros de fd.`,
    },
    {
      type: 'prediction',
      id: 'ulimit-1024',
      terminal: 'bash',
      commande: LIMITES,
      placeholder: `OPEN_MAX est-il défini${N}? Que rend sysconf dans chaque cas${N}? Pourquoi open échoue-t-il${N}?`,
      sortie: 'OPEN_MAX              : non defini\nRLIMIT_NOFILE souple  : 1024\nsysconf(_SC_OPEN_MAX) : 1024\nopen finit par echouer : Too many open files\n--- ulimit -n 200\nOPEN_MAX              : non defini\nRLIMIT_NOFILE souple  : 200\nsysconf(_SC_OPEN_MAX) : 200\nopen finit par echouer : Too many open files',
      surligner: ['non defini', 'sysconf(_SC_OPEN_MAX) : 200', 'Too many open files'],
      explication: `\`open\` échoue avec \`EMFILE\` («${N}Too many open files${N}»), le man de \`open\` le dit${N}: «${N}The per-process limit on the number of open file descriptors has been reached${N}». La limite n'est pas une constante du système${N}: le même programme, sans être recompilé, s'arrête à 200 quand le shell le décide. \`sysconf(_SC_OPEN_MAX)\` suit la limite du moment. \`OPEN_MAX\`, lui, n'est pas défini par la glibc. Le man de \`sysconf\` donne la règle${N}: «${N}The constant will not be defined if the limit is unspecified.${N}» Sous Linux, la limite dépend du process. Sur un Mac à puce Apple, \`<limits.h>\` définit \`OPEN_MAX\` à 10240, et les lignes de \`RLIMIT_NOFILE\` et de \`sysconf\` y donnent aussi 1024, puis 200 (mesuré)${N}: la limite réelle peut être plus petite que la macro, ou plus grande si le shell la relève.`,
      verif: { commande: LIMITES, attendu: '(?<![\\s\\S])OPEN_MAX +: non defini\\nRLIMIT_NOFILE souple +: 1024\\nsysconf\\(_SC_OPEN_MAX\\) : 1024\\nopen finit par echouer : Too many open files\\n--- ulimit -n 200\\nOPEN_MAX +: non defini\\nRLIMIT_NOFILE souple +: 200\\nsysconf\\(_SC_OPEN_MAX\\) : 200\\nopen finit par echouer : Too many open files\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Deux conséquences. \`OPEN_MAX\` n'est pas une valeur sur laquelle compter${N}: aucun en-tête de la glibc ne le définit, et là où il existe, la limite réelle peut être au-dessus ou en dessous${N}; elle se lit à l'exécution, avec \`ulimit -n\` ou \`sysconf\`. Et \`sysconf\` comme \`getrlimit\` ne sont pas dans les fonctions autorisées (\`read\`, \`malloc\`, \`free\`)${N}: ils servent ici à regarder, pas à écrire ta fonction. Le sujet, lui, ne fixe aucun nombre${N}: combien de fd ta fonction suit en même temps, et pourquoi, c'est une question que ton correcteur peut te poser.`,
    },

    { type: 'titre', id: 'compter', texte: 'Compter ses static' },
    {
      type: 'texte',
      texte: `[gnlTester de Tripouille](https://github.com/Tripouille/gnlTester) affiche, au début de \`make b\`, une ligne \`[Static = …]\`. Elle sort de cette commande de son Makefile (règle \`bonus_start\`)${N}: \`cat ../*bonus.c | grep -E 'static.*;' | wc -l\`. Il n'affiche ni OK ni KO${N}: c'est un nombre, à toi de le lire. Le fichier jouet ci-dessous a une seule variable \`static\`, et une fonction \`static\` déclarée par un prototype avant sa définition. La commande compte ses \`static\` avec la même recherche que Tripouille (lancée dans le dossier du fichier), puis \`nm\` liste les symboles du \`.o\`.`,
    },
    {
      type: 'prediction',
      id: 'grep-contre-nm',
      terminal: 'bash',
      commande: COMPTER,
      placeholder: `Quel nombre affiche grep${N}? Combien de variables dans nm${N}?`,
      sortie: 'grep : 2\n0000000000000000 t compter\n000000000000001f T main\n0000000000000000 b n.0',
      surligner: ['grep : 2', 'b n.0'],
      explication: `\`grep\` compte 2${N}: la ligne de la variable, et celle du **prototype**, qui contient \`static\` et finit par \`;\`. La ligne de la définition, sans \`;\`, n'est pas comptée. Ce nombre n'est donc pas un nombre de variables. \`nm\` sépare les deux${N}: \`t compter\` est une fonction, \`b n.0\` la seule variable de durée statique. Une fonction \`static\` n'est pas une variable \`static\`${N}: le bonus ne limite que les variables. La page [Les variables static](/comprendre/get_next_line/variables-static) explique les lettres et les noms (avec clang et sur un Mac à puce Apple, la variable s'appelle \`compter.n\` ou \`_compter.n\`). Sur un Mac à puce Apple, \`wc -l\` ajoute des espaces devant le 2 (observé)${N}; Tripouille les retire avec \`xargs\`.`,
      verif: { commande: COMPTER, attendu: '(?<![\\s\\S])grep : 2\\n[0-9a-f]{16} t compter\\n[0-9a-f]{16} T main\\n[0-9a-f]{16} b n\\.[0-9]+\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'testers', texte: 'Ce que lancent les testers' },
    {
      type: 'texte',
      texte: `gnlTester, commande \`make b\` (fichier \`tests/bonus.cpp\`)${N}: trois fichiers aux lignes de 41, 42 et 43 caractères, ouverts l'un après l'autre et lus en alternance, puis un quatrième fichier d'une seule ligne vide${N}; entre deux lectures valides, un appel sur un fd jamais ouvert (1000, puis 1001, et ainsi de suite jusqu'à 1007), qui doit rendre \`NULL\`${N}; un contrôle des fuites après chaque groupe. C'est le «${N}Combine with a non-existing fd${N}» de la feuille. Les fichiers ne sont jamais fermés.`,
    },
    {
      type: 'texte',
      texte: `fsoares, dans [Francinette](https://github.com/xicodomingues/francinette) (fichier \`bonus.c\`, \`BUFFER_SIZE\` 1, 10 et 1000000)${N}: le même fichier ouvert deux fois et lu en alternance${N}; le même fichier ouvert trois fois, mêlé à un quatrième fichier dont la première ligne fait 20${N}000 caractères${N}; et le test «${N}open, error, open${N}» vu plus haut. En mode strict, à \`BUFFER_SIZE=10\` seulement, il ouvre des fichiers jusqu'au fd 1000, ou jusqu'à ce que \`open\` échoue, puis lit une ligne sur chacun.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `**Avant d'écrire.** Réponds à ces questions, par écrit, avant de toucher à ton code${N}: qu'est-ce qui, dans ce que reçoit ta fonction, distingue un fichier d'un autre${N}? Où vivra l'état de chaque fd, avec une seule \`static\`${N}? Que se passe-t-il pour toi quand l'appelant ferme un fd et en rouvre un autre au même numéro${N}? Ta fonction doit-elle marcher pareil sur un fichier, un pipe et stdin${N}? Ce sont les questions de la soutenance${N}; la page ne donne pas de réponse, il y en a plusieurs de défendables.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** \`man 2 open\`${N}: le deuxième paragraphe de DESCRIPTION (le numéro rendu) et \`EMFILE\` dans ERRORS. \`man 2 getrlimit\`${N}: le début de DESCRIPTION (limites souple et dure) et \`RLIMIT_NOFILE\`. \`man 3 sysconf\`${N}: DESCRIPTION, puis \`OPEN_MAX - _SC_OPEN_MAX\`. En ligne, les versions du banc${N}: [open(2)](https://manpages.ubuntu.com/manpages/jammy/man2/open.2.html), [getrlimit(2)](https://manpages.ubuntu.com/manpages/jammy/man2/getrlimit.2.html), [sysconf(3)](https://manpages.ubuntu.com/manpages/jammy/man3/sysconf.3.html).`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'ton-code', texte: 'Sur ton propre code' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Une seule static', texte: `\`cc -Wall -Wextra -Werror -D BUFFER_SIZE=42 -c get_next_line_bonus.c get_next_line_utils_bonus.c\`, puis \`nm\` sur les deux \`.o\`. Compte les lignes en \`b\`, \`d\` (ou \`B\`, \`D\`, \`C\`)${N}: il doit y en avoir une seule, tous fichiers confondus. Lance aussi la commande de Tripouille, et explique l'écart s'il y en a un.` },
        { titre: 'La référence', texte: `Reprends \`deux.c\` avec tes propres fichiers (lignes vides, dernière ligne sans \`\\n\`, une ligne plus longue que ton \`BUFFER_SIZE\`), puis écris un \`main\` qui appelle ta fonction dans le même ordre sur les mêmes fichiers. Les deux sorties doivent être identiques, \`NULL\` à la place de \`EOF\`. Essaie trois fichiers dans l'ordre du sujet (3, 4, 5, 3, 4…), puis un ordre irrégulier.` },
        { titre: 'Le même fichier deux fois', texte: `Ouvre le même fichier deux fois et alterne${N}: chaque fd doit rendre toutes les lignes, depuis le début.` },
        { titre: 'Un fd qui n\'existe pas', texte: `Intercale entre tes lectures un appel sur 42, puis sur -1${N}: \`NULL\` à chaque fois, et les autres fd continuent sans rien perdre. Lance le tout sous \`valgrind --leak-check=full --show-leak-kinds=all\` ([Mémoire et fuites](/comprendre/get_next_line/memoire-et-fuites)), avec \`-D BUFFER_SIZE=1\`, \`=42\` et \`=10000000\`.` },
        { titre: 'Beaucoup de fd', texte: `Dans un sous-shell avec \`ulimit -n 1024\`, ouvre autant de fichiers que possible et lis une ligne de chacun, dans l'ordre d'ouverture, puis une autre dans l'ordre inverse. Note ce qui se passe et sache l'expliquer.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Les fd 0 à 4 sont ouverts. Le programme ferme le fd 3, puis appelle \`open\`. Quel numéro rend \`open\`${N}?`,
      options: [`5, le suivant du plus grand ouvert`, `3, le plus petit numéro libre`, `Un numéro libre choisi par le noyau`],
      bonne: 1,
      explication: `«${N}the lowest-numbered file descriptor not currently open for the process${N}»${N}: 3 est libre et c'est le plus petit. Le nouveau fichier porte l'ancien numéro.`,
      revoir: 'numeros',
    },
    {
      question: `Sous Linux, avec la glibc, \`<limits.h>\` définit-il \`OPEN_MAX\`${N}?`,
      options: [`Non${N}: la limite dépend du process`, `Oui, à 1024, la limite par défaut`, `Oui, à 10240, comme sur un Mac à puce Apple`],
      bonne: 0,
      explication: `«${N}The constant will not be defined if the limit is unspecified.${N}» La limite se lit à l'exécution, avec \`sysconf(_SC_OPEN_MAX)\` ou \`getrlimit\`.`,
      revoir: 'limite',
    },
    {
      question: `Après \`ulimit -n 200\` dans un sous-shell, que rend \`sysconf(_SC_OPEN_MAX)\` dans un programme lancé par ce sous-shell${N}?`,
      options: [`10240, la valeur d'\`OPEN_MAX\``, `1024, une valeur fixe de Linux`, `200, la limite souple du moment`],
      bonne: 2,
      explication: `\`sysconf(_SC_OPEN_MAX)\` suit la limite souple \`RLIMIT_NOFILE\`, que \`ulimit -n\` vient de changer. \`OPEN_MAX\` n'est pas défini par la glibc, et la limite n'est pas une constante de Linux.`,
      revoir: 'limite',
    },
    {
      question: `Un fichier bonus a une variable \`static\`, et une fonction \`static\` avec son prototype puis sa définition. Que compte \`grep -E 'static.*;' | wc -l\`${N}?`,
      options: [`1, la seule variable`, `2, la variable et le prototype`, `3, toutes les lignes avec static`],
      bonne: 1,
      explication: `La ligne de la définition n'a pas de \`;\`${N}; celle du prototype en a un. \`nm\` sépare les fonctions (\`t\`) des variables (\`b\`, \`d\`).`,
      revoir: 'compter',
    },
    {
      question: `Le même fichier est ouvert deux fois, en \`x\` puis en \`y\`. Après un \`read\` de 3 octets sur \`x\`, que lit un \`read\` de 3 octets sur \`y\`${N}?`,
      options: [`Les mêmes 3 octets${N}: chaque fd a sa position`, `Les 3 suivants${N}: le fichier a une position`, `Rien${N}: un fichier ne s'ouvre qu'une fois`],
      bonne: 0,
      explication: `Deux \`open\` donnent deux fd, chacun avec sa propre position. Pour ta fonction, ce sont deux sources distinctes${N}: fsoares le teste.`,
      revoir: 'numeros',
    },
  ],
  defi: `Modification de soutenance${N}: ton correcteur change seulement ton \`main\`. Il lance ton programme avec \`./a.out < f\` et mêle stdin à deux fichiers ouverts normalement, dans un ordre irrégulier qu'il choisit (par exemple stdin, a, a, b, stdin, b, a…). Ta fonction rend-elle les bonnes lignes, comparées à celles de \`getline\` dans le même ordre${N}? Et si stdin devient un pipe (\`cat f | ./a.out\`)${N}? S'il y a une différence, d'où vient-elle${N}? Fais-le sans IA, en quelques minutes${N}; la page [File descriptors et read](/comprendre/get_next_line/fd-et-read) montre ce que \`read\` rend sur un pipe.`,
  precedent: { slug: 'erreurs-et-fd-invalides', titre: 'Erreurs et fd invalides' },
  suivant: null,
}
