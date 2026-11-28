// Page « Threads » : matiere dans docs/ressources/philosophers-carte.md, concept 2 (regle anti-corrige en 5).
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35, valgrind 3.18.1) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Aucune sortie ne depend d'une duree ni de l'ordre des threads : `bonjour` est trie ; ailleurs, le thread attend un mutex que main tient,
// donc il est vivant (detach, join, valgrind) ou bloque (main qui rend la main) de facon garantie, sans sleep.
// Citations : pthread_create(3), pthread_join(3), pthread_detach(3), pthreads(7) (man-pages 5.10, Ubuntu jammy), sujet v13.0.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' '

const BONJOUR = `cd "$(mktemp -d)" && cat > bonjour.c <<'EOF'
#include <pthread.h>
#include <stdio.h>

static void	*dire_bonjour(void *arg)
{
	int	*numero;

	numero = arg;
	printf("thread %d : bonjour\\n", *numero);
	return (NULL);
}

int	main(void)
{
	pthread_t	t[4];
	int			numeros[4];
	int			i;

	i = 0;
	while (i < 4)
	{
		numeros[i] = i + 1;
		if (pthread_create(&t[i], NULL, dire_bonjour, &numeros[i]) != 0)
			return (1);
		i++;
	}
	i = 0;
	while (i < 4)
		pthread_join(t[i++], NULL);
	printf("main : les 4 threads sont joints\\n");
	return (0);
}
EOF
cc -Wall -Wextra -Werror -pthread bonjour.c -o bonjour
./bonjour | sort`

const ATTENTE = `cd "$(mktemp -d)" && cat > attente.c <<'EOF'
#include <pthread.h>
#include <stdio.h>

static void	*attendre(void *arg)
{
	pthread_mutex_lock(arg);
	printf("thread : j'ai fini\\n");
	pthread_mutex_unlock(arg);
	return (NULL);
}

/* ./attente join | ./attente rien */
int	main(int argc, char **argv)
{
	pthread_mutex_t	m;
	pthread_t		t;

	(void)argc;
	pthread_mutex_init(&m, NULL);
	pthread_mutex_lock(&m);
	pthread_create(&t, NULL, attendre, &m);
	if (argv[1][0] == 'j')
	{
		pthread_mutex_unlock(&m);
		pthread_join(t, NULL);
	}
	printf("main : je rends la main (%s)\\n", argv[1]);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -pthread attente.c -o attente
timeout 5 ./attente join; echo "code $?"
timeout 5 ./attente rien; echo "code $?"`

const SORTIE = `cd "$(mktemp -d)" && cat > sortie.c <<'EOF'
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>

static void	*quitter(void *arg)
{
	(void)arg;
	printf("thread : exit(3)\\n");
	exit(3);
}

int	main(void)
{
	pthread_t	t;

	pthread_create(&t, NULL, quitter, NULL);
	pthread_join(t, NULL);
	printf("main : apres le join\\n");
	return (0);
}
EOF
cc -Wall -Wextra -Werror -pthread sortie.c -o sortie
./sortie; echo "code $?"`

const DETACHE = `cd "$(mktemp -d)" && cat > detache.c <<'EOF'
#include <pthread.h>
#include <stdio.h>
#include <string.h>

static void	*attendre(void *arg)
{
	pthread_mutex_lock(arg);
	pthread_mutex_unlock(arg);
	return (NULL);
}

int	main(void)
{
	pthread_mutex_t	m;
	pthread_t		t;
	int				r;

	pthread_mutex_init(&m, NULL);
	pthread_mutex_lock(&m);
	pthread_create(&t, NULL, attendre, &m);
	r = pthread_detach(t);
	printf("pthread_detach -> %d\\n", r);
	r = pthread_join(t, NULL);
	printf("pthread_join -> %d (%s)\\n", r, strerror(r));
	return (0);
}
EOF
cc -Wall -Wextra -Werror -pthread detache.c -o detache && ./detache`

