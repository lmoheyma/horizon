// Page « Deadlock et famine » : matiere dans docs/ressources/philosophers-carte.md, concept 5 (regle anti-corrige en 5).
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35, valgrind 3.18.1) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Aucune verif ne depend d'une duree ni de l'ordre des threads :
// - bloque.c : le second lock ne rend jamais la main ; croise rdv : une barriere est franchie quand chaque thread tient deja son premier mutex,
//   le cycle se forme a coup sur, sans sleep (carte 13 utilisait usleep) ; `timeout 2` borne, 124 exige, l'ordre des deux lignes est libre ;
// - croise libre : bloque ou non selon l'ordonnancement, la regex accepte 0 et 124 ; croise suite : threads l'un apres l'autre, aucun blocage,
//   helgrind rapporte l'ordre (adresses et lignes libres) ; glouton : nombre de reprises quelconque (0 possible), plafond 1000000.
// Aucune strategie d'evitement (ordre, pair/impair, arbitre, delai...) ; pas de lien vers Helgrind 7.3 (regle d'ordre, philosophes), EWD310, Wikipedia, codequoi.
// Citations : pthread_mutex_lock(3posix) (POSIX 2017), pthread_mutex_lock(3) (glibc-doc), timeout(1) (coreutils 8.32), sujet v13.0.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' '

const BLOQUE_C = `cat > bloque.c <<'EOF'
#include <pthread.h>
#include <unistd.h>

static void	*prendre(void *arg)
{
	pthread_mutex_lock(arg);
	return (NULL);
}

/* ./bloque deux | ./bloque jamais */
int	main(int argc, char **argv)
{
	pthread_mutex_t	m;
	pthread_t		t;

	if (argc != 2)
		return (1);
	pthread_mutex_init(&m, NULL);
	if (argv[1][0] == 'd')
	{
		pthread_mutex_lock(&m);
		write(1, "premier lock : obtenu\\n", 22);
	}
	else
	{
		pthread_create(&t, NULL, prendre, &m);
		pthread_join(t, NULL);
		write(1, "thread joint, main demande le mutex\\n", 36);
	}
	pthread_mutex_lock(&m);
	write(1, "main : obtenu\\n", 14);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -pthread bloque.c -o bloque`

const RELOCK = `cd "$(mktemp -d)" && ${BLOQUE_C}
timeout 2 ./bloque deux; echo "code : $?"`

const JAMAIS = `cd "$(mktemp -d)" && ${BLOQUE_C}
timeout 2 ./bloque jamais; echo "code : $?"`

const CROISE_C = `cat > croise.c <<'EOF'
#include <pthread.h>
#include <unistd.h>

typedef struct s_deux
{
	pthread_mutex_t		a;
	pthread_mutex_t		b;
	pthread_barrier_t	rdv;
	char				mode;
}	t_deux;

static void	*a_puis_b(void *arg)
{
	t_deux	*d;

	d = arg;
	pthread_mutex_lock(&d->a);
	if (d->mode == 'r')
		pthread_barrier_wait(&d->rdv);
	write(1, "t1 tient a, demande b\\n", 22);
	pthread_mutex_lock(&d->b);
	write(1, "t1 a obtenu b\\n", 14);
	pthread_mutex_unlock(&d->b);
	pthread_mutex_unlock(&d->a);
	return (NULL);
}

static void	*b_puis_a(void *arg)
{
	t_deux	*d;

	d = arg;
	pthread_mutex_lock(&d->b);
	if (d->mode == 'r')
		pthread_barrier_wait(&d->rdv);
	write(1, "t2 tient b, demande a\\n", 22);
	pthread_mutex_lock(&d->a);
	write(1, "t2 a obtenu a\\n", 14);
	pthread_mutex_unlock(&d->a);
	pthread_mutex_unlock(&d->b);
	return (NULL);
}

/* ./croise rdv | ./croise libre | ./croise suite */
int	main(int argc, char **argv)
{
	t_deux		d;
	pthread_t	t1;
	pthread_t	t2;

	if (argc != 2)
		return (1);
	d.mode = argv[1][0];
	pthread_mutex_init(&d.a, NULL);
	pthread_mutex_init(&d.b, NULL);
	pthread_barrier_init(&d.rdv, NULL, 2);
	pthread_create(&t1, NULL, a_puis_b, &d);
	if (d.mode == 's')
		pthread_join(t1, NULL);
	pthread_create(&t2, NULL, b_puis_a, &d);
	if (d.mode != 's')
		pthread_join(t1, NULL);
	pthread_join(t2, NULL);
	pthread_barrier_destroy(&d.rdv);
	pthread_mutex_destroy(&d.a);
	pthread_mutex_destroy(&d.b);
	write(1, "fini\\n", 5);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -pthread -g croise.c -o croise`

