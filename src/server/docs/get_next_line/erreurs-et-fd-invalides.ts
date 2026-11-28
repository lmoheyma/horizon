// Page « Erreurs et fd invalides » : matiere dans docs/ressources/get_next_line-carte.md, concept 8, §2.3, §5.B.1 et §5.B.7.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Citations : sujet v14.3, read(2) et open(2) de man-pages 5.10 (extraits au banc). fsoares (francinette b828ca5 : tester.c, test « read_error.txt »,
// file_utils.c) et Tripouille (3993f23 : tests/mandatory.cpp, « Invalid fd ») relus dans leur depot.
// Sous Rosetta, des fd sont deja ouverts dans chaque process : aucun programme n'affiche un numero de fd (42 est une entree, jamais ouvert).
// Erreur de read en cours de route : provoquee par close(fileno(f)) sous un FILE (annexe A, erreur.c), rapide et sans course.
// §5.B.1 : trois comportements (glibc, libc d'Apple mesuree sur l'hote le 2026-11-02, fsoares = convention de tester), la page ne tranche pas
// et ne dit jamais ce que le code doit faire de ce qu'il a deja lu. §5.B.7 : fd ferme puis rouvert = convention de tester.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const FDS = `cd "$(mktemp -d)" && printf 'un\\n' > f && cat > fds.c <<'EOF'
#include <stdio.h>
#include <string.h>
#include <errno.h>
#include <fcntl.h>
#include <unistd.h>

static void	essai(const char *nom, int fd, size_t n)
{
	char	buf[8];
	ssize_t	r;

	errno = 0;
	r = read(fd, buf, n);
	if (r == -1)
		printf("%-20s -> -1 (%s)\\n", nom, strerror(errno));
	else
		printf("%-20s -> %zd\\n", nom, r);
}

int	main(int argc, char **argv)
{
	int	fd;

	if (argc != 2)
		return (1);
	if (argv[1][0] == 'a')
	{
		essai("fd -1", -1, 8);
		essai("fd 42", 42, 8);
		fd = open("f", O_RDONLY);
		close(fd);
		essai("fd ferme", fd, 8);
		fd = open("f", O_WRONLY);
		essai("ouvert en O_WRONLY", fd, 8);
		close(fd);
		essai("fd 42, count 0", 42, 0);
	}
	else
	{
		fd = open(".", O_RDONLY);
		printf("open(\\".\\")            -> %s\\n", fd >= 0 ? "un fd valide" : strerror(errno));
		essai("read sur \\".\\"", fd, 8);
		close(fd);
		fd = open("absent", O_RDONLY);
		printf("open(\\"absent\\")       -> %d (%s)\\n", fd, strerror(errno));
		fd = open("/dev/null", O_RDONLY);
		essai("read sur /dev/null", fd, 8);
		close(fd);
	}
	return (0);
}
EOF
cc -Wall -Wextra -Werror fds.c -o fds`

const FDS_A = `${FDS}
./fds a`

const FDS_B = `${FDS}
./fds b`

const ERREUR = `cd "$(mktemp -d)" && printf 'A1\\nA2\\nA3\\n' > f && cat > erreur.c <<'EOF'
#define _GNU_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <errno.h>
#include <unistd.h>

static void	montrer(const char *l, ssize_t r)
{
	ssize_t	i;

	printf(" [");
	i = 0;
	while (i < r)
	{
		if (l[i] == '\\n')
			printf("\\\\n");
		else
			printf("%c", l[i]);
		i++;
	}
	printf("]");
}

