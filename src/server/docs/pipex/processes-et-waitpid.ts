// Page « fork et waitpid » : matiere dans docs/ressources/pipex-carte.md, concept 3 (tableau « deja couvert » du §4), §2.3 (ordre de fin, zombie, signal), decision §5.B.8, annexe A (21-ordre-fin, 16-signal, c-zombie).
// Les sorties sont celles de l'image amd64 du banc (bash 5.1.16, gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Citations : bash(1) 5.1 et execve(2) via la carte ; wait(2) et fork(2) relus dans manpages-dev 5.10 extrait au banc le 2026-11-07 (apt-get download, troff).
// Resume de minishell `processes` (§5.B.8) : aucune de ses experiences n'est rejouee ici ($BASHPID, cd dans un pipe, ps, zombie par exec sleep, time).
// deux.c : l'ordre de fin des deux children est force (le child 1 attend le fichier `go`, cree par le parent apres le premier wait) ; aucune course,
// aucun PID affiche (le programme ecrit « child 1 » ou « child 2 »), attentes bornees (30 s et 10 s). /proc : Linux seulement.
// Anti-corrige : aucun child ne fait execve, aucun pipe, aucun dup2 ; le pipeline, on le regarde faire par bash.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const DEUX = `cd "$(mktemp -d)" && cat > deux.c <<'EOF'
#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <sys/wait.h>

/* Etat d'un process, lu dans /proc/<pid>/stat (3e champ) ; '-' s'il n'existe plus. */
static char	etat(pid_t pid)
{
	char	chemin[64];
	FILE	*f;
	char	c;

	snprintf(chemin, sizeof(chemin), "/proc/%d/stat", (int)pid);
	f = fopen(chemin, "r");
	if (f == NULL)
		return ('-');
	if (fscanf(f, "%*d %*s %c", &c) != 1)
		c = '?';
	fclose(f);
	return (c);
}

static void	afficher(const char *appel, pid_t rendu, pid_t un, int status)
{
	printf("%-14s rend le child %d : WIFEXITED %d, WEXITSTATUS %d\\n",
		appel, rendu == un ? 1 : 2, WIFEXITED(status) != 0, WEXITSTATUS(status));
}

