// Page « Les outils : helgrind, drd, ThreadSanitizer » : matiere dans docs/ressources/philosophers-carte.md, concept 9 (regle anti-corrige en 5).
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35, valgrind 3.18.1) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Aucune verif ne depend d'une duree ni de l'ordre des threads : l'ordre lecture/ecriture de helgrind peut s'inverser (les regex acceptent les deux sens),
// le bloc « Lock at » reste en tete si l'ordre s'inverse (essai hors page) ; erreurs drd sur le tas : tout nombre non nul ; TSan : `verif: null`, lignes de la carte.
// Ce que les pages data-races, mutex et deadlock montrent deja de helgrind n'est pas repete. Jouets seulement ; aucune donnee du projet n'est designee.
// Citations : feuille de correction (copie wormav, 2023), `valgrind --tool=drd --help` (3.18.1), manuels Helgrind et DRD, documentation ThreadSanitizer de clang.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' '

const STATS_C = `cat > stats.c <<'EOF'
#include <pthread.h>
#include <stdlib.h>

typedef struct s_stats
{
	long			vues;
	pthread_mutex_t	verrou;
}	t_stats;

static void	*compter(void *arg)
{
	t_stats	*s;

	s = arg;
	pthread_mutex_lock(&s->verrou);
	s->vues++;
	pthread_mutex_unlock(&s->verrou);
	return (NULL);
}

static void	*regarder(void *arg)
{
	t_stats	*s;

	s = arg;
	return ((void *)s->vues);
}

int	main(void)
{
	t_stats		*s;
	pthread_t	a;
	pthread_t	b;

	s = calloc(1, sizeof(t_stats));
	if (s == NULL)
		return (1);
	pthread_mutex_init(&s->verrou, NULL);
	pthread_create(&a, NULL, compter, s);
	pthread_create(&b, NULL, regarder, s);
	pthread_join(a, NULL);
	pthread_join(b, NULL);
	pthread_mutex_destroy(&s->verrou);
	free(s);
	return (0);
}
EOF`

const OU_C = `cat > ou.c <<'EOF'
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>

static void	*ajouter(void *arg)
{
	long	*compteur;
	int		i;

	compteur = arg;
	i = 0;
	while (i++ < 100)
		(*compteur)++;
	return (NULL);
}

int	main(int argc, char **argv)
{
	long		sur_la_pile;
	long		*compteur;
	pthread_t	a;
	pthread_t	b;

	sur_la_pile = 0;
	compteur = &sur_la_pile;
	if (argc > 1 && argv[1][0] == 't')
		compteur = calloc(1, sizeof(long));
	if (compteur == NULL)
		return (1);
	pthread_create(&a, NULL, ajouter, compteur);
	pthread_create(&b, NULL, ajouter, compteur);
	pthread_join(a, NULL);
	pthread_join(b, NULL);
	printf("compteur = %ld\\n", *compteur);
	if (compteur != &sur_la_pile)
		free(compteur);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -pthread -g ou.c -o ou`

const DRD_FILTRE = `grep -E "Conflicting|ERROR SUMMARY" | sed 's/^==[0-9]*== //; s/ at 0x[0-9a-fA-F]*//; s/ (suppressed.*//' | sort`

const RAPPORT = `cd "$(mktemp -d)" && ${STATS_C}
cc -Wall -Wextra -Werror -pthread -g stats.c -o stats
valgrind --tool=helgrind ./stats 2>&1 | sed -n '/Lock at/,$p' | grep -vE "history-level|cost of reduced|rerun with" | sed -E 's/^==[0-9]+== ?//' | cat -s`

const DRD_PILE = `cd "$(mktemp -d)" && ${OU_C}
for o in pile tas; do
	echo "-- drd, compteur : $o"
	valgrind --tool=drd ./ou $o 2>&1 >/dev/null | ${DRD_FILTRE}
done`

