// Page « Bonus : processus et sémaphores » : matiere dans docs/ressources/philosophers-carte.md, concept 10 (regle anti-corrige en 5).
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Aucune verif ne depend d'une duree ni de l'ordre des processus : un semaphore ou un pipe force l'ordre, `timeout` ne borne qu'une attente sans fin (124),
// l'orphelin attend que son parent soit parti avant de lire son nouveau parent. Chaque nom de semaphore est suffixe du PID du shell, efface au debut et a la fin.
// Jouets seulement : aucun philosophe en processus, ni fourchettes, ni mort ; la conception de philo_bonus reste en questions (section « questions »).
// Citations : sujet v13.0 (chapitre VIII), feuille de correction (copie wormav, 2023), man-pages 5.10 (sem_overview(7), sem_open(3), sem_wait(3), sem_post(3), sem_close(3), sem_unlink(3), fork(2), waitpid(2), kill(2)).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' '

const SEM = `cd "$(mktemp -d)" && cat > sem.c <<'EOF'
#include <errno.h>
#include <fcntl.h>
#include <semaphore.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int	main(int argc, char **argv)
{
	sem_t	*s;
	int		valeur;

	if (argc < 3)
		return (2);
	if (strcmp(argv[1], "effacer") == 0)
	{
		if (sem_unlink(argv[2]) == -1)
			return (printf("sem_unlink -> -1 (%s)\\n", strerror(errno)), 1);
		return (printf("sem_unlink -> 0\\n"), 0);
	}
	if (strcmp(argv[1], "creer") == 0)
		s = sem_open(argv[2], O_CREAT | O_EXCL, 0644, 3);
	else if (strcmp(argv[1], "ouvrir") == 0 && argc > 3)
		s = sem_open(argv[2], O_CREAT, 0644, atoi(argv[3]));
	else
		s = sem_open(argv[2], 0);
	if (s == SEM_FAILED)
		return (printf("%s : SEM_FAILED (%s)\\n", argv[1], strerror(errno)), 1);
	if (strcmp(argv[1], "prendre") == 0)
		sem_wait(s);
	else if (strcmp(argv[1], "rendre") == 0)
		sem_post(s);
	sem_getvalue(s, &valeur);
	printf("%s : valeur %d\\n", argv[1], valeur);
	sem_close(s);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -pthread sem.c -o sem
n=/horizon_demo_$$
./sem effacer "$n" > /dev/null`

const COPIE = `cd "$(mktemp -d)" && cat > copie.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>
#include <sys/wait.h>
#include <unistd.h>

int	main(void)
{
	int		valeur;
	pid_t	pid;

	valeur = 0;
	printf("avant le fork\\n");
	pid = fork();
	if (pid == -1)
		return (1);
	if (pid == 0)
	{
		valeur = 42;
		printf("enfant : valeur = %d\\n", valeur);
		exit(0);
	}
	waitpid(pid, NULL, 0);
	printf("parent : valeur = %d\\n", valeur);
	return (0);
}
EOF
cc -Wall -Wextra -Werror copie.c -o copie
echo "-- vers un pipe"; ./copie | cat
echo "-- vers un terminal"; script -qc ./copie /dev/null | tr -d '\\r'`

const NOMME = `${SEM}
./sem creer "$n"
ls /dev/shm
./sem creer "$n"
./sem effacer "$n"
ls /dev/shm | wc -l
./sem effacer "$n"`

const VALEUR = `${SEM}
./sem ouvrir "$n" 2
./sem prendre "$n"
./sem prendre "$n"
timeout 1 ./sem prendre "$n"; echo "code : $?"
ls /dev/shm
./sem rendre "$n"
./sem ouvrir "$n" 5
./sem effacer "$n"`

