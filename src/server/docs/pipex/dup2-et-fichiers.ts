// Page « dup2, file1 et file2 » : matiere dans docs/ressources/pipex-carte.md, concept 5 (tableau « deja couvert » du §4), §2.3 (infile absent, outfile impossible, cmd2 introuvable, outfile cree, droits, file1 = file2), §5.A.4 et §5.A.5, decision §5.B.8, annexe A (05-droits, 14-trunc-append, 19-outfile-cree, 20-ordre-messages, 22-outfile-tronque-meme-si-erreur, 28-umask, c-dup2).
// Les sorties sont celles de l'image amd64 du banc (bash 5.1.16, gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Citations : dup(2), open(2), umask(2), execve(2) et bash(1) relus dans manpages-dev 5.10 et bash 5.1 extraits au banc le 2026-11-07 (apt-get download, troff).
// Resume de minishell `redirections` (§5.B.8) : ni `2>&1` ni l'ordre gauche-droite ne sont refaits ici ; la page minishell est renvoyee.
// Le banc tourne en root : les droits sont testes en `nobody` (setpriv), dans un dossier chmod 777. Les droits se lisent avec `stat -c`, pas `ls -l | cut` (la date decale les champs) ;
// chaque commande qui lit un mode fixe son `umask`. Aucun numero de fd n'est affiche. file1 = file2 est une course : texte seul, sans prediction.
// Aucune `verif` ne depend de l'ordre de deux messages, ni de l'ordre stdout / stderr (le verifier met tout stdout avant tout stderr) : un lookahead par message.
// Anti-corrige : dup2.c fait open + dup2 sur son propre stdout, ouvre.c un open ; ni fork, ni pipe, ni execve. Qui ouvre file1 et file2, et quand, on le regarde faire par bash.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const DUP2 = `cd "$(mktemp -d)" && cat > dup2.c <<'EOF'
#include <fcntl.h>
#include <stdio.h>
#include <string.h>
#include <unistd.h>

/* dup2 sur son propre stdout. Ni fork, ni exec, ni pipe. */
static void	dire(int fd, const char *s)
{
	write(fd, s, strlen(s));
}

int	main(int argc, char **argv)
{
	int	fd;

	if (argc != 2)
		return (1);
	dire(1, "stdout : avant dup2\\n");
	fd = open(argv[1], O_WRONLY | O_CREAT | O_TRUNC, 0666);
	if (fd == -1)
		return (perror(argv[1]), 1);
	if (dup2(fd, 1) == -1)
		return (perror("dup2"), 1);
	dire(1, "stdout : apres dup2\\n");
	dire(fd, "fd : toujours ouvert, a la suite\\n");
	dire(2, "stderr : pas bouge\\n");
	close(fd);
	return (0);
}
EOF
cc -Wall -Wextra -Werror dup2.c -o dup2
./dup2 sortie
echo "--- sortie :"
cat sortie`

const NOM = `cd "$(mktemp -d)"
printf 'un\\ndeux\\n' > infile
wc -l infile
< infile wc -l`

const DEUX = `cd "$(mktemp -d)"
< nofile cat > out1
< nofile cat | cat > out2
ls out1 out2`

const TEMOIN = `cd "$(mktemp -d)"
printf 'x\\n' > infile
< infile sh -c 'touch cmd1_a_tourne; cat' | cat > nope/outfile
echo "status $?"
ls`

const AVANT = `cd "$(mktemp -d)"
< nofile nosuchcmd | wc -l > outfile
echo "status $?"
cat outfile`

const TRONQUE = `cd "$(mktemp -d)"
printf 'ancien\\n' > outfile
< nofile cat | wc -l > outfile
echo "status $?"
cat outfile`

const CREE = `cd "$(mktemp -d)"
umask 022
printf 'x\\n' > infile
< infile cat | nosuchcmd > outfile
echo "status $?"
stat -c '%A %s %n' outfile`

const OUVRE_C = `cd "$(mktemp -d)" && cat > ouvre.c <<'EOF'
#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>

