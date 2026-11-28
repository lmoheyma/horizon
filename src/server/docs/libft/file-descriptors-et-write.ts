// Page « File descriptors et write » : matiere dans docs/ressources/libft-carte.md, section 4, concept 11.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Aucun programme n'ecrit une fonction put*_fd : on observe write, open, close, printf et le tampon de stdio.
// Les citations de man viennent de write(2), stdout(3) et setbuf(3) de man-pages 5.10 (Ubuntu 22.04, lues sur manpages.ubuntu.com/jammy : l'image n'a pas de man).
// Sous emulation Rosetta, un process du banc herite des fd 3 a 8 (bash, rosetta) : le premier `open` y rend 9. En natif (cluster, image arm64), il rend 3 :
// la `sortie` montre 3, la regex accepte n'importe quel numero.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const DEUX_FD = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <unistd.h>

int	main(void)
{
	write(1, "vers 1\\n", 7);
	write(2, "vers 2\\n", 7);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out 2> /dev/null; echo ---; ./a.out > /dev/null`

const FICHIER = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <fcntl.h>
#include <stdio.h>
#include <unistd.h>

int	main(void)
{
	int		fd;
	ssize_t	a;
	ssize_t	b;

	fd = open("f", O_WRONLY | O_CREAT | O_TRUNC, 0644);
	a = write(fd, "abc\\0def", 7);
	b = write(fd, "\\n", 1);
	close(fd);
	printf("fd %d, %zd %zd\\n", fd, a, b);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out && od -An -c f`

const ERREURS = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <errno.h>
#include <fcntl.h>
#include <stdio.h>
#include <string.h>
#include <unistd.h>

static void	essai(const char *nom, int fd, size_t n)
{
	ssize_t	r;

	errno = 0;
	r = write(fd, "abc", n);
	printf("%-10s %2zd  %s\\n", nom, r, strerror(errno));
}

int	main(void)
{
	int	fd;

	fd = open("f", O_WRONLY | O_CREAT | O_TRUNC, 0644);
	essai("ouvert", fd, 3);
	essai("zero", fd, 0);
	close(fd);
	essai("ferme", fd, 3);
	essai("-1", -1, 3);
	essai("42", 42, 3);
	fd = open("f", O_RDONLY);
	essai("lecture", fd, 3);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const SOURCE_TAMPON = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <unistd.h>

int	main(void)
{
	printf("A\\n");
	write(1, "B\\n", 2);
	printf("C\\n");
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c`

const TERMINAL = `${SOURCE_TAMPON} && script -qc ./a.out /dev/null | tr -d '\\r'`
const PIPE = `${SOURCE_TAMPON} && ./a.out | cat`

const SANS_NEWLINE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <unistd.h>

int	main(void)
{
	printf("A");
	write(1, "B", 1);
	printf("C\\n");
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && script -qc ./a.out /dev/null | tr -d '\\r'`

export const fileDescriptorsEtWrite: DocsPage = {
  projet: 'libft',
  slug: 'file-descriptors-et-write',
  titre: 'File descriptors et write',
  intro: `Après cette page, tu sauras où arrive ce qu'écrivent les fonctions \`ft_put*_fd\`, ce que renvoie \`write\` et ce qui se passe quand elle échoue, et pourquoi un \`printf\` et un \`write\` mélangés ne sortent pas toujours dans l'ordre du code.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'vue-ensemble', titre: 'Vue d\'ensemble' },
  mans: ['man 2 write', 'man 3 stdout', 'man 3 setbuf'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet demande' },
    {
      type: 'texte',
      texte: `Quatre fonctions de la partie 2 écrivent quelque part${N}: \`void ft_putchar_fd(char c, int fd);\`, \`void ft_putstr_fd(char *s, int fd);\`, \`void ft_putendl_fd(char *s, int fd);\` et \`void ft_putnbr_fd(int n, int fd);\`. Pour les quatre, le paramètre \`fd\` est décrit de la même façon${N}: «${N}The file descriptor on which to write.${N}» Return Value${N}: «${N}None${N}». External Function${N}: \`write\`, et rien d'autre${N}: pas de \`printf\`, pas de \`malloc\`.`,
    },
    {
      type: 'texte',
      texte: `Les descriptions diffèrent par ce qu'elles envoient. \`ft_putchar_fd\`${N}: «${N}Outputs the character 'c' to the specified file descriptor.${N}» \`ft_putstr_fd\`${N}: «${N}Outputs the string 's' to the specified file descriptor.${N}» \`ft_putendl_fd\`${N}: «${N}Outputs the string 's' to the specified file descriptor followed by a newline.${N}» \`ft_putnbr_fd\`${N}: «${N}Outputs the integer 'n' to the specified file descriptor.${N}» Écrire un nombre en texte est le sujet de la page [Nombres et texte](/comprendre/libft/nombres-et-texte)${N}; celle-ci parle de l'endroit où vont les octets, et de \`write\`.`,
    },

    { type: 'titre', id: 'trois-fd', texte: 'Les fd 0, 1 et 2' },
    {
      type: 'texte',
      texte: `Un file descriptor (fd) est un petit entier qui désigne un fichier ouvert par ton process${N}: un vrai fichier, un terminal, un pipe. La page [File descriptors et pipes](/comprendre/minishell/pipes) de minishell montre la table des fd d'un process${N}; ici, il te suffit de trois numéros. Le man de \`stdout\`${N}: «${N}On program startup, the integer file descriptors associated with the streams stdin, stdout, and stderr are 0, 1, and 2, respectively.${N}» Le fd 1 reçoit la sortie normale, le fd 2 les messages d'erreur. Dans un terminal, les deux s'affichent au même endroit${N}; le shell peut les séparer. Le programme écrit une ligne sur chacun. On le lance deux fois${N}: \`2> /dev/null\` jette ce qui sort par le fd 2, \`> /dev/null\` ce qui sort par le fd 1.`,
    },
    {
      type: 'prediction',
      id: 'deux-fd',
      terminal: 'bash',
      commande: DEUX_FD,
      placeholder: `Qu'affiche chaque lancement${N}?`,
      sortie: 'vers 1\n---\nvers 2',
      surligner: ['vers 1', 'vers 2'],
      explication: `Le premier lancement n'affiche que \`vers 1\`${N}: la ligne du fd 2 est partie dans \`/dev/null\`. Le second, l'inverse. Le programme n'a pas changé${N}: c'est le shell qui a choisi, avant de le lancer, ce qu'il y a derrière les fd 1 et 2 (la page [Redirections et dup2](/comprendre/minishell/redirections) montre comment). \`ft_putstr_fd("hello", 2)\` écrit donc sur la sortie d'erreur, et c'est l'appelant qui décide du fd${N}: ta fonction écrit sur celui qu'elle reçoit.`,
      verif: { commande: DEUX_FD, attendu: '(?<![\\s\\S])vers 1\\n---\\nvers 2\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'write', texte: 'write envoie des octets' },
    {
      type: 'texte',
      texte: `Le man donne le prototype${N}: \`ssize_t write(int fd, const void *buf, size_t count);\`, dans \`<unistd.h>\`. Sa DESCRIPTION${N}: «${N}write() writes up to count bytes from the buffer starting at buf to the file referred to by the file descriptor fd.${N}» \`buf\` est un \`const void *\`, pas un \`char *\`${N}: \`write\` ne sait pas ce qu'est une chaîne, elle ne cherche pas de \`\\0\`. Elle envoie \`count\` octets, ni plus ni moins${N}; savoir combien en envoyer, c'est le travail de l'appelant. Sa RETURN VALUE${N}: «${N}On success, the number of bytes written is returned. On error, -1 is returned, and errno is set to indicate the cause of the error.${N}» \`ssize_t\` est un \`size_t\` signé, pour pouvoir renvoyer -1.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** Dans \`man 2 write\`, lis le premier paragraphe de DESCRIPTION, puis RETURN VALUE en entier, puis \`EBADF\` dans ERRORS. En ligne, [write(2) sur man7](https://man7.org/linux/man-pages/man2/write.2.html)${N}; en français, [codequoi, «${N}Manipuler un fichier à l'aide de son descripteur en C${N}»](https://www.codequoi.com/manipuler-un-fichier-a-laide-de-son-descripteur-en-c/).`,
    },

    { type: 'titre', id: 'fichier', texte: 'Écrire dans un fichier ouvert' },
    {
      type: 'texte',
      texte: `\`fd\` n'est pas toujours 0, 1 ou 2. \`open\` ouvre un fichier et renvoie un nouveau fd${N}: le plus petit numéro libre. Le programme ouvre \`f\` en écriture (en le créant ou en le vidant), y écrit 7 octets dont un \`\\0\` au milieu, puis un \`\\n\`, ferme le fd et affiche le numéro reçu et les deux valeurs de retour. \`od -An -c f\` montre ensuite chaque octet du fichier.`,
    },
    {
      type: 'prediction',
      id: 'fichier-ouvert',
      terminal: 'bash',
      commande: FICHIER,
      placeholder: `Quel fd${N}? Que renvoient les deux write${N}? Combien d'octets dans f${N}?`,
      sortie: 'fd 3, 7 1\n   a   b   c  \\0   d   e   f  \\n',
      surligner: ['fd 3', '7 1', '\\0   d   e   f'],
      explication: `Le fd vaut **3**${N}: 0, 1 et 2 sont déjà pris au démarrage. Le premier \`write\` renvoie **7**${N}: les 7 octets sont écrits, \`\\0\` compris, et \`d\`, \`e\`, \`f\` le suivent dans le fichier. \`write\` ne s'est pas arrêtée au \`\\0\`. Une fonction qui écrit toujours sur le fd 1 au lieu du \`fd\` reçu passe inaperçue quand tu testes dans ton terminal${N}; elle échoue dès qu'on lui donne un fichier. C'est ce que fait le [libftTester de Tripouille](https://github.com/Tripouille/libftTester)${N}: ses tests des quatre \`put*_fd\` écrivent dans un fichier ouvert avec \`open\`, puis le relisent. Le numéro 3 suppose un programme lancé depuis un shell avec seulement 0, 1 et 2 ouverts${N}: c'est le cas au cluster.`,
      verif: { commande: FICHIER, attendu: '(?<![\\s\\S])fd \\d+, 7 1\\n\\s*a\\s+b\\s+c\\s+\\\\0\\s+d\\s+e\\s+f\\s+\\\\n\\s*(?![\\s\\S])' },
      noteVerif: `Le banc tourne sous émulation Rosetta, qui laisse les fd 3 à 8 ouverts dans chaque process${N}: le premier \`open\` y rend 9. En natif (Linux arm64 du banc, cluster), un process lancé par bash n'a que 0, 1 et 2${N}: la regex accepte n'importe quel numéro, la sortie montre celui du cluster.`,
    },

    { type: 'titre', id: 'erreurs', texte: 'Quand write échoue' },
    {
      type: 'texte',
      texte: `Que fait \`write\` avec un fd qui ne désigne rien${N}? Le man, dans ERRORS${N}: «${N}EBADF fd is not a valid file descriptor or is not open for writing.${N}» Le programme appelle \`write(fd, "abc", n)\` dans six cas${N}: un fichier ouvert en écriture, le même avec 0 octet, ce fd après \`close\`, -1, 42 (jamais ouvert), et un fichier ouvert en **lecture**. Chaque ligne affiche le retour de \`write\` et le message de \`errno\` (\`strerror\`), remis à 0 avant chaque appel.`,
    },
    {
      type: 'prediction',
      id: 'ebadf',
      terminal: 'bash',
      commande: ERREURS,
      placeholder: `Six retours, six messages. Le programme plante-t-il${N}?`,
      sortie: 'ouvert      3  Success\nzero        0  Success\nferme      -1  Bad file descriptor\n-1         -1  Bad file descriptor\n42         -1  Bad file descriptor\nlecture    -1  Bad file descriptor',
      surligner: ['ferme      -1  Bad file descriptor', 'lecture    -1  Bad file descriptor'],
      explication: `Aucun plantage${N}: un mauvais fd n'est pas une adresse invalide, \`write\` refuse et renvoie **-1** avec \`errno\` à \`EBADF\` («${N}Bad file descriptor${N}»). Un fd fermé, négatif, jamais ouvert ou ouvert en lecture seule, c'est la même erreur. \`ft_putchar_fd('a', -1)\` n'écrit donc rien et ne plante pas. Comme les \`put*_fd\` renvoient \`void\`, l'appelant ne saura jamais que rien n'est sorti${N}: c'est le prototype du sujet. Avec 0 octet sur un fichier ordinaire, \`write\` renvoie 0, sans erreur. Sur autre chose qu'un fichier ordinaire (un terminal, un pipe), le man dit${N}: «${N}the results are not specified${N}»${N}; Linux renvoie 0, n'en fais pas une règle. Sous macOS, \`strerror(0)\` affiche \`Undefined error: 0\` au lieu de \`Success\`${N}: lance-la au cluster.`,
      verif: { commande: ERREURS, attendu: '(?<![\\s\\S])ouvert\\s+3\\s+Success\\nzero\\s+0\\s+Success\\nferme\\s+-1\\s+Bad file descriptor\\n-1\\s+-1\\s+Bad file descriptor\\n42\\s+-1\\s+Bad file descriptor\\nlecture\\s+-1\\s+Bad file descriptor\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Un succès n'est pas toujours complet. RETURN VALUE${N}: «${N}Note that a successful write() may transfer fewer than count bytes.${N}» Le man cite un disque plein ou un signal qui interrompt un \`write\` sur un pipe, et ajoute${N}: «${N}In the event of a partial write, the caller can make another write() call to transfer the remaining bytes.${N}» Sur quelques octets vers un terminal, un fichier ou un pipe, tu n'en verras pas. Le sujet ne dit rien de ce cas${N}; si on te le demande en soutenance, sache dire ce que renvoie \`write\` et ce que ta fonction en fait. Pour \`errno\` en français, [codequoi, «${N}errno et la gestion d'erreur en C${N}»](https://www.codequoi.com/errno-et-la-gestion-derreur-en-c/).`,
    },

    { type: 'titre', id: 'tampon', texte: 'printf garde, write envoie' },
    {
      type: 'texte',
      texte: `\`write\` est un appel système${N}: les octets partent tout de suite vers le fd. \`printf\` est une fonction de la bibliothèque stdio${N}: elle range d'abord le texte dans un **tampon** (buffer) en mémoire, et l'envoie plus tard, avec un \`write\`. Quand${N}? Le man de \`setbuf\`${N}: «${N}Normally all files are block buffered. If a stream refers to a terminal (as stdout normally does), it is line buffered. The standard error stream stderr is always unbuffered by default.${N}» Vers un terminal, le tampon part à chaque \`\\n\`${N}; vers un fichier ou un pipe, quand il est plein, ou à la fin du programme. Le man de \`stdout\` prévient${N}: «${N}Note that mixing use of FILEs and raw file descriptors can produce unexpected results and should generally be avoided.${N}» Le programme suivant mélange les deux${N}: \`printf("A\\n")\`, \`write(1, "B\\n", 2)\`, \`printf("C\\n")\`.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Vers un terminal',
          texte: `\`script -qc ./a.out /dev/null\` lance le programme dans un terminal (un pseudo-terminal), comme si tu le tapais toi-même${N}; \`tr -d '\\r'\` retire les retours chariot que le terminal ajoute. Dans un vrai terminal, \`./a.out\` suffit. Sous macOS, \`script\` s'écrit \`script -q /dev/null ./a.out\`.`,
          prediction: {
            id: 'tampon-terminal',
            terminal: 'bash',
            commande: TERMINAL,
            placeholder: `Dans quel ordre sortent A, B et C${N}?`,
            sortie: 'A\nB\nC',
            surligner: ['A\nB\nC'],
            explication: `L'ordre du code. stdout vise un terminal, son tampon part à chaque \`\\n\`${N}: \`A\` est envoyé avant que \`write\` envoie \`B\`.`,
            verif: { commande: TERMINAL, attendu: '(?<![\\s\\S])A\\nB\\nC\\s*(?![\\s\\S])' },
          },
        },
        {
          titre: 'Vers un pipe',
          texte: `Même programme, mais sa sortie passe par un pipe vers \`cat\`, comme quand un tester capture ce que tu écris. Le code n'a pas changé.`,
          prediction: {
            id: 'tampon-pipe',
            terminal: 'bash',
            commande: PIPE,
            placeholder: `Et maintenant${N}?`,
            sortie: 'B\nA\nC',
            surligner: ['B\nA'],
            explication: `**B** sort en premier. stdout vise un pipe${N}: son tampon ne part plus au \`\\n\`, il attend d'être plein ou la fin du programme. \`A\` et \`C\` sont restés en mémoire jusqu'à la fin du programme${N}; \`B\`, envoyé par \`write\`, est passé devant. Ce n'est pas un bug de \`write\`. Si le \`main\` de tes tests mélange \`printf\` et tes \`ft_put*_fd\`, l'ordre que tu lis dans un fichier ou un pipe peut mentir${N}: \`fflush(stdout)\` vide le tampon avant ton appel, ou écris tout par le même chemin. Sur le fd 2, \`fprintf(stderr, …)\` n'a pas ce problème${N}: stderr n'a pas de tampon.`,
            verif: { commande: PIPE, attendu: '(?<![\\s\\S])B\\nA\\nC\\s*(?![\\s\\S])' },
          },
        },
      ],
    },
  ],
  essaie: [
    { type: 'titre', id: 'sans-newline', texte: 'Sans \\n, même dans un terminal' },
    {
      type: 'texte',
      texte: `Retour au terminal, mais le premier \`printf\` n'a plus de \`\\n\`${N}: \`printf("A")\`, \`write(1, "B", 1)\`, \`printf("C\\n")\`.`,
    },
    {
      type: 'prediction',
      id: 'bac',
      terminal: 'bash',
      commande: SANS_NEWLINE,
      placeholder: `Une ligne de trois lettres. Dans quel ordre${N}?`,
      sortie: 'BAC',
      surligner: ['BAC'],
      explication: `\`BAC\`. Le man de \`stdout\`, dans NOTES${N}: «${N}Partial lines will not appear until fflush(3) or exit(3) is called, or a newline is printed.${N}» \`A\` attend dans le tampon${N}; \`B\` passe directement, puis \`C\\n\` fait partir \`AC\`. C'est le piège classique du \`printf\` de débogage sans \`\\n\` qui «${N}ne s'affiche pas${N}» avant un crash.`,
      verif: { commande: SANS_NEWLINE, attendu: '(?<![\\s\\S])BAC\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'tes-tests', texte: 'Tes tests' },
    {
      type: 'texte',
      texte: `Teste tes quatre \`put*_fd\` sur trois fd${N}: 1, 2, et un fichier ouvert avec \`open\`. Pour le fd 1, compare avec ce qu'écrit \`printf\` dans un autre programme${N}: \`./a.out > a.txt\`, \`./b.out > b.txt\`, \`diff a.txt b.txt\`. Pour le fd 2, \`./a.out 2> err.txt\`, puis regarde le fichier${N}: \`od -c err.txt\` montre aussi le \`\\n\` de \`ft_putendl_fd\`. Pour un fichier, ouvre-le, écris, ferme, puis \`cat\`. Appelle-les enfin sur un fd fermé et sur -1${N}: rien ne doit sortir et le programme doit continuer. Dans ces \`main\`, n'appelle pas \`printf\` entre deux appels à tes fonctions sur le même fd sans \`fflush(stdout)\`. Puis le [libftTester de Tripouille](https://github.com/Tripouille/libftTester), **après** tes propres tests.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** \`man 2 write\`${N}: DESCRIPTION, RETURN VALUE, \`EBADF\`. \`man 3 stdout\`${N}: les numéros 0, 1, 2, et la NOTES sur le tampon. \`man 3 setbuf\`${N}: le premier paragraphe de DESCRIPTION, les trois sortes de tampon.`,
    },
  ],
  verifie: [
    {
      question: `\`ft_putstr_fd("hello", 2)\`${N}: où va le texte${N}?`,
      options: ['Sur la sortie standard (stdout)', 'Dans un fichier nommé 2', 'Sur la sortie d\'erreur (stderr)'],
      bonne: 2,
      explication: `Le fd 2 est stderr au démarrage du programme. Dans un terminal, il s'affiche au même endroit que stdout${N}; \`2> /dev/null\` le fait disparaître.`,
      revoir: 'trois-fd',
    },
    {
      question: `Que renvoie \`write(fd, "abc\\0def", 7)\` sur un fichier ouvert en écriture${N}?`,
      options: ['7', '3', '-1'],
      bonne: 0,
      explication: `\`write\` envoie \`count\` octets sans chercher de \`\\0\`${N}: les 7 sont écrits, \`\\0\` compris.`,
      revoir: 'fichier',
    },
    {
      question: `Dans un programme lancé depuis le shell, le premier \`open\` réussi renvoie quel fd${N}?`,
      options: ['0', '3', '1'],
      bonne: 1,
      explication: `\`open\` rend le plus petit numéro libre${N}: 0, 1 et 2 sont déjà ouverts. Une fonction qui écrit sur 1 au lieu du \`fd\` reçu rate donc ce fichier.`,
      revoir: 'fichier',
    },
    {
      question: `\`ft_putchar_fd('a', -1)\`${N}: que se passe-t-il${N}?`,
      options: ['Segmentation fault', `Le caractère s'affiche sur stdout`, `\`write\` renvoie -1, \`errno\` vaut \`EBADF\`, rien ne s'affiche et le programme continue`],
      bonne: 2,
      explication: `Un mauvais fd est une erreur de \`write\`, pas un accès mémoire invalide. Comme \`ft_putchar_fd\` renvoie \`void\`, l'erreur passe inaperçue.`,
      revoir: 'erreurs',
    },
    {
      question: `\`printf("A\\n"); write(1, "B\\n", 2);\`, programme lancé avec \`./a.out | cat\`${N}: quelle ligne sort en premier${N}?`,
      options: ['A', 'B', `Ça dépend de la vitesse de la machine`],
      bonne: 1,
      explication: `Vers un pipe, le tampon de stdout ne part pas au \`\\n\`${N}: \`A\` attend la fin du programme, \`B\` part tout de suite. L'ordre ne dépend pas de la vitesse, il est toujours le même.`,
      revoir: 'tampon',
    },
    {
      question: `Quelles fonctions externes le sujet autorise-t-il dans \`ft_putnbr_fd\`${N}?`,
      options: ['write seulement', 'write et printf', 'write et malloc'],
      bonne: 0,
      explication: `Les quatre \`put*_fd\` ont la même ligne External Function${N}: \`write\`.`,
      revoir: 'sujet',
    },
  ],
  defi: `Une fois ta libft écrite, ton correcteur te demande une variante de \`ft_putendl_fd\` qui ne reste pas muette${N}: \`int ft_putendl_fd_ret(char *s, int fd);\`, qui renvoie le nombre d'octets écrits, ou -1 si un \`write\` échoue. Avant d'écrire, réponds sur papier${N}: si la chaîne passe et que le \`\\n\` échoue, que renvoies-tu${N}? Et si un \`write\` écrit moins que demandé${N}? Fais-le sans IA, dans un fichier à part, et teste l'échec sans casser de disque${N}: \`./a.out >&-\` lance ton programme avec le fd 1 fermé, et ton appel sur le fd 1 doit renvoyer -1 (affiche le retour sur le fd 2). Enfin, supprime ce fichier${N}: le sujet interdit de rendre des fichiers qui ne servent pas.`,
  precedent: { slug: 'nombres-et-texte', titre: `Nombres et texte${N}: atoi, itoa, putnbr_fd` },
  suivant: { slug: 'pointeurs-de-fonction-et-listes', titre: 'Pointeurs de fonction et listes chaînées' },
}