const STATUTS = `cd "$(mktemp -d)" && cat > statuts.c <<'EOF'
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/wait.h>
#include <unistd.h>

static void	decrire(const char *qui, int statut)
{
	if (WIFEXITED(statut))
		printf("%s : exit, code %d\\n", qui, WEXITSTATUS(statut));
	else if (WIFSIGNALED(statut))
		printf("%s : tue par le signal %d\\n", qui, WTERMSIG(statut));
}

int	main(void)
{
	pid_t	p1;
	pid_t	p2;
	int		statut;

	p1 = fork();
	if (p1 == 0)
		exit(3);
	p2 = fork();
	if (p2 == 0)
	{
		sleep(30);
		exit(0);
	}
	kill(p2, SIGKILL);
	waitpid(p1, &statut, 0);
	decrire("enfant 1", statut);
	waitpid(p2, &statut, 0);
	decrire("enfant 2", statut);
	printf("waitpid -> %d\\n", waitpid(-1, &statut, 0));
	return (0);
}
EOF
cc -Wall -Wextra -Werror statuts.c -o statuts && ./statuts`

const ORPHELIN = `cd "$(mktemp -d)" && cat > orphelin.c <<'EOF'
#include <stdio.h>
#include <unistd.h>

int	main(void)
{
	int		parle[2];
	int		parti[2];
	pid_t	ancien;
	char	c;

	if (pipe(parle) == -1 || pipe(parti) == -1)
		return (1);
	ancien = getpid();
	if (fork() == 0)
	{
		close(parti[1]);
		printf("enfant : mon parent est %d\\n", getppid());
		fflush(stdout);
		write(parle[1], "x", 1);
		read(parti[0], &c, 1);
		while (getppid() == ancien)
			usleep(1000);
		printf("enfant : parent parti, mon parent est %d\\n", getppid());
		return (0);
	}
	read(parle[0], &c, 1);
	printf("parent (%d) : fin, sans waitpid\\n", getpid());
	return (0);
}
EOF
cc -Wall -Wextra -Werror orphelin.c -o orphelin && ./orphelin | cat
echo "-- le PID 1 :"; ps -o pid=,comm= -p 1`