/* ./ouvre fichier trunc|sans mode : un open, un write, un close. */
int	main(int argc, char **argv)
{
	int	flags;
	int	fd;

	if (argc != 4)
		return (1);
	flags = O_WRONLY | O_CREAT;
	if (strcmp(argv[2], "trunc") == 0)
		flags |= O_TRUNC;
	fd = open(argv[1], flags, (mode_t)strtol(argv[3], NULL, 8));
	if (fd == -1)
		return (perror(argv[1]), 1);
	write(fd, "court\\n", 6);
	close(fd);
	return (0);
}
EOF
cc -Wall -Wextra -Werror ouvre.c -o ouvre`

const TRUNC = `${OUVRE_C}
printf 'un ancien contenu plus long\\n' > f
./ouvre f sans 0666
cat f`

const UMASK = `${OUVRE_C}
umask 022
./ouvre a trunc 0644; ./ouvre b trunc 0666; echo x | cat > c
umask 000
./ouvre d trunc 0644; ./ouvre e trunc 0666; echo x | cat > f
stat -c '%A %n' a b c d e f`

const DROITS = `cd "$(mktemp -d)"; chmod 777 .
printf 'x\\n' > infile
touch secret ferme; chmod 000 secret; chmod 444 ferme
setpriv --reuid=65534 --regid=65534 --clear-groups bash --posix -c '
< secret cat | wc -l > outfile; echo "status $?"; cat outfile
< infile cat | wc -l > ferme; echo "status $?"'`