const RDV = `cd "$(mktemp -d)" && ${CROISE_C}
timeout 2 ./croise rdv; echo "code : $?"`

const LIBRE = `cd "$(mktemp -d)" && ${CROISE_C}
for i in 1 2 3 4 5; do timeout 1 ./croise libre > /dev/null; echo "code : $?"; done`

const HELGRIND_SUITE = `cd "$(mktemp -d)" && ${CROISE_C}
./croise suite
echo "-- helgrind"
valgrind --tool=helgrind ./croise suite 2>&1 >/dev/null | grep -E "lock order|order is|order was|later acquisition|by 0x[0-9A-F]+: (a_puis_b|b_puis_a)|ERROR SUMMARY" | sed 's/^==[0-9]*== *//; s/^by 0x[0-9A-F]*: //; s/ (suppressed.*//'`

const GLOUTON = `cd "$(mktemp -d)" && cat > glouton.c <<'EOF'
#include <pthread.h>
#include <stdio.h>

typedef struct s_file
{
	pthread_mutex_t		m;
	pthread_barrier_t	rdv;
	int					passe;
}	t_file;

static void	*patient(void *arg)
{
	t_file	*f;

	f = arg;
	pthread_barrier_wait(&f->rdv);
	pthread_mutex_lock(&f->m);
	f->passe = 1;
	pthread_mutex_unlock(&f->m);
	return (NULL);
}

int	main(void)
{
	t_file		f;
	pthread_t	t;
	long		reprises;

	f.passe = 0;
	pthread_mutex_init(&f.m, NULL);
	pthread_barrier_init(&f.rdv, NULL, 2);
	pthread_mutex_lock(&f.m);
	pthread_create(&t, NULL, patient, &f);
	pthread_barrier_wait(&f.rdv);
	reprises = 0;
	while (!f.passe && reprises < 1000000)
	{
		pthread_mutex_unlock(&f.m);
		pthread_mutex_lock(&f.m);
		if (!f.passe)
			reprises++;
	}
	pthread_mutex_unlock(&f.m);
	pthread_join(t, NULL);
	printf("main a repris le mutex %ld fois avant que l'autre passe\\n", reprises);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -pthread glouton.c -o glouton
for i in 1 2 3 4 5; do ./glouton; done`

