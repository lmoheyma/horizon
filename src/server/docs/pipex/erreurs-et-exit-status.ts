// Page « Erreurs et exit status » : matiere dans docs/ressources/pipex-carte.md, concept 7 (tableau « deja couvert » du §4), §2.1 (fiche), §2.2 (testers), §2.3 (tableau des cas), decisions §5.B.1 et §5.B.6, annexe A (02 a 07, 15 a 17, 19 a 23, 27, 29).
// Les sorties sont celles de l'image amd64 du banc (bash 5.1.16, gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Citations : bash(1) (EXIT STATUS, COMMAND EXECUTION), perror(3) relus dans bash 5.1 et manpages-dev 5.10 extraits au banc le 2026-11-07 (apt-get download, troff) ; fiche 2023 au mot pres.
// Resume de minishell `exit-status` (status brut, 128 + n) et de gnl `erreurs-et-fd-invalides` (errno) : rien n'est rejoue, les pages sont renvoyees. Les lignes du tableau deja mesurees
// sur dup2-et-fichiers, execve-argv-et-path et comparer-a-bash sont resumees ; les predictions portent sur les lignes nouvelles. Le tableau final est mesure avec bash, jamais avec un pipex.
// Le banc tourne en root : les droits sont testes en `nobody` (setpriv), dans un dossier chmod 777. Aucun numero de fd n'est affiche ; PIPESTATUS n'est pas cite (course de `cat | nosuchcmd`, carte §5.A.7).
// Aucune `verif` ne depend de l'ordre de deux messages (stderr trie par `sort`, un lookahead par message), ni de l'ordre stdout / stderr (le verifier met tout stdout avant tout stderr).
// Anti-corrige : rate.c fait un open puis perror et strerror, tous.c affiche les textes de strerror ; ni fork, ni pipe, ni dup2, ni execve. Le pipeline, on le regarde faire par bash.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const DEUX_FICHIERS = `cd "$(mktemp -d)"; mkdir d
printf 'un\\ndeux\\n' > infile
{ < nofile cat | wc -l > nope/outfile; } 2> err
echo "status $?"
sort err
< infile cat | wc -l > d
echo "status $?"`

const CMD1 = `cd "$(mktemp -d)"
printf 'un\\ndeux\\n' > infile
< infile nosuchcmd | wc -l > outfile
echo "status $?"
cat outfile`

const CMD2 = `cd "$(mktemp -d)"; chmod 777 .
printf 'un\\ndeux\\n' > infile
printf 'echo hi\\n' > s
setpriv --reuid=65534 --regid=65534 --clear-groups bash --posix -c '
< infile cat | ./s > outfile; echo "status $?"
< infile cat | grep zzz > outfile; echo "status $?"; wc -c < outfile'`

const SIGNAL = `cd "$(mktemp -d)"
printf 'un\\n' > infile
< infile cat | sh -c 'kill -TERM $$' > outfile
echo "status $?"`

const RATE = `cd "$(mktemp -d)" && chmod 777 . && cat > rate.c <<'EOF'
#include <errno.h>
#include <fcntl.h>
#include <stdio.h>
#include <string.h>
#include <unistd.h>

/* ./rate fichier : un open en ecriture, puis perror et strerror s'il rate. */
int	main(int argc, char **argv)
{
	int	fd;
	int	err;

	if (argc != 2)
		return (2);
	fd = open(argv[1], O_WRONLY);
	if (fd == -1)
	{
		err = errno;
		perror(argv[1]);
		printf("strerror : %s\\n", strerror(err));
		return (1);
	}
	close(fd);
	return (0);
}
EOF
cc -Wall -Wextra -Werror rate.c -o rate
mkdir d; touch secret; chmod 000 secret
./rate nofile; ./rate d
setpriv --reuid=65534 --regid=65534 --clear-groups ./rate secret`

