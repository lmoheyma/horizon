// Page « Le pipe et les fd a fermer » : matiere dans docs/ressources/pipex-carte.md, concept 4 (tableau « deja couvert » du §4), §2.3 (write end oublie, capacite, cmd1 sans fin, fd oublie), decision §5.B.8, annexe A (10-sigpipe, c-eof, c-capacite, c-fdfuite).
// Les sorties sont celles de l'image amd64 du banc (bash 5.1.16, gcc 11.4, glibc 2.35, valgrind 3.18.1), sauf la sortie valgrind (arm64, voir plus bas) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Citations : pipe(2), pipe(7), fork(2), execve(2), _exit(2) relus dans manpages-dev 5.10 extrait au banc le 2026-11-07 (apt-get download, troff).
// Resume de minishell `pipes` (§5.B.8) : ni `sleep 300 | cat` dans /proc ni `cat | cat | ls` rejoues ici ; l'atelier `pipes` est repris tel quel.
// Rosetta : les fd 3 a 14 environ sont deja ouverts en amd64. Aucun programme n'affiche un numero de fd ; la sortie valgrind affichee est celle
// de l'image arm64 (horizon-libft-verif:22.04), comme au cluster ; sa `verif` lit des motifs sans numero. Durees par motif, marges larges.
// Les blocages sont coupes par `timeout 2` ou par la fin d'un `sleep 3` ; aucune `verif` n'attend une saisie.
// Anti-corrige : eof.c fait pipe + fork, sans dup2 ni execve ; capacite.c et fuite.c n'ont pas de fork ; le pipeline, on le regarde faire par bash.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const EOF_C = `cd "$(mktemp -d)" && cat > eof.c <<'EOF'
#include <stdio.h>
#include <string.h>
#include <unistd.h>
#include <sys/wait.h>

/* Le child lit le pipe avec read jusqu'a ce que read rende 0 (EOF). */
static void	lecteur(int fd[2], int oubli)
{
	char	buf[64];
	ssize_t	r;
	long	total;

	if (!oubli)
		close(fd[1]);
	total = 0;
	r = read(fd[0], buf, sizeof(buf));
	while (r > 0)
	{
		total += r;
		r = read(fd[0], buf, sizeof(buf));
	}
	printf("child : read rend %zd, %ld octets recus\\n", r, total);
	fflush(stdout);
	_exit(0);
}

int	main(int argc, char **argv)
{
	int		fd[2];
	pid_t	pid;

	if (argc != 2 || pipe(fd) == -1)
		return (1);
	pid = fork();
	if (pid == -1)
		return (perror("fork"), 1);
	if (pid == 0)
		lecteur(fd, strcmp(argv[1], "oubli_child") == 0);
	close(fd[0]);
	printf("parent : ecrit 8 octets, puis attend le child\\n");
	fflush(stdout);
	write(fd[1], "bonjour\\n", 8);
	if (strcmp(argv[1], "oubli_parent") != 0)
		close(fd[1]);
	waitpid(pid, NULL, 0);
	printf("parent : child termine\\n");
	return (0);
}
EOF
cc -Wall -Wextra -Werror eof.c -o eof`

const EOF_FERME = `${EOF_C}
./eof ferme`

const EOF_OUBLI = `${EOF_C}
timeout 2 ./eof oubli_child; echo "exit $?"
timeout 2 ./eof oubli_parent; echo "exit $?"`

const TIERS = `TIMEFORMAT=%R
{ time { sleep 3 > /dev/null & echo bonjour; } | wc -c; } 2>&1
{ time { sleep 3 & echo bonjour; } | wc -c; } 2>&1`

const SIGPIPE = `< /dev/urandom cat | head -c 5 > /dev/null
echo "\${PIPESTATUS[@]}"`

const LECTEUR_GARDE = `TIMEFORMAT=%R
{ time < /dev/urandom cat | { head -c 5 > /dev/null; sleep 3; }; echo "\${PIPESTATUS[@]}"; } 2>&1`

const CAPACITE = `cd "$(mktemp -d)" && cat > capacite.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