export const bonusProcessusSemaphores: DocsPage = {
  projet: 'philosophers',
  slug: 'bonus-processus-semaphores',
  titre: `Bonus${N}: processus et sémaphores`,
  intro: `Après cette page, tu sauras ce que \`fork\` copie (la mémoire, et le tampon de \`printf\`), ce qu'est un sémaphore nommé, quelle est sa valeur et pourquoi il survit à ton programme, comment \`waitpid\` dit comment un enfant a fini, et ce qu'est un processus orphelin. Les expériences sont des jouets${N}; la conception de \`philo_bonus\` reste à la fin, en questions.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'data-races', titre: 'Mémoire partagée et data race' },
  mans: ['man 7 sem_overview', 'man 3 sem_open', 'man 2 fork', 'man 2 waitpid'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le bonus change' },
    {
      type: 'texte',
      texte: `Chapitre VIII du sujet${N}: «${N}Each philosopher must be represented as a separate process. However, the main process should not act as a philosopher.${N}» Et pour les fourchettes${N}: «${N}They have no states in memory, but the number of available forks is represented by a semaphore.${N}» Les fonctions qui arrivent${N}: \`fork\`, \`kill\`, \`exit\`, \`waitpid\`, \`sem_open\`, \`sem_close\`, \`sem_post\`, \`sem_wait\`, \`sem_unlink\`. \`pthread_create\`, \`pthread_detach\` et \`pthread_join\` restent${N}; aucune fonction \`pthread_mutex_*\`. Ni \`sem_init\`, ni \`sem_getvalue\`, ni \`wait\`.`,
    },
    {
      type: 'texte',
      texte: `La feuille de correction (copie publique de 2023, antérieure au sujet v13.0) ajoute cinq contrôles pour la partie bonus${N}: «${N}Check that there is one process per philosopher and that the main process is not a philosopher.${N}», «${N}Check that there are no orphan processes at the end of the execution of this program.${N}», «${N}Check if there is a single semaphore that represents the number of forks.${N}», «${N}Check the output is protected against multiple access. To avoid a scrambled display.${N}» et «${N}Check how the death of a philosopher is verified and if there is a semaphore to prevent a philosopher from dying and starting eating at the same time.${N}» Ces phrases disent ce que le correcteur cherche, pas comment l'écrire. Cette page montre les mécanismes sur des jouets${N}: un processus qui écrit 42, un compteur qu'on prend et qu'on rend, un enfant qu'on tue, un enfant qu'on abandonne.`,
    },

    { type: 'titre', id: 'fork', texte: `fork${N}: deux processus, deux mémoires` },
    {
      type: 'texte',
      texte: `\`fork(2)\`${N}: «${N}fork() creates a new process by duplicating the calling process.${N}» Il rend deux fois${N}: «${N}On success, the PID of the child process is returned in the parent, and 0 is returned in the child. On failure, -1 is returned in the parent, no child process is created${N}». Puis${N}: «${N}The child process and the parent process run in separate memory spaces. At the time of fork() both memory spaces have the same content.${N}» La page [Mémoire partagée et data race](/comprendre/philosophers/data-races) l'a montré${N}: l'enfant écrit 42 dans sa copie, le parent lit toujours 0. Le tampon de \`stdout\` fait aussi partie de la mémoire. \`copie.c\` appelle \`printf\` **avant** \`fork\`, puis chaque processus écrit sa ligne. Sortie vers un pipe, puis vers un terminal (simulé par \`script\`).`,
    },
    {
      type: 'prediction',
      id: 'tampon-copie',
      terminal: 'bash',
      commande: COPIE,
      placeholder: 'Combien de fois sort « avant le fork », dans chaque cas',
      sortie: '-- vers un pipe\navant le fork\nenfant : valeur = 42\navant le fork\nparent : valeur = 0\n-- vers un terminal\navant le fork\nenfant : valeur = 42\nparent : valeur = 0',
      surligner: ['avant le fork', 'parent : valeur = 0'],
      explication: `Vers un pipe, \`stdout\` garde les lignes dans un tampon (page [Afficher sans mélanger les lignes](/comprendre/philosophers/afficher-sans-melanger))${N}: au moment du \`fork\`, «${N}avant le fork${N}» n'est pas encore sorti. L'enfant reçoit une copie de ce tampon, comme de \`valeur\`, et chaque processus vide **sa** copie en finissant${N}: la ligne sort deux fois. Vers un terminal, \`printf\` vide le tampon à chaque \`\\n\`${N}: le tampon est vide au moment du \`fork\`, la ligne sort une fois. L'ordre, lui, est garanti${N}: le parent attend l'enfant avec \`waitpid\` avant d'écrire. Les testers et le correcteur redirigent souvent ta sortie. À quel moment ton programme écrit-il, par rapport à ses \`fork\`${N}?`,
      verif: { commande: COPIE, attendu: '(?<![\\s\\S])-- vers un pipe\\navant le fork\\nenfant : valeur = 42\\navant le fork\\nparent : valeur = 0\\n-- vers un terminal\\navant le fork\\nenfant : valeur = 42\\nparent : valeur = 0\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Deux processus ne partagent donc ni variable, ni tas, ni mutex. C'est le sens de la phrase du sujet sur les fourchettes du bonus, «${N}They have no states in memory${N}»${N}: leur nombre passe par un sémaphore, hors des deux mémoires. Ce qui doit être commun à plusieurs processus passe par le système${N}; le sémaphore nommé en est un exemple.`,
    },

    { type: 'titre', id: 'semaphore', texte: 'Un sémaphore nommé' },
    {
      type: 'texte',
      texte: `\`sem_overview(7)\`${N}: «${N}A semaphore is an integer whose value is never allowed to fall below zero. Two operations can be performed on semaphores: increment the semaphore value by one (sem_post(3)); and decrement the semaphore value by one (sem_wait(3)). If the value of a semaphore is currently zero, then a sem_wait(3) operation will block until the value becomes greater than zero.${N}» Un sémaphore **nommé** se désigne par une chaîne${N}: «${N}A named semaphore is identified by a name of the form /somename${N}» et «${N}Two processes can operate on the same named semaphore by passing the same name to sem_open(3).${N}»`,
    },
    {
      type: 'texte',
      texte: `\`sem_t *sem_open(const char *name, int oflag, mode_t mode, unsigned int value);\`${N}: avec \`O_CREAT\`, il crée le sémaphore s'il n'existe pas, avec la valeur \`value\`${N}; avec \`O_CREAT | O_EXCL\`, il échoue si le nom existe déjà. En cas d'erreur, il rend \`SEM_FAILED\`, pas \`NULL\`. \`sem.c\` est un jouet à plusieurs modes, un mode par lancement${N}: \`creer\` (\`O_CREAT | O_EXCL\`, valeur 3), \`ouvrir N\` (\`O_CREAT\`, valeur N), \`prendre\` (\`sem_wait\`), \`rendre\` (\`sem_post\`), \`effacer\` (\`sem_unlink\`)${N}; chacun affiche ensuite la valeur. Chaque ligne de la commande est un **processus différent**, qui se termine avant le suivant. Le nom finit par le PID du shell (\`$$\`), pour être propre à ce lancement.`,
    },
    {
      type: 'prediction',
      id: 'nomme',
      terminal: 'bash',
      commande: NOMME,
      placeholder: 'Ce qui reste dans /dev/shm, et ce que répond le second creer',
      sortie: 'creer : valeur 3\nsem.horizon_demo_7\ncreer : SEM_FAILED (File exists)\nsem_unlink -> 0\n0\nsem_unlink -> -1 (No such file or directory)',
      surligner: ['sem.horizon_demo_7', 'SEM_FAILED (File exists)'],
      explication: `Le premier \`creer\` s'est terminé, et le sémaphore est toujours là, sous forme de fichier. \`sem_overview(7)\`${N}: «${N}POSIX named semaphores have kernel persistence: if not removed by sem_unlink(3), a semaphore will exist until the system is shut down.${N}» Et${N}: «${N}On Linux, named semaphores are created in a virtual filesystem, normally mounted under /dev/shm, with names of the form sem.somename.${N}» Le second \`creer\` trouve le nom pris${N}: \`EEXIST\`, «${N}Both O_CREAT and O_EXCL were specified in oflag, but a semaphore with this name already exists.${N}» \`effacer\` retire le nom (plus aucun fichier), et un second \`effacer\` ne trouve plus rien.`,
      verif: { commande: NOMME, attendu: '(?<![\\s\\S])creer : valeur 3\\nsem\\.horizon_demo_\\d+\\ncreer : SEM_FAILED \\(File exists\\)\\nsem_unlink -> 0\\n0\\nsem_unlink -> -1 \\(No such file or directory\\)\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Deux fonctions à ne pas confondre. \`sem_close(3)\`${N}: «${N}closes the named semaphore referred to by sem, allowing any resources that the system has allocated to the calling process for this semaphore to be freed.${N}» C'est l'accès **de ce processus** qui se ferme${N}; le sémaphore reste. \`sem_unlink(3)\`${N}: «${N}The semaphore name is removed immediately. The semaphore is destroyed once all other processes that have the semaphore open close it.${N}» C'est le **nom** qui disparaît, pour tout le monde.`,
    },

    { type: 'titre', id: 'valeur', texte: 'La valeur, et ce qui la change' },
    {
      type: 'texte',
      texte: `Même jouet. Un \`ouvrir\` crée le sémaphore avec la valeur 2, puis trois processus le prennent l'un après l'autre${N}; le troisième est borné par \`timeout 1\`, qui rend 124 s'il doit l'arrêter (page [Deadlock et famine](/comprendre/philosophers/deadlock)). Puis un processus le rend, et un dernier l'ouvre en demandant la valeur 5.`,
    },
    {
      type: 'prediction',
      id: 'prendre-rendre',
      terminal: 'bash',
      commande: VALEUR,
      placeholder: 'La valeur après chaque ligne, et le code du troisième prendre',
      sortie: 'ouvrir : valeur 2\nprendre : valeur 1\nprendre : valeur 0\ncode : 124\nsem.horizon_demo_7\nrendre : valeur 1\nouvrir : valeur 1\nsem_unlink -> 0',
      surligner: ['code : 124', 'ouvrir : valeur 1'],
      explication: `Chaque \`prendre\` retire 1 et se termine **sans rendre**${N}: la valeur reste où il l'a laissée. Le sémaphore ne sait pas qui l'a pris, et la fin d'un processus ne rend rien. À 0, le troisième bloque${N}: \`sem_wait(3)\`, «${N}If the semaphore currently has the value zero, then the call blocks until either it becomes possible to perform the decrement (i.e., the semaphore value rises above zero), or a signal handler interrupts the call.${N}» Personne ne rend, \`timeout\` le tue${N}: 124, et le fichier est toujours là. \`rendre\` vient d'un autre processus${N}: n'importe qui peut rendre, contrairement à un mutex (page [Mutex](/comprendre/philosophers/mutex)). Le dernier \`ouvrir\` demande 5 et obtient 1${N}: \`sem_open(3)\`, «${N}If O_CREAT is specified, and a semaphore with the given name already exists, then mode and value are ignored.${N}» La dernière ligne efface le sémaphore.`,
      verif: { commande: VALEUR, attendu: '(?<![\\s\\S])ouvrir : valeur 2\\nprendre : valeur 1\\nprendre : valeur 0\\ncode : 124\\nsem\\.horizon_demo_\\d+\\nrendre : valeur 1\\nouvrir : valeur 1\\nsem_unlink -> 0\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Un programme tué par un Ctrl-C avant son \`sem_unlink\` laisse donc son sémaphore, avec la valeur du moment, peut-être 0. Au lancement suivant, un \`sem_open\` avec \`O_CREAT\` sur le même nom rouvre ce vieux sémaphore et ignore la valeur demandée. Que doit faire ton programme au démarrage pour ne pas en hériter, et avant de finir pour ne rien laisser${N}? Et puisque \`sem_getvalue\` n'est pas autorisée, comment sais-tu ce que vaut un de tes sémaphores à un instant donné${N}? Par le raisonnement seulement${N}: qui l'a pris, qui l'a rendu. Et un sémaphore ouvert avant \`fork\`${N}: l'enfant peut-il s'en servir tel quel, ou doit-il le rouvrir par son nom${N}? Qu'en dit \`fork(3posix)\`${N}?`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Les jouets de cette page utilisent des fonctions absentes de la liste de \`philo_bonus\`${N}: \`sem_getvalue\`, \`strcmp\`, \`strerror\`, \`atoi\`, \`sleep\`, \`pipe\`, \`read\`, \`close\`, \`getpid\`, \`getppid\`, \`fflush\`. Elles ne servent qu'à observer. \`sem_overview(7)\` demande de compiler avec \`-pthread\`${N}: «${N}Programs using the POSIX semaphores API must be compiled with cc -pthread${N}».`,
    },

    { type: 'titre', id: 'waitpid', texte: `waitpid et kill${N}: comment un enfant a fini` },
    {
      type: 'texte',
      texte: `Les projets pipex et minitalk reposent sur \`fork\`, \`waitpid\` et les signaux${N}; l'essentiel pour ce bonus tient en quelques phrases. \`waitpid(pid, &statut, 0)\` attend que l'enfant \`pid\` change d'état et range dans \`statut\` comment il a fini (\`-1\` à la place de \`pid\`${N}: n'importe quel enfant). \`kill(pid, sig)\` envoie le signal \`sig\` au processus \`pid\`${N}; \`SIGKILL\` (9) le termine sans qu'il puisse l'empêcher. Des macros lisent \`statut\`${N}: \`WIFEXITED\` («${N}returns true if the child terminated normally${N}») puis \`WEXITSTATUS\`, le code de sortie${N}; \`WIFSIGNALED\` («${N}returns true if the child process was terminated by a signal${N}») puis \`WTERMSIG\`, le numéro du signal. Dans \`statuts.c\`, l'enfant 1 sort avec \`exit(3)\`, l'enfant 2 dort 30${N}s et le parent le tue avec \`SIGKILL\`${N}; puis le parent attend chacun, et demande un troisième enfant.`,
    },
    {
      type: 'prediction',
      id: 'statuts',
      terminal: 'bash',
      commande: STATUTS,
      placeholder: 'Ce que dit le statut de chaque enfant, et le dernier waitpid',
      sortie: 'enfant 1 : exit, code 3\nenfant 2 : tue par le signal 9\nwaitpid -> -1',
      surligner: ['exit, code 3', 'tue par le signal 9', 'waitpid -> -1'],
      explication: `Le statut distingue les deux fins${N}: un \`exit\` avec son code, ou un signal avec son numéro. Le résultat ne dépend pas de la vitesse${N}: que l'enfant 2 ait commencé à dormir ou non, \`SIGKILL\` le termine. Le dernier \`waitpid\` rend -1${N}: plus aucun enfant à attendre (\`errno\` vaut \`ECHILD\`). Un enfant fini que personne n'attend reste un **zombie**, \`waitpid(2)\`${N}: «${N}A child that terminates, but has not been waited for becomes a "zombie".${N}» Il garde une place dans la table des processus jusqu'à ce que quelqu'un l'attende.`,
      verif: { commande: STATUTS, attendu: '(?<![\\s\\S])enfant 1 : exit, code 3\\nenfant 2 : tue par le signal 9\\nwaitpid -> -1\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'orphelin', texte: 'Un enfant sans parent' },
    {
      type: 'texte',
      texte: `La fiche demande «${N}no orphan processes at the end${N}». Un **orphelin** est un enfant encore en vie quand son parent a fini${N}; un zombie, lui, a fini et attend qu'on l'attende. Dans \`orphelin.c\`, le parent attend que l'enfant ait parlé (un pipe), écrit sa ligne et rend la main sans \`waitpid\`. L'enfant attend que son parent soit parti, puis affiche qui est son parent. La sortie passe par \`cat\`, qui attend que tous ceux qui écrivent dans le pipe aient fini${N}: l'enfant compris.`,
    },
    {
      type: 'prediction',
      id: 'adopte',
      terminal: 'bash',
      commande: ORPHELIN,
      placeholder: 'Qui devient le parent de l\'enfant',
      sortie: 'enfant : mon parent est 15\nparent (15) : fin, sans waitpid\nenfant : parent parti, mon parent est 1\n-- le PID 1 :\n    1 docker-init',
      surligner: ['mon parent est 1', '1 docker-init'],
      explication: `L'enfant a survécu à son parent, et le PID 1 l'a adopté. \`waitpid(2)\` le dit pour les zombies${N}: «${N}If a parent process terminates, then its "zombie" children (if any) are adopted by init(1)${N}»${N}; l'expérience montre qu'un enfant encore en vie l'est aussi. Ici, le PID 1 est \`docker-init\`, celui du conteneur${N}; \`waitpid(2)\` prévoit aussi «${N}the nearest "subreaper" process${N}»${N}: dans une session graphique Ubuntu, c'est souvent \`systemd --user\`, dont le PID n'est pas 1. Sans \`| cat\`, le shell rendrait la main dès la fin du parent, et l'enfant continuerait derrière${N}: c'est ce que le correcteur cherche avec \`ps\` après la fin de ton programme.`,
      verif: { commande: ORPHELIN, attendu: '(?<![\\s\\S])enfant : mon parent est (\\d+)\\nparent \\(\\1\\) : fin, sans waitpid\\nenfant : parent parti, mon parent est 1\\n-- le PID 1 :\\n\\s*1 \\S+\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'questions', texte: 'Les questions du bonus' },
    {
      type: 'texte',
      texte: `Ces mécanismes ne disent pas comment construire \`philo_bonus\`. Les questions qui suivent ont plusieurs réponses défendables${N}; ton correcteur te demandera les tiennes, et pourquoi.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Les fourchettes', texte: `«${N}the number of available forks is represented by a semaphore${N}». Dans ton programme, que représente la valeur de ce sémaphore à chaque instant, et comment le sais-tu sans pouvoir la lire${N}?` },
        { titre: 'La mort', texte: `Chaque philosophe est un processus, avec sa propre mémoire. Qui peut remarquer qu'un philosophe est mort, et à quel moment${N}? Comment le processus principal l'apprend-il, et que deviennent les autres processus${N}?` },
        { titre: 'Mourir et manger', texte: `«${N}a semaphore to prevent a philosopher from dying and starting eating at the same time${N}»${N}: quelles données sont en jeu, et dans quel processus vivent-elles${N}?` },
        { titre: 'L\'affichage', texte: `Chaque processus a son propre \`stdout\` et son propre tampon (page [Afficher sans mélanger les lignes](/comprendre/philosophers/afficher-sans-melanger)), et aucun mutex n'est autorisé. Avec quoi empêches-tu deux processus de mêler leurs lignes${N}?` },
        { titre: 'La fin', texte: `Quand ton programme rend la main, chaque enfant a-t-il fini et été attendu${N}? Chaque sémaphore est-il fermé et effacé, y compris quand quelqu'un meurt${N}?` },
      ],
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** \`man 7 sem_overview\`${N}: DESCRIPTION, puis Persistence. \`man 3 sem_open\`${N}: DESCRIPTION, ERRORS (\`EEXIST\`). \`man 2 waitpid\`${N}: les macros, puis NOTES. En ligne, les versions 5.10 d'Ubuntu 22.04${N}: [sem_overview(7)](https://manpages.ubuntu.com/manpages/jammy/man7/sem_overview.7.html) (en entier, court), [sem_open(3)](https://manpages.ubuntu.com/manpages/jammy/man3/sem_open.3.html) (DESCRIPTION, ERRORS), [sem_wait(3)](https://manpages.ubuntu.com/manpages/jammy/man3/sem_wait.3.html), [sem_post(3)](https://manpages.ubuntu.com/manpages/jammy/man3/sem_post.3.html), [sem_close(3)](https://manpages.ubuntu.com/manpages/jammy/man3/sem_close.3.html), [sem_unlink(3)](https://manpages.ubuntu.com/manpages/jammy/man3/sem_unlink.3.html), [fork(2)](https://manpages.ubuntu.com/manpages/jammy/man2/fork.2.html) (DESCRIPTION), [waitpid(2)](https://manpages.ubuntu.com/manpages/jammy/man2/waitpid.2.html) (les macros, puis NOTES), [kill(2)](https://manpages.ubuntu.com/manpages/jammy/man2/kill.2.html). La feuille de correction citée ici est la [copie publique en anglais](https://github.com/wormav/42_eval/tree/main/Cursus/Philosophers)${N}; celle de l'intra peut différer.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'papier', texte: 'Suivre une valeur sur papier' },
    {
      type: 'texte',
      texte: `Un sémaphore vaut 3. Six processus, l'un après l'autre${N}: A prend, B prend, C rend, D prend, E prend, F prend. Après chacun, quelle est la valeur${N}? Lequel bloque, et que faut-il pour qu'il reparte${N}? Le programme est tué à ce moment, sans \`sem_unlink\`${N}; au lancement suivant, \`sem_open\` avec \`O_CREAT\` et la valeur 3. Que vaut le sémaphore${N}? Vérifie avec \`sem.c\`.`,
    },

    { type: 'titre', id: 'ton-code', texte: 'Sur ton propre code' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Compter les processus', texte: `Pendant que \`./philo_bonus 5 800 200 200\` tourne, lance \`ps -o pid,ppid,comm\` dans un autre terminal. Combien de lignes \`philo_bonus\`, et qui est le parent de qui${N}? La fiche vérifie «${N}one process per philosopher and that the main process is not a philosopher${N}».` },
        { titre: 'Après la fin', texte: `Juste après la fin, dans un cas où quelqu'un meurt comme dans un cas qui s'arrête par les repas${N}: \`ps\` montre-t-il encore un \`philo_bonus\`${N}?` },
        { titre: '/dev/shm', texte: `\`ls /dev/shm\` avant, pendant et après un lancement, puis après un Ctrl-C au milieu. Qu'y reste-t-il, et ton lancement suivant se comporte-t-il comme le premier${N}?` },
        { titre: 'Le tampon', texte: `Lance un cas court avec la sortie redirigée, \`| cat\`. Une ligne sort-elle en double${N}? Si oui, quel \`printf\` précède quel \`fork\`${N}?` },
      ],
    },
  ],
  verifie: [
    {
      question: `Après \`fork\`, l'enfant met une variable à 42. Le parent lit-il 42${N}?`,
      options: [`Oui, la mémoire est partagée`, `Non${N}: l'enfant a modifié sa copie`, `Oui, après \`waitpid\``],
      bonne: 1,
      explication: `«${N}The child process and the parent process run in separate memory spaces.${N}» \`copie.c\`${N}: \`parent : valeur = 0\`, même après \`waitpid\`.`,
      revoir: 'fork',
    },
    {
      question: `\`printf("debut\\n")\`, puis \`fork\`, la sortie redirigée vers un pipe. Combien de fois \`debut\` sort-il${N}?`,
      options: [`Deux fois${N}: la ligne était dans le tampon, copié par \`fork\``, `Une fois, comme dans un terminal`, `Jamais`],
      bonne: 0,
      explication: `Vers un pipe, le tampon n'est vidé qu'en finissant${N}; chaque processus vide sa copie. Vers un terminal, la ligne est partie à son \`\\n\`.`,
      revoir: 'fork',
    },
    {
      question: `\`sem_close\` supprime-t-il un sémaphore nommé${N}?`,
      options: [`Oui`, `Oui, si c'est le dernier processus à l'avoir ouvert`, `Non${N}: il ferme l'accès du processus${N}; c'est \`sem_unlink\` qui retire le nom`],
      bonne: 2,
      explication: `«${N}if not removed by sem_unlink(3), a semaphore will exist until the system is shut down.${N}»`,
      revoir: 'semaphore',
    },
    {
      question: `\`sem_open("/x", O_CREAT | O_EXCL, 0644, 1)\` alors que \`/x\` existe déjà. Que se passe-t-il${N}?`,
      options: [`Il rouvre \`/x\` et remet sa valeur à 1`, `Il rend \`SEM_FAILED\`, avec \`errno\` à \`EEXIST\``, `Il rend \`NULL\``],
      bonne: 1,
      explication: `\`sem.c\`${N}: \`creer : SEM_FAILED (File exists)\`. Sans \`O_EXCL\`, il rouvrirait \`/x\` en ignorant la valeur.`,
      revoir: 'semaphore',
    },
    {
      question: `Un sémaphore nommé est resté à 0 après un programme tué. On relance avec \`sem_open(nom, O_CREAT, 0644, 5)\`. Que vaut-il${N}?`,
      options: [`0${N}: «${N}mode and value are ignored${N}» si le nom existe`, `5`, `-1`],
      bonne: 0,
      explication: `\`sem.c\`${N}: \`ouvrir 5\` sur un sémaphore à 1 affiche \`ouvrir : valeur 1\`.`,
      revoir: 'valeur',
    },
    {
      question: `Le parent se termine pendant qu'un enfant tourne encore. Qui devient le parent de l'enfant${N}?`,
      options: [`Personne, l'enfant est tué`, `Le shell qui a lancé le programme`, `Le PID 1, ou le processus désigné pour recueillir les orphelins (subreaper)`],
      bonne: 2,
      explication: `\`waitpid(2)\`${N}: «${N}adopted by init(1), (or by the nearest "subreaper" process${N}». Au banc, \`orphelin.c\` affiche \`mon parent est 1\`${N}; dans une session graphique, souvent \`systemd --user\`. L'enfant continue, orphelin${N}: la fiche le contrôle.`,
      revoir: 'orphelin',
    },
  ],
  defi: `Ton correcteur te demande de faire afficher par le processus principal, à la fin, comment chaque enfant s'est terminé (code ou signal), ou de changer le nom de tes sémaphores puis de montrer qu'il n'en reste aucun dans \`/dev/shm\` après un lancement normal et après un Ctrl-C. Fais l'un des deux sans IA, en quelques minutes.`,
  precedent: { slug: 'outils-data-races', titre: `Les outils${N}: helgrind, drd, ThreadSanitizer` },
  suivant: null,
}