int	main(int argc, char **argv)
{
	pid_t	un;
	pid_t	deux;
	pid_t	rendu;
	int		status;
	int		i;

	if (argc != 2)
		return (1);
	unlink("go");
	un = fork();
	if (un == -1)
		return (perror("fork"), 1);
	if (un == 0)
	{
		i = 0;
		while (access("go", F_OK) != 0 && i++ < 3000)
			usleep(10000);
		exit(3);
	}
	deux = fork();
	if (deux == -1)
		return (perror("fork"), 1);
	if (deux == 0)
		exit(4);
	if (strcmp(argv[1], "wait") == 0)
	{
		rendu = wait(&status);
		afficher("wait", rendu, un, status);
		close(open("go", O_CREAT | O_WRONLY, 0644));
		rendu = wait(&status);
		afficher("wait", rendu, un, status);
		return (0);
	}
	close(open("go", O_CREAT | O_WRONLY, 0644));
	rendu = waitpid(un, &status, 0);
	afficher("waitpid(un)", rendu, un, status);
	i = 0;
	while (etat(deux) != 'Z' && i++ < 1000)
		usleep(10000);
	printf("child 2 : etat %c\\n", etat(deux));
	rendu = waitpid(deux, &status, 0);
	afficher("waitpid(deux)", rendu, un, status);
	printf("child 2 : etat %c\\n", etat(deux));
	return (0);
}
EOF
cc -Wall -Wextra -Werror deux.c -o deux`

const DEUX_WAIT = `${DEUX}
./deux wait`

const DEUX_WAITPID = `${DEUX}
./deux waitpid`

const ORDRE_FIN = `sh -c "sleep 1; exit 3" < /etc/hostname | sh -c "exit 4"
echo "status $?"
sh -c "exit 3" < /etc/hostname | sh -c "sleep 1; exit 4"
echo "status $?"`

const SIGNAL = `echo x | sh -c 'kill -TERM $$'
echo "status $?"`

const SCRIPTS = `cd "$(mktemp -d)"
printf '#!/bin/sh\\nsleep 1\\nexit 3\\n' > lent
printf '#!/bin/sh\\nexit 4\\n' > rapide
chmod +x lent rapide
< /etc/hostname ./lent | ./rapide > outfile
echo "status $?"
< /etc/hostname ./rapide | ./lent > outfile
echo "status $?"`

export const processesEtWaitpid: DocsPage = {
  projet: 'pipex',
  slug: 'processes-et-waitpid',
  titre: 'fork et waitpid',
  intro: `Après cette page, tu sauras pourquoi pipex crée un child par commande, ce qui distingue \`wait\` de \`waitpid\`, pourquoi le status à rendre est celui de la dernière commande du pipeline et pas celui du dernier process à finir, et ce que devient un child que personne n'attend.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'comparer-a-bash', titre: 'Bash comme référence' },
  mans: ['man 2 fork', 'man 2 wait'],
  comprendre: [
    { type: 'titre', id: 'deux-process', texte: 'Deux commandes, deux processes' },
    {
      type: 'texte',
      texte: `\`< file1 cmd1 | cmd2 > file2\` fait tourner deux programmes. bash(1) le dit dans sa section Pipelines${N}: «${N}Each command in a pipeline is executed as a separate process (i.e., in a subshell).${N}» Deux commandes, deux processes, qui tournent **en même temps**. Ton pipex fera pareil${N}: \`fork\`, \`wait\` et \`waitpid\` sont dans la liste des fonctions autorisées.`,
    },
    {
      type: 'texte',
      texte: `Pourquoi deux processes de plus, et pas pipex lui-même qui devient \`cmd1\`${N}? Parce qu'\`execve\` **remplace** le programme du process qui l'appelle${N}: «${N}execve() does not return on success${N}» (execve(2)). Un pipex qui appelle \`execve\` lui-même devient la commande, et il n'y a plus personne pour lancer la seconde ni pour rendre son status. Qui appelle \`execve\`, alors, et qui reste pipex pour lancer l'autre commande et rendre le status${N}? C'est la première question de ton schéma${N}; \`fork\`, juste en dessous, en donne les pièces. Ce que fait \`execve\` exactement est dans [execve, argv et PATH](/comprendre/pipex/execve-argv-et-path).`,
    },
    {
      type: 'texte',
      texte: `\`fork\` en cinq phrases. Il crée une **copie** du process qui l'appelle${N}: après l'appel, le parent et le child exécutent la suite du même code. La mémoire du child est une copie${N}: ce qu'il modifie ne change rien chez le parent. Il reçoit aussi une copie de la table des file descriptors, ce qui permettra les pipes et les redirections des pages suivantes. Les deux processes tournent en parallèle, et rien ne dit lequel avance le premier. Pour voir tout ça dans bash (\`$BASHPID\`, un \`cd\` perdu dans un pipe, un zombie dans \`ps\`), la page minishell [Processes, fork et wait](/comprendre/minishell/processes) va plus loin${N}; tu peux la lire maintenant, pipex n'en a pas besoin.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Les trois retours de fork.** La section RETURN VALUE de \`man 2 fork\`${N}: «${N}On success, the PID of the child process is returned in the parent, and 0 is returned in the child. On failure, -1 is returned in the parent, no child process is created${N}». Ton pipex doit traiter les trois. Et garde la valeur reçue par le parent${N}: c'est le seul moyen de désigner ce child plus tard.`,
    },

    { type: 'titre', id: 'attendre', texte: 'wait ou waitpid' },
    {
      type: 'texte',
      texte: `Le parent doit attendre ses children, et tous${N}: «${N}The shell waits for all commands in the pipeline to terminate before returning a value.${N}» (bash(1)). Tu l'as mesuré dans [Bash comme référence](/comprendre/pipex/comparer-a-bash)${N}: \`< nofile cat | sleep 1\` dure une seconde, même si \`cat\` n'a pas pu démarrer. Pour attendre, deux appels. Leur différence, c'est **quel** child ils te rendent.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'wait', texte: `«${N}The wait() system call suspends execution of the calling thread until one of its children terminates.${N}» **Un** child, n'importe lequel${N}: le premier qui a fini. Le man ajoute que \`wait(&wstatus)\` «${N}is equivalent to: waitpid(-1, &wstatus, 0);${N}».` },
        { titre: 'waitpid', texte: `«${N}The waitpid() system call suspends execution of the calling thread until a child specified by pid argument has changed state.${N}» Avec un \`pid\` positif${N}: «${N}meaning wait for the child whose process ID is equal to the value of pid.${N}» **Ce** child-là, et pas un autre${N}: celui dont \`fork\` t'a donné le PID.` },
      ],
    },
    {
      type: 'texte',
      texte: `Le programme suivant crée deux children qui ne lancent aucune commande. Le child 1 sort avec le code 3, le child 2 avec le code 4. Le child 2 sort tout de suite${N}; le child 1 attend qu'un fichier \`go\` apparaisse, et le parent ne le crée qu'**après** son premier appel. Ce fichier ne sert qu'à **forcer** l'ordre de fin, pour que le programme affiche toujours la même chose${N}: le child 2 finit le premier. Dans pipex, cet ordre, tu ne le choisis pas. Le programme affiche «${N}child 1${N}» ou «${N}child 2${N}», pas les PID, et lit le code de sortie avec les macros \`WIFEXITED\` et \`WEXITSTATUS\` de \`man 2 wait\`. Lance-le au cluster${N}: il lit \`/proc\`, qui n'existe pas sous macOS.`,
    },
    {
      type: 'prediction',
      id: 'deux-wait',
      terminal: 'bash',
      commande: DEUX_WAIT,
      placeholder: 'Quel child rend chaque wait, et avec quel code',
      sortie: 'wait           rend le child 2 : WIFEXITED 1, WEXITSTATUS 4\nwait           rend le child 1 : WIFEXITED 1, WEXITSTATUS 3',
      surligner: ['rend le child 2', 'rend le child 1'],
      explication: `\`wait\` rend les children **dans l'ordre où ils finissent**, pas dans l'ordre des \`fork\`${N}: le child 2, créé en second, sort en premier. Retiens la dernière ligne${N}: si ton pipex gardait «${N}le status du dernier rendu par \`wait\`${N}», il aurait ici 3, le code du child 1. La partie suivante montre ce que bash, lui, aurait rendu.`,
      verif: { commande: DEUX_WAIT, attendu: '(?<![\\s\\S])wait\\s+rend le child 2 : WIFEXITED 1, WEXITSTATUS 4\\nwait\\s+rend le child 1 : WIFEXITED 1, WEXITSTATUS 3\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Même programme, autre mode${N}: le parent crée \`go\`, attend le child 1 **par son PID**, puis regarde dans quel état est le child 2 avant de l'attendre à son tour. La lettre vient du troisième champ de \`/proc/<pid>/stat\`${N}: \`Z\` pour zombie, \`-\` quand le fichier n'existe plus.`,
    },
    {
      type: 'prediction',
      id: 'deux-waitpid',
      terminal: 'bash',
      commande: DEUX_WAITPID,
      placeholder: 'Ce que rend chaque waitpid, et les deux états du child 2',
      sortie: 'waitpid(un)    rend le child 1 : WIFEXITED 1, WEXITSTATUS 3\nchild 2 : etat Z\nwaitpid(deux)  rend le child 2 : WIFEXITED 1, WEXITSTATUS 4\nchild 2 : etat -',
      surligner: ['rend le child 1', 'etat Z', 'etat -'],
      explication: `\`waitpid(un, ...)\` rend le child 1, même si le child 2 a fini avant lui${N}: tu choisis qui tu attends, l'ordre de fin ne compte plus. Pendant ce temps, le child 2 est fini mais pas attendu${N}: état \`Z\`, un **zombie**. wait(2), section NOTES${N}: «${N}A child that terminates, but has not been waited for becomes a "zombie".${N}» Le kernel garde son code de sortie pour le jour où le parent le demandera${N}; et tant qu'il n'est pas attendu, «${N}it will consume a slot in the kernel process table${N}». Après \`waitpid(deux, ...)\`, il a disparu${N}: plus de \`/proc\`, d'où le \`-\`. Un pipex qui n'attend qu'un child laisse l'autre zombie jusqu'à sa propre fin${N}; attends-les tous.`,
      verif: { commande: DEUX_WAITPID, attendu: '(?<![\\s\\S])waitpid\\(un\\)\\s+rend le child 1 : WIFEXITED 1, WEXITSTATUS 3\\nchild 2 : etat Z\\nwaitpid\\(deux\\)\\s+rend le child 2 : WIFEXITED 1, WEXITSTATUS 4\\nchild 2 : etat -\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'dernier', texte: 'La dernière commande, pas la dernière finie' },
    {
      type: 'texte',
      texte: `Le status d'un pipeline est celui de sa dernière commande, tu l'as vu dans [Bash comme référence](/comprendre/pipex/comparer-a-bash) («${N}the exit status of the last command${N}»). Reste à savoir ce que «${N}dernière${N}» veut dire${N}: la dernière **écrite**, ou la dernière **à finir**${N}? Deux pipelines${N}: dans le premier, la première commande traîne une seconde${N}; dans le second, c'est l'autre.`,
    },
    {
      type: 'prediction',
      id: 'ordre-fin',
      terminal: 'bash',
      commande: ORDRE_FIN,
      placeholder: 'Les deux status',
      sortie: 'status 4\nstatus 4',
      surligner: ['status 4'],
      explication: `4 les deux fois. Dans le premier pipeline, \`exit 4\` finit le premier, et c'est quand même son code que bash rend${N}: «${N}dernière${N}» veut dire la dernière **du pipeline**, celle qui écrit dans \`file2\`, quel que soit le moment où elle finit. C'est exactement le piège de \`deux.c\` en mode \`wait\`${N}: garder le code du dernier rendu par \`wait\` donnerait 3 ici. À toi de trouver comment ton pipex sait, une fois tout le monde attendu, lequel des deux codes est celui de \`cmd2\`${N}: tout ce qu'il faut est sur cette page.`,
      verif: { commande: ORDRE_FIN, attendu: '(?<![\\s\\S])status 4\\nstatus 4\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Un dernier détail sur ce code. \`waitpid\` ne te rend pas «${N}4${N}», il te rend un **status brut**, un entier qui dit aussi **comment** le child s'est terminé. \`WEXITSTATUS\` n'a de sens que si \`WIFEXITED\` est vrai${N}: le child a appelé \`exit\`. L'autre cas, c'est un child tué par un signal (\`WIFSIGNALED\`, \`WTERMSIG\`). Ici, la dernière commande se tue elle-même avec le signal \`TERM\`, le numéro 15.`,
    },
    {
      type: 'prediction',
      id: 'signal',
      terminal: 'bash',
      commande: SIGNAL,
      placeholder: 'Le status',
      sortie: 'status 143',
      surligner: ['status 143'],
      explication: `143, soit 128 + 15${N}: bash ne trouve pas de code de sortie, puisque \`sh\` n'a jamais appelé \`exit\`, et rend 128 plus le numéro du signal. Un pipex qui lit \`WEXITSTATUS\` sans regarder \`WIFEXITED\` rendrait 0 ici. Ce que bash fait de chaque cas est dans [Erreurs et exit status](/comprendre/pipex/erreurs-et-exit-status)${N}; pour le détail des macros, la page minishell [Exit status](/comprendre/minishell/exit-status).`,
      verif: { commande: SIGNAL, attendu: '(?<![\\s\\S])status 143\\s*(?![\\s\\S])' },
    },
  ],
  essaie: [
    { type: 'titre', id: 'ton-pipex', texte: "Tester l'attente de ton pipex" },
    {
      type: 'texte',
      texte: `Pour donner l'expérience de l'ordre de fin à ton pipex, il te faut deux commandes sans espace${N}: deux petits scripts, \`lent\` (une seconde, puis code 3) et \`rapide\` (code 4 tout de suite). Prédis les deux status de bash.`,
    },
    {
      type: 'prediction',
      id: 'scripts',
      terminal: 'bash',
      commande: SCRIPTS,
      placeholder: 'Les deux status',
      sortie: 'status 4\nstatus 3',
      surligner: ['status 4', 'status 3'],
      explication: `Toujours le code de la commande écrite en second${N}: 4 quand \`rapide\` est dernière, alors qu'elle finit une seconde avant \`lent\`${N}; 3 quand c'est \`lent\`. Dans le même dossier, \`./pipex /etc/hostname ./lent ./rapide outfile; echo $?\` doit afficher 4, et \`./pipex /etc/hostname ./rapide ./lent outfile; echo $?\` doit afficher 3. Ajoute ces deux cas à ton harnais, avec la durée${N}: environ une seconde chacun.`,
      verif: { commande: SCRIPTS, attendu: '(?<![\\s\\S])status 4\\nstatus 3\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Pourquoi des scripts et pas \`"sh -c 'exit 3'"\`${N}? Parce que les quotes dans une commande sont hors sujet${N}: ton pipex n'a pas à les comprendre (voir [execve, argv et PATH](/comprendre/pipex/execve-argv-et-path)). La première ligne \`#!/bin/sh\` compte${N}: bash lance un script sans elle, ton \`execve\` non.`,
    },
    { type: 'titre', id: 'modifier', texte: 'Prédis, puis modifie deux.c' },
    {
      type: 'texte',
      texte: `Copie \`deux.c\` dans un dossier à toi. Pour chaque modification, écris ce que tu attends, puis compile et lance le mode indiqué.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: `Mode wait${N}: crée go avant le premier wait`, texte: `Plus rien ne force l'ordre de fin. Lance \`./deux wait\` dix fois${N}: le child 2 sort-il toujours le premier${N}? Peut-être sur ta machine, mais rien ne le garantit${N}: c'est la situation de pipex, où tu ne choisis jamais qui finit le premier.` },
        { titre: `Mode waitpid${N}: retire le dernier waitpid`, texte: `La dernière ligne affiche-t-elle encore \`-\`${N}? Un child jamais attendu reste \`Z\` tant que son parent vit.` },
        { titre: `Mode waitpid${N}: retire la création de go`, texte: `Combien de temps le programme met-il à afficher sa première ligne${N}? \`waitpid(un, ...)\` attend le child 1, et rien d'autre${N}: ici, jusqu'à ce que le child 1 abandonne, au bout de 30 secondes. Attendre un child qui ne finit pas, c'est bloquer avec lui${N}; la page suivante montre comment une commande de pipex peut ne jamais finir.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Que vaut \`$?\` après \`sh -c "sleep 1; exit 3" | sh -c "exit 4"\`${N}?`,
      options: [`3${N}: c'est la commande qui finit en dernier`, `4${N}: c'est la dernière commande du pipeline`, `7${N}: les deux codes s'ajoutent`],
      bonne: 1,
      explication: `Le status d'un pipeline est celui de sa dernière commande, dans l'ordre où elle est écrite. L'ordre de fin ne compte pas${N}: le banc rend 4 dans les deux sens.`,
      revoir: 'dernier',
    },
    {
      question: `Deux children tournent. Que rend \`wait(&status)\`${N}?`,
      options: [`Le premier child créé`, `Le premier child qui a fini`, `Le dernier child créé`],
      bonne: 1,
      explication: `«${N}until one of its children terminates${N}»${N}: \`wait\` rend un child qui a fini, dans l'ordre de fin. Pour un child précis, c'est \`waitpid\` avec son PID.`,
      revoir: 'attendre',
    },
    {
      question: `Ton parent appelle \`waitpid\` avec le PID du child 1, alors que le child 2 a déjà fini. Que se passe-t-il${N}?`,
      options: [`waitpid rend le child 2, qui a fini le premier`, `waitpid attend le child 1${N}; le child 2 reste zombie en attendant`, `waitpid échoue, car un autre child est prêt`],
      bonne: 1,
      explication: `\`waitpid\` avec un PID positif n'attend que ce child. Le child 2, fini et pas encore attendu, est en état \`Z\` jusqu'à son propre \`waitpid\`.`,
      revoir: 'attendre',
    },
    {
      question: `Un child a fini, son parent ne l'a pas encore attendu. Dans quel état est-il${N}?`,
      options: [`Il a disparu`, `Il tourne encore`, `Zombie (\`Z\`)${N}: le kernel garde son code de sortie`],
      bonne: 2,
      explication: `«${N}A child that terminates, but has not been waited for becomes a "zombie".${N}» Il disparaît au \`wait\` qui le concerne.`,
      revoir: 'attendre',
    },
    {
      question: `Pourquoi pipex appelle-t-il \`fork\` avant de lancer une commande${N}?`,
      options: [`Parce qu'\`execve\` ne marche que dans un child`, `Parce qu'\`execve\` remplace le programme qui l'appelle${N}: sans child, pipex disparaîtrait`, `Pour que la commande ait sa propre copie de \`argv\``],
      bonne: 1,
      explication: `«${N}execve() does not return on success${N}»${N}: le process devient la commande. Le parent doit rester pipex pour lancer la seconde commande et attendre les deux.`,
      revoir: 'deux-process',
    },
  ],
  defi: `Ton correcteur te demande d'afficher sur stderr, pour chaque child, une ligne avec sa commande et son code de sortie, **dans l'ordre où ils se terminent**${N}; le status rendu par pipex ne doit pas changer. Fais-le sans IA, chronomètre-toi, puis vérifie avec \`./pipex /etc/hostname ./lent ./rapide outfile\`${N}: \`rapide\` doit sortir en premier, et \`echo $?\` afficher 4.`,
  precedent: { slug: 'comparer-a-bash', titre: 'Bash comme référence' },
  suivant: { slug: 'pipe-et-fd-a-fermer', titre: 'Le pipe et les fd à fermer' },
}
