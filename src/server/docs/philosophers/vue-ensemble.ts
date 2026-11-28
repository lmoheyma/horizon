// Page « Vue d'ensemble » : matiere dans docs/ressources/philosophers-carte.md, sections 1, 2 et concept 1 (regle anti-corrige en 5).
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Aucun programme de cette page ne cree de thread qui tourne : atoi de la libc, et un fichier objet lu par nm sans etre execute.
// Les messages apres `died` ne sont pas tranches (fiche v13.0 non relue, carte 5.B.5) : la page pose la question.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' '

const ATOI = `cd "$(mktemp -d)" && cat > nombres.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>

int	main(int argc, char **argv)
{
	int	i;

	i = 1;
	while (i < argc)
	{
		printf("atoi(\\"%s\\") = %d\\n", argv[i], atoi(argv[i]));
		i++;
	}
	return (0);
}
EOF
cc -Wall -Wextra -Werror nombres.c -o nombres
./nombres 200 abc 12abc "" -5 " +7" 2147483647 2147483648 99999999999`

const NM_U = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <pthread.h>
#include <unistd.h>

static void	*tache(void *arg)
{
	sleep(1);
	return (arg);
}

int	essai(pthread_mutex_t *m)
{
	pthread_t	t;

	if (pthread_mutex_trylock(m) != 0)
		return (-1);
	pthread_create(&t, NULL, tache, NULL);
	pthread_join(t, NULL);
	pthread_mutex_unlock(m);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -pthread -c t.c && nm -u t.o`

export const vueDEnsemble: DocsPage = {
  projet: 'philosophers',
  slug: 'vue-ensemble',
  titre: "Vue d'ensemble",
  intro: `Après cette page, tu sauras ce que le sujet 13.0 de philosophers te demande, ce qui change par rapport aux projets précédents, ce que signifient les arguments et les cinq messages, ce que le sujet ne dit pas, ce que vérifie la feuille de correction, et quelles questions chaque concept t'aide à trancher.`,
  duree: '12 min avec les tests',
  prerequis: null,
  mans: ['man 3 pthread_create'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet 13.0 demande' },
    {
      type: 'texte',
      texte: `Le problème des philosophes à table est un exercice classique de programmation concurrente, formulé par Edsger Dijkstra entre 1965 et 1971. Le sujet l'annonce en une phrase${N}: «${N}In this project, you will learn the basics of threading a process. You will learn how to create threads and explore the use of mutexes.${N}» Le décor (chapitre IV) tient en quelques lignes${N}: une table ronde, un bol de spaghettis, «${N}as many forks as philosophers${N}», et «${N}a philosopher must pick up both the fork to their right and the fork to their left before eating${N}». Les philosophes mangent, dorment, pensent${N}; «${N}Philosophers do not communicate with each other.${N}» et «${N}Philosophers do not know if another philosopher is about to die.${N}»`,
    },
    {
      type: 'texte',
      texte: `Ce qui change par rapport aux projets précédents${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Deux programmes, deux dossiers', texte: `\`philo\` dans \`philo/\` (obligatoire, «${N}Philosophers with threads and mutexes${N}») et \`philo_bonus\` dans \`philo_bonus/\` (bonus, «${N}Philosophers with processes and semaphores${N}»). Chacun a son propre Makefile, avec \`NAME, all, clean, fclean, re\`. Le bonus n'est pas un fichier \`_bonus.c\`${N}: c'est un second programme.` },
        { titre: 'Pas de libft, pas de globale', texte: `«${N}Libft authorized: No${N}», dans les deux programmes. Et le chapitre V commence par «${N}Global variables are forbidden!${N}»` },
        { titre: 'Pas de comportement à imiter', texte: `Il n'y a ni \`printf\` ni \`getline\` à comparer. Tes seules références sont le sujet, la feuille de correction et les man pages des fonctions autorisées.` },
        { titre: 'Le temps fait partie du résultat', texte: `Un même programme peut être juste sur une machine et faux sur une autre, plus lente. La feuille de correction le reconnaît${N}: «${N}On some slow hardware, the project might not work properly.${N}»` },
      ],
    },
    {
      type: 'texte',
      texte: `Les fonctions autorisées dans \`philo\` sont \`memset, printf, malloc, free, write, usleep, gettimeofday, pthread_create, pthread_detach, pthread_join, pthread_mutex_init, pthread_mutex_destroy, pthread_mutex_lock, pthread_mutex_unlock\`. La liste dit aussi ce qui **manque**${N}: ni \`pthread_mutex_trylock\`, ni \`pthread_cond_*\`, ni \`pthread_exit\`, ni \`sleep\`, \`nanosleep\` ou \`clock_gettime\`, ni \`atoi\`, ni \`exit\`. Chaque règle propre à \`philo\` (chapitre VI) tient en une phrase${N}: «${N}Each philosopher must be represented as a separate thread.${N}», «${N}There is one fork between each pair of philosophers.${N}» et «${N}To prevent philosophers from duplicating forks, you should protect each fork's state with a mutex.${N}»`,
    },

    { type: 'titre', id: 'arguments', texte: 'Les arguments' },
    {
      type: 'texte',
      texte: `Les deux programmes prennent les mêmes arguments${N}: \`number_of_philosophers time_to_die time_to_eat time_to_sleep [number_of_times_each_philosopher_must_eat]\`. Les trois durées sont en **millisecondes**. Le sujet les définit ainsi${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'number_of_philosophers', texte: `«${N}The number of philosophers and also the number of forks.${N}» Ils sont numérotés de 1 à \`number_of_philosophers\`, et «${N}Philosopher number 1 sits next to philosopher number number_of_philosophers.${N}»` },
        { titre: 'time_to_die', texte: `«${N}If a philosopher has not started eating within time_to_die milliseconds since the start of their last meal or the start of the simulation, they die.${N}»` },
        { titre: 'time_to_eat', texte: `«${N}The time it takes for a philosopher to eat. During that time, they will need to hold two forks.${N}»` },
        { titre: 'time_to_sleep', texte: `«${N}The time a philosopher will spend sleeping.${N}»` },
        { titre: 'number_of_times_each_philosopher_must_eat', texte: `Facultatif. «${N}If all philosophers have eaten at least number_of_times_each_philosopher_must_eat times, the simulation stops. If not specified, the simulation stops when a philosopher dies.${N}»` },
      ],
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Relis la phrase de \`time_to_die\` lentement. Le compte part du **début** du dernier repas (\`since the start of their last meal\`), pas de sa fin. Et ce qui compte, c'est d'avoir **commencé** à manger avant l'échéance (\`has not started eating within\`). Un philosophe qui commence à manger à 1${N}000${N}ms avec \`time_to_die\` à 800 meurt à 1${N}800${N}ms s'il n'a pas recommencé à manger, quelle que soit la durée de son repas.`,
    },

    { type: 'titre', id: 'messages', texte: 'Cinq messages, au format exact' },
    {
      type: 'texte',
      texte: `«${N}Any state change of a philosopher must be formatted as follows:${N}» \`timestamp_in_ms X has taken a fork\`, \`timestamp_in_ms X is eating\`, \`timestamp_in_ms X is sleeping\`, \`timestamp_in_ms X is thinking\` et \`timestamp_in_ms X died\`. «${N}Replace timestamp_in_ms with the current timestamp in milliseconds and X with the philosopher number.${N}» Pas de crochets, pas de couleur, pas de mot en plus${N}: les testers et le visualiseur lisent ces lignes telles quelles.`,
    },
    {
      type: 'texte',
      texte: `Deux règles portent sur l'affichage${N}: «${N}A displayed state message should not overlap with another message.${N}» et «${N}A message announcing a philosopher's death must be displayed within 10 ms of their actual death.${N}» La première demande que deux threads qui écrivent en même temps ne coupent pas leurs lignes l'une dans l'autre (page [Afficher sans mélanger les lignes](/comprendre/philosophers/afficher-sans-melanger)). La seconde fixe un retard maximal, pas une méthode${N}: la page [Surveiller la mort](/comprendre/philosophers/surveiller-la-mort) en fait des questions.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `L'encadré du chapitre V${N}: «${N}Your program must not have any data races.${N}» C'est une exigence écrite, pas un conseil. La feuille de correction demande au correcteur de la vérifier avec des outils, «${N}such as valgrind with "--tool=helgrind" and "--tool=drd"${N}», et ajoute «${N}In case of any data-race, the evaluation stops here.${N}» Un programme dont la sortie paraît juste peut quand même contenir une data race${N}: la page [Mémoire partagée et data race](/comprendre/philosophers/data-races) le montre.`,
    },

    { type: 'titre', id: 'bonus', texte: `Le bonus${N}: philo_bonus` },
    {
      type: 'texte',
      texte: `«${N}The program of the bonus part takes the same arguments as the mandatory program.${N}» Les fourchettes changent de nature${N}: «${N}All the forks are put in the middle of the table.${N}» et «${N}They have no states in memory, but the number of available forks is represented by a semaphore.${N}» Chaque philosophe est un processus, «${N}However, the main process should not act as a philosopher.${N}» Les fonctions changent aussi${N}: \`fork\`, \`kill\`, \`exit\`, \`waitpid\` et \`sem_open\`, \`sem_close\`, \`sem_post\`, \`sem_wait\`, \`sem_unlink\` arrivent${N}; aucune fonction \`pthread_mutex_*\` n'est autorisée, mais \`pthread_create\`, \`pthread_detach\` et \`pthread_join\` le restent. La page [Bonus${N}: processus et sémaphores](/comprendre/philosophers/bonus-processus-semaphores) y revient.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `«${N}The bonus part will only be assessed if the mandatory part is PERFECT.${N}» Une data race, une fuite ou une mort annoncée trop tard dans \`philo\`, et \`philo_bonus\` n'est pas évalué du tout.`,
    },

    { type: 'titre', id: 'non-dit', texte: 'Ce que le sujet ne dit pas' },
    {
      type: 'texte',
      texte: `Le sujet se tait sur plusieurs points. Pour chacun, c'est à toi de choisir, puis de défendre ton choix en soutenance${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Les arguments invalides', texte: `Rien sur un nombre négatif, nul, non numérique ou trop grand, ni sur un nombre d'arguments faux. Rien non plus sur \`number_of_philosophers\` à 0, ni sur \`number_of_times_each_philosopher_must_eat\` à 0. Les testers attendent une erreur sans crash pour un argument négatif${N}: c'est une **convention de tester**, et la règle commune du chapitre II reste («${N}Your functions should not quit unexpectedly${N}»).` },
        { titre: `L'origine du timestamp`, texte: `«${N}the current timestamp in milliseconds${N}»${N}: depuis le début de la simulation, ou depuis 1970${N}? Ni le sujet ni la feuille de correction ne le disent. Un tester public compare les timestamps de deux lancements${N}: d'après son code, il semble supposer qu'ils partent du début de la simulation.` },
        { titre: 'Les messages après died', texte: `«${N}The simulation stops when a philosopher dies of starvation.${N}», dit le chapitre IV. Aucune phrase n'interdit qu'une autre ligne apparaisse après \`died\`, aucune ne l'autorise. La copie publique de la feuille de correction précède la 13.0, et celle de l'intra peut en parler${N}: lis-la avant de décider. Que doit voir ton correcteur après la ligne \`died\`, et pourquoi${N}?` },
        { titre: `L'ordre des lignes`, texte: `Rien n'exige que les timestamps soient croissants d'une ligne à l'autre. Si deux lignes sortent dans le désordre, sauras-tu expliquer pourquoi${N}?` },
        { titre: 'La fin par repas', texte: `«${N}at least${N}» N fois${N}; rien sur un message de fin.` },
        { titre: 'Le philosophe seul', texte: `«${N}If there is only one philosopher, they will have access to just one fork.${N}» La feuille de correction dit qu'il «${N}should not eat and should die${N}». Le sujet ne dit pas comment.` },
      ],
    },

    { type: 'titre', id: 'fiche', texte: 'La feuille de correction' },
    {
      type: 'texte',
      texte: `La seule copie publique, [une capture de l'intra en anglais](https://github.com/wormav/42_eval/tree/main/Cursus/Philosophers), date de janvier 2023${N}: elle précède la 13.0 et ne parle ni du README ni de la modification en soutenance. Celle de l'intra peut différer. Elle commence par deux contrôles qui arrêtent tout${N}: les data races, puis les variables globales («${N}Check if there is any global variable which is used to manage the shared resources among the philosophers. If you find such a nasty thing, the evaluation stops here.${N}»). «${N}Any crash, undefined behavior, memory leak, or norm error means 0 to the project.${N}»`,
    },
    {
      type: 'texte',
      texte: `Le correcteur lit ensuite ton code${N}: «${N}Check there is one thread per philosopher.${N}», «${N}Check there is only one fork per philosopher.${N}», «${N}Check if there is a mutex per fork and that it's used to check the fork value and/or change it.${N}», «${N}Check the outputs are never mixed up.${N}» et «${N}Check how the death of a philosopher is verified and if there is a mutex to prevent a philosopher from dying and starting eating at the same time.${N}» Cette dernière phrase décrit ce qu'il va chercher. Dans ton code, quelles données sont lues par un thread et écrites par un autre au même moment${N}?`,
    },
    {
      type: 'texte',
      texte: `Puis viennent les tests, à lancer toi-même avant la soutenance${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: '1 800 200 200', texte: `«${N}The philosopher should not eat and should die.${N}» (absent du bonus)` },
        { titre: '5 800 200 200', texte: `«${N}No philosopher should die.${N}»` },
        { titre: '5 800 200 200 7', texte: `«${N}No philosopher should die and the simulation should stop when every philosopher has eaten at least 7 times.${N}»` },
        { titre: '4 410 200 200', texte: `«${N}No philosopher should die.${N}»` },
        { titre: '4 310 200 100', texte: `«${N}One philosopher should die.${N}»` },
        { titre: 'Deux philosophes', texte: `«${N}Test with 2 philosophers and check the different times: a death delayed by more than 10 ms is unacceptable.${N}»` },
      ],
    },
    {
      type: 'texte',
      texte: `Deux bornes encadrent ces tests${N}: «${N}Do not test with more than 200 philosophers.${N}» et «${N}Do not test with time_to_die or time_to_eat or time_to_sleep set to values lower than 60 ms.${N}» Elles bornent la soutenance, pas ton programme. Le bonus reprend les mêmes tests, sans \`1 800 200 200\`, et ajoute «${N}Check that there are no orphan processes at the end of the execution of this program.${N}»`,
    },

    { type: 'titre', id: 'testers', texte: 'Les testers et leurs limites' },
    {
      type: 'texte',
      texte: `[LazyPhilosophersTester](https://github.com/MichelleJiam/LazyPhilosophersTester) se dit lui-même «${N}semi-automatic${N}»${N}: il lance des cas où personne ne doit mourir pendant 10 secondes et dit seulement si quelqu'un est mort${N}; les autres cas, dont cinq arguments négatifs («${N}should error and not run (no crashing)${N}»), sont à juger à l'œil. [Le tester de newlinuxbot](https://github.com/newlinuxbot/Philosphers-42Project-Tester) lance 10 fois \`2 60 60 60\` et compare le timestamp du premier \`died\` d'un lancement à l'autre${N}: il mesure la régularité de la mort, pas son retard par rapport à la mort réelle. [philosophers-visualizer](https://github.com/nafuka11/philosophers-visualizer) dessine une frise à partir de ta sortie${N}: il aide à lire, il ne vérifie rien.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Aucun de ces testers ne lance helgrind, drd ou ThreadSanitizer${N}: la data race, qui arrête la soutenance, n'est vérifiée que par le correcteur. Un tester qui passe sur ta machine ne dit rien de celle du correcteur, ni de l'absence de data race. Refuser un argument négatif est une convention de tester, pas une phrase du sujet${N}: décide, et sache défendre ton choix.`,
    },

    { type: 'titre', id: 'readme', texte: 'Le README et la soutenance' },
    {
      type: 'texte',
      texte: `Le README suit les règles du chapitre VII, les mêmes que pour les autres projets récents${N}: \`README.md\` à la racine, en anglais, première ligne en italique, sections Description, Instructions et Resources (avec l'usage de l'IA)${N}; rien de propre à philosophers. Le chapitre IX prévoit, si la feuille de correction le mentionne, une courte modification de ton code pendant la soutenance${N}: «${N}a minor behavior change, a few lines of code to write or rewrite, or an easy-to-add feature${N}». Les autres règles communes (Norm, bonus compris, \`cc\` avec \`-Wall -Wextra -Werror\`, Makefile sans relink, aucune fuite) sont détaillées dans la [Vue d'ensemble de libft](/comprendre/libft/vue-ensemble).`,
    },

    { type: 'titre', id: 'parcours', texte: 'Les pages suivantes' },
    {
      type: 'texte',
      texte: `Chaque concept répond à des questions sur des **programmes jouets** (un compteur partagé, deux mutex, un thread qui dort), jamais sur une table de philosophes. Les réponses à appliquer à ton projet restent à trouver. Tu les retrouves dans le menu, sous la Vue d'ensemble.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Threads', texte: `Que devient un thread quand \`main\` rend la main${N}? Que coûte un thread qu'on n'attend jamais${N}? [Lire la page](/comprendre/philosophers/threads).` },
        { titre: 'Mémoire partagée et data race', texte: `Pourquoi deux threads qui ajoutent 1 au même compteur perdent-ils des ajouts, et pourquoi un résultat juste ne prouve-t-il rien${N}? [Lire la page](/comprendre/philosophers/data-races).` },
        { titre: 'Mutex', texte: `Que garantit un mutex, et à quelle condition${N}? [Lire la page](/comprendre/philosophers/mutex).` },
        { titre: 'Deadlock et famine', texte: `Comment un programme peut-il attendre pour toujours, et comment s'en apercevoir${N}? [Lire la page](/comprendre/philosophers/deadlock).` },
        { titre: 'Mesurer le temps et dormir', texte: `Combien de temps dort vraiment \`usleep\`, et que contient une \`struct timeval\`${N}? [Lire la page](/comprendre/philosophers/temps-et-usleep).` },
        { titre: 'Surveiller la mort', texte: `Les questions que le correcteur te posera sur les 10${N}ms. [Lire la page](/comprendre/philosophers/surveiller-la-mort).` },
        { titre: 'Afficher sans mélanger les lignes', texte: `Quand deux lignes écrites par deux threads se coupent-elles${N}? [Lire la page](/comprendre/philosophers/afficher-sans-melanger).` },
        { titre: 'Les outils', texte: `Que voient helgrind, drd et ThreadSanitizer, et que ne voient-ils pas${N}? [Lire la page](/comprendre/philosophers/outils-data-races).` },
        { titre: `Bonus${N}: processus et sémaphores`, texte: `Qu'est-ce qui change quand la mémoire n'est plus partagée${N}? [Lire la page](/comprendre/philosophers/bonus-processus-semaphores).` },
      ],
    },
  ],
  essaie: [
    { type: 'titre', id: 'avant-de-coder', texte: 'Écrire ce que chaque test doit montrer' },
    {
      type: 'texte',
      texte: `Avant d'écrire la première ligne de \`philo\`, reprends les six tests de la feuille de correction. Pour chacun, écris sur papier${N}: le programme s'arrête-t-il seul${N}? Quelle doit être la dernière ligne${N}? Si quelqu'un meurt, entre quels timestamps doit sortir la ligne \`died\`, d'après la phrase de \`time_to_die\` et la règle des 10${N}ms${N}? Garde cette feuille${N}: ce sont tes critères de réussite, et le correcteur fera la même chose en lisant ta sortie.`,
    },

    { type: 'titre', id: 'nombres', texte: 'Ce que rend atoi' },
    {
      type: 'texte',
      texte: `Les arguments arrivent en chaînes de caractères. \`atoi\` n'est pas autorisée dans \`philo\`, ni ta libft${N}: tu écriras ta propre conversion. Ce programme montre ce que fait celle de la libc, comme **référence de comportement**, sur des arguments que ton correcteur pourrait taper.`,
    },
    {
      type: 'prediction',
      id: 'atoi',
      terminal: 'bash',
      commande: ATOI,
      placeholder: 'Ce que atoi rend pour chacun des neuf arguments',
      sortie: 'atoi("200") = 200\natoi("abc") = 0\natoi("12abc") = 12\natoi("") = 0\natoi("-5") = -5\natoi(" +7") = 7\natoi("2147483647") = 2147483647\natoi("2147483648") = -2147483648\natoi("99999999999") = 1215752191',
      surligner: ['atoi("abc") = 0', 'atoi("12abc") = 12', '-2147483648', '1215752191'],
      explication: `\`atoi\` ne signale aucune erreur. \`abc\` et la chaîne vide donnent 0, comme un vrai 0${N}: impossible de les distinguer au retour. \`12abc\` donne 12, la suite est ignorée sans un mot. Au-delà de 2${N}147${N}483${N}647, le standard C ne définit pas le résultat${N}: les deux dernières valeurs sont celles de la glibc du banc, sans rapport avec l'argument. Un \`ft_atoi\` copié de ta libft fait la même chose. Le sujet ne dit rien des arguments invalides${N}: lesquels de ces neuf ton programme doit-il refuser, et comment le sais-tu${N}?`,
      verif: { commande: ATOI, attendu: '(?<![\\s\\S])atoi\\("200"\\) = 200\\natoi\\("abc"\\) = 0\\natoi\\("12abc"\\) = 12\\natoi\\(""\\) = 0\\natoi\\("-5"\\) = -5\\natoi\\(" \\+7"\\) = 7\\natoi\\("2147483647"\\) = 2147483647\\natoi\\("2147483648"\\) = -?\\d+\\natoi\\("99999999999"\\) = -?\\d+\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'interdites', texte: 'Repérer une fonction interdite' },
    {
      type: 'texte',
      texte: `La feuille de correction a un flag «${N}Forbidden function${N}». \`nm -u\` liste les symboles **utilisés mais non définis** dans un fichier objet${N}: les fonctions qu'il appelle sans les contenir. Ce fichier jouet n'a pas de \`main\`${N}: il se compile avec \`-c\` en \`t.o\`, sans être exécuté.`,
    },
    {
      type: 'prediction',
      id: 'nm-u',
      terminal: 'bash',
      commande: NM_U,
      placeholder: 'Les symboles que nm -u affiche, et lesquels sont interdits dans philo',
      sortie: '                 U __stack_chk_fail\n                 U pthread_create\n                 U pthread_join\n                 U pthread_mutex_trylock\n                 U pthread_mutex_unlock\n                 U sleep',
      surligner: ['U pthread_mutex_trylock', 'U sleep'],
      explication: `\`U\` veut dire «${N}undefined${N}»${N}: \`t.o\` appelle ces fonctions, l'éditeur de liens les trouvera dans la libc. \`pthread_create\`, \`pthread_join\` et \`pthread_mutex_unlock\` sont autorisées${N}; \`pthread_mutex_trylock\` et \`sleep\` ne le sont pas. Lance \`nm -u\` sur chacun de tes \`.o\`${N}: chaque \`U\` doit être une fonction de la liste du sujet, ou une fonction définie dans un de tes autres fichiers. \`__stack_chk_fail\` n'est pas de toi${N}: le gcc d'Ubuntu l'ajoute pour protéger la pile. Sur un Mac à puce Apple, chaque nom commence par \`_\`.`,
      verif: { commande: NM_U, attendu: '(?<![\\s\\S])(?:\\s*U __stack_chk_fail\\n)?\\s*U pthread_create\\n\\s*U pthread_join\\n\\s*U pthread_mutex_trylock\\n\\s*U pthread_mutex_unlock\\n\\s*U sleep\\s*(?![\\s\\S])' },
    },
  ],
  verifie: [
    {
      question: `Tu fais le bonus. Que rends-tu${N}?`,
      options: [
        `Un seul programme \`philo\`, avec des fichiers \`_bonus.c\` et une règle \`bonus\``,
        `Deux programmes${N}: \`philo\` dans \`philo/\` et \`philo_bonus\` dans \`philo_bonus/\`, chacun avec son Makefile`,
        `Le seul \`philo_bonus\`, qui remplace \`philo\``,
      ],
      bonne: 1,
      explication: `Le chapitre IX donne deux dossiers, «${N}Mandatory part directory: philo/${N}» et «${N}Bonus part directory: philo_bonus/${N}», et chaque programme a son Makefile avec \`NAME, all, clean, fclean, re\`.`,
      revoir: 'sujet',
    },
    {
      question: `Un philosophe commence à manger à 1${N}000${N}ms. \`time_to_die\` vaut 800, \`time_to_eat\` 200. À quel moment meurt-il s'il ne recommence pas à manger${N}?`,
      options: [
        `À 1${N}800${N}ms${N}: le début de son dernier repas plus \`time_to_die\``,
        `À 2${N}000${N}ms${N}: la fin de son repas plus \`time_to_die\``,
        `À 800${N}ms${N}: \`time_to_die\` compte depuis le début de la simulation`,
      ],
      bonne: 0,
      explication: `«${N}If a philosopher has not started eating within time_to_die milliseconds since the start of their last meal or the start of the simulation, they die.${N}» Le compte part du début du dernier repas${N}: 1${N}000 + 800.`,
      revoir: 'arguments',
    },
    {
      question: `Que dit le sujet de \`./philo 5 -800 200 200\`${N}?`,
      options: [
        `Le programme doit afficher \`Error\` et rendre 1`,
        `Le programme doit traiter -800 comme 800`,
        `Rien${N}: c'est à toi de décider, sans crash`,
      ],
      bonne: 2,
      explication: `Le sujet ne dit rien des arguments invalides. Les testers attendent une erreur sans crash${N}: c'est une convention, et la règle commune «${N}Your functions should not quit unexpectedly${N}» s'applique toujours.`,
      revoir: 'non-dit',
    },
  ],
  defi: `Ton correcteur te demande d'ajouter un message \`timestamp_in_ms X is done\` quand un philosophe a mangé \`number_of_times_each_philosopher_must_eat\` fois, ou de changer le format des messages en \`[timestamp_in_ms] X ...\`. Fais l'une des deux, sans IA, et chronomètre-toi${N}: combien d'endroits de ton code as-tu touchés, et ta sortie reste-t-elle sans ligne mélangée${N}?`,
  precedent: null,
  suivant: { slug: 'threads', titre: 'Threads' },
}