int	main(int argc, char **argv)
{
	FILE	*f;
	char	*l;
	size_t	cap;
	ssize_t	r;
	char	tampon[64];

	f = fopen("f", "r");
	if (f == NULL)
		return (1);
	if (argc > 1)
		setvbuf(f, tampon, _IOFBF, atoi(argv[1]));
	l = NULL;
	cap = 0;
	r = getline(&l, &cap, f);
	printf("getline -> %zd", r);
	montrer(l, r);
	printf("\\nclose(fileno(f))\\n");
	close(fileno(f));
	errno = 0;
	r = 0;
	while (r != -1)
	{
		r = getline(&l, &cap, f);
		printf("getline -> %zd", r);
		if (r != -1)
			montrer(l, r);
		printf(" ferror %d", ferror(f));
		if (r == -1)
			printf(" (%s)", strerror(errno));
		printf("\\n");
	}
	free(l);
	fclose(f);
	return (0);
}
EOF
cc -Wall -Wextra -Werror erreur.c -o erreur`

const DEFAUT_ET_4 = `${ERREUR}
./erreur
echo "--- tampon de 4 octets"
./erreur 4`

const HUIT = `${ERREUR}
./erreur 8`

export const erreursEtFdInvalides: DocsPage = {
  projet: 'get_next_line',
  slug: 'erreurs-et-fd-invalides',
  titre: 'Erreurs et fd invalides',
  intro: `Après cette page, tu sauras ce que rend \`read\` sur un fd où l'on ne peut pas lire (-1, 42, un fd fermé, un fd ouvert en écriture seule, un répertoire), pourquoi \`/dev/null\` n'est pas une erreur, et ce que font trois références quand \`read\` échoue au milieu d'un fichier, après des lectures réussies. Le sujet ne tranche pas ce dernier cas${N}: c'est à toi de choisir, et de savoir défendre ton choix.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'fd-et-read', titre: 'File descriptors et read' },
  mans: ['man 2 read', 'man 2 open'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que dit le sujet' },
    {
      type: 'texte',
      texte: `Le tableau du sujet, à la ligne Return Value${N}: «${N}NULL: there is nothing else to read, or an error occurred${N}». Et plus bas${N}: «${N}If there is nothing left to read or if an error occurs, it should return NULL.${N}» La feuille de correction prend le fd 42 comme exemple de fd «${N}on which it is not possible to read${N}» (la [Vue d'ensemble](/comprendre/get_next_line/vue-ensemble) cite tout le bloc). Ta fonction ne reçoit qu'un entier${N}: c'est par le retour de \`read\` qu'elle apprend qu'un fd est inutilisable. Reste à savoir quels fd donnent -1, et lesquels n'en donnent pas.`,
    },

    { type: 'titre', id: 'ebadf', texte: 'EBADF : pas de fd, ou pas en lecture' },
    {
      type: 'texte',
      texte: `\`fds.c\` appelle \`read\` sur des fd où l'on ne peut pas lire et affiche le retour, avec le message de \`errno\` quand c'est -1. Avec l'argument \`a\`${N}: le fd -1${N}; le fd 42, jamais ouvert${N}; un fd ouvert puis fermé${N}; un fd ouvert en écriture seule (\`O_WRONLY\`)${N}; enfin le fd 42 avec un \`count\` de 0. Le programme n'affiche aucun numéro de fd.`,
    },
    {
      type: 'prediction',
      id: 'cinq-fd',
      terminal: 'bash',
      commande: FDS_A,
      placeholder: `Que rend read dans chacun des cinq cas, et avec quel message${N}?`,
      sortie: 'fd -1                -> -1 (Bad file descriptor)\nfd 42                -> -1 (Bad file descriptor)\nfd ferme             -> -1 (Bad file descriptor)\nouvert en O_WRONLY   -> -1 (Bad file descriptor)\nfd 42, count 0       -> -1 (Bad file descriptor)',
      surligner: ['-1 (Bad file descriptor)'],
      explication: `Cinq fois -1, cinq fois \`EBADF\`, et pas de crash${N}: \`read\` ne plante pas sur un mauvais fd, il le signale. Le man de \`read\`, section ERRORS${N}: «${N}EBADF fd is not a valid file descriptor or is not open for reading.${N}» -1 et 42 ne sont pas des fd ouverts${N}; un fd fermé ne l'est plus${N}; un fd en \`O_WRONLY\` est ouvert, mais «${N}not open for reading${N}». Pour \`count\` à 0, le man reste prudent${N}: «${N}If count is zero, read() may detect the errors described below.${N}» Ici l'erreur est détectée, sous Linux comme sur un Mac à puce Apple (même sortie, observée). Sur un fd valide, \`read\` avec 0 rend 0${N}: la page [BUFFER_SIZE](/comprendre/get_next_line/buffer-size) le montre.`,
      verif: { commande: FDS_A, attendu: '(?<![\\s\\S])fd -1 +-> -1 \\(Bad file descriptor\\)\\nfd 42 +-> -1 \\(Bad file descriptor\\)\\nfd ferme +-> -1 \\(Bad file descriptor\\)\\nouvert en O_WRONLY +-> -1 \\(Bad file descriptor\\)\\nfd 42, count 0 +-> -1 \\(Bad file descriptor\\)\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Les testers essaient ces cas dès leur premier groupe de tests. [gnlTester de Tripouille](https://github.com/Tripouille/gnlTester)${N}: les fd 1000 et -1, puis un fd fermé. fsoares, dans [Francinette](https://github.com/xicodomingues/francinette)${N}: -1, 100, puis un fd fermé. Le fd ouvert en écriture seule, aucun des deux ne l'essaie${N}: à toi de le faire.`,
    },

    { type: 'titre', id: 'repertoire', texte: 'Un répertoire, un fichier absent, /dev/null' },
    {
      type: 'texte',
      texte: `Avec l'argument \`b\`, \`fds.c\` ouvre le répertoire courant \`.\` en lecture et essaie d'y lire${N}; puis ouvre un fichier qui n'existe pas${N}; puis lit \`/dev/null\`.`,
    },
    {
      type: 'prediction',
      id: 'trois-ouvertures',
      terminal: 'bash',
      commande: FDS_B,
      placeholder: `open(".") réussit-il${N}? Et read${N}? Que rend read sur /dev/null${N}?`,
      sortie: 'open(".")            -> un fd valide\nread sur "."         -> -1 (Is a directory)\nopen("absent")       -> -1 (No such file or directory)\nread sur /dev/null   -> 0',
      surligner: ['un fd valide', '-1 (Is a directory)', '-> 0'],
      explication: `\`open(".", O_RDONLY)\` **réussit**${N}: un répertoire s'ouvre en lecture. C'est \`read\` qui échoue, avec une autre erreur${N}: «${N}EISDIR fd refers to a directory.${N}» Voilà un fd valide où l'on ne peut pas lire. \`open\` sur un fichier absent rend -1 (\`ENOENT\`)${N}: un \`main\` qui ne teste pas ce retour passe -1 à ta fonction, et l'on retombe sur le premier cas. Enfin, \`/dev/null\` n'est **pas** une erreur${N}: \`read\` rend 0, la fin de fichier, comme sur un fichier vide (la page [File descriptors et read](/comprendre/get_next_line/fd-et-read) le lit aussi sur stdin). Ta fonction rend \`NULL\` dans les deux cas, mais pas pour la même raison${N}: «${N}nothing left to read${N}» d'un côté, «${N}an error occurred${N}» de l'autre. Même sortie sur un Mac à puce Apple (observée).`,
      verif: { commande: FDS_B, attendu: '(?<![\\s\\S])open\\("\\."\\) +-> un fd valide\\nread sur "\\." +-> -1 \\(Is a directory\\)\\nopen\\("absent"\\) +-> -1 \\(No such file or directory\\)\\nread sur /dev/null +-> 0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'en-cours', texte: 'Une erreur après des lectures réussies' },
    {
      type: 'texte',
      texte: `Jusqu'ici, \`read\` échouait dès le premier appel. Mais une erreur peut aussi arriver **au milieu** d'un fichier, alors que des appels précédents ont réussi. Le man de \`read\` en cite plusieurs${N}: «${N}EIO I/O error.${N}», par exemple «${N}a low-level I/O error while reading from a disk or tape${N}»${N}; «${N}EINTR The call was interrupted by a signal before any data was read${N}»${N}; ou un fd fermé entre deux lectures par une autre partie du programme. À ce moment-là, des octets ont peut-être déjà été lus sans avoir encore été rendus. Le sujet dit de rendre \`NULL\` «${N}if an error occurs${N}», et que la ligne rendue «${N}should include the terminating \\n character, except when the end of the file is reached and the file does not end with a \\n character${N}». Il ne dit pas ce que deviennent les octets déjà lus.`,
    },
    {
      type: 'texte',
      texte: `Regardons ce que fait la libc avec \`getline\`. Au banc, la façon la plus simple de provoquer cette erreur est de fermer le fd **sous** un \`FILE\`${N}: \`erreur.c\` ouvre un fichier de trois lignes (\`A1\`, \`A2\`, \`A3\`) avec \`fopen\`, lit une ligne, appelle \`close(fileno(f))\`, puis appelle \`getline\` jusqu'à -1. Le prochain \`read\` que fera la libc rendra donc -1, \`EBADF\`. Entre crochets, la ligne rendue (\`\\n\` affiché tel quel)${N}; \`ferror\` dit si le \`FILE\` a déjà rencontré une erreur. Premier lancement avec le tampon de stdio par défaut, second avec un tampon de 4 octets (\`setvbuf\`)${N}: la libc ne lit alors que 4 octets à la fois.`,
    },
    {
      type: 'prediction',
      id: 'close-sous-file',
      terminal: 'bash',
      commande: DEFAUT_ET_4,
      placeholder: `Après le close, getline rend-il encore des lignes${N}? Et avec un tampon de 4 octets${N}?`,
      sortie: 'getline -> 3 [A1\\n]\nclose(fileno(f))\ngetline -> 3 [A2\\n] ferror 0\ngetline -> 3 [A3\\n] ferror 0\ngetline -> -1 ferror 1 (Bad file descriptor)\n--- tampon de 4 octets\ngetline -> 3 [A1\\n]\nclose(fileno(f))\ngetline -> 1 [A] ferror 1\ngetline -> -1 ferror 1 (Bad file descriptor)',
      surligner: ['[A2\\n] ferror 0', '[A3\\n] ferror 0', 'getline -> 1 [A] ferror 1'],
      explication: `Avec le tampon par défaut, le premier \`read\` de la libc a pris les 9 octets du fichier d'un coup. \`A2\` et \`A3\` sont servis depuis ce tampon, sans nouveau \`read\`${N}: le \`close\` ne les a pas perdus. L'erreur n'apparaît que lorsque la libc a besoin de lire à nouveau${N}: -1, \`EBADF\`. Avec 4 octets, le premier \`read\` avait pris \`A1\\nA\`. L'appel suivant tente de lire la suite, échoue (\`ferror\` passe à 1 **pendant** cet appel), et rend quand même le \`A\` qu'il avait${N}: 1 octet, **sans** \`\\n\`. Puis -1. Sur un Mac à puce Apple, avec la libc d'Apple (même programme, observé)${N}: la première partie est identique, mais avec 4 octets, l'appel qui suit le \`close\` rend directement -1, \`ferror\` à 1${N}: le \`A\` n'est jamais rendu.`,
      verif: { commande: DEFAUT_ET_4, attendu: '(?<![\\s\\S])getline -> 3 \\[A1\\\\n\\]\\nclose\\(fileno\\(f\\)\\)\\ngetline -> 3 \\[A2\\\\n\\] ferror 0\\ngetline -> 3 \\[A3\\\\n\\] ferror 0\\ngetline -> -1 ferror 1 \\(Bad file descriptor\\)\\n--- tampon de 4 octets\\ngetline -> 3 \\[A1\\\\n\\]\\nclose\\(fileno\\(f\\)\\)\\ngetline -> 1 \\[A\\] ferror 1\\ngetline -> -1 ferror 1 \\(Bad file descriptor\\)\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'trois', texte: 'Trois comportements, aucun imposé' },
    {
      type: 'texte',
      texte: `Deux libc, deux réponses. La glibc (Linux) rend les lignes complètes déjà lues, puis le morceau incomplet sans \`\\n\`, puis -1. La libc d'Apple rend les lignes complètes déjà lues, puis -1${N}: le morceau incomplet est perdu. Les deux gardent les lignes complètes${N}; elles divergent sur le morceau.`,
    },
    {
      type: 'texte',
      texte: `Le troisième comportement vient d'un tester. Le test \`read_error.txt\` de fsoares (fichier \`tester.c\`) lit un fichier de quatre lignes de 11 octets, \`aaaaaaaaaa\\n\` à \`dddddddddd\\n\`. Avec un \`BUFFER_SIZE\` de 100 au plus, il lit les deux premières lignes, puis fait rendre -1 au \`read\` suivant (il remplace \`read\` par le sien) et attend \`NULL\`. Il ferme alors le fd, rouvre le même fichier, et attend les quatre lignes **depuis le début**, puis \`NULL\`. En cas d'échec, il note dans son fichier d'erreurs${N}: «${N}You should clear the static buffer when a call to read returns -1${N}». À \`BUFFER_SIZE=10\`, on ne lit pas 22 octets sans avoir déjà lu une partie de la troisième ligne${N}: ce test refuse donc aussi bien le morceau que rend la glibc que tout reste de l'ancien fichier après la réouverture. C'est une **convention de tester**${N}: le sujet ne l'écrit nulle part.`,
    },
    {
      type: 'texte',
      texte: `La réouverture compte, parce que les numéros de fd se recyclent. Le man de \`open\`${N}: le fd rendu «${N}will be the lowest-numbered file descriptor not currently open for the process${N}». Un fd tout juste fermé revient donc souvent au \`open\` suivant, avec le même numéro, pour un tout autre fichier. Ta fonction ne voit que ce numéro. Ce qu'elle doit en conclure, le sujet ne le dit pas non plus${N}: là encore, l'exigence de fsoares est une **convention de tester**. La page [Bonus${N}: plusieurs fd](/comprendre/get_next_line/bonus-plusieurs-fd) revient sur ces numéros recyclés.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `**Un choix à défendre.** Le comportement de la glibc, celui de la libc d'Apple, celui qu'exige fsoares${N}: aucun n'est imposé par le sujet, qui ne parle pas des octets déjà lus. Choisis le tien, essaie-le, et prépare tes réponses pour la soutenance${N}: que rend ta fonction à l'appel où \`read\` échoue${N}? Et à l'appel suivant${N}? Que deviennent les octets déjà lus${N}? Si le même numéro de fd revient pour un autre fichier, que sort-il au premier appel${N}? Et pourquoi as-tu voulu ce comportement${N}? Un KO de fsoares sur ce test n'est pas un 0 automatique, mais «${N}le tester passe${N}» n'est pas non plus une justification.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** \`man 2 read\`${N}: RETURN VALUE, puis ERRORS (\`EBADF\`, \`EINTR\`, \`EIO\`, \`EISDIR\`), et le paragraphe sur \`count\` à 0 dans DESCRIPTION. \`man 2 open\`${N}: le deuxième paragraphe de DESCRIPTION, sur le numéro rendu. En ligne, les versions du banc${N}: [read(2)](https://manpages.ubuntu.com/manpages/jammy/man2/read.2.html), [open(2)](https://manpages.ubuntu.com/manpages/jammy/man2/open.2.html).`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'huit', texte: 'Un tampon de 8 octets' },
    {
      type: 'texte',
      texte: `Même programme, même fichier de 9 octets, mais un tampon de 8. Avant de lancer, demande-toi ce que contient le tampon quand le fd est fermé.`,
    },
    {
      type: 'prediction',
      id: 'huit-octets',
      terminal: 'bash',
      commande: HUIT,
      placeholder: `Quelles lignes sortent après le close, et avec quel ferror${N}?`,
      sortie: 'getline -> 3 [A1\\n]\nclose(fileno(f))\ngetline -> 3 [A2\\n] ferror 0\ngetline -> 2 [A3] ferror 1\ngetline -> -1 ferror 1 (Bad file descriptor)',
      surligner: ['[A2\\n] ferror 0', 'getline -> 2 [A3] ferror 1'],
      explication: `Le premier \`read\` a pris 8 octets${N}: \`A1\\nA2\\nA3\`, sans le dernier \`\\n\`. \`A2\\n\` est complet dans le tampon${N}: il sort sans erreur. \`A3\` ne l'est pas${N}: la libc tente de lire la suite, échoue, et rend les 2 octets sans \`\\n\`, \`ferror\` à 1. Puis -1. Sur un Mac à puce Apple (observé)${N}: \`A2\\n\`, puis -1${N}; \`A3\` est perdu. Ce qui décide n'est pas le nombre de lignes du fichier, mais l'endroit où tombe la fin de ce qui a déjà été lu.`,
      verif: { commande: HUIT, attendu: '(?<![\\s\\S])getline -> 3 \\[A1\\\\n\\]\\nclose\\(fileno\\(f\\)\\)\\ngetline -> 3 \\[A2\\\\n\\] ferror 0\\ngetline -> 2 \\[A3\\] ferror 1\\ngetline -> -1 ferror 1 \\(Bad file descriptor\\)\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ton-code', texte: 'Sur ton propre code' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Les fd où l\'on ne peut pas lire', texte: `Un \`main\` qui appelle ta fonction sur 42, sur -1, sur un fd ouvert puis fermé, sur \`open(".", O_RDONLY)\`, sur un fd ouvert en \`O_WRONLY\` et sur le retour de \`open("absent", O_RDONLY)\`. Le sujet attend \`NULL\` à chaque fois, sans crash. Lis ensuite un fichier normal jusqu'au bout${N}: tout doit encore marcher. Lance le tout sous \`valgrind --leak-check=full --show-leak-kinds=all\` ([Mémoire et fuites](/comprendre/get_next_line/memoire-et-fuites)).` },
        { titre: 'Rien à lire', texte: `Ta fonction sur \`open("/dev/null", O_RDONLY)\`, puis sur un fichier vide${N}: \`NULL\` dès le premier appel, et encore \`NULL\` au deuxième.` },
        { titre: 'Une erreur au milieu', texte: `La même méthode qu'\`erreur.c\`, sans \`FILE\`${N}: ouvre un fichier de plusieurs lignes, appelle ta fonction une fois, fais \`close(fd)\`, puis appelle-la jusqu'à \`NULL\`. Note ce que rend chaque appel, avec \`-D BUFFER_SIZE=1\`, \`=4\` et \`=1000\`, et compare aux trois comportements de cette page.` },
        { titre: 'Le même numéro, un autre fichier', texte: `Continue le même \`main\`${N}: ouvre un **autre** fichier, compare son fd à l'ancien (\`==\`), et appelle ta fonction dessus. Note ce qui sort au premier appel, avec les trois \`BUFFER_SIZE\`. Que tu choisisses ou non la convention de fsoares, tu sais maintenant ce que fait ta fonction.` },
      ],
    },
  ],
  verifie: [
    {
      question: `\`read(fd, buf, 10)\` sur un fd ouvert avec \`O_WRONLY\`${N}: que se passe-t-il${N}?`,
      options: [`-1, avec \`errno\` à \`EBADF\``, `0, comme une fin de fichier`, `-1, avec \`errno\` à \`EINVAL\``],
      bonne: 0,
      explication: `«${N}EBADF fd is not a valid file descriptor or is not open for reading.${N}» Le fd est valide, mais pas ouvert en lecture.`,
      revoir: 'ebadf',
    },
    {
      question: `\`open(".", O_RDONLY)\` puis \`read\` sur le fd obtenu${N}: que se passe-t-il${N}?`,
      options: [`\`open\` échoue, avec \`errno\` à \`EISDIR\``, `\`open\` réussit, puis \`read\` rend 0`, `\`open\` réussit, \`read\` échoue (\`EISDIR\`)`],
      bonne: 2,
      explication: `Un répertoire s'ouvre en lecture${N}; c'est \`read\` qui refuse${N}: «${N}EISDIR fd refers to a directory.${N}»`,
      revoir: 'repertoire',
    },
    {
      question: `\`read\` sur un fd ouvert sur \`/dev/null\`${N}: erreur ou fin de fichier${N}?`,
      options: [`Erreur${N}: -1, avec \`errno\` à \`EBADF\``, `Fin de fichier${N}: 0 dès le premier appel`, `Ni l'un ni l'autre${N}: \`read\` attend des données`],
      bonne: 1,
      explication: `\`/dev/null\` est un fd valide où il n'y a rien${N}: \`read\` rend 0, comme sur un fichier vide. Pas d'erreur.`,
      revoir: 'repertoire',
    },
    {
      question: `Sous Linux, un \`FILE\` a un tampon de 4 octets et a déjà rendu \`A1\\n\` d'un fichier \`A1\\nA2\\nA3\\n\`. Le fd est fermé. Que rend le \`getline\` suivant${N}?`,
      options: [`1, la ligne \`A\` sans \`\\n\``, `-1, et le \`A\` est perdu`, `3, la ligne \`A2\\n\` relue`],
      bonne: 0,
      explication: `La glibc avait déjà lu \`A1\\nA\`${N}: elle rend le \`A\` qu'elle a, même si le \`read\` vient d'échouer, puis -1 à l'appel suivant. La libc d'Apple, elle, rend -1 tout de suite.`,
      revoir: 'en-cours',
    },
    {
      question: `fsoares attend \`NULL\` quand \`read\` échoue au milieu, puis, après \`close\` et \`open\`, les lignes depuis le début. Qu'est-ce que c'est${N}?`,
      options: [`Une règle écrite dans le sujet`, `Le comportement de la glibc`, `Une convention de tester`],
      bonne: 2,
      explication: `Le sujet ne dit pas ce que deviennent les octets déjà lus, et la glibc rend le morceau incomplet. L'exigence vient du tester${N}: à toi de décider si tu la suis, et de savoir pourquoi.`,
      revoir: 'trois',
    },
  ],
  defi: `Modification de soutenance${N}: ton correcteur te demande que ton \`main\` affiche sur stderr la raison de l'erreur quand ta fonction rend \`NULL\` à cause d'un \`read\` à -1, et rien du tout à la fin d'un fichier. Seuls \`read\`, \`malloc\` et \`free\` sont permis dans ta fonction${N}: où se trouve l'information, qui peut la lire, et qu'est-ce qui pourrait l'effacer entre le \`read\` et le retour de ta fonction${N}? Fais-le sans IA, en quelques minutes, en ne touchant qu'au \`main\` si tu peux.`,
  precedent: { slug: 'memoire-et-fuites', titre: 'Mémoire et fuites' },
  suivant: { slug: 'bonus-plusieurs-fd', titre: `Bonus${N}: plusieurs fd` },
}