const DRD_OPTION = `cd "$(mktemp -d)" && ${OU_C}
valgrind --tool=drd --help | grep -A1 -E "^ +--check-stack-var"
echo "-- drd --check-stack-var=yes, compteur : pile"
valgrind --tool=drd --check-stack-var=yes ./ou pile 2>&1 >/dev/null | ${DRD_FILTRE}`

const TSAN = `cd "$(mktemp -d)" && cat > ou.c <<'EOF'
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>

static void	*ajouter(void *arg)
{
	long	*compteur;
	int		i;

	compteur = arg;
	i = 0;
	while (i++ < 1000)
		(*compteur)++;
	return (NULL);
}

int	main(void)
{
	long		*compteur;
	pthread_t	a;
	pthread_t	b;

	compteur = calloc(1, sizeof(long));
	if (compteur == NULL)
		return (1);
	pthread_create(&a, NULL, ajouter, compteur);
	pthread_create(&b, NULL, ajouter, compteur);
	pthread_join(a, NULL);
	pthread_join(b, NULL);
	printf("compteur = %ld\\n", *compteur);
	free(compteur);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -pthread -g -fsanitize=thread ou.c -o ou && ./ou 2>&1 | grep -E "FATAL|CHECK failed|WARNING: ThreadSanitizer|SUMMARY|compteur ="; echo "code : \${PIPESTATUS[0]}"`

const CHEMIN = `cd "$(mktemp -d)" && cat > chemin.c <<'EOF'
#include <pthread.h>
#include <stdio.h>

static void	*ajouter(void *arg)
{
	(*(long *)arg)++;
	return (NULL);
}

int	main(int argc, char **argv)
{
	long		n;
	pthread_t	t;

	(void)argv;
	n = 0;
	pthread_create(&t, NULL, ajouter, &n);
	if (argc > 1)
		printf("avant le join : %ld\\n", n);
	pthread_join(t, NULL);
	printf("apres le join : %ld\\n", n);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -pthread -g chemin.c -o chemin
for args in "" "regarder"; do
	echo "-- ./chemin $args"
	valgrind --tool=helgrind ./chemin $args 2>&1 | grep -E "Possible data race|ERROR SUMMARY" | sed 's/^==[0-9]*== //; s/ at 0x[0-9A-F]*//; s/ (suppressed.*//'
done`

const SANS_G = `cd "$(mktemp -d)" && ${STATS_C}
for g in -g0 -g; do
	cc -Wall -Wextra -Werror -pthread $g stats.c -o stats
	echo "-- cc $g"
	valgrind --tool=helgrind ./stats 2>&1 | grep -A2 -E "Possible data race|conflicts with" | grep -E "^==[0-9]+==    at " | sed 's/^==[0-9]*== *//; s/0x[0-9A-F]*: //'
done`