/* Ecrit n octets, un par un, dans un pipe que personne ne lit. Ni fork, ni exec. */
int	main(int argc, char **argv)
{
	int		fd[2];
	long	n;
	long	total;

	if (argc != 2 || pipe(fd) == -1)
		return (1);
	n = atol(argv[1]);
	total = 0;
	while (total < n)
	{
		if (write(fd[1], "x", 1) == -1)
			return (perror("write"), 1);
		total++;
	}
	printf("%ld octets ecrits, personne n'a lu\\n", total);
	return (0);
}
EOF
cc -Wall -Wextra -Werror capacite.c -o capacite
./capacite 65536; echo "exit $?"
timeout 2 ./capacite 65537; echo "exit $?"`

const FUITE = `cd "$(mktemp -d)" && cat > fuite.c <<'EOF'
#include <fcntl.h>
#include <unistd.h>

/* Ouvre un fichier et un pipe, ne ferme que le read end du pipe. */
int	main(void)
{
	int	fd[2];

	open("/etc/hostname", O_RDONLY);
	if (pipe(fd) == -1)
		return (1);
	close(fd[0]);
	return (0);
}
EOF
cc -g -Wall -Wextra -Werror fuite.c -o fuite
valgrind -q --track-fds=yes ./fuite`

const GROS = `cd "$(mktemp -d)"
head -c 1000000 /dev/zero > gros
< gros cat | wc -c > outfile
cat outfile`

export const pipeEtFdAFermer: DocsPage = {
  projet: 'pipex',
  slug: 'pipe-et-fd-a-fermer',
  titre: 'Le pipe et les fd à fermer',
  intro: `Après cette page, tu sauras quand la commande qui lit un pipe reçoit EOF, ce qui tue celle qui écrit, pourquoi les deux commandes doivent tourner en même temps, et combien d'extrémités du pipe traînent dans les trois processes de ton pipex. Tu sauras aussi faire lister par valgrind les fd que tu as oublié de fermer.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'processes-et-waitpid', titre: 'fork et waitpid' },
  mans: ['man 2 pipe', 'man 7 pipe'],
  comprendre: [
    { type: 'titre', id: 'deux-extremites', texte: 'Un pipe, deux extrémités' },
    {
      type: 'texte',
      texte: `Le \`|\` de \`< file1 cmd1 | cmd2 > file2\` est un **pipe**${N}: un buffer dans le kernel, où \`cmd1\` écrit et d'où \`cmd2\` lit. Ton pipex le crée avec \`pipe\`, qui remplit un tableau de deux file descriptors${N}: «${N}pipefd[0] refers to the read end of the pipe. pipefd[1] refers to the write end of the pipe.${N}» (pipe(2)). Les octets ressortent par le **read end** dans l'ordre où ils sont entrés par le **write end**. Un fd est un petit entier, un index dans la table des fd du process${N}: tu l'as manipulé avec \`write\` dans libft ([File descriptors et write](/comprendre/libft/file-descriptors-et-write)) et avec \`read\` dans get_next_line, où tu as vu qu'un \`read\` sur un pipe rend ce qui est arrivé, pas ce que tu as demandé ([File descriptors et read](/comprendre/get_next_line/fd-et-read)).`,
    },
    {
      type: 'texte',
      texte: `Ensuite vient \`fork\`${N}: «${N}The child inherits copies of the parent's set of open file descriptors.${N}» (fork(2)). Les copies du child désignent **le même** pipe que celles du parent. Après \`pipe\` puis \`fork\`, il y a donc quatre fd ouverts sur un seul pipe, deux dans chaque process. La page minishell [File descriptors et pipes](/comprendre/minishell/pipes) montre ces fd en vrai dans \`/proc\` et le comportement de \`cat | cat | ls\`${N}; tu peux la lire maintenant, cette page-ci se suffit pour pipex.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre \`man 7 pipe\`**, section «${N}I/O on pipes and FIFOs${N}». Elle tient en une page, et tout ce qui suit en vient${N}: quand \`read\` bloque, quand il rend 0, quand \`write\` bloque, quand il tue. La section RETURN VALUE de \`man 2 pipe\` dit ce que ton pipex doit traiter si l'appel échoue.`,
    },

    { type: 'titre', id: 'eof', texte: `EOF${N}: plus aucun write end, nulle part` },
    {
      type: 'texte',
      texte: `\`cmd2\` (un \`wc\`, un \`cat\`, un \`grep\`) lit son entrée jusqu'à la fin. Sur un pipe, la fin, c'est${N}: «${N}If all file descriptors referring to the write end of a pipe have been closed, then an attempt to read(2) from the pipe will see end-of-file (read(2) will return 0).${N}» (pipe(7)). **Tous**${N}: pas seulement celui de l'écrivain. Tant qu'un seul fd désigne encore le write end, dans n'importe quel process, \`read\` attend sur un pipe vide, même si plus personne n'écrira.`,
    },
    {
      type: 'texte',
      texte: `Le programme \`eof\` le montre sans aucune commande${N}: le parent crée un pipe, crée un child, écrit \`bonjour\\n\` (8 octets) et attend. Le child lit le pipe avec \`read\` jusqu'à ce que \`read\` rende 0, puis affiche ce qu'il a reçu. En mode \`ferme\`, chacun ferme l'extrémité dont il ne se sert pas.`,
    },
    {
      type: 'prediction',
      id: 'eof-ferme',
      terminal: 'bash',
      commande: EOF_FERME,
      placeholder: 'Les trois lignes, ou ce qui bloque',
      sortie: 'parent : ecrit 8 octets, puis attend le child\nchild : read rend 0, 8 octets recus\nparent : child termine',
      surligner: ['read rend 0'],
      explication: `Le child reçoit ses 8 octets, puis \`read\` rend 0${N}: le parent a fermé son write end, le child avait fermé le sien en premier, il n'en reste aucun. Le child se termine, le \`waitpid\` du parent revient. L'ordre des lignes est garanti${N}: le parent affiche sa ligne **avant** d'écrire, et le child ne peut pas voir EOF avant que le parent ait fermé.`,
      verif: { commande: EOF_FERME, attendu: '(?<![\\s\\S])parent : ecrit 8 octets, puis attend le child\\nchild : read rend 0, 8 octets recus\\nparent : child termine\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Deux oublis maintenant. En mode \`oubli_child\`, le child garde son propre write end${N}; en mode \`oubli_parent\`, c'est le parent qui garde le sien avant d'attendre. \`timeout 2\` coupe le programme au bout de deux secondes et rend alors 124.`,
    },
    {
      type: 'prediction',
      id: 'eof-oubli',
      terminal: 'bash',
      commande: EOF_OUBLI,
      placeholder: 'Ce que chaque mode affiche, et son exit',
      sortie: 'parent : ecrit 8 octets, puis attend le child\nexit 124\nparent : ecrit 8 octets, puis attend le child\nexit 124',
      surligner: ['exit 124'],
      explication: `Bloqués tous les deux, coupés par \`timeout\`. Le child a lu ses 8 octets, puis son \`read\` suivant attend un octet qui ne viendra jamais, parce qu'un write end est encore ouvert${N}: le sien dans le premier cas, celui du parent dans le second. Et le parent, coincé dans \`waitpid\`, attend un child qui attend. Le second cas est le plus traître${N}: le process qui garde le write end n'écrit plus rien, et c'est lui qui bloque. Dans ton pipex, quel process pourrait être dans ce cas${N}? Garde la question, la partie suivante compte les extrémités.`,
      // oubli_parent : timeout tue le parent, puis son groupe ; si le child voit EOF entre les deux, il affiche sa ligne (course tolérée)
      verif: { commande: EOF_OUBLI, attendu: '(?<![\\s\\S])parent : ecrit 8 octets, puis attend le child\\nexit 124\\nparent : ecrit 8 octets, puis attend le child\\n(child : read rend 0, 8 octets recus\\n)?exit 124\\n?(child : read rend 0, 8 octets recus)?\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `pipe(7) donne la règle en une phrase${N}: «${N}An application that uses pipe(2) and fork(2) should use suitable close(2) calls to close unnecessary duplicate file descriptors; this ensures that end-of-file and SIGPIPE/EPIPE are delivered when appropriate.${N}» Vérifie-la dans l'atelier. Pars de «${N}Juste après fork()${N}», fais écrire le parent, puis coupe les extrémités une par une jusqu'à ce que le child se termine. L'atelier montre deux processes${N}; ton pipex en a trois, la partie suivante les compte.`,
    },
    { type: 'atelier', atelier: 'pipes' },

    { type: 'titre', id: 'trois-process', texte: 'Trois processes, six extrémités' },
    {
      type: 'texte',
      texte: `Une copie de trop n'a pas besoin d'être dans le programme qui lit ou qui écrit. Ici, bash lance un groupe qui écrit \`bonjour\` dans un pipe vers \`wc -c\`, et laisse tourner en fond un \`sleep 3\` qui n'écrit rien. La seule différence entre les deux lignes${N}: dans la première, le stdout du \`sleep\` est redirigé vers \`/dev/null\`${N}; dans la seconde, il reste celui du groupe, c'est-à-dire le write end du pipe. \`time\` mesure le pipeline.`,
    },
    {
      type: 'prediction',
      id: 'tiers',
      terminal: 'bash',
      commande: TIERS,
      placeholder: 'Ce que wc affiche, et les deux durées',
      sortie: '8\n0.041\n8\n3.056',
      surligner: ['0.041', '3.056'],
      explication: `\`wc\` compte 8 octets les deux fois, mais la seconde fois il attend trois secondes avant de rendre son résultat${N}: le \`sleep\` a hérité d'une copie du write end, et EOF n'arrive qu'à sa fin, quand le kernel ferme ses fd («${N}Any open file descriptors belonging to the process are closed.${N}», _exit(2)). Un process qui n'écrit jamais dans le pipe suffit à retarder EOF${N}; s'il ne finit jamais, \`wc\` non plus. Tes durées changeront de quelques centièmes${N}: ce qui compte, c'est 0 d'un côté, 3 de l'autre.`,
      verif: { commande: TIERS, attendu: '(?<![\\s\\S])8\\n[0-2]\\.\\d+\\n8\\n([3-9]|\\d\\d+)\\.\\d+\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Compte maintenant pour trois processes. Prends le cas où le parent a déjà **un** pipe quand il crée deux children, un par commande. Chaque \`fork\` copie toute la table des fd${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Après pipe', texte: `Le parent tient le read end et le write end${N}: 2 fd sur le pipe.` },
        { titre: 'Après le fork de cmd1', texte: `Le child de \`cmd1\` a reçu une copie des deux${N}: 4 fd, dans deux processes.` },
        { titre: 'Après le fork de cmd2', texte: `Si le parent n'a encore rien fermé, le child de \`cmd2\` reçoit lui aussi les deux${N}: **6** fd, trois read ends et trois write ends, dans trois processes.` },
        { titre: 'Pour que cmd2 reçoive EOF', texte: `Les trois write ends doivent être fermés. Celui de \`cmd1\` se ferme tout seul quand \`cmd1\` se termine. Les deux autres sont chez des processes qui n'écrivent jamais dans le pipe${N}: lesquels${N}? Avant de lire la suite, écris, pour chacun des trois processes, quelles extrémités il garde.` },
      ],
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `**\`execve\` ne ferme rien.** «${N}By default, file descriptors remain open across an execve().${N}» (execve(2)). Un fd encore ouvert au moment d'\`execve\` passe tel quel à la commande, qui ne sait même pas qu'elle l'a${N}: si c'est un write end du pipe qu'elle lit, elle attend EOF pour toujours. C'est la forme la plus fréquente du «${N}pipex qui ne rend jamais la main${N}». La page suivante, [dup2, file1 et file2](/comprendre/pipex/dup2-et-fichiers), ajoute une copie de plus dans chaque child${N}: recompte à ce moment-là.`,
    },

    { type: 'titre', id: 'sigpipe', texte: `SIGPIPE${N}: plus aucun read end` },
    {
      type: 'texte',
      texte: `La règle inverse${N}: «${N}If all file descriptors referring to the read end of a pipe have been closed, then a write(2) will cause a SIGPIPE signal to be generated for the calling process.${N}» (pipe(7)). Par défaut, SIGPIPE tue le process. \`/dev/urandom\` ne finit jamais${N}: \`cat\` l'écrirait pour toujours. \`head -c 5\` lit 5 octets et se termine. \`PIPESTATUS\` contient le status de chaque commande du dernier pipeline.`,
    },
    {
      type: 'prediction',
      id: 'sigpipe-urandom',
      terminal: 'bash',
      commande: SIGPIPE,
      placeholder: 'Le status de cat et celui de head',
      sortie: '141 0',
      surligner: ['141'],
      explication: `141, c'est 128 + 13, et le signal 13 est SIGPIPE. Quand \`head\` se termine, le dernier read end se ferme, et la prochaine écriture de \`cat\` le tue. Sans SIGPIPE, ce pipeline ne finirait jamais. vfurmane fait ce test avec ton pipex (\`/dev/urandom\`, \`cat\`, \`head\`)${N}: s'il part en timeout, un read end est resté ouvert quelque part. Le \`$?\` du pipeline, lui, vaut 0${N}: celui de \`head\`, la dernière commande.`,
      verif: { commande: SIGPIPE, attendu: '(?<![\\s\\S])141 0\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Et si un autre process garde le read end${N}? Ici, \`head\` lit toujours 5 octets, mais dans un groupe qui attend trois secondes avant de finir. Le groupe, et son \`sleep\`, ont le pipe comme stdin.`,
    },
    {
      type: 'prediction',
      id: 'lecteur-garde',
      terminal: 'bash',
      commande: LECTEUR_GARDE,
      placeholder: 'La durée, puis les deux status',
      sortie: '3.119\n141 0',
      surligner: ['3.119'],
      explication: `Trois secondes${N}: \`head\` a fini tout de suite, mais le groupe tenait encore un read end. Pendant ce temps, \`cat\` a rempli le pipe puis s'est bloqué dans \`write\` (la partie suivante dit pourquoi)${N}; SIGPIPE n'est venu qu'à la fin du groupe. Remplace ce groupe par un process qui ne finit jamais, et \`cat\` ne meurt jamais.`,
      verif: { commande: LECTEUR_GARDE, attendu: '(?<![\\s\\S])([3-9]|\\d\\d+)\\.\\d+\\n141 0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'capacite', texte: '64 Kio, puis write bloque' },
    {
      type: 'texte',
      texte: `Un pipe n'est pas un fichier${N}: il ne garde pas tout. «${N}Since Linux 2.6.11, the pipe capacity is 16 pages (i.e., 65,536 bytes in a system with a page size of 4096 bytes).${N}» Et quand il est plein${N}: «${N}If a process attempts to write to a full pipe (see below), then write(2) blocks until sufficient data has been read from the pipe to allow the write to complete.${N}» (pipe(7)). Le programme \`capacite\` n'a pas de child${N}: il écrit \`n\` octets, un par un, dans un pipe dont il garde le read end sans jamais le lire.`,
    },
    {
      type: 'prediction',
      id: 'capacite-65536',
      terminal: 'bash',
      commande: CAPACITE,
      placeholder: 'Ce que donnent 65 536 et 65 537 octets',
      sortie: "65536 octets ecrits, personne n'a lu\nexit 0\nexit 124",
      surligner: ['65536 octets ecrits', 'exit 124'],
      explication: `65${N}536 octets passent${N}; le 65${N}537e bloque \`write\` jusqu'à ce que quelqu'un lise, c'est-à-dire jamais, et \`timeout\` coupe. Conséquence pour pipex${N}: lancer \`cmd1\`, attendre qu'elle finisse, puis lancer \`cmd2\` marche sur un petit fichier, et bloque dès que \`cmd1\` écrit plus de 64 Kio${N}: \`cmd1\` attend dans \`write\` que quelqu'un lise, ton parent attend \`cmd1\`, et \`cmd2\` n'existe pas encore. Les deux commandes doivent tourner **en même temps**, comme tu l'as mesuré dans [Bash comme référence](/comprendre/pipex/comparer-a-bash). C'est pour ça que michmos passe un gros fichier.`,
      verif: { commande: CAPACITE, attendu: "(?<![\\s\\S])65536 octets ecrits, personne n'a lu\\nexit 0\\nexit 124\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'valgrind', texte: `Un fd oublié${N}: valgrind --track-fds` },
    {
      type: 'texte',
      texte: `Un fd oublié ne bloque pas toujours${N}: un fichier jamais fermé, un write end que plus personne n'attend. Il **fuit** quand même, et un correcteur peut le voir. \`valgrind --track-fds=yes\` liste, à la sortie du programme, chaque fd encore ouvert et la ligne qui l'a créé (compile avec \`-g\`). Le programme \`fuite\` ouvre \`/etc/hostname\`, crée un pipe, et ne ferme que le read end. \`-q\` garde seulement ce qui compte.`,
    },
    {
      type: 'prediction',
      id: 'valgrind-fuite',
      terminal: 'bash',
      commande: FUITE,
      placeholder: 'Combien de fd ouverts, et lesquels',
      sortie: '==1== FILE DESCRIPTORS: 5 open (3 std) at exit.\n==1== Open file descriptor 5:\n==1==    at 0x496C5AC: pipe (pipe.c:29)\n==1==    by 0x10890B: main (fuite.c:10)\n==1== \n==1== Open file descriptor 3: /etc/hostname\n==1==    at 0x496B8C8: open (open64.c:41)\n==1==    by 0x108903: main (fuite.c:9)',
      surligner: ['5 open (3 std)', 'main (fuite.c:10)', 'main (fuite.c:9)'],
      explication: `Cinq fd${N}: les trois standards (0, 1, 2), le fichier, et le write end, qui n'a pas de nom (rien après les deux-points) mais dont la pile mène à \`pipe\`, ligne 10. Le read end, fermé, n'apparaît pas. Cette sortie vient d'un Linux natif arm64, où rien d'autre que 0, 1 et 2 n'est hérité${N}: le nombre total de fd dépend de ta machine, chez toi il peut être plus grand. Ne compare que les fd dont la pile mène à ton code. Si tu vois en plus des lignes \`<inherited from parent>\`, ces fd ne sont pas à toi${N}: ton programme les a reçus ouverts de celui qui l'a lancé (l'éditeur, le terminal${N}; le banc d'Horizon, émulé, en voit douze). Ne compte que ceux qui ont une pile dans ton code. Sur ton pipex, ajoute \`--trace-children=yes\` pour suivre aussi les children${N}; avant \`execve\`, c'est ton code, après, c'est celui de la commande.`,
      verif: { commande: FUITE, attendu: 'FILE DESCRIPTORS: \\d+ open \\(3 std\\) at exit\\.[\\s\\S]*Open file descriptor \\d+:\\s*\\n==\\d+==\\s+at [^\\n]*pipe \\(pipe\\.c:\\d+\\)\\n==\\d+==\\s+by [^\\n]*main \\(fuite\\.c:10\\)[\\s\\S]*Open file descriptor \\d+: /etc/hostname\\n==\\d+==\\s+at [^\\n]*open[^\\n]*\\n==\\d+==\\s+by [^\\n]*main \\(fuite\\.c:9\\)' },
    },
  ],
  essaie: [
    { type: 'titre', id: 'ton-pipex', texte: 'Tester les fd de ton pipex' },
    {
      type: 'texte',
      texte: `Trois tests à ajouter à ton harnais, un par règle de cette page. D'abord la capacité${N}: un fichier d'un million d'octets, bien plus que 64 Kio. Prédis ce que bash écrit dans l'outfile.`,
    },
    {
      type: 'prediction',
      id: 'gros',
      terminal: 'bash',
      commande: GROS,
      placeholder: "Le contenu de l'outfile",
      sortie: '1000000',
      surligner: ['1000000'],
      explication: `Le million d'octets passe par un pipe qui n'en tient jamais plus de 65${N}536${N}: \`cat\` écrit pendant que \`wc\` lit. Dans le même dossier, \`./pipex gros cat "wc -c" outfile\` doit écrire \`1000000\` et rendre la main. S'il bloque, ton parent attend \`cmd1\` avant d'avoir lancé \`cmd2\`.`,
      verif: { commande: GROS, attendu: '(?<![\\s\\S])1000000\\s*(?![\\s\\S])' },
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'EOF', texte: `\`timeout 5 ./pipex /etc/hostname cat cat outfile; echo $?\`${N}: si tu vois 124, un write end est resté ouvert quelque part${N}: recompte, process par process. Compare avec \`< /etc/hostname cat | cat > outfile\`, qui rend la main tout de suite.` },
        { titre: 'SIGPIPE', texte: `\`timeout 5 ./pipex /dev/urandom cat "head -c 5" outfile; echo $?\`${N}: bash rend 0, et l'outfile fait 5 octets (\`wc -c outfile\`). 124 veut dire qu'un read end traîne, et que \`cat\` tourne encore.` },
        { titre: 'Les fuites', texte: `\`valgrind --track-fds=yes --trace-children=yes ./pipex /etc/hostname cat "wc -l" outfile\`${N}: pour chaque process, compte les fd ouverts à la sortie qui ne sont ni 0, 1, 2 ni hérités. Un process qui n'a plus que ses trois fd standards a tout fermé.` },
      ],
    },
    { type: 'titre', id: 'modifier', texte: 'Prédis, puis modifie eof.c' },
    {
      type: 'texte',
      texte: `Copie \`eof.c\` dans un dossier à toi. Pour chaque modification, écris ce que tu attends, puis compile et lance \`./eof ferme\`, sous \`timeout 2\` si tu crains un blocage.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: "Le child ne lit plus", texte: `Dans \`lecteur\`, garde \`if (!oubli) close(fd[1]);\`, remplace tout ce qui suit par \`close(fd[0]); _exit(0);\` et supprime \`buf\`, \`r\` et \`total\`. Puis fais attendre le parent une seconde (\`sleep(1)\`) avant son \`write\`. Que devient le parent, et que vaut \`$?\` dans bash${N}? Retire 128 et cherche le numéro dans \`man 7 signal\`.` },
        { titre: 'Le parent écrit trop', texte: `Fais écrire au parent 70${N}000 octets au lieu de 8 (un tableau de 70${N}000 \`char\`, rempli de \`x\`), toujours avant son \`close\`. Le programme se termine-t-il${N}? Et si le child ne lisait qu'après le \`waitpid\` du parent, ce qui ne peut pas arriver ici mais arrive dans un pipex qui attend \`cmd1\` avant de lancer \`cmd2\`${N}?` },
        { titre: 'Un second child', texte: `Ajoute un second \`fork\` dans \`main\`, après le \`if (pid == 0)\` qui appelle \`lecteur\` et avant \`close(fd[0])\`. Son child fait seulement \`sleep(3)\` puis \`_exit(0)\`, sans rien fermer. Combien de temps prend \`./eof ferme\`${N}? Puis fais-lui fermer ses deux extrémités avant le \`sleep\`, et compare.` },
      ],
    },
  ],
  verifie: [
    {
      question: `\`cmd2\` lit son entrée jusqu'à EOF. Le parent a gardé le write end du pipe et attend \`cmd2\`. Que se passe-t-il${N}?`,
      options: [`\`cmd2\` attend pour toujours, et le parent avec elle`, `\`cmd2\` reçoit EOF quand \`cmd1\` se termine`, `Le parent reçoit SIGPIPE`],
      bonne: 0,
      explication: `EOF n'arrive que quand **tous** les write ends sont fermés, dans tous les processes. Celui du parent suffit à bloquer \`cmd2\`, même s'il n'écrit rien${N}; et le parent attend un child qui l'attend.`,
      revoir: 'eof',
    },
    {
      question: `\`yes | head -1\` se termine-t-il${N}?`,
      options: [`Non, \`yes\` écrit pour toujours`, `Oui${N}: \`yes\` meurt de SIGPIPE quand \`head\` a fermé le dernier read end`, `Oui, parce que \`head\` tue \`yes\``],
      bonne: 1,
      explication: `\`head\` se termine après une ligne${N}; plus aucun read end, la prochaine écriture de \`yes\` déclenche SIGPIPE. Son status est 141, 128 + 13.`,
      revoir: 'sigpipe',
    },
    {
      question: `Combien d'octets un pipe Linux garde-t-il quand personne ne lit${N}?`,
      options: [`4${N}096`, `65${N}536`, 'Autant que la mémoire le permet'],
      bonne: 1,
      explication: `16 pages de 4${N}096 octets. Au-delà, \`write\` bloque jusqu'à ce que quelqu'un lise.`,
      revoir: 'capacite',
    },
    {
      question: `Ton pipex lance \`cmd1\`, attend qu'elle finisse, puis lance \`cmd2\`. Quand est-ce que ça casse${N}?`,
      options: [`Jamais, c'est juste plus lent`, `Seulement si \`cmd2\` échoue`, `Dès que \`cmd1\` écrit plus que la capacité du pipe`],
      bonne: 2,
      explication: `Au-delà de 65${N}536 octets, \`cmd1\` bloque dans \`write\`, faute de lecteur${N}; le parent l'attend, et \`cmd2\` n'est jamais lancée.`,
      revoir: 'capacite',
    },
    {
      question: `Un parent appelle \`pipe\`, puis \`fork\` deux fois, sans aucun \`close\`. Combien de write ends sont ouverts${N}?`,
      options: ['1', '2', '3'],
      bonne: 2,
      explication: `Un par process${N}: le parent et ses deux children. Chacun doit être fermé pour que \`cmd2\` reçoive EOF.`,
      revoir: 'trois-process',
    },
  ],
  defi: `Ton correcteur te demande un troisième child, lancé entre les deux commandes, qui ne fait que \`sleep 1\`, attendu par le parent comme les autres, **sans casser l'EOF de \`cmd2\`**. Fais-le sans IA, chronomètre-toi, puis vérifie${N}: \`time ./pipex /etc/hostname cat "wc -l" outfile\` doit prendre environ une seconde et écrire \`1\` dans l'outfile. S'il ne rend jamais la main, recompte les extrémités du nouveau child.`,
  precedent: { slug: 'processes-et-waitpid', titre: 'fork et waitpid' },
  suivant: { slug: 'dup2-et-fichiers', titre: 'dup2, file1 et file2' },
}