export const dup2EtFichiers: DocsPage = {
  projet: 'pipex',
  slug: 'dup2-et-fichiers',
  titre: 'dup2, file1 et file2',
  intro: `Après cette page, tu sauras ce que \`dup2\` change dans la table des fd et ce qu'il laisse ouvert, pourquoi \`cat\` lit \`file1\` sans jamais recevoir son nom, qui ouvre \`file1\` et \`file2\` dans la commande shell et à quel moment, et avec quels droits \`file2\` est créé.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'pipe-et-fd-a-fermer', titre: 'Le pipe et les fd à fermer' },
  mans: ['man 2 dup', 'man 2 open', 'man 2 umask'],
  comprendre: [
    { type: 'titre', id: 'dup2', texte: 'dup2, une case recopiée' },
    {
      type: 'texte',
      texte: `Une commande n'écrit pas «${N}dans \`file2\`${N}»${N}: elle écrit sur son fd 1, et ne sait pas ce qu'il y a derrière. Rediriger, c'est changer ce que vise la case 1 (ou 0) de la table des fd **avant** que la commande démarre. \`dup2(oldfd, newfd)\` fait cette copie de case${N}: après l'appel, \`newfd\` vise le même fichier ouvert que \`oldfd\`. La page minishell [Redirections et dup2](/comprendre/minishell/redirections) montre la table d'un \`ls\` redirigé dans \`/proc\`, puis l'ordre des redirections et \`2>&1\`${N}; tu peux la lire maintenant, cette page-ci se suffit pour pipex.`,
    },
    {
      type: 'texte',
      texte: `Deux phrases de dup(2) font tout le travail. Sur \`newfd\`${N}: «${N}If the file descriptor newfd was previously open, it is silently closed before being reused.${N}» Et sur les deux cases ensuite${N}: «${N}After a successful return, the old and new file descriptors may be used interchangeably. They refer to the same open file description (see open(2)) and thus share file offset and file status flags${N}». Le programme \`dup2\` les vérifie sur lui-même, sans aucun child${N}: il écrit une ligne, ouvre un fichier, fait \`dup2(fd, 1)\`, puis écrit sur 1, sur \`fd\` et sur 2. Garde \`man 2 dup\` ouvert à côté, section RETURN VALUE comprise${N}: \`dup2\` peut échouer, comme \`open\`.`,
    },
    {
      type: 'prediction',
      id: 'dup2-soi',
      terminal: 'bash',
      commande: DUP2,
      placeholder: "Ce qui s'affiche, puis ce que contient sortie",
      sortie: 'stdout : avant dup2\nstderr : pas bouge\n--- sortie :\nstdout : apres dup2\nfd : toujours ouvert, a la suite',
      surligner: ['stdout : apres dup2', 'fd : toujours ouvert, a la suite'],
      explication: `Avant \`dup2\`, la case 1 est le terminal${N}; après, c'est \`sortie\`, et la ligne «${N}apres dup2${N}» n'arrive jamais à l'écran. La case 2 n'a pas bougé. Et \`fd\` est **toujours ouvert**${N}: \`dup2\` a recopié la case, il n'a pas déplacé le fichier. Les deux cases partagent la même position dans le fichier, d'où la ligne de \`fd\` écrite **à la suite**, pas par-dessus. Le \`close(fd)\` final ne ferme qu'une des deux cases${N}: \`sortie\` reste ouverte sur 1 jusqu'à la fin du programme. Dans le banc, l'ordre à l'écran entre la ligne de stderr et les autres peut changer${N}; le contenu de \`sortie\`, non.`,
      verif: { commande: DUP2, attendu: '(?=[\\s\\S]*^stderr : pas bouge$)^stdout : avant dup2\\n(stderr : pas bouge\\n)?--- sortie :\\nstdout : apres dup2\\nfd : toujours ouvert, a la suite$' },
    },

    { type: 'titre', id: 'sans-nom', texte: 'La commande ne reçoit pas le nom' },
    {
      type: 'texte',
      texte: `Dans \`< file1 cmd1\`, \`cmd1\` ne voit jamais le mot \`file1\`${N}: il n'est pas dans ses arguments. Elle lit son fd 0, que le shell a fait pointer vers le fichier avant de la lancer. \`wc\` le montre bien, parce qu'il affiche le nom du fichier quand il en reçoit un.`,
    },
    {
      type: 'prediction',
      id: 'wc-nom',
      terminal: 'bash',
      commande: NOM,
      placeholder: 'Les deux lignes de wc',
      sortie: '2 infile\n2',
      surligner: ['2 infile', '2'],
      explication: `Avec \`wc -l infile\`, \`wc\` ouvre lui-même le fichier dont il a reçu le nom, et l'affiche. Avec \`< infile wc -l\`, \`wc\` ne reçoit aucun nom${N}: il lit son stdin, déjà branché sur \`infile\`, et n'a rien d'autre à afficher que le compte. Ton pipex est dans le second cas${N}: \`file1\` n'est pas un argument de \`cmd1\`.`,
      verif: { commande: NOM, attendu: '(?<![\\s\\S])2 infile\\n2\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Comment la case préparée arrive-t-elle jusqu'à \`wc\`${N}? «${N}By default, file descriptors remain open across an execve().${N}» (execve(2)). Le programme lancé par \`execve\` hérite de la table telle quelle${N}: la case 0 qui vise \`infile\`, mais aussi **toutes** les autres cases encore ouvertes.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `**Recompte les fd.** La page [Le pipe et les fd à fermer](/comprendre/pipex/pipe-et-fd-a-fermer) comptait les extrémités du pipe dans trois processes. \`dup2\` ajoute une copie par case recopiée${N}: après \`dup2(fd, 1)\`, le fichier (ou l'extrémité du pipe) est ouvert **deux fois**, sur \`fd\` et sur 1. La copie d'origine ne sert plus, mais elle passera l'\`execve\` comme les autres. Si c'est un write end, la commande qui lit le pipe n'aura jamais EOF${N}; si c'est un fichier, il fuit. Pour chaque \`dup2\` de ton pipex, demande-toi quelle copie il reste à fermer.`,
    },

    { type: 'titre', id: 'qui-ouvre', texte: 'Qui ouvre file1, qui ouvre file2' },
    {
      type: 'texte',
      texte: `bash(1), section «${N}Pipelines${N}»${N}: «${N}Each command in a pipeline is executed as a separate process (i.e., in a subshell).${N}» Et juste avant${N}: «${N}This connection is performed before any redirections specified by the command${N}». Dans \`< file1 cmd1 | cmd2 > file2\`, \`< file1\` appartient à \`cmd1\` et \`> file2\` à \`cmd2\`${N}: chaque fichier est ouvert dans le process de sa commande, après le branchement du pipe, et les deux processes tournent en même temps. La page minishell montre que, dans **une** commande, la première redirection qui échoue arrête tout. Ici, il y a deux commandes. Prédis ce que \`ls\` trouve.`,
    },
    {
      type: 'prediction',
      id: 'deux-commandes',
      terminal: 'bash',
      commande: DEUX,
      placeholder: 'Les messages, puis ce que dit ls',
      sortie: "bash: line 2: nofile: No such file or directory\nbash: line 3: nofile: No such file or directory\nls: cannot access 'out1': No such file or directory\nout2",
      surligner: ["cannot access 'out1'", 'out2'],
      explication: `Sans pipe, \`< nofile\` échoue, et \`> out1\`, qui est dans la même commande, n'est jamais tenté${N}: pas de \`out1\`. Avec le pipe, \`> out2\` appartient à l'autre commande, qui ne sait même pas que la première a échoué${N}: \`out2\` est créé, et le second \`cat\` tourne sur un pipe vide. C'est la règle de ton pipex${N}: l'échec de \`file1\` ne touche que \`cmd1\`.`,
      verif: { commande: DEUX, attendu: "(?=[\\s\\S]*nofile: No such file or directory[\\s\\S]*nofile: No such file or directory)(?=[\\s\\S]*cannot access 'out1')(?=[\\s\\S]*^out2$)" },
    },
    {
      type: 'texte',
      texte: `Dans l'autre sens${N}: \`nope/\` n'existe pas, donc \`> nope/outfile\` échoue. Pour savoir si la première commande a tourné, on lui fait laisser une trace${N}: \`sh -c 'touch cmd1_a_tourne; cat'\` crée un fichier témoin, puis fait le travail de \`cat\`.`,
    },
    {
      type: 'prediction',
      id: 'temoin',
      terminal: 'bash',
      commande: TEMOIN,
      placeholder: 'Le message, le status, et ce que liste ls',
      sortie: 'bash: line 3: nope/outfile: No such file or directory\nstatus 1\ncmd1_a_tourne\ninfile',
      surligner: ['status 1', 'cmd1_a_tourne'],
      explication: `La première commande a tourné${N}: le témoin existe. La seconde n'a pas pu ouvrir sa sortie, donc elle n'a pas été lancée, et le status du pipeline, celui de la dernière commande, vaut 1. Le \`sh -c\` n'est qu'une astuce pour poser un témoin dans bash, pas un modèle de commande pour pipex. Un pipex qui vérifie \`file2\` avant de lancer quoi que ce soit, et s'arrête, ne fait pas comme le shell.`,
      verif: { commande: TEMOIN, attendu: '(?=[\\s\\S]*nope/outfile: No such file or directory)(?=[\\s\\S]*^status 1$)(?=[\\s\\S]*^cmd1_a_tourne\\ninfile$)' },
    },
    {
      type: 'texte',
      texte: `Reste le «${N}quand${N}» à l'intérieur d'une commande${N}: la redirection passe-t-elle avant ou après le message d'une commande introuvable${N}? Ici, le fichier manque **et** la commande n'existe pas.`,
    },
    {
      type: 'prediction',
      id: 'avant-recherche',
      terminal: 'bash',
      commande: AVANT,
      placeholder: 'Combien de messages, le status, le contenu de outfile',
      sortie: 'bash: line 2: nofile: No such file or directory\nstatus 0\n0',
      surligner: ['nofile: No such file or directory'],
      explication: `Un seul message${N}: \`nofile\`. bash n'a pas signalé \`nosuchcmd\`${N}: la redirection a échoué d'abord, et la commande a été abandonnée. Une redirection ratée l'emporte sur une commande introuvable${N}: le «${N}command not found${N}» n'arrive que si les redirections ont réussi. De l'autre côté, \`wc -l\` a tourné sur un pipe vide et écrit \`0\`, d'où le status 0.`,
      verif: { commande: AVANT, attendu: '(?=[\\s\\S]*nofile: No such file or directory)(?![\\s\\S]*nosuchcmd)(?=[\\s\\S]*^status 0\\n0$)' },
    },
    {
      type: 'texte',
      texte: `Où ton pipex fait ses \`open\`, et dans quel process, c'est ton choix${N}: le sujet ne le dit pas. Ce qui est imposé, c'est ce qu'on observe. Un \`file1\` qui manque n'empêche ni \`cmd2\` de tourner, ni \`file2\` d'être créé. Un \`file2\` impossible n'empêche pas \`cmd1\` de tourner. Et le fichier d'une commande est ouvert avant que l'échec de cette commande soit signalé.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**\`file1\` et \`file2\` identiques.** \`< f cat | cat > f\` a laissé \`f\` vide lors de nos mesures au banc${N}; rien ne le garantit. Mais les deux ouvertures se font dans deux processes qui tournent en même temps${N}: le résultat dépend de qui passe en premier, la troncature de \`> f\` ou la lecture du premier \`cat\`. Ce n'est pas un comportement garanti, ni de bash ni de ton pipex${N}; un correcteur qui le teste compare deux courses.`,
    },

    { type: 'titre', id: 'creer-vider', texte: `Créer, vider${N}: O_CREAT et O_TRUNC` },
    {
      type: 'texte',
      texte: `bash(1), section «${N}Redirecting Output${N}»${N}: «${N}If the file does not exist it is created; if it does exist it is truncated to zero size.${N}» Créer, c'est \`O_CREAT\`${N}; vider, c'est \`O_TRUNC\`${N}: «${N}If the file already exists and is a regular file and the access mode allows writing (i.e., is O_RDWR or O_WRONLY) it will be truncated to length 0.${N}» (open(2)). Les deux arrivent à l'ouverture, donc avant que \`cmd2\` lise quoi que ce soit, et même si \`cmd1\` n'a rien pu lire.`,
    },
    {
      type: 'prediction',
      id: 'tronque-sans-infile',
      terminal: 'bash',
      commande: TRONQUE,
      placeholder: 'Le status, et ce que contient outfile',
      sortie: 'bash: line 3: nofile: No such file or directory\nstatus 0\n0',
      surligner: ['0'],
      explication: `\`ancien\` a disparu${N}: \`> outfile\` a vidé le fichier, puis \`wc -l\`, sur un pipe vide, a écrit \`0\`. Le status est celui de \`wc\`, 0. Un pipex qui s'arrête parce que \`file1\` manque laisse \`ancien\` dans l'outfile${N}: un \`diff\` avec l'outfile de bash le montre tout de suite.`,
      verif: { commande: TRONQUE, attendu: '(?=[\\s\\S]*nofile: No such file or directory)(?=[\\s\\S]*^status 0\\n0$)(?![\\s\\S]*ancien)' },
    },
    {
      type: 'texte',
      texte: `Et si c'est \`cmd2\` qui n'existe pas${N}? [Bash comme référence](/comprendre/pipex/comparer-a-bash) l'a montré sur un outfile qui existait déjà${N}: il finit vide. Sur un outfile qui n'existe pas encore, \`stat\` affiche ses droits, sa taille et son nom (\`stat -c\` est la version Linux, celle du cluster${N}; macOS a une autre syntaxe).`,
    },
    {
      type: 'prediction',
      id: 'cree-sans-cmd2',
      terminal: 'bash',
      commande: CREE,
      placeholder: 'Le status, puis ce que dit stat',
      sortie: 'bash: line 4: nosuchcmd: command not found\nstatus 127\n-rw-r--r-- 0 outfile',
      surligner: ['-rw-r--r-- 0 outfile'],
      explication: `L'outfile existe, vide, avec des droits normaux${N}: \`> outfile\` a été fait avant que \`nosuchcmd\` soit signalée introuvable, comme \`< nofile\` tout à l'heure. Le status 127 est celui de la commande introuvable${N}; la page [execve, argv et PATH](/comprendre/pipex/execve-argv-et-path) dit d'où il vient.`,
      verif: { commande: CREE, attendu: '(?=[\\s\\S]*nosuchcmd: command not found)(?=[\\s\\S]*^status 127\\n-rw-r--r-- 0 outfile$)' },
    },
    {
      type: 'texte',
      texte: `Ce que coûte un \`O_TRUNC\` oublié se voit mieux en C. Le programme \`ouvre\` fait un seul \`open\`, avec ou sans \`O_TRUNC\` selon son deuxième argument et avec le mode en octal du troisième, puis écrit \`court\\n\` (6 octets) et ferme. Aucun \`dup2\`, aucun child.`,
    },
    {
      type: 'prediction',
      id: 'sans-trunc',
      terminal: 'bash',
      commande: TRUNC,
      placeholder: 'Le contenu de f',
      sortie: 'court\nien contenu plus long',
      surligner: ['ien contenu plus long'],
      explication: `Sans \`O_TRUNC\`, \`open\` part du début d'un fichier qui garde sa taille${N}: les 6 octets de \`court\\n\` remplacent les 6 premiers (\`un anc\`), et la fin de l'ancien contenu reste derrière. Dès que la nouvelle sortie est plus courte que l'ancien contenu, ou vide comme quand \`cmd2\` est introuvable, la différence avec bash se voit. Le bonus \`>>\` remplace \`O_TRUNC\` par \`O_APPEND\`${N}: chaque écriture va à la fin.`,
      verif: { commande: TRUNC, attendu: '(?<![\\s\\S])court\\nien contenu plus long\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'droits', texte: 'Mode 0666 et umask' },
    {
      type: 'texte',
      texte: `Le troisième argument d'\`open\`, \`mode\`, ne sert que si le fichier est créé, et le kernel ne l'applique pas tel quel${N}: «${N}The effective mode is modified by the process's umask in the usual way: in the absence of a default ACL, the mode of the created file is (mode & ~umask).${N}» (open(2)). L'\`umask\` retire des bits. Il n'est pas dans tes fonctions autorisées, et tu n'en as pas besoin${N}: «${N}A child process created via fork(2) inherits its parent's umask. The umask is left unchanged by execve(2).${N}» (umask(2)). Ton pipex reçoit celui du shell qui le lance, et \`open\` l'applique tout seul.`,
    },
    {
      type: 'prediction',
      id: 'umask',
      terminal: 'bash',
      commande: UMASK,
      placeholder: 'Les droits des six fichiers',
      sortie: '-rw-r--r-- a\n-rw-r--r-- b\n-rw-r--r-- c\n-rw-r--r-- d\n-rw-rw-rw- e\n-rw-rw-rw- f',
      surligner: ['-rw-r--r-- d', '-rw-rw-rw- e', '-rw-rw-rw- f'],
      explication: `Avec \`umask 022\`, tout se ressemble${N}: 0666 & ~022 donne 0644, comme 0644 lui-même. Avec \`umask 000\`, plus rien n'est retiré, et chaque fichier a exactement le mode demandé${N}: \`f\`, créé par bash, est en \`rw-rw-rw-\`, donc bash demande **0666**. Un pipex qui passe 0644 donne le même résultat que bash avec l'\`umask\` le plus courant, et un autre dès qu'il change${N}: \`umask 000\` ou \`umask 002\` suffisent à le voir.`,
      verif: { commande: UMASK, attendu: '(?<![\\s\\S])-rw-r--r-- a\\n-rw-r--r-- b\\n-rw-r--r-- c\\n-rw-r--r-- d\\n-rw-rw-rw- e\\n-rw-rw-rw- f\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Dernier cas, les droits qui manquent. Le banc d'Horizon tourne en root, et root ouvre tout${N}: la commande passe donc par \`setpriv\` pour devenir l'utilisateur \`nobody\`. Au cluster, tu n'es pas root${N}: tape directement les deux pipelines. \`secret\` n'a aucun droit, \`ferme\` est en lecture seule.`,
    },
    {
      type: 'prediction',
      id: 'droits-nobody',
      terminal: 'bash',
      commande: DROITS,
      placeholder: 'Les deux messages et les deux status',
      sortie: 'bash: line 2: secret: Permission denied\nstatus 0\n0\nbash: line 3: ferme: Permission denied\nstatus 1',
      surligner: ['status 0', 'status 1'],
      explication: `Même logique que pour un fichier absent, avec un autre message. \`file1\` illisible${N}: seule la première commande est abandonnée, \`wc\` écrit \`0\` et rend 0. \`file2\` interdit en écriture${N}: la dernière commande n'est pas lancée, status 1. En root, aucun des deux messages n'apparaît${N}: teste toujours les droits en utilisateur normal.`,
      verif: { commande: DROITS, attendu: '(?=[\\s\\S]*secret: Permission denied)(?=[\\s\\S]*ferme: Permission denied)(?=[\\s\\S]*^status 0\\n0\\nstatus 1$)' },
    },
  ],
  essaie: [
    { type: 'titre', id: 'ton-pipex', texte: 'Les fichiers de ton pipex' },
    {
      type: 'texte',
      texte: `Pour chaque cas, prédis ce que fait bash, tape la commande shell, puis ton pipex avec les mêmes fichiers, et compare l'outfile (\`diff\`), le status et les droits (\`stat -c '%A %s'\`). Travaille dans un dossier neuf (\`cd "$(mktemp -d)"\`), avec un \`infile\` de quelques lignes.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'cmd2 introuvable', texte: `\`< infile cat | nosuchcmd > out_bash\`, puis \`./pipex infile cat nosuchcmd out_pipex\`${N}: les deux outfiles doivent exister, vides, et les deux status valoir 127.` },
        { titre: 'infile absent', texte: `Remplis d'abord les deux outfiles avec \`ancien\`. \`< nofile cat | wc -l > out_bash\`, puis \`./pipex nofile cat "wc -l" out_pipex\`${N}: \`ancien\` doit avoir disparu des deux, remplacé par \`0\`, et le status valoir 0.` },
        { titre: 'outfile impossible', texte: `\`./pipex infile "touch cmd1_a_tourne" cat nope/out\`, à comparer avec \`< infile touch cmd1_a_tourne | cat > nope/out\`${N}: \`touch\` ignore son stdin, le témoin doit apparaître, et le status valoir 1, comme pour bash.` },
        { titre: 'umask', texte: `\`umask 000\`, supprime les outfiles, relance la commande shell et ton pipex, et compare les droits des deux outfiles. Reviens ensuite à ton \`umask\` d'avant (tape \`umask\` seul avant de commencer pour le noter).` },
        { titre: 'Droits', texte: `\`chmod 000\` sur un infile, \`chmod 444\` sur un outfile${N}: au cluster, sans être root, compare messages et status avec bash. Rends les droits ensuite (\`chmod 644\`) pour pouvoir supprimer les fichiers.` },
        { titre: 'infile répertoire', texte: `\`< /tmp cat | wc -l\`${N}: l'ouverture d'un répertoire en lecture réussit, c'est \`cat\` qui échoue en lisant (\`cat: -: Is a directory\`). Ton pipex doit laisser \`cat\` le dire, pas l'inventer.` },
      ],
    },
    { type: 'titre', id: 'modifier', texte: 'Prédis, puis modifie dup2.c' },
    {
      type: 'texte',
      texte: `Copie \`dup2.c\` dans un dossier à toi. Pour chaque modification, écris ce que tu attends à l'écran et dans \`sortie\`, puis compile et lance \`./dup2 sortie; cat sortie\`.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Une autre case', texte: `Remplace \`dup2(fd, 1)\` par \`dup2(fd, 2)\`. Quelles lignes vont dans \`sortie\`, lesquelles restent à l'écran${N}?` },
        { titre: 'Sans close', texte: `Supprime \`close(fd)\`. Le programme se comporte-t-il autrement${N}? Compile avec \`-g\` et lance-le sous \`valgrind -q --track-fds=yes\`${N}: combien de fd restent ouverts à la sortie, et lequel est la copie inutile${N}?` },
      ],
    },
  ],
  verifie: [
    {
      question: `Après \`dup2(fd, 1)\`, où en est \`fd\`${N}?`,
      options: [`Fermé par \`dup2\``, `Toujours ouvert, sur le même fichier que 1${N}: il faut le fermer à part`, `Il vise maintenant ce que visait 1 avant l'appel`],
      bonne: 1,
      explication: `\`dup2\` recopie la case \`fd\` dans la case 1${N}; c'est l'ancienne case 1 qu'il ferme, pas \`fd\`. Une copie qui reste ouverte passe l'\`execve\` et peut bloquer un EOF.`,
      revoir: 'dup2',
    },
    {
      question: `\`< nofile cat | wc -l > outfile\` et \`outfile\` contenait \`ancien\`. Que contient-il ensuite${N}?`,
      options: ['`ancien`', 'Rien, le fichier est vide', '`0`'],
      bonne: 2,
      explication: `\`> outfile\` appartient à \`wc\`, qui ne dépend pas de l'échec de \`cat\`${N}: le fichier est vidé, puis \`wc\` écrit \`0\` après avoir lu un pipe vide.`,
      revoir: 'creer-vider',
    },
    {
      question: `\`< infile cat | nosuchcmd > outfile\`, et \`outfile\` n'existait pas. Existe-t-il ensuite${N}?`,
      options: ['Non, la commande est introuvable', 'Oui, vide', 'Oui, avec le contenu de infile'],
      bonne: 1,
      explication: `La redirection d'une commande passe avant que son échec soit signalé${N}: le fichier est créé, puis \`nosuchcmd\` est signalée introuvable et personne n'écrit.`,
      revoir: 'qui-ouvre',
    },
    {
      question: `Sous \`umask 000\`, quels droits a un fichier créé par \`> f\`${N}?`,
      options: ['`-rw-r--r--`', '`-rw-rw-rw-`', '`-rwxrwxrwx`'],
      bonne: 1,
      explication: `Sous \`umask 000\`, bash crée le fichier en \`rw-rw-rw-\`${N}: on en déduit qu'il demande 0666, puisqu'un \`umask\` nul ne retire rien. Avec \`umask 022\`, le même fichier serait en \`-rw-r--r--\`.`,
      revoir: 'droits',
    },
    {
      question: `\`< nofile nosuchcmd | wc -l > out\`${N}: combien de messages d'erreur${N}?`,
      options: ['Un, pour nofile', 'Deux, nofile et nosuchcmd, dans un ordre variable', 'Un, pour nosuchcmd'],
      bonne: 0,
      explication: `La redirection échoue d'abord, et la commande est abandonnée${N}: bash ne signale pas \`nosuchcmd\`.`,
      revoir: 'qui-ouvre',
    },
  ],
  defi: `Ton correcteur te demande que ton pipex **ajoute** à \`file2\` au lieu de l'écraser, comme \`< file1 cmd1 | cmd2 >> file2\`. Combien de lignes faut-il changer, et lesquelles${N}? Fais-le sans IA, chronomètre-toi, puis vérifie en lançant deux fois ton pipex sur le même outfile et en comparant avec deux fois la commande shell. Variante${N}: faire écrire aussi le stderr de \`cmd2\` dans \`file2\`, comme \`cmd2 > file2 2>&1\`${N}; l'ordre de deux \`dup2\` compte, la page minishell [Redirections et dup2](/comprendre/minishell/redirections) dit pourquoi.`,
  precedent: { slug: 'pipe-et-fd-a-fermer', titre: 'Le pipe et les fd à fermer' },
  suivant: { slug: 'execve-argv-et-path', titre: 'execve, argv et PATH' },
}