export const outilsDataRaces: DocsPage = {
  projet: 'philosophers',
  slug: 'outils-data-races',
  titre: `Les outils${N}: helgrind, drd, ThreadSanitizer`,
  intro: `Après cette page, tu sauras lire un rapport de helgrind en entier (les deux accès, leurs piles, les verrous tenus), pourquoi drd peut se taire sur une vraie data race, ce que ThreadSanitizer apporte et pourquoi il n'est pas montré en direct ici, et ce qu'un «${N}0 errors${N}» ne prouve pas.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'data-races', titre: 'Mémoire partagée et data race' },
  mans: [],
  comprendre: [
    { type: 'titre', id: 'pourquoi', texte: 'Regarder les accès, pas le résultat' },
    {
      type: 'texte',
      texte: `La page [Mémoire partagée et data race](/comprendre/philosophers/data-races) l'a montré${N}: un compteur sans mutex peut afficher la bonne valeur, et dix lancements justes ne prouvent rien. La feuille de correction (copie de 2023, antérieure au sujet v13.0) en tire la règle${N}: «${N}You must verify the absence of data races. You are allowed to use any of the different tools available on the computer, such as valgrind with "--tool=helgrind" and "--tool=drd". In case of any data-race, the evaluation stops here.${N}»`,
    },
    {
      type: 'texte',
      texte: `helgrind est déjà apparu trois fois${N}: le résumé d'une data race dans [data-races](/comprendre/philosophers/data-races), un verrou pris d'un seul côté dans [Mutex](/comprendre/philosophers/mutex), un «${N}lock order${N}» violé dans [Deadlock et famine](/comprendre/philosophers/deadlock). Ces pages ne gardaient que les titres des rapports. Celle-ci lit un rapport en entier, puis regarde ce que drd et ThreadSanitizer voient, et ce qu'aucun des trois ne voit.`,
    },

    { type: 'titre', id: 'rapport', texte: 'Lire un rapport helgrind' },
    {
      type: 'texte',
      texte: `\`stats.c\` range une structure sur le tas (\`calloc\`, absente de la liste de \`philo\`, qui n'a que \`malloc\` et \`free\`${N}: elle ne sert qu'à garder les jouets de cette page courts)${N}: un compteur \`vues\` et un mutex. Le thread \`compter\` ajoute 1 à \`vues\` sous le mutex${N}; le thread \`regarder\` lit \`vues\` sans le prendre. Compilé avec \`-g\`, lancé sous helgrind. On retire du rapport l'en-tête de valgrind, les annonces de threads et le préfixe \`==PID==\` de chaque ligne${N}; tout le reste est là.`,
    },
    {
      type: 'prediction',
      id: 'rapport-complet',
      terminal: 'bash',
      commande: RAPPORT,
      placeholder: 'Combien d\'erreurs, sur quelles lignes, et qui tient le mutex',
      sortie: ' Lock at 0x4A91048 was first observed\n   at 0x4854BFE: pthread_mutex_init (in /usr/libexec/valgrind/vgpreload_helgrind-amd64-linux.so)\n   by 0x10930A: main (stats.c:38)\n Address 0x4a91048 is 8 bytes inside a block of size 48 alloc\'d\n   at 0x484FB03: calloc (in /usr/libexec/valgrind/vgpreload_helgrind-amd64-linux.so)\n   by 0x1092E0: main (stats.c:35)\n Block was alloc\'d by thread #1\n\nPossible data race during read of size 8 at 0x4A91040 by thread #3\nLocks held: none\n   at 0x1092B2: regarder (stats.c:26)\n   by 0x485396A: ??? (in /usr/libexec/valgrind/vgpreload_helgrind-amd64-linux.so)\n   by 0x48F9A82: start_thread (pthread_create.c:442)\n   by 0x498AA93: clone (clone.S:100)\n\nThis conflicts with a previous write of size 8 by thread #2\nLocks held: 1, at address 0x4A91048\n   at 0x109280: compter (stats.c:16)\n   by 0x485396A: ??? (in /usr/libexec/valgrind/vgpreload_helgrind-amd64-linux.so)\n   by 0x48F9A82: start_thread (pthread_create.c:442)\n   by 0x498AA93: clone (clone.S:100)\n Address 0x4a91040 is 0 bytes inside a block of size 48 alloc\'d\n   at 0x484FB03: calloc (in /usr/libexec/valgrind/vgpreload_helgrind-amd64-linux.so)\n   by 0x1092E0: main (stats.c:35)\n Block was alloc\'d by thread #1\n\nERROR SUMMARY: 1 errors from 1 contexts (suppressed: 0 from 0)',
      surligner: ['Locks held: none', 'Locks held: 1, at address 0x4A91048', 'regarder (stats.c:26)', 'compter (stats.c:16)'],
      explication: `Une erreur, en quatre morceaux. **Le verrou**${N}: «${N}Lock at 0x4A91048 was first observed${N}» dit où helgrind a vu ce mutex pour la première fois (\`pthread_mutex_init\`, ligne 38) et où il vit (8 octets dans le bloc de 48 alloué ligne 35). **Le premier accès**${N}: une lecture de 8 octets par le thread #3, «${N}Locks held: none${N}», et sa pile. La première ligne de la pile est ton code (\`regarder\`, ligne 26)${N}; les suivantes (\`???\`, \`start_thread\`, \`clone\`) sont valgrind et la glibc, elles sont les mêmes dans tous les rapports. **Le second accès**${N}: l'écriture du thread #2 à la ligne 16, «${N}Locks held: 1, at address 0x4A91048${N}», le mutex du premier morceau. **La mémoire**${N}: 0 octet dans le bloc, c'est-à-dire le premier champ, \`vues\`. Si \`regarder\` passe avant \`compter\`, les deux accès échangent leur place («${N}during write${N}», «${N}previous read${N}»)${N}: c'est la même erreur.`,
      verif: { commande: RAPPORT, attendu: '(?<![\\s\\S]) ?Lock at 0x[0-9A-F]+ was first observed\\n(?:.*\\n)*?Possible data race during (?:read|write) of size 8 at 0x[0-9A-F]+ by thread #\\d+\\nLocks held: (?:none|1, at address 0x[0-9A-F]+)\\n {3}at 0x[0-9A-F]+: (?:regarder|compter) \\(stats\\.c:(?:16|26)\\)\\n(?:.*\\n)*?This conflicts with a previous (?:write|read) of size 8 by thread #\\d+\\nLocks held: (?:none|1, at address 0x[0-9A-F]+)\\n {3}at 0x[0-9A-F]+: (?:compter|regarder) \\(stats\\.c:(?:16|26)\\)\\n(?:.*\\n)*? ?Address 0x[0-9a-f]+ is 0 bytes inside a block of size 48 alloc\'d\\n(?:.*\\n)*?ERROR SUMMARY: 1 errors from 1 contexts.*\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Les deux lignes «${N}Locks held${N}» disent pourquoi rien n'ordonne les deux accès. Trois cas reviennent${N}: «${N}none${N}» des deux côtés, aucun verrou${N}; un verrou d'un côté et «${N}none${N}» de l'autre, comme ici${N}; un verrou de chaque côté, mais à **deux adresses différentes**, ce que la page [Mutex](/comprendre/philosophers/mutex) a montré avec \`drapeau deux\`. Pour que helgrind se taise, il faut que les deux accès soient ordonnés, par exemple en tenant le même mutex, à la même adresse, des deux côtés.`,
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Un rapport long se lit dans cet ordre${N}: le titre (lecture ou écriture, taille, thread), la première ligne de chaque pile qui pointe dans un \`.c\` à toi, les deux «${N}Locks held${N}», puis la mémoire (bloc du tas avec sa ligne d'allocation, ou «${N}on thread #1's stack${N}» pour une variable de la pile). Pour savoir qui est le thread #3, remonte aux annonces retirées ici («${N}Thread #3 was created${N}», puis la ligne du \`pthread_create\`, \`main (stats.c:40)\`)${N}; le #1 est \`main\`. Corrige la première erreur, relance, recommence${N}: une faute peut en produire plusieurs.`,
    },

    { type: 'titre', id: 'drd', texte: 'drd, et la pile' },
    {
      type: 'texte',
      texte: `drd est l'autre outil de valgrind cité par la fiche. Même but, autres messages${N}: «${N}Conflicting load${N}» pour une lecture, «${N}Conflicting store${N}» pour une écriture. \`ou.c\` est le compteur sans mutex de la page data-races, 100 ajouts par thread, avec une différence${N}: \`./ou pile\` range le compteur dans une variable locale de \`main\`, sur sa pile, et \`./ou tas\` dans un bloc de \`calloc\`. Les deux threads reçoivent son adresse dans les deux cas${N}: la data race est la même.`,
    },
    {
      type: 'prediction',
      id: 'drd-pile-tas',
      terminal: 'bash',
      commande: DRD_PILE,
      placeholder: 'drd signale-t-il la course dans les deux cas',
      sortie: '-- drd, compteur : pile\nERROR SUMMARY: 0 errors from 0 contexts\n-- drd, compteur : tas\nConflicting load by thread 3 size 8\nConflicting store by thread 3 size 8\nERROR SUMMARY: 200 errors from 2 contexts',
      surligner: ['ERROR SUMMARY: 0 errors', 'ERROR SUMMARY: 200 errors'],
      explication: `Sur le tas, drd voit la lecture et l'écriture en conflit, et compte une erreur à chaque fois qu'elles se répètent (200 ici, le nombre peut varier)${N}; helgrind, lui, en compte une par endroit du code. Sur la pile, **zéro**${N}: même programme, même course, et drd ne dit rien. La course n'a pas disparu${N}: drd ne regarde pas les variables de la pile, par défaut. Son aide le dit, et donne l'option qui change ce comportement.`,
      verif: { commande: DRD_PILE, attendu: '(?<![\\s\\S])-- drd, compteur : pile\\nERROR SUMMARY: 0 errors from 0 contexts\\n-- drd, compteur : tas\\nConflicting load by thread \\d+ size 8\\nConflicting store by thread \\d+ size 8\\nERROR SUMMARY: [1-9]\\d* errors from \\d+ contexts\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'drd-option',
      terminal: 'bash',
      commande: DRD_OPTION,
      placeholder: 'La valeur par défaut de l\'option, puis ce que dit drd sur la pile',
      sortie: '    --check-stack-var=yes|no  Whether or not to report data races on\n                              stack variables [no].\n-- drd --check-stack-var=yes, compteur : pile\nConflicting load by thread 3 size 8\nConflicting store by thread 3 size 8\nERROR SUMMARY: 200 errors from 2 contexts',
      surligner: ['stack variables [no]', 'ERROR SUMMARY: 200 errors'],
      explication: `\`[no]\`, la valeur par défaut${N}: drd ignore les data races sur la pile tant qu'on ne lui demande pas \`--check-stack-var=yes\`. Avec l'option, il trouve la course de \`./ou pile\`. helgrind, lui, regarde la pile sans option${N}: le compteur de la page data-races, rangé dans une structure locale de \`main\`, le montrait déjà. Autre différence${N}: drd ne signale pas les mutex pris dans des ordres différents. Au banc, sur deux mutex pris dans des ordres différents par deux threads qui tournent l'un après l'autre (le \`croise suite\` de [Deadlock et famine](/comprendre/philosophers/deadlock)), helgrind compte 1 erreur, drd 0.`,
      verif: { commande: DRD_OPTION, attendu: '(?<![\\s\\S]) +--check-stack-var=yes\\|no +Whether or not to report data races on\\n +stack variables \\[no\\]\\.\\n-- drd --check-stack-var=yes, compteur : pile\\nConflicting load by thread \\d+ size 8\\nConflicting store by thread \\d+ size 8\\nERROR SUMMARY: [1-9]\\d* errors from \\d+ contexts\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `«${N}drd ne dit rien${N}» ne prouve rien si des données partagées vivent sur la pile d'un thread, par exemple dans une variable locale de \`main\` dont l'adresse est passée à \`pthread_create\`. Lance drd avec \`--check-stack-var=yes\`, ou helgrind, ou les deux.`,
    },

    { type: 'titre', id: 'tsan', texte: 'ThreadSanitizer' },
    {
      type: 'texte',
      texte: `ThreadSanitizer (TSan) ne passe pas par valgrind${N}: c'est le compilateur qui ajoute la surveillance, avec \`cc -fsanitize=thread -g\`, et le programme se lance ensuite normalement. Il écrit ses rapports sur la sortie d'erreur, pendant que le programme tourne. La fiche ne le cite pas${N}: c'est un outil en plus, pas celui du correcteur. Le programme ci-dessous est le compteur sur le tas, 1${N}000 ajouts par thread.`,
    },
    {
      type: 'prediction',
      id: 'tsan-compteur',
      terminal: 'bash',
      commande: TSAN,
      placeholder: 'La valeur affichée, et si TSan signale quelque chose',
      sortie: null,
      surligner: [],
      explication: `Le banc de cette page ne peut pas lancer TSan (voir la note). La carte de ce projet l'a fait tourner sur un banc arm64 lancé avec \`seccomp=unconfined\`, et y a relevé, avec ce filtre${N}: «${N}WARNING: ThreadSanitizer: data race${N}», «${N}SUMMARY: ThreadSanitizer: data race …/ou.c:13 in ajouter${N}», \`compteur = 2000\` et le code de sortie 66. La valeur sort juste${N}: TSan ralentit le programme, la course ne se voit pas dans le résultat, et TSan la signale quand même, à la ligne 13, \`(*compteur)++\`. Sans le filtre, le rapport donne, comme helgrind, les deux accès en conflit et leurs piles. D'après codequoi, TSan et valgrind ne se combinent pas (non rejoué au banc)${N}: compile un binaire pour chacun. TSan peut aussi refuser de démarrer sur un Linux ordinaire (gcc 11 ou clang 14 sur certains noyaux récents), ce qui reste à vérifier sur les postes de l'école${N}: s'il tourne chez toi, c'est un deuxième avis, helgrind et drd restent ceux de la soutenance.`,
      verif: null,
      noteVerif: `ThreadSanitizer ne démarre pas au banc des pages${N}: sous émulation amd64 (Rosetta), « FATAL: ThreadSanitizer: unexpected memory mapping », code 66${N}; en arm64 natif, le profil seccomp par défaut de Docker refuse l'appel \`personality\` dont TSan a besoin. Les lignes citées dans l'explication sont celles de la carte (banc arm64 avec seccomp=unconfined), pas rejouées. « TSan et valgrind ne se combinent pas » vient de codequoi, non rejoué.`,
    },

    { type: 'titre', id: 'limites', texte: 'Ce que « 0 errors » ne prouve pas' },
    {
      type: 'texte',
      texte: `helgrind, drd et TSan regardent les accès **qui ont eu lieu** pendant ce lancement. Un morceau de code qui n'a pas tourné n'est pas vérifié. Dans \`chemin.c\`, \`main\` lit le compteur avant le \`pthread_join\` seulement si on lui donne un argument. Deux lancements sous helgrind, sans puis avec.`,
    },
    {
      type: 'prediction',
      id: 'chemin-non-execute',
      terminal: 'bash',
      commande: CHEMIN,
      placeholder: 'Ce que dit helgrind à chaque lancement',
      sortie: '-- ./chemin \nERROR SUMMARY: 0 errors from 0 contexts\n-- ./chemin regarder\nPossible data race during read of size 8 by thread #1\nERROR SUMMARY: 1 errors from 1 contexts',
      surligner: ['ERROR SUMMARY: 0 errors', 'by thread #1'],
      explication: `Même binaire, même source. Sans argument, la lecture n'a pas lieu, et helgrind ne trouve rien${N}: il ne peut pas juger ce qui ne s'est pas exécuté. Avec un argument, \`main\` (le thread #1) lit pendant que l'autre thread peut écrire, et l'erreur apparaît. Un «${N}0 errors${N}» vaut pour **ce lancement-là**${N}: chaque façon dont ton programme peut finir doit passer sous l'outil.`,
      verif: { commande: CHEMIN, attendu: '(?<![\\s\\S])-- \\./chemin ?\\nERROR SUMMARY: 0 errors from 0 contexts\\n-- \\./chemin regarder\\nPossible data race during (?:read|write) of size 8 by thread #\\d+\\nERROR SUMMARY: 1 errors from 1 contexts\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `valgrind ralentit beaucoup le programme${N}: sous helgrind ou drd, les durées ne veulent plus rien dire, et un programme qui rate ses délais sous valgrind n'est pas forcément faux. Ce qu'on juge sous l'outil, ce sont les accès${N}; le temps se juge sans. La fiche le reconnaît à sa façon${N}: «${N}On some slow hardware, the project might not work properly.${N}» Elle demande aussi l'absence de fuites${N}: «${N}Any memory allocated on the heap must be properly freed before the end of execution.${N}» Ce n'est pas le travail de helgrind ni de drd, mais de \`valgrind --leak-check=full\`. Un thread jamais joint y laisse des octets «${N}possibly lost${N}» alloués dans \`pthread_create\`, sans aucun \`malloc\` de ta part${N}: la page [Threads](/comprendre/philosophers/threads) le montre.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Les manuels.** Pas de man page de valgrind sur l'image du banc${N}; tout est en ligne, en anglais, dans une version plus récente que la 3.18 du banc${N}: le [manuel de Helgrind](https://valgrind.org/docs/manual/hg-manual.html#hg-manual.data-races) (section «${N}Detected errors: Data Races${N}», et ses conseils pour lire un rapport), le [manuel de DRD](https://valgrind.org/docs/manual/drd-manual.html) (\`--check-stack-var\`), la [documentation de ThreadSanitizer](https://clang.llvm.org/docs/ThreadSanitizer.html) de clang. En français, [Threads, mutex et programmation concurrente en C](https://www.codequoi.com/threads-mutex-et-programmation-concurrente-en-c/) sur codequoi présente les trois outils.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'sans-g', texte: 'Avec et sans -g' },
    {
      type: 'texte',
      texte: `\`stats.c\` compilé avec \`-g0\` (sans informations de débogage, comme sans option), puis avec \`-g\`, sous helgrind. On ne garde que la première ligne de chaque pile, celle qui pointe dans ton code.`,
    },
    {
      type: 'prediction',
      id: 'helgrind-sans-g',
      terminal: 'bash',
      commande: SANS_G,
      placeholder: 'Ce que helgrind sait dire de l\'endroit du code, dans chaque cas',
      sortie: '-- cc -g0\nat regarder (in /tmp/tmp.PGSn975316/stats)\nat compter (in /tmp/tmp.PGSn975316/stats)\n-- cc -g\nat regarder (stats.c:26)\nat compter (stats.c:16)',
      surligner: ['(in /tmp/tmp.PGSn975316/stats)', '(stats.c:26)'],
      explication: `Sans \`-g\`, helgrind connaît le nom de la fonction, pas la ligne${N}: dans une fonction de 25 lignes, à toi de deviner laquelle. Avec \`-g\`, le compilateur garde le lien entre le binaire et le source, et chaque pile donne fichier et ligne. Compile avec \`-g\` le binaire que tu passes aux outils.`,
      verif: { commande: SANS_G, attendu: '(?<![\\s\\S])-- cc -g0\\nat (?:regarder|compter) \\(in /\\S+/stats\\)\\nat (?:compter|regarder) \\(in /\\S+/stats\\)\\n-- cc -g\\nat (?:regarder|compter) \\(stats\\.c:(?:16|26)\\)\\nat (?:compter|regarder) \\(stats\\.c:(?:16|26)\\)\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'papier', texte: 'Relire le rapport sans relancer' },
    {
      type: 'texte',
      texte: `Reprends le rapport complet de \`stats.c\` et, sans regarder le source, réponds${N}: quelle ligne écrit, quelle ligne lit${N}? Quel thread tient un verrou, lequel n'en tient pas${N}? Où la mémoire en conflit a-t-elle été allouée, et à quel champ de la structure correspond «${N}0 bytes inside${N}»${N}? Puis ouvre le source et vérifie. Dernière question${N}: que devrait montrer la ligne «${N}Locks held${N}» de \`regarder\` pour que helgrind ne rapporte plus rien${N}?`,
    },

    { type: 'titre', id: 'ton-code', texte: 'Sur ton propre code' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Compiler pour les outils', texte: `Recompile avec \`-g\`. Choisis peu de philosophes et des cas qui s'arrêtent seuls${N}: valgrind ralentit tout, et un cas qui tourne pour toujours ne rend jamais son résumé.` },
        { titre: 'helgrind sur chaque fin', texte: `Ton programme peut finir de plusieurs façons${N}: fais la liste, et lance \`valgrind --tool=helgrind\` sur un cas de chacune. Chaque résumé doit dire \`ERROR SUMMARY: 0 errors\`. Pour chaque rapport, lis les deux lignes de ton code et les deux «${N}Locks held${N}» avant de toucher à quoi que ce soit.` },
        { titre: 'drd avec l\'option', texte: `Mêmes cas sous \`valgrind --tool=drd --check-stack-var=yes\`. Lequel de tes threads reçoit l'adresse d'une variable de la pile${N}? Sans l'option, drd ne regarderait pas ces cases.` },
        { titre: 'Les fuites', texte: `Mêmes cas sous \`valgrind --leak-check=full\`${N}: le résumé dit-il «${N}All heap blocks were freed${N}»${N}? Un «${N}possibly lost${N}» dans \`pthread_create\` renvoie à la page [Threads](/comprendre/philosophers/threads).` },
      ],
    },
  ],
  verifie: [
    {
      question: `drd ne signale aucune erreur sur ton programme, lancé sans option. Est-il sans data race${N}?`,
      options: [
        `Oui${N}: drd est un des deux outils de la fiche`,
        `Pas forcément${N}: drd ignore les variables de la pile par défaut`,
        `Oui, si le programme affiche aussi des valeurs justes`,
      ],
      bonne: 1,
      explication: `\`--check-stack-var=yes|no ... [no]\`${N}: sur \`./ou pile\`, drd donne 0 erreur par défaut et 200 avec l'option. helgrind, lui, regarde la pile.`,
      revoir: 'drd',
    },
    {
      question: `Dans un rapport helgrind, un accès a «${N}Locks held: 1, at address 0x4A91048${N}» et l'autre «${N}Locks held: none${N}». Que faut-il en conclure${N}?`,
      options: [
        `Un seul des deux accès est fait sous le mutex${N}: rien ne les ordonne`,
        `helgrind se trompe, puisqu'un mutex est pris`,
        `Le mutex est mal initialisé`,
      ],
      bonne: 0,
      explication: `Un mutex n'ordonne que les accès faits en le tenant. Dans \`stats.c\`, \`compter\` écrit sous le mutex et \`regarder\` lit sans${N}: la lecture peut tomber pendant l'écriture.`,
      revoir: 'rapport',
    },
    {
      question: `Quelle option de compilation donne le fichier et la ligne dans les piles d'un rapport helgrind${N}?`,
      options: [
        `\`-Wall\``,
        `\`-g\``,
        `\`-O2\``,
      ],
      bonne: 1,
      explication: `Avec \`-g0\`, la pile donne \`regarder (in .../stats)\`${N}; avec \`-g\`, \`regarder (stats.c:26)\`.`,
      revoir: 'rapport',
    },
    {
      question: `helgrind affiche \`ERROR SUMMARY: 0 errors\` sur un lancement où ton programme finit d'une certaine façon. Que sait-on des lancements où il finit autrement${N}?`,
      options: [
        `Rien${N}: le code qui n'a pas tourné n'a pas été vérifié`,
        `Qu'ils sont sans data race eux aussi, puisque c'est le même programme`,
        `Qu'ils sont sans data race s'ils utilisent les mêmes mutex`,
      ],
      bonne: 0,
      explication: `\`chemin.c\`${N}: même binaire, 0 erreur sans argument, 1 avec. Les outils jugent ce qui s'est exécuté pendant le lancement.`,
      revoir: 'limites',
    },
  ],
  defi: `Ton correcteur te demande d'ajouter volontairement une data race dans ton programme (une lecture sans le verrou qui protège l'écriture), de la montrer sous helgrind en lisant le rapport à voix haute (les deux lignes, les deux «${N}Locks held${N}»), puis de la corriger et de montrer le résumé à 0. Fais-le sans IA, en quelques minutes.`,
  precedent: { slug: 'afficher-sans-melanger', titre: 'Afficher sans mélanger les lignes' },
  suivant: { slug: 'bonus-processus-semaphores', titre: `Bonus${N}: processus et sémaphores` },
}