const FUITE = `cd "$(mktemp -d)" && cat > fuite.c <<'EOF'
#include <pthread.h>

static void	*attendre(void *arg)
{
	pthread_mutex_lock(arg);
	pthread_mutex_unlock(arg);
	return (NULL);
}

/* ./fuite join | ./fuite detache | ./fuite oubli */
int	main(int argc, char **argv)
{
	pthread_mutex_t	m;
	pthread_t		t;

	(void)argc;
	pthread_mutex_init(&m, NULL);
	pthread_mutex_lock(&m);
	pthread_create(&t, NULL, attendre, &m);
	if (argv[1][0] == 'j')
	{
		pthread_mutex_unlock(&m);
		pthread_join(t, NULL);
	}
	else if (argv[1][0] == 'd')
		pthread_detach(t);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -pthread -g fuite.c -o fuite
for m in join detache oubli; do echo "-- $m"; valgrind --leak-check=full ./fuite $m 2>&1 | grep -E "definitely lost:|possibly lost:|in use at exit|All heap blocks" | sed 's/^==[0-9]*== *//'; done`

export const threads: DocsPage = {
  projet: 'philosophers',
  slug: 'threads',
  titre: 'Threads',
  intro: `Après cette page, tu sauras créer un thread avec \`pthread_create\`, l'attendre avec \`pthread_join\` ou le détacher avec \`pthread_detach\`, ce que devient un thread quand \`main\` rend la main, et ce que valgrind dit d'un thread qu'on n'a jamais attendu.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  mans: ['man 3 pthread_create', 'man 3 pthread_join', 'man 3 pthread_detach', 'man 7 pthreads'],
  comprendre: [
    { type: 'titre', id: 'fil', texte: 'Un fil d\'exécution dans le processus' },
    {
      type: 'texte',
      texte: `Le sujet l'impose dans \`philo\`${N}: «${N}Each philosopher must be represented as a separate thread.${N}» Un **thread** est un fil d'exécution à l'intérieur d'un processus. Au lancement, ton programme en a un seul, celui qui exécute \`main\`${N}; chaque \`pthread_create\` en ajoute un, qui exécute une fonction de ton choix en même temps que les autres. \`pthreads(7)\` dit ce qu'ils ont en commun${N}: «${N}These threads share the same global memory (data and heap segments), but each thread has its own stack (automatic variables).${N}»`,
    },
    {
      type: 'texte',
      texte: `C'est la grande différence avec \`fork\`, qui crée un **processus** avec une copie de la mémoire${N}: ce que l'enfant écrit, le parent ne le voit pas. Deux threads, eux, voient le même tas et les mêmes variables \`static\`${N}: une adresse passée à deux threads désigne la même case. Les variables locales restent à chaque thread, sur sa propre pile, mais un thread peut lire celles d'un autre si on lui en donne l'adresse. Cette mémoire commune est ce qui rend les threads utiles, et ce qui les rend dangereux (page [Mémoire partagée et data race](/comprendre/philosophers/data-races)).`,
    },

    { type: 'titre', id: 'creer', texte: 'pthread_create' },
    {
      type: 'texte',
      texte: `\`int pthread_create(pthread_t *thread, const pthread_attr_t *attr, void *(*start_routine) (void *), void *arg);\`. Le man${N}: «${N}The new thread starts execution by invoking start_routine(); arg is passed as the sole argument of start_routine().${N}» \`thread\` reçoit l'identifiant du nouveau thread, celui que tu passeras à \`pthread_join\` ou \`pthread_detach\`. \`attr\` vaut \`NULL\` (attributs par défaut). La fonction prend un \`void *\` et rend un \`void *\`${N}: tu y fais passer l'adresse de ce que tu veux.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `La valeur de retour ne suit pas la convention de \`read\` ou \`malloc\`. «${N}On success, pthread_create() returns 0; on error, it returns an error number, and the contents of *thread are undefined.${N}» Pas de \`-1\`, et \`errno\` n'est pas utilisé${N}: le numéro d'erreur **est** la valeur rendue. \`pthread_join\`, \`pthread_detach\` et les fonctions \`pthread_mutex_*\` font pareil. Un test \`if (pthread_create(...) == -1)\` ne voit jamais l'échec.`,
    },
    {
      type: 'texte',
      texte: `Chaque man page demande «${N}Compile and link with -pthread.${N}» Avec la glibc 2.35 du banc, le programme compile et tourne aussi sans${N}; ce n'est pas vrai partout, et un Makefile qui met \`-pthread\` ne dépend pas de la version de la glibc. \`bonjour.c\` crée 4 threads${N}; chacun affiche le numéro dont il reçoit l'adresse, puis \`main\` les attend tous. La sortie passe par \`sort\`.`,
    },
    {
      type: 'prediction',
      id: 'bonjour',
      terminal: 'bash',
      commande: BONJOUR,
      placeholder: 'Les cinq lignes, une fois triées',
      sortie: 'main : les 4 threads sont joints\nthread 1 : bonjour\nthread 2 : bonjour\nthread 3 : bonjour\nthread 4 : bonjour',
      surligner: ['main : les 4 threads sont joints'],
      explication: `Pourquoi \`sort\`${N}? Parce que l'ordre des quatre lignes \`thread\` n'est **pas** garanti. Créer le thread 1 avant le thread 2 ne veut pas dire qu'il affichera avant${N}: c'est l'ordonnanceur du système qui décide qui tourne, et quand. Lance \`./bonjour\` plusieurs fois sans \`sort\`${N}: tu verras peut-être toujours le même ordre, et ça ne prouve rien. Ce qui est garanti, c'est que la ligne \`main\` sort **après** les quatre autres${N}: chaque \`pthread_join\` attend la fin d'un thread, donc quand la boucle se termine, les quatre ont fini d'écrire.`,
      verif: { commande: BONJOUR, attendu: '(?<![\\s\\S])main : les 4 threads sont joints\\nthread 1 : bonjour\\nthread 2 : bonjour\\nthread 3 : bonjour\\nthread 4 : bonjour\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Chaque thread reçoit \`&numeros[i]\`, l'adresse d'une case qui lui est propre et qui ne change plus. Si \`main\` passait \`&i\` aux quatre, ils recevraient tous la **même** adresse, celle d'une variable que la boucle continue de modifier${N}: chaque thread lirait la valeur de \`i\` au moment où il la lit, pas au moment de sa création, et deux threads pourraient afficher le même numéro. Le même piège existe avec une variable locale d'une fonction qui a déjà rendu la main. Deux questions à te poser pour chaque \`arg\`${N}: à qui appartient cette adresse, et existe-t-elle encore tant que le thread s'en sert${N}?`,
    },

    { type: 'titre', id: 'fin', texte: 'Comment un thread finit' },
    {
      type: 'texte',
      texte: `\`pthread_create(3)\` donne quatre fins possibles. Le thread appelle \`pthread_exit\`${N}; il rend la main depuis sa fonction, «${N}This is equivalent to calling pthread_exit(3) with the value supplied in the return statement.${N}»${N}; il est annulé avec \`pthread_cancel\`${N}; ou «${N}Any of the threads in the process calls exit(3), or the main thread performs a return from main(). This causes the termination of all threads in the process.${N}» Dans \`philo\`, ni \`pthread_exit\`, ni \`pthread_cancel\`, ni \`exit\` ne sont autorisées${N}: il te reste le \`return\` de la fonction du thread, et le \`return\` de \`main\`, qui emporte tout le monde.`,
    },
    {
      type: 'texte',
      texte: `\`attente.c\` le montre sans dépendre d'une durée. \`main\` verrouille un **mutex** avant de créer le thread, et le thread commence par le verrouiller à son tour${N}: tant que \`main\` ne l'a pas déverrouillé, le thread attend, et il ne peut rien afficher. Le mutex sert ici de porte fermée${N}; la page [Mutex](/comprendre/philosophers/mutex) l'explique en détail. Avec \`join\`, \`main\` ouvre la porte puis attend le thread. Avec \`rien\`, il rend la main avec la porte fermée. \`timeout 5\` arrêterait le programme au bout de 5${N}s avec le code 124 s'il ne finissait pas seul.`,
    },
    {
      type: 'prediction',
      id: 'main-rend-la-main',
      terminal: 'bash',
      commande: ATTENTE,
      placeholder: 'Ce que chaque lancement affiche, et son code de sortie',
      sortie: "thread : j'ai fini\nmain : je rends la main (join)\ncode 0\nmain : je rends la main (rien)\ncode 0",
      surligner: ['main : je rends la main (rien)\ncode 0'],
      explication: `Avec \`rien\`, le thread est toujours là, bloqué devant le mutex, quand \`main\` fait \`return (0)\`. Le programme ne l'attend pas${N}: il finit tout de suite avec le code 0, pas 124, et le thread disparaît avec lui sans avoir écrit sa ligne. Ce n'est pas une question de vitesse${N}: la porte n'a jamais été ouverte, la ligne ne pouvait pas sortir. Dans un vrai programme, un thread qui n'a pas fini son travail quand \`main\` rend la main est coupé au milieu, sans prévenir. Avant le \`return\` de ton \`main\`, sais-tu dire, pour chaque thread créé, s'il a fini${N}?`,
      verif: { commande: ATTENTE, attendu: "(?<![\\s\\S])thread : j'ai fini\\nmain : je rends la main \\(join\\)\\ncode 0\\nmain : je rends la main \\(rien\\)\\ncode 0\\s*(?![\\s\\S])" },
    },
    {
      type: 'texte',
      texte: `L'inverse est vrai aussi${N}: un thread qui appelle \`exit\` termine tout le processus, \`main\` compris, même si \`main\` est en train de l'attendre. \`exit\` n'est pas autorisée dans \`philo\`${N}: ce jouet ne sert qu'à observer.`,
    },
    {
      type: 'prediction',
      id: 'exit-dans-un-thread',
      terminal: 'bash',
      commande: SORTIE,
      placeholder: 'Les lignes affichées et le code de sortie',
      sortie: 'thread : exit(3)\ncode 3',
      surligner: ['code 3'],
      explication: `\`main\` est bloqué dans \`pthread_join\` quand le thread appelle \`exit(3)\`${N}: le processus entier se termine avec le code 3, et \`pthread_join\` ne rend jamais la main. La ligne \`main : apres le join\` n'apparaît pas. \`exit\` vide quand même le tampon de \`printf\`, c'est pourquoi la ligne du thread sort.`,
      verif: { commande: SORTIE, attendu: '(?<![\\s\\S])thread : exit\\(3\\)\\ncode 3\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'join', texte: `pthread_join${N}: attendre un thread` },
    {
      type: 'texte',
      texte: `\`int pthread_join(pthread_t thread, void **retval);\` attend que \`thread\` ait fini. Si \`retval\` n'est pas \`NULL\`, il y range le \`void *\` que la fonction du thread a rendu${N}: c'est le moyen de récupérer un résultat sans variable partagée. Une fois le join rendu, le man garantit «${N}that the target thread has terminated${N}»${N}: tout ce que le thread a écrit en mémoire avant de finir est visible, et ce qu'il utilisait peut être libéré sans risque.`,
    },
    {
      type: 'texte',
      texte: `Un thread qui a fini n'a pas tout rendu au système. \`pthread_create(3)\`${N}: «${N}Only when a terminated joinable thread has been joined are the last of its resources released back to the system.${N}» Et \`pthread_join(3)\`, section NOTES${N}: «${N}Failure to join with a thread that is joinable (i.e., one that is not detached), produces a "zombie thread". Avoid doing this, since each zombie thread consumes some system resources, and when enough zombie threads have accumulated, it will no longer be possible to create new threads (or processes).${N}» Le même man ajoute que joindre deux fois le même thread est un comportement indéfini.`,
    },

    { type: 'titre', id: 'detach', texte: `pthread_detach${N}: ne jamais attendre` },
    {
      type: 'texte',
      texte: `\`pthread_detach(t)\` dit au système que personne n'attendra \`t\`${N}: «${N}When a detached thread terminates, its resources are automatically released back to the system without the need for another thread to join with the terminated thread.${N}» La contrepartie est dans les NOTES${N}: «${N}Once a thread has been detached, it can't be joined with pthread_join(3) or be made joinable again.${N}» Dans \`detache.c\`, le thread attend un mutex que \`main\` garde fermé${N}: il est donc vivant au moment du \`pthread_detach\` comme du \`pthread_join\`.`,
    },
    {
      type: 'prediction',
      id: 'join-apres-detach',
      terminal: 'bash',
      commande: DETACHE,
      placeholder: 'Ce que rendent pthread_detach puis pthread_join',
      sortie: 'pthread_detach -> 0\npthread_join -> 22 (Invalid argument)',
      surligner: ['22 (Invalid argument)'],
      explication: `\`pthread_detach\` réussit et rend 0. \`pthread_join\` refuse et rend 22, c'est-à-dire \`EINVAL\`${N}: «${N}thread is not a joinable thread.${N}» Le numéro d'erreur est la valeur rendue, \`strerror\` le traduit (\`strerror\` n'est pas autorisée dans \`philo\`${N}: c'est un jouet). Ce résultat n'est garanti ici que parce que le thread vit encore${N}: une fois un thread détaché terminé, son identifiant ne désigne plus rien, et le passer à \`pthread_join\` n'a plus de sens.`,
      verif: { commande: DETACHE, attendu: '(?<![\\s\\S])pthread_detach -> 0\\npthread_join -> 22 \\(Invalid argument\\)\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Détacher ne protège pas un thread de la fin du processus. NOTES de \`pthread_detach(3)\`${N}: «${N}it does not prevent the thread from being terminated if the process terminates using exit(3) (or equivalently, if the main thread returns).${N}» Et puisque personne n'attend un thread détaché, personne ne sait, sans autre moyen, quand il a fini. Si \`main\` libère une mémoire qu'un thread détaché utilise encore, ou rend la main pendant qu'il travaille, que se passe-t-il${N}? Avant de choisir \`detach\` plutôt que \`join\`, sache répondre à cette question pour ton programme.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** \`man 3 pthread_create\`${N}: DESCRIPTION, la liste des quatre fins, puis RETURN VALUE. \`man 3 pthread_join\`${N}: NOTES, «${N}zombie thread${N}». \`man 3 pthread_detach\`${N}: NOTES. \`man 7 pthreads\`${N}: les premières lignes de DESCRIPTION. En ligne, les versions du banc${N}: [pthread_create(3)](https://manpages.ubuntu.com/manpages/jammy/man3/pthread_create.3.html), [pthread_join(3)](https://manpages.ubuntu.com/manpages/jammy/man3/pthread_join.3.html), [pthread_detach(3)](https://manpages.ubuntu.com/manpages/jammy/man3/pthread_detach.3.html), [pthreads(7)](https://manpages.ubuntu.com/manpages/jammy/man7/pthreads.7.html). Pour aller plus loin${N}: le tutoriel [POSIX Threads Programming du LLNL](https://hpc-tutorials.llnl.gov/posix/) (en anglais, archivé${N}; il présente aussi les condition variables, **non autorisées** dans \`philo\`) et, en français, [Threads, mutex et programmation concurrente en C](https://www.codequoi.com/threads-mutex-et-programmation-concurrente-en-c/) sur codequoi.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'valgrind', texte: 'Un thread jamais joint sous valgrind' },
    {
      type: 'texte',
      texte: `La feuille de correction tolère zéro fuite («${N}Any crash, undefined behavior, memory leak, or norm error means 0 to the project.${N}», dans la copie publique de janvier 2023, voir [la Vue d'ensemble](/comprendre/philosophers/vue-ensemble)), et valgrind voit les threads qu'on n'a pas attendus. \`fuite.c\` crée un thread qui attend un mutex fermé. Avec \`join\`, \`main\` ouvre le mutex et attend le thread${N}; avec \`detache\`, il le détache et rend la main${N}; avec \`oubli\`, il rend la main sans rien faire. On ne garde que le résumé de valgrind.`,
    },
    {
      type: 'prediction',
      id: 'valgrind-thread',
      terminal: 'bash',
      commande: FUITE,
      placeholder: `Pour join, detache et oubli${N}: combien d'octets restent, et comment valgrind les classe`,
      sortie: '-- join\nin use at exit: 0 bytes in 0 blocks\nAll heap blocks were freed -- no leaks are possible\n-- detache\nin use at exit: 272 bytes in 1 blocks\ndefinitely lost: 0 bytes in 0 blocks\npossibly lost: 272 bytes in 1 blocks\n-- oubli\nin use at exit: 272 bytes in 1 blocks\ndefinitely lost: 0 bytes in 0 blocks\npossibly lost: 272 bytes in 1 blocks',
      surligner: ['All heap blocks were freed', 'possibly lost: 272 bytes in 1 blocks'],
      explication: `Ton code n'appelle jamais \`malloc\`, et pourtant 272 octets restent${N}: c'est \`pthread_create\` qui les a alloués pour le thread (le détail, avec \`--leak-check=full\`, montre \`pthread_create\` dans la pile de l'allocation). Seul \`join\`, ici, les rend. Le thread détaché les aurait rendus lui-même en finissant, mais il n'a jamais fini${N}: \`main\` a rendu la main avant, et \`detach\` ne change rien à ça. Si valgrind te signale 272 octets «${N}possibly lost${N}» venus de \`pthread_create\`, cherche un thread qui n'a été ni joint, ni détaché puis terminé avant la fin du programme.`,
      verif: { commande: FUITE, attendu: '(?<![\\s\\S])-- join\\nin use at exit: 0 bytes in 0 blocks\\nAll heap blocks were freed -- no leaks are possible\\n-- detache\\nin use at exit: 272 bytes in 1 blocks\\ndefinitely lost: 0 bytes in 0 blocks\\npossibly lost: 272 bytes in 1 blocks\\n-- oubli\\nin use at exit: 272 bytes in 1 blocks\\ndefinitely lost: 0 bytes in 0 blocks\\npossibly lost: 272 bytes in 1 blocks\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Les 272 octets sont ceux de la glibc 2.35 sur amd64${N}; une autre version peut afficher un autre nombre. Ce qui compte, c'est le classement et la provenance.`,
    },

    { type: 'titre', id: 'ton-code', texte: 'Sur ton propre code' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Compter', texte: `Compte les appels à \`pthread_create\` qui peuvent avoir lieu en un lancement, puis les \`pthread_join\` et \`pthread_detach\`. Chaque thread créé doit être joint, ou détaché et terminé avant la fin du processus. Lequel de tes threads finit en dernier, et qui le sait${N}?` },
        { titre: 'Échouer au milieu', texte: `Imagine que le troisième \`pthread_create\` échoue. Ton code le voit-il, avec quel test${N}? Que deviennent les deux threads déjà créés${N}: sont-ils joints, et peuvent-ils finir${N}?` },
        { titre: 'Les adresses', texte: `Pour chaque \`arg\` passé à \`pthread_create\`${N}: où vit la donnée pointée (pile de \`main\`, tas), et existe-t-elle jusqu'au join${N}?` },
        { titre: 'valgrind', texte: `Lance ton programme sous \`valgrind --leak-check=full\` sur un cas qui s'arrête seul, et sur un cas où il s'arrête parce que quelqu'un est mort. Le résumé doit dire «${N}All heap blocks were freed${N}» dans les deux${N}; si tu vois des octets «${N}possibly lost${N}» venus de \`pthread_create\`, un thread n'a pas été attendu.` },
      ],
    },
  ],
  verifie: [
    {
      question: `\`pthread_create\` échoue. Que rend-il${N}?`,
      options: [
        `\`-1\`, et le numéro d'erreur est dans \`errno\``,
        `Un numéro d'erreur non nul, directement`,
        `\`NULL\``,
      ],
      bonne: 1,
      explication: `«${N}On success, pthread_create() returns 0; on error, it returns an error number${N}». Un test \`== -1\` ne voit jamais l'échec${N}; teste \`!= 0\`.`,
      revoir: 'creer',
    },
    {
      question: `\`main\` fait \`return (0)\` alors qu'un thread n'a pas fini. Que devient ce thread${N}?`,
      options: [
        `Il continue seul, et le processus attend qu'il ait fini`,
        `Il est terminé avec le processus, où qu'il en soit`,
        `Il devient un «${N}zombie thread${N}» qui tourne en arrière-plan`,
      ],
      bonne: 1,
      explication: `«${N}the main thread performs a return from main(). This causes the termination of all threads in the process.${N}» Dans \`attente.c\`, \`./attente rien\` finit avec le code 0 et le thread n'écrit jamais sa ligne.`,
      revoir: 'fin',
    },
    {
      question: `Que rend \`pthread_join\` sur un thread détaché encore vivant${N}?`,
      options: [
        `0, après avoir attendu sa fin`,
        `0, tout de suite`,
        `\`EINVAL\` (22)${N}: le thread n'est pas joignable`,
      ],
      bonne: 2,
      explication: `«${N}Once a thread has been detached, it can't be joined${N}». \`detache.c\` affiche \`pthread_join -> 22 (Invalid argument)\`.`,
      revoir: 'detach',
    },
    {
      question: `valgrind signale «${N}possibly lost: 272 bytes in 1 blocks${N}», alloués dans \`pthread_create\`. Cause la plus probable${N}?`,
      options: [
        `Un \`malloc\` de ton code jamais libéré`,
        `Un thread qui n'a pas été joint, et n'a pas fini détaché, avant la fin du programme`,
        `Un faux positif de valgrind, à ignorer`,
      ],
      bonne: 1,
      explication: `Ces octets appartiennent au thread, et seul un \`pthread_join\` (ou la fin d'un thread détaché) les rend. \`fuite.c\` les montre avec \`oubli\` comme avec \`detache\`, jamais avec \`join\`.`,
      revoir: 'join',
    },
    {
      question: `Une boucle crée 3 threads et passe \`&i\` à chacun, \`i\` étant le compteur de la boucle. Chaque thread affiche \`*arg\`. Que peut-on dire${N}?`,
      options: [
        `Ils affichent 0, 1 et 2, dans un ordre quelconque`,
        `Chacun lit \`i\` quand il le lit${N}: deux threads peuvent afficher le même nombre`,
        `Le compilateur refuse \`&i\` avec \`-Wall -Wextra -Werror\``,
      ],
      bonne: 1,
      explication: `Les trois reçoivent la même adresse, celle d'une variable que la boucle modifie. Chaque thread a besoin de l'adresse de **sa** donnée, comme \`&numeros[i]\` dans \`bonjour.c\`.`,
      revoir: 'creer',
    },
  ],
  defi: `Ton correcteur te demande de faire afficher par \`main\`, après les join, combien de threads ont été créés, ou de remplacer tes \`pthread_join\` par des \`pthread_detach\`. Pour la seconde, avant de toucher au code, explique-lui ce qui garantirait encore que tout est affiché et tout libéré avant le \`return\` de \`main\`${N}; puis lance valgrind. Fais-le sans IA, en quelques minutes.`,
  precedent: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  suivant: { slug: 'data-races', titre: 'Mémoire partagée et data race' },
}