export const deadlock: DocsPage = {
  projet: 'philosophers',
  slug: 'deadlock',
  titre: 'Deadlock et famine',
  intro: `Après cette page, tu sauras reconnaître trois façons de bloquer un programme pour toujours avec des mutex, montrer un blocage avec \`timeout\`, lire ce que helgrind appelle un «${N}lock order${N}» violé, et pourquoi un mutex ne promet pas que celui qui attend passera un jour.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'mutex', titre: 'Mutex' },
  mans: ['man 1 timeout'],
  comprendre: [
    { type: 'titre', id: 'attendre', texte: 'Attendre sans limite' },
    {
      type: 'texte',
      texte: `La page [Mutex](/comprendre/philosophers/mutex) l'a cité${N}: «${N}If the mutex is already locked by another thread, the calling thread shall block until the mutex becomes available.${N}» Aucun délai, aucune erreur${N}: si le mutex n'est jamais rendu, \`pthread_mutex_lock\` ne rend jamais la main, et le thread ne fait plus rien d'autre. \`pthread_mutex_trylock\`, qui essaierait sans attendre, n'est pas dans la liste du sujet${N}: dans \`philo\`, demander un mutex, c'est accepter d'attendre aussi longtemps qu'il le faudra. Un **deadlock** (interblocage), c'est un ou plusieurs threads qui attendent chacun quelque chose que personne ne fera jamais. Le programme ne plante pas, n'affiche rien, ne consomme presque rien${N}: il s'arrête d'avancer. Pour le montrer sans attendre pour toujours, on le lance sous \`timeout\`, qui tue la commande au bout du délai. \`timeout(1)\`${N}: «${N}If the command times out, and --preserve-status is not set, then exit with status 124.${N}» Le code 124 dit seulement que la commande n'a pas fini à temps${N}: pour un programme qui ne doit pas s'arrêter seul, c'est la réponse normale.`,
    },

    { type: 'titre', id: 'relock', texte: 'Le même mutex, deux fois' },
    {
      type: 'texte',
      texte: `\`bloque.c\` connaît deux façons de bloquer. Avec \`deux\`, \`main\` prend le mutex, l'annonce, puis le demande une seconde fois sans l'avoir rendu. Les messages passent par \`write\`, sans tampon${N}: un \`printf\` en attente dans le tampon de \`stdout\` serait perdu quand \`timeout\` tue le programme.`,
    },
    {
      type: 'prediction',
      id: 'deux-fois',
      terminal: 'bash',
      commande: RELOCK,
      placeholder: 'Les lignes affichées, puis le code',
      sortie: 'premier lock : obtenu\ncode : 124',
      surligner: ['code : 124'],
      explication: `Le second \`lock\` attend que le mutex soit rendu, par le seul thread qui le tient${N}: lui-même, qui attend. \`main : obtenu\` ne sort jamais, \`timeout\` tue le programme au bout de deux secondes, 124. Le tableau de \`pthread_mutex_lock(3posix)\` range ce cas dans sa colonne «${N}Relock${N}»${N}: «${N}deadlock${N}» pour le type \`NORMAL\`, «${N}undefined${N}» pour le type par défaut, celui que donne \`init\` avec \`NULL\`. La glibc du banc le fait bloquer, comme le type «${N}fast${N}» de sa page glibc-doc${N}: «${N}the calling thread is suspended until the mutex is unlocked, thus effectively causing the calling thread to deadlock.${N}» Dans un vrai programme, le second \`lock\` est rarement deux lignes plus bas${N}: c'est une fonction qui prend un mutex et en appelle une autre qui prend le même.`,
      verif: { commande: RELOCK, attendu: '(?<![\\s\\S])premier lock : obtenu\\ncode : 124\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'jamais-rendu', texte: 'Un mutex jamais rendu' },
    {
      type: 'texte',
      texte: `Avec \`jamais\`, un thread prend le mutex et se termine sans le rendre. \`main\` le joint, puis demande le mutex.`,
    },
    {
      type: 'prediction',
      id: 'mutex-garde',
      terminal: 'bash',
      commande: JAMAIS,
      placeholder: 'Les lignes affichées, puis le code',
      sortie: 'thread joint, main demande le mutex\ncode : 124',
      surligner: ['code : 124'],
      explication: `Le thread est fini, joint, ses ressources rendues, mais pas le mutex${N}: un thread qui se termine ne rend rien de ce qu'il tient, et \`pthread_join\` non plus. Personne ne peut plus le rendre${N}: pour le type par défaut, un \`unlock\` par un thread qui ne tient pas le mutex est un comportement indéfini (page Mutex). \`main\` attend pour toujours. Le même effet vient d'un \`return\` au milieu d'une section critique, ou d'une erreur qui la quitte avant l'\`unlock\`.`,
      verif: { commande: JAMAIS, attendu: '(?<![\\s\\S])thread joint, main demande le mutex\\ncode : 124\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'croise', texte: 'Deux mutex, deux ordres' },
    {
      type: 'texte',
      texte: `Les deux premiers blocages tiennent à un seul thread. Le troisième en demande deux. Dans \`croise.c\`, \`t1\` prend \`a\` puis \`b\`${N}; \`t2\` prend \`b\` puis \`a\`. Chacun rend ses deux mutex avant de finir. Avec \`rdv\`, chaque thread s'arrête après son premier \`lock\` à une **barrière**${N}: \`pthread_barrier_wait\` ne laisse repartir personne tant que les deux threads n'y sont pas arrivés. Elle ne crée rien${N}: elle force, à chaque lancement, un entrelacement que l'ordonnanceur peut produire seul.`,
    },
    {
      type: 'prediction',
      id: 'croise-rdv',
      terminal: 'bash',
      commande: RDV,
      placeholder: 'Les lignes affichées, puis le code',
      sortie: 't2 tient b, demande a\nt1 tient a, demande b\ncode : 124',
      surligner: ['code : 124'],
      explication: `\`t1\` tient \`a\` et attend \`b\`${N}; \`t2\` tient \`b\` et attend \`a\`. Chacun attend un mutex que seul l'autre peut rendre, et l'autre ne le rendra qu'après avoir obtenu le sien${N}: un cycle. Aucun \`obtenu\` ne sort, 124 à chaque lancement. Les deux premières lignes peuvent sortir dans l'autre ordre. Aucune des deux fonctions, lue seule, n'a de défaut${N}: le blocage vient de leur rencontre.`,
      verif: { commande: RDV, attendu: '(?<![\\s\\S])(?:t1 tient a, demande b\\nt2 tient b, demande a\\n|t2 tient b, demande a\\nt1 tient a, demande b\\n)code : 124\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `\`pthread_barrier_init\`, \`pthread_barrier_wait\` et \`pthread_barrier_destroy\` ne sont pas autorisées dans \`philo\`${N}; elles ne servent ici qu'à rendre l'expérience sûre.`,
    },
    {
      type: 'texte',
      texte: `Le sujet demande qu'un philosophe tienne deux fourchettes pour manger, et le correcteur vérifie «${N}a mutex per fork${N}». Avec tes fourchettes, quel entrelacement mène à ce cycle${N}? Que peux-tu changer pour qu'il ne puisse plus se former${N}? Cette page ne répond pas${N}: c'est le cœur du projet, et ton correcteur te demandera de l'expliquer.`,
    },

    { type: 'titre', id: 'helgrind-ordre', texte: 'helgrind voit le cycle sans le vivre' },
    {
      type: 'texte',
      texte: `Avec \`suite\`, \`main\` crée \`t1\`, attend qu'il ait fini, puis crée \`t2\`${N}: les deux threads ne tournent jamais en même temps, aucun blocage n'est possible. On lance le programme seul, puis sous helgrind, dont on garde les lignes sur l'ordre des mutex.`,
    },
    {
      type: 'prediction',
      id: 'helgrind-suite',
      terminal: 'bash',
      commande: HELGRIND_SUITE,
      placeholder: 'Le programme bloque-t-il, et helgrind dit-il quelque chose',
      sortie: 't1 tient a, demande b\nt1 a obtenu b\nt2 tient b, demande a\nt2 a obtenu a\nfini\n-- helgrind\nThread #3: lock order "0x1FFF000AD0 before 0x1FFF000AF8" violated\nObserved (incorrect) order is: acquisition of lock at 0x1FFF000AF8\nb_puis_a (croise.c:33)\nfollowed by a later acquisition of lock at 0x1FFF000AD0\nb_puis_a (croise.c:37)\nRequired order was established by acquisition of lock at 0x1FFF000AD0\na_puis_b (croise.c:17)\nfollowed by a later acquisition of lock at 0x1FFF000AF8\na_puis_b (croise.c:21)\nERROR SUMMARY: 1 errors from 1 contexts',
      surligner: ['lock order', 'ERROR SUMMARY: 1 errors'],
      explication: `Le programme finit, et helgrind signale pourtant une erreur. Il note, à chaque \`lock\`, les mutex que le thread tient déjà, et en tire une flèche${N}: \`a\` vers \`b\` quand \`t1\` demande \`b\` en tenant \`a\` (lignes 17 et 21), \`b\` vers \`a\` quand \`t2\` demande \`a\` en tenant \`b\` (lignes 33 et 37). Ces deux flèches forment un cycle, le même que celui de \`rdv\`${N}: il ne s'est pas produit ici parce que les threads ne se sont jamais croisés. «${N}Required${N}» désigne l'ordre que helgrind a vu en premier. Les adresses changent d'une machine à l'autre${N}; les noms de fonctions et les lignes suffisent. drd, l'autre outil de la feuille de correction, ne signale pas ces ordres de prise (page [Les outils](/comprendre/philosophers/outils-data-races)).`,
      verif: { commande: HELGRIND_SUITE, attendu: '(?<![\\s\\S])t1 tient a, demande b\\nt1 a obtenu b\\nt2 tient b, demande a\\nt2 a obtenu a\\nfini\\n-- helgrind\\nThread #\\d+: lock order "0x[0-9A-F]+ before 0x[0-9A-F]+" violated\\nObserved \\(incorrect\\) order is: acquisition of lock at 0x[0-9A-F]+\\n(?:a_puis_b|b_puis_a) \\(croise\\.c:\\d+\\)\\nfollowed by a later acquisition of lock at 0x[0-9A-F]+\\n(?:a_puis_b|b_puis_a) \\(croise\\.c:\\d+\\)\\nRequired order was established by acquisition of lock at 0x[0-9A-F]+\\n(?:a_puis_b|b_puis_a) \\(croise\\.c:\\d+\\)\\nfollowed by a later acquisition of lock at 0x[0-9A-F]+\\n(?:a_puis_b|b_puis_a) \\(croise\\.c:\\d+\\)\\nERROR SUMMARY: 1 errors from 1 contexts\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'famine', texte: `La famine${N}: attendre trop longtemps` },
    {
      type: 'texte',
      texte: `Dans un deadlock, plus personne n'avance. Dans une **famine** (starvation), le programme tourne, les mutex sont pris et rendus, mais un thread n'obtient jamais, ou trop tard, ce qu'il attend. Le sujet${N}: «${N}Every philosopher needs to eat and should never starve.${N}» Or un mutex ne promet aucun ordre de passage. \`pthread_mutex_lock(3posix)\`, à propos de \`unlock\`${N}: «${N}If there are threads blocked on the mutex object referenced by mutex when pthread_mutex_unlock() is called, resulting in the mutex becoming available, the scheduling policy shall determine which thread shall acquire the mutex.${N}» Rien ne dit que celui qui attend depuis le plus longtemps passe le premier. \`glouton.c\` le montre en comptant, sans chronomètre. \`main\` tient le mutex, crée un thread qui le demandera, et le retrouve à une barrière. Puis \`main\` rend le mutex et le reprend aussitôt, en boucle, jusqu'à ce que l'autre thread soit passé${N}; il compte les fois où il l'a repris lui-même.`,
    },
    {
      type: 'prediction',
      id: 'glouton',
      terminal: 'bash',
      commande: GLOUTON,
      placeholder: 'Combien de reprises avant que l\'autre passe',
      sortie: 'main a repris le mutex 1101 fois avant que l\'autre passe\nmain a repris le mutex 552 fois avant que l\'autre passe\nmain a repris le mutex 1764 fois avant que l\'autre passe\nmain a repris le mutex 30951 fois avant que l\'autre passe\nmain a repris le mutex 631 fois avant que l\'autre passe',
      surligner: ['552 fois', '30951 fois'],
      explication: `Tes nombres seront autres${N}: au banc, de quelques centaines à plus de cent mille, et 0 est possible. Ce compte ne prouve pas que l'autre thread attendait dès la première reprise${N}: une partie a pu se jouer avant qu'il arrive dans \`lock\`. Il montre qu'\`unlock\` ne passe pas la main${N}: le mutex libéré revient à qui le demande au bon moment, et rien ne désigne celui qui attend. La garantie, ou plutôt son absence, vient de POSIX, pas de ces nombres. \`timeout\` ne voit rien${N}: le programme finit.`,
      verif: { commande: GLOUTON, attendu: '(?<![\\s\\S])(?:main a repris le mutex \\d+ fois avant que l\'autre passe\\n){5}\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Un thread peut-il attendre un mutex pendant que d'autres le prennent et le rendent sans arrêt, assez longtemps pour que ce soit un problème dans ton programme${N}? Qu'est-ce qui, dans ton code, le garantit ou non${N}? Là encore, la page s'arrête à la question.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** \`man 1 timeout\`, section EXIT STATUS. En ligne${N}: [timeout(1)](https://manpages.ubuntu.com/manpages/jammy/man1/timeout.1.html), [pthread_mutex_lock(3posix)](https://manpages.ubuntu.com/manpages/jammy/man3/pthread_mutex_lock.3posix.html) (le tableau, colonne «${N}Relock${N}», et le paragraphe sur \`pthread_mutex_unlock()\`), et [glibc-doc](https://manpages.ubuntu.com/manpages/jammy/man3/pthread_mutex_lock.3.html), avec la réserve de la page Mutex sur les noms de types. Le tutoriel [POSIX Threads Programming du LLNL](https://hpc-tutorials.llnl.gov/posix/) (en anglais, archivé) présente aussi les condition variables, non autorisées dans \`philo\`.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'libre', texte: 'Sans la barrière' },
    {
      type: 'texte',
      texte: `Avec \`libre\`, \`croise.c\` lance les deux threads en même temps, sans barrière. Cinq lancements, chacun borné à une seconde${N}; on ne garde que le code. Prédis combien bloqueront.`,
    },
    {
      type: 'prediction',
      id: 'croise-libre',
      terminal: 'bash',
      commande: LIBRE,
      placeholder: 'Combien de 124 sur 5',
      sortie: 'code : 0\ncode : 0\ncode : 0\ncode : 124\ncode : 0',
      surligner: ['code : 0', 'code : 124'],
      explication: `Au banc, en préparant cette page, entre un lancement sur cinq et un sur deux bloquait selon les séries (12 sur 40 dans la plus longue), sans règle visible. Tout dépend de l'endroit où l'ordonnanceur interrompt chaque thread${N}: si chaque thread a pris son premier mutex avant que l'autre obtienne son second, c'est le cycle${N}; sinon, l'un obtient ses deux mutex et l'autre attend qu'il les rende. Sur une autre machine, ce peut être un sur mille, ou jamais pendant tes tests. La vérification de cette page accepte 0 comme 124 à chaque ligne${N}: seul \`rdv\` bloque à coup sûr, et seul helgrind dit, à chaque fois, que le risque existe.`,
      verif: { commande: LIBRE, attendu: '(?<![\\s\\S])(?:code : (?:0|124)\\n){5}\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Sur papier, écris les quatre \`lock\` de \`croise libre\` (deux par thread) et cherche tous les ordres dans lesquels l'ordonnanceur peut les enchaîner. Lesquels mènent au cycle${N}? Lesquels finissent${N}?`,
    },

    { type: 'titre', id: 'ton-code', texte: 'Sur ton propre code' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Ce que tu tiens', texte: `Pour chaque \`pthread_mutex_lock\` de ton code, note les mutex que le thread tient déjà à ce moment. Dessine une flèche de chacun d'eux vers celui qu'il demande. Y a-t-il un cycle dans ce dessin, en comptant tous les threads${N}?` },
        { titre: 'Chaque sortie', texte: `Chaque chemin qui quitte une section critique, \`return\` et erreurs compris, rend-il le mutex${N}? Un thread qui se termine en tenant un mutex le garde pour toujours.` },
        { titre: 'helgrind', texte: `Lance ton programme sous \`valgrind --tool=helgrind\` sur un cas court qui s'arrête seul. Cherche «${N}lock order${N}» dans le rapport${N}: chaque occurrence donne les lignes des prises qui forment le cycle.` },
        { titre: 'timeout', texte: `Lance un cas qui doit s'arrêter seul sous \`timeout\`, plusieurs fois, et regarde le code. Un 124 sur un cas qui devait finir est un programme bloqué${N}; un 0 répété ne prouve pas que le blocage est impossible.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Un thread verrouille deux fois de suite le même mutex, du type par défaut, sans le rendre. Que se passe-t-il${N}?`,
      options: [
        `Le second \`lock\` rend une erreur`,
        `Pour POSIX, comportement indéfini${N}; avec la glibc du banc, le thread bloque pour toujours`,
        `Le second \`lock\` réussit, le mutex compte deux prises`,
      ],
      bonne: 1,
      explication: `Colonne «${N}Relock${N}» de \`pthread_mutex_lock(3posix)\`${N}: «${N}undefined${N}» pour le type par défaut. Au banc, \`bloque deux\` est tué par \`timeout\`, code 124.`,
      revoir: 'relock',
    },
    {
      question: `Un thread se termine en tenant un mutex. \`main\` le joint, puis demande ce mutex. Que se passe-t-il${N}?`,
      options: [
        `\`main\` attend pour toujours`,
        `\`pthread_join\` a rendu le mutex, \`main\` l'obtient`,
        `\`lock\` rend \`EBUSY\``,
      ],
      bonne: 0,
      explication: `Ni la fin du thread ni \`pthread_join\` ne rendent ses mutex, et personne d'autre n'a le droit de les rendre. \`bloque jamais\`${N}: code 124.`,
      revoir: 'jamais-rendu',
    },
    {
      question: `Que rend \`timeout 2 ./programme\` si le programme est encore bloqué au bout de deux secondes${N}?`,
      options: [`0`, `124`, `Le code du programme`],
      bonne: 1,
      explication: `\`timeout(1)\`${N}: «${N}exit with status 124${N}» quand la commande a dépassé le délai (sans \`--preserve-status\`).`,
      revoir: 'attendre',
    },
    {
      question: `helgrind signale «${N}lock order violated${N}», mais ton programme n'a jamais bloqué en test. Faut-il s'en soucier${N}?`,
      options: [
        `Non${N}: sans blocage réel, c'est un faux positif`,
        `Oui${N}: helgrind a vu de quoi former un cycle d'attente, il suffit d'un entrelacement pour qu'il se produise`,
        `Seulement si drd le signale aussi`,
      ],
      bonne: 1,
      explication: `\`croise suite\` ne peut pas bloquer, et helgrind le signale${N}; \`croise rdv\` montre ce qui arrive quand les threads se croisent. drd, lui, ne signale pas les ordres de prise.`,
      revoir: 'helgrind-ordre',
    },
    {
      question: `Le programme tourne, personne n'est bloqué, mais un thread n'obtient presque jamais le mutex. Est-ce un deadlock${N}?`,
      options: [
        `Oui, puisqu'un thread attend`,
        `Non${N}: c'est une famine, et \`timeout\` ne la détecte pas`,
        `Non${N}: c'est impossible, le mutex passe à celui qui attend depuis le plus longtemps`,
      ],
      bonne: 1,
      explication: `Dans un deadlock, plus personne n'avance${N}; ici, les autres avancent. Et POSIX laisse «${N}the scheduling policy${N}» choisir qui obtient le mutex${N}: aucun ordre d'arrivée n'est promis.`,
      revoir: 'famine',
    },
  ],
  defi: `Ton correcteur te demande d'ajouter un compteur partagé du nombre total de repas, protégé par son propre mutex, que chaque thread met à jour pendant qu'il mange. Dis-lui quels mutex le thread tient au moment où il prend ce nouveau mutex, s'il existe un endroit de ton code où un thread tient ce nouveau mutex et en demande un autre, et si un cycle peut se former. Puis montre que helgrind ne signale aucun «${N}lock order${N}» sur un cas court. Fais-le sans IA, en quelques minutes.`,
  precedent: { slug: 'mutex', titre: 'Mutex' },
  suivant: { slug: 'temps-et-usleep', titre: 'Mesurer le temps et dormir' },
}