const TOUS = `cd "$(mktemp -d)" && cat > tous.c <<'EOF'
#include <stdio.h>
#include <string.h>

/* Les textes de strerror pour errno de 1 a 133. */
int	main(void)
{
	int	i;

	i = 1;
	while (i <= 133)
		printf("%s\\n", strerror(i++));
	return (0);
}
EOF
cc -Wall -Wextra -Werror tous.c -o tous
./tous | grep -c 'not found'
./tous | grep -n 'No such file or directory\\|Permission denied\\|Is a directory'`

export const erreursEtExitStatus: DocsPage = {
  projet: 'pipex',
  slug: 'erreurs-et-exit-status',
  titre: 'Erreurs et exit status',
  intro: `Après cette page, tu sauras ce que bash affiche, quel status il rend et ce qu'il fait de \`file2\` dans chaque cas d'erreur que la feuille de correction fait tester, d'où viennent 126, 127 et 128 + n, et ce que \`perror\` et \`strerror\` savent dire (et ce qu'ils ne savent pas dire).`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'execve-argv-et-path', titre: 'execve, argv et PATH' },
  mans: ['man 1 bash', 'man 3 perror', 'man 3 strerror'],
  comprendre: [
    { type: 'titre', id: 'regle', texte: 'Trois familles, une règle' },
    {
      type: 'texte',
      texte: `La feuille de correction arrête la soutenance sur une ligne${N}: «${N}La gestion des erreurs est correcte${N}: fichiers (in)existants, droits des fichiers, binaire de commande (in)existants, etc.${N}» Le sujet ne liste aucun message ni aucun status${N}: il dit «${N}like the shell${N}». La réponse de chaque cas est donc ce que fait \`< file1 cmd1 | cmd2 > file2\` dans bash, et tout le tableau de cette page se déduit d'une seule règle.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Chaque commande pour soi', texte: `Les deux commandes tournent dans deux processes. \`< file1\` appartient à \`cmd1\`, \`> file2\` à \`cmd2\`${N}: une erreur ne touche que **sa** commande, l'autre tourne quand même.` },
        { titre: 'Le message après les redirections', texte: `bash fait les redirections d'une commande **dans** le process de cette commande, et n'y signale «${N}command not found${N}» qu'ensuite, si elles ont réussi. Une redirection ratée abandonne la commande, sans autre message.` },
        { titre: 'La dernière décide', texte: `Le status du pipeline est celui de \`cmd2\`, quoi qu'il soit arrivé à \`cmd1\`. Si \`cmd2\` n'a pas pu être lancée, c'est bash qui choisit ce status${N}: 1, 126 ou 127.` },
      ],
    },

    { type: 'titre', id: 'fichiers', texte: 'Les fichiers' },
    {
      type: 'texte',
      texte: `La page [dup2, file1 et file2](/comprendre/pipex/dup2-et-fichiers) a mesuré les cas simples. **\`file1\` absent ou illisible**${N}: un message, \`cmd2\` tourne sur une entrée vide, \`file2\` est vidé puis écrit, et le status est celui de \`cmd2\`, donc souvent 0. C'est le comportement attendu de ton pipex. Beaucoup de pipex s'arrêtent au premier fichier manquant et rendent 1${N}: ce n'est pas ce que fait le shell, et michmos compare le status exact. **\`file2\` impossible** (dossier absent, pas de droit d'écriture)${N}: un message, \`cmd1\` a tourné, \`cmd2\` n'est pas lancée, status 1. Restent deux cas${N}: les deux fichiers en erreur à la fois, et un \`file2\` qui est un répertoire. \`sort err\` range les messages, pour que leur ordre d'arrivée ne compte pas.`,
    },
    {
      type: 'prediction',
      id: 'deux-fichiers',
      terminal: 'bash',
      commande: DEUX_FICHIERS,
      placeholder: 'Les messages et les deux status',
      sortie: 'status 1\nbash: line 3: nofile: No such file or directory\nbash: line 3: nope/outfile: No such file or directory\nbash: line 6: d: Is a directory\nstatus 1',
      surligner: ['status 1', 'd: Is a directory'],
      explication: `Deux messages${N}: chaque commande a tenté **sa** redirection, chacune dans son process. Le status vient de la seconde, qui n'a pas pu ouvrir sa sortie${N}: 1. bash(1), section EXIT STATUS${N}: «${N}If a command fails because of an error during expansion or redirection, the exit status is greater than zero.${N}» Bash rend 1, et c'est ce chiffre exact que compare michmos. Un répertoire en \`file2\` donne le même status, avec la raison \`Is a directory\`. En \`file1\`, c'est différent${N}: ouvrir un répertoire en lecture réussit, et c'est \`cat\` qui échoue en lisant (\`cat: -: Is a directory\`)${N}; \`cmd2\` décide du status, comme toujours.`,
      verif: { commande: DEUX_FICHIERS, attendu: '(?=[\\s\\S]*nofile: No such file or directory)(?=[\\s\\S]*nope/outfile: No such file or directory)(?=[\\s\\S]*: d: Is a directory)(?=[\\s\\S]*^status 1$[\\s\\S]*^status 1$)(?![\\s\\S]*^status [02-9])' },
    },

    { type: 'titre', id: 'commandes', texte: 'Les commandes' },
    {
      type: 'texte',
      texte: `bash(1), EXIT STATUS${N}: «${N}If a command is not found, the child process created to execute it returns a status of 127. If a command is found but is not executable, the return status is 126.${N}» La page [execve, argv et PATH](/comprendre/pipex/execve-argv-et-path) a mesuré les deux familles en \`cmd2\`${N}: 127 pour un nom introuvable dans le PATH (\`command not found\`), un chemin qui n'existe pas (\`/nope/cat: No such file or directory\`), une commande vide \`""\` ou un PATH absent${N}; 126 pour un répertoire (\`./d: Is a directory\`). Dans chaque cas, \`file2\` est créé, vide${N}: la redirection passe avant le message. Mais si c'est \`cmd1\` qui n'existe pas${N}?`,
    },
    {
      type: 'prediction',
      id: 'cmd1-introuvable',
      terminal: 'bash',
      commande: CMD1,
      placeholder: 'Le message, le status, le contenu de outfile',
      sortie: 'bash: line 3: nosuchcmd: command not found\nstatus 0\n0',
      surligner: ['status 0', '0'],
      explication: `Le 127 de \`nosuchcmd\` existe, mais personne ne le voit${N}: le status est celui de \`wc -l\`, qui a lu un pipe vide et écrit \`0\`. C'est la même chose qu'un \`file1\` absent, vu de \`cmd2\`${N}: rien n'arrive dans le pipe, et la fin de l'entrée suffit à \`wc\`. vfurmane passe \`notexisting\` en \`cmd1\` comme en \`cmd2\`${N}; il n'attend 127 que pour \`cmd2\`.`,
      verif: { commande: CMD1, attendu: '(?=[\\s\\S]*nosuchcmd: command not found)(?=[\\s\\S]*^status 0\\n0$)' },
    },
    {
      type: 'texte',
      texte: `Deux autres \`cmd2\`${N}: \`./s\`, un script lisible mais sans droit d'exécution, et \`grep zzz\`, une commande qui tourne bien mais ne trouve rien. Les droits passent par l'utilisateur \`nobody\` (\`setpriv\`), parce que le banc tourne en root${N}; au cluster, tape directement les deux lignes du milieu.`,
    },
    {
      type: 'prediction',
      id: 'cmd2-126-1',
      terminal: 'bash',
      commande: CMD2,
      placeholder: 'Le message, les deux status, la taille de outfile',
      sortie: 'bash: line 2: ./s: Permission denied\nstatus 126\nstatus 1\n0',
      surligner: ['status 126', 'status 1'],
      explication: `\`./s\` est trouvé (son nom contient un \`/\`, il n'est pas cherché), mais \`execve\` refuse de le lancer${N}: 126, avec la raison \`Permission denied\`. \`grep\`, lui, a tourné${N}: il rend 1 parce qu'il n'a rien trouvé, et \`outfile\` fait 0 octet. Ce 1 n'est pas un code de bash, c'est celui de \`grep\`${N}: ton pipex doit le rendre tel quel. Bash n'invente un status (1, 126, 127) que quand la commande n'a pas pu tourner${N}; sinon, il transmet le sien.`,
      verif: { commande: CMD2, attendu: '(?=[\\s\\S]*\\./s: Permission denied)(?=[\\s\\S]*^status 126\\nstatus 1\\n0$)' },
    },

    { type: 'titre', id: 'signal', texte: '128 + n, en résumé' },
    {
      type: 'texte',
      texte: `Une commande peut aussi mourir d'un signal, sans jamais appeler \`exit\`. Ton \`waitpid\` le voit dans le status brut${N}: \`WIFSIGNALED\` est vrai, et \`WTERMSIG\` donne le numéro du signal. bash(1)${N}: «${N}When a command terminates on a fatal signal N, bash uses the value of 128+N as the exit status.${N}» La page minishell [Exit status](/comprendre/minishell/exit-status) part du status brut, détaille les valeurs réservées et les signaux du terminal${N}; tu peux la lire maintenant, ce résumé suffit pour pipex. \`sh -c 'kill -TERM $$'\` s'envoie SIGTERM, le signal 15.`,
    },
    {
      type: 'prediction',
      id: 'sigterm',
      terminal: 'bash',
      commande: SIGNAL,
      placeholder: 'Le status',
      sortie: 'status 143',
      surligner: ['status 143'],
      explication: `128 + 15 = 143. Un pipex qui ne regarde que \`WEXITSTATUS\` rend ici une valeur sans rapport${N}: pour un child tué, ce champ ne veut rien dire. michmos range tout status de 129 à 249 dans une catégorie «${N}FATAL ERROR${N}»${N}: c'est son classement à lui, une convention de tester, pas une règle du sujet. Le sujet dit «${N}like the shell${N}», et le shell rend 143${N}: c'est la bonne réponse, et le status exact que michmos obtient lui-même de bash.`,
      verif: { commande: SIGNAL, attendu: '(?<![\\s\\S])status 143\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'tableau', texte: 'Le tableau de soutenance' },
    {
      type: 'texte',
      texte: `Toutes les lignes viennent de bash 5.1 (\`bash --posix -c\`), mesurées au banc d'Horizon, les droits en \`nobody\`. Le message est écrit sans son préfixe \`bash: line 1:\`. «${N}vide${N}»${N}: \`file2\` est créé et ne contient rien${N}; «${N}écrit${N}»${N}: \`cmd2\` y a écrit sa sortie.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'file1 absent', texte: `\`nofile: No such file or directory\` · status de \`cmd2\` (0 avec \`wc -l\`) · écrit.` },
        { titre: 'file1 sans droit de lecture', texte: `\`secret: Permission denied\` · status de \`cmd2\` · écrit.` },
        { titre: 'file2 dans un dossier absent', texte: `\`nope/outfile: No such file or directory\` · 1 · pas créé.` },
        { titre: 'file2 sans droit d\'écriture', texte: `\`ferme: Permission denied\` · 1 · inchangé.` },
        { titre: 'file2 est un répertoire', texte: `\`d: Is a directory\` · 1 · rien n'est écrit.` },
        { titre: 'cmd1 introuvable', texte: `\`nosuchcmd: command not found\` · status de \`cmd2\` · écrit.` },
        { titre: 'cmd2 introuvable', texte: `\`nosuchcmd: command not found\` · 127 · vide. Même status pour \`/nope/cat\` (\`No such file or directory\`), \`""\` (\`: command not found\`) et un PATH absent.` },
        { titre: 'cmd2 non exécutable', texte: `\`./s: Permission denied\` ou \`./d: Is a directory\` · 126 · vide.` },
        { titre: 'cmd2 échoue ou meurt', texte: `Le message de la commande, s'il y en a un · son status (1 pour \`grep\` sans résultat), ou 128 + n · ce qu'elle a écrit.` },
        { titre: 'file1 absent et cmd2 introuvable', texte: `Deux messages, dans un ordre variable · 127 · vide.` },
        { titre: 'file1 absent et cmd1 introuvable', texte: `\`nofile\` seulement, la redirection a raté avant le message · status de \`cmd2\` · écrit.` },
        { titre: 'file1 absent et file2 impossible', texte: `Deux messages, dans un ordre variable · 1 · pas créé.` },
      ],
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `**Le nombre d'arguments n'est pas dans le tableau.** \`./pipex a b c\` n'a pas d'équivalent en shell${N}: la feuille exige «${N}4 arguments, ni plus, ni moins${N}», le message et le status sont à toi. Seule exigence, ne pas planter${N}: michmos et vfurmane lancent ton pipex avec 0 à 3 arguments.`,
    },

    { type: 'titre', id: 'messages', texte: 'perror, strerror et command not found' },
    {
      type: 'texte',
      texte: `Pour écrire ces messages, ta liste de fonctions autorisées contient \`perror\` et \`strerror\`. perror(3)${N}: «${N}the argument string s is printed, followed by a colon and a blank. Then an error message corresponding to the current value of errno and a new-line.${N}» \`strerror(errno)\` rend le même texte, seul, sans rien écrire${N}: à toi de l'assembler. La page get_next_line [Erreurs et fd invalides](/comprendre/get_next_line/erreurs-et-fd-invalides) montre \`errno\` sur des \`read\` ratés. Le programme \`rate\` fait un seul \`open\` en écriture, sans \`O_CREAT\`, et dit pourquoi il a raté, des deux façons.`,
    },
    {
      type: 'prediction',
      id: 'perror',
      terminal: 'bash',
      commande: RATE,
      placeholder: 'Les trois paires de lignes',
      sortie: 'nofile: No such file or directory\nstrerror : No such file or directory\nd: Is a directory\nstrerror : Is a directory\nsecret: Permission denied\nstrerror : Permission denied',
      surligner: ['No such file or directory', 'Is a directory', 'Permission denied'],
      explication: `Les trois raisons des fichiers du tableau, mot pour mot celles de bash, qui les tire du même \`errno\`. \`perror(argv[1])\` donne directement la forme \`nom: raison\`. Le programme garde \`errno\` dans \`err\` avant d'appeler \`perror\`${N}: perror(3) prévient que «${N}errno is undefined after a successful system call or library function call: this call may well change this variable, even though it succeeds${N}». Lis \`errno\` juste après l'appel qui a raté, avant tout autre appel. Dans le banc, les lignes de \`printf\` (stdout) et de \`perror\` (stderr) peuvent arriver dans un autre ordre.`,
      verif: { commande: RATE, attendu: '(?=[\\s\\S]*^nofile: No such file or directory$)(?=[\\s\\S]*^d: Is a directory$)(?=[\\s\\S]*^secret: Permission denied$)(?=[\\s\\S]*^strerror : No such file or directory\\nstrerror : Is a directory\\nstrerror : Permission denied$)' },
    },
    {
      type: 'texte',
      texte: `Et «${N}command not found${N}»${N}? \`tous\` affiche le texte de \`strerror\` pour chaque valeur d'\`errno\` de 1 à 133. Combien contiennent \`not found\`${N}?`,
    },
    {
      type: 'prediction',
      id: 'pas-errno',
      terminal: 'bash',
      commande: TOUS,
      placeholder: 'Le compte, puis les lignes trouvées',
      sortie: '0\n2:No such file or directory\n13:Permission denied\n21:Is a directory',
      surligner: ['0'],
      explication: `Aucune. «${N}command not found${N}» n'est pas un texte d'\`errno\`${N}: c'est bash qui l'écrit, quand sa recherche dans le PATH n'a rien donné (bash(1)${N}: «${N}the shell prints an error message and returns an exit status of 127${N}»). Un \`execve\` sur un chemin qui n'existe pas rate avec \`ENOENT\`, la ligne 2${N}: \`perror\` dirait \`No such file or directory\`. Pour une commande introuvable dans le PATH, ce message-là, c'est toi qui l'écris${N}; pour \`/nope/cat\`, bash donne justement le texte d'\`ENOENT\`. Les numéros 2, 13 et 21 sont ceux de Linux (\`ENOENT\`, \`EACCES\`, \`EISDIR\`)${N}; compare les noms, pas les chiffres.`,
      verif: { commande: TOUS, attendu: '(?<![\\s\\S])0\\n2:No such file or directory\\n13:Permission denied\\n21:Is a directory\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Le sens de bash, pas ses mots.** Ton message doit dire ce que dit bash${N}: le nom en cause et la raison. Le préfixe est libre (\`pipex:\`, ton nom de programme, rien), et un message un peu différent pour le même sens reste juste (\`Permission denied\` de \`perror\` là où bash écrit \`Is a directory\` pour un répertoire en commande). vfurmane cherche seulement \`command not found\` dans stderr${N}; pipexMedic remplace \`bash\` par \`pipex\` dans les messages de bash et compare mot pour mot, ce qui est une **convention de tester**, pas une phrase du sujet. Son README le dit lui-même${N}: «${N}There is no need to pass them to validate the project.${N}»`,
    },

    { type: 'titre', id: 'child', texte: 'Quand un child ne peut pas lancer sa commande' },
    {
      type: 'texte',
      texte: `Où ton pipex détecte qu'une commande ne peut pas être lancée, c'est ton choix. Mais l'échec d'\`execve\`, lui, arrive forcément dans un child, après le \`fork\`${N}: c'est là qu'il est appelé. Ce child a une copie de toute la mémoire du parent${N}: s'il ne sort pas, il continue le code du parent, lance peut-être une seconde commande, ou attend des children qui ne sont pas les siens. Ce qu'on attend de lui${N}: le même sens que le message de bash, aucune fuite, et le status que bash aurait rendu, 127 ou 126 (\`exit\` est dans ta liste). La fuite d'un child compte comme les autres («${N}Memory leaks will not be tolerated.${N}»)${N}: michmos ne suit pas les children dans valgrind, mais ton correcteur peut ajouter \`--trace-children=yes\`.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'remplir', texte: 'Remplis le tableau avec ton pipex' },
    {
      type: 'texte',
      texte: `Reprends le harnais de [Bash comme référence](/comprendre/pipex/comparer-a-bash). Pour chaque ligne du tableau, cache les colonnes, écris ta prédiction (message, status, état de \`file2\`), lance la commande shell, puis ton pipex avec les mêmes fichiers. Travaille dans un dossier neuf, outfile absent puis prérempli avec \`ancien\`, et compare stderr **trié**.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'file1 absent', texte: `\`./pipex nofile cat "wc -l" out\`${N}: ton status vaut-il 0, et \`out\` contient-il \`0\`${N}? Si ton pipex rend 1, cherche où il s'arrête.` },
        { titre: 'cmd1 puis cmd2 introuvables', texte: `\`./pipex infile nosuchcmd "wc -l" out\`, puis \`./pipex infile cat nosuchcmd out\`${N}: 0 puis 127, et \`out\` créé dans les deux cas.` },
        { titre: '126', texte: `Un script sans droit d'exécution, puis un répertoire, en \`cmd2\`${N}: 126 les deux fois. Ton message dit-il la même chose que bash${N}?` },
        { titre: 'Un status transmis', texte: `\`./pipex infile cat "grep zzz" out\`${N}: 1, le status de \`grep\`. Puis \`./pipex infile cat "sleep 5" out\`, et depuis un autre terminal \`pkill -TERM sleep\`${N}: 143.` },
        { titre: 'Les deux fichiers', texte: `\`./pipex nofile cat "wc -l" nope/out\`${N}: deux messages, status 1. Puis \`chmod 000\` sur l'infile et \`chmod 444\` sur l'outfile, au cluster, sans être root.` },
        { titre: 'Les arguments', texte: `\`./pipex\`, puis avec 1, 2, 3 et 5 arguments${N}: aucun crash, aucune fuite, un message.` },
        { titre: 'Les children sous valgrind', texte: `\`valgrind --trace-children=yes --leak-check=full ./pipex infile nosuchcmd cat out\`${N}: le child qui n'a pas trouvé sa commande sort-il sans fuite${N}?` },
      ],
    },
    { type: 'titre', id: 'modifier', texte: 'Prédis, puis modifie rate.c' },
    {
      type: 'texte',
      texte: `Copie \`rate.c\` dans un dossier à toi. Pour chaque modification, écris ce que tu attends, puis compile et relance \`./rate nofile\`.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'errno lu trop tard', texte: `Supprime \`err\`, appelle \`perror\`, puis \`strerror(errno)\`. Le message change-t-il ici${N}? Le man garantit-il qu'il ne changera jamais${N}?` },
        { titre: 'Sans perror', texte: `Remplace \`perror\` par trois \`write\` sur le fd 2 (le nom, \`: \`, le texte de \`strerror\`) suivis d'un \`\\n\`. La sortie est-elle identique${N}? Puis préfixe le tout par \`pipex: \`.` },
        { titre: 'Un mot sans /', texte: `Remplace \`open\` par \`access(argv[1], X_OK)\` et lance \`./rate ls\`. Que dit \`perror\`${N}? Pourquoi n'est-ce pas \`command not found\`${N}?` },
      ],
    },
  ],
  verifie: [
    {
      question: `\`< nofile cat | wc -l > outfile\`${N}: que vaut \`$?\`${N}?`,
      options: [`1${N}: un fichier manque`, `0${N}: le status de \`wc\`, qui a tourné sur une entrée vide`, `127${N}: \`cat\` n'a pas pu tourner`],
      bonne: 1,
      explication: `L'échec de \`< nofile\` ne touche que \`cat\`. \`wc -l\` lit un pipe vide, écrit \`0\` et rend 0${N}: c'est le status du pipeline.`,
      revoir: 'fichiers',
    },
    {
      question: `\`< infile cat | nosuchcmd > outfile\`${N}: status, et état de \`outfile\`${N}?`,
      options: ['127, outfile créé et vide', '127, outfile pas créé', '1, outfile créé et vide'],
      bonne: 0,
      explication: `La redirection est faite avant que bash signale la commande introuvable${N}; le child rend 127.`,
      revoir: 'commandes',
    },
    {
      question: `\`< infile cat | wc -l > nope/outfile\`, et \`nope/\` n'existe pas. Que vaut \`$?\`${N}?`,
      options: ['0', '127', '1'],
      bonne: 2,
      explication: `\`wc\` n'est pas lancé, sa redirection a raté${N}: bash rend 1, «${N}greater than zero${N}».`,
      revoir: 'fichiers',
    },
    {
      question: `«${N}command not found${N}» est-il un texte de \`strerror\`${N}?`,
      options: [`Oui, celui d'\`ENOENT\``, `Non${N}: c'est bash qui l'écrit quand sa recherche dans le PATH échoue`, `Oui, celui d'\`EACCES\``],
      bonne: 1,
      explication: `Aucun des 133 textes de \`strerror\` ne contient \`not found\`. \`ENOENT\` donne \`No such file or directory\`.`,
      revoir: 'messages',
    },
    {
      question: `La dernière commande est tuée par SIGTERM (signal 15). Que doit rendre pipex${N}?`,
      options: ['15', '143', '1'],
      bonne: 1,
      explication: `128 + 15 = 143${N}: le child n'a pas d'exit status, \`WIFSIGNALED\` est vrai, et bash applique 128 + n.`,
      revoir: 'signal',
    },
  ],
  defi: `Ton correcteur te demande que pipex rende 1 dès qu'une des deux commandes échoue, même la première, comme \`set -o pipefail\` (sauf qu'avec \`pipefail\`, bash rend le status de la dernière commande qui échoue). Quelles lignes faut-il changer, et lesquelles ne bougent pas${N}? Fais-le sans IA, chronomètre-toi, puis vérifie sur \`< nofile cat | wc -l\` et \`< infile nosuchcmd | wc -l\`${N}: bash rend 0 aux deux, ta version doit rendre 1. Variante${N}: préfixer tous tes messages par \`pipex: \`, sans toucher à leur sens.`,
  precedent: { slug: 'execve-argv-et-path', titre: 'execve, argv et PATH' },
  suivant: { slug: 'bonus-plusieurs-pipes', titre: `Bonus${N}: plusieurs pipes` },
}
