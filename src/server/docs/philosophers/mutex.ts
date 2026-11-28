// Page « Mutex » : matiere dans docs/ressources/philosophers-carte.md, concept 4 (regle anti-corrige en 5).
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35, valgrind 3.18.1) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Aucune verif ne depend d'une duree ni de l'ordre des threads. Compteur protege : valeur exacte garantie par le mutex, regex sur 2000000 ;
// - helgrind (drapeau, compteur) ne depend pas d'une course reelle ; l'ordre lecture/ecriture qu'il rapporte peut s'inverser, la regex accepte les deux ;
// - detruire.c n'a qu'un thread : sortie fixe pour une glibc donnee (EBUSY = 16 en 2.35 ; POSIX dit comportement indefini).
// Jouets seulement ; combien de mutex demande le projet, et lesquels, reste la question de l'etudiant. Citations : pthread_mutex_lock(3posix), pthread_mutex_destroy(3posix) (POSIX 2017, manpages-posix-dev), pthread_mutex_lock(3) (glibc-doc), sujet v13.0.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' '

const COMPTEUR_C = `cat > compteur.c <<'EOF'
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>

typedef struct s_partage
{
	long			compteur;
	long			n;
	pthread_mutex_t	verrou;
}	t_partage;

static void	*ajouter(void *arg)
{
	t_partage	*p;
	long		i;

	p = arg;
	i = 0;
	while (i < p->n)
	{
		pthread_mutex_lock(&p->verrou);
		p->compteur++;
		pthread_mutex_unlock(&p->verrou);
		i++;
	}
	return (NULL);
}

int	main(int argc, char **argv)
{
	t_partage	p;
	pthread_t	a;
	pthread_t	b;

	if (argc != 2)
		return (1);
	p.compteur = 0;
	p.n = atol(argv[1]);
	pthread_mutex_init(&p.verrou, NULL);
	pthread_create(&a, NULL, ajouter, &p);
	pthread_create(&b, NULL, ajouter, &p);
	pthread_join(a, NULL);
	pthread_join(b, NULL);
	pthread_mutex_destroy(&p.verrou);
	printf("attendu %ld, obtenu %ld\\n", 2 * p.n, p.compteur);
	return (0);
}
EOF`

const JUSTE = `cd "$(mktemp -d)" && ${COMPTEUR_C}
cc -Wall -Wextra -Werror -pthread compteur.c -o compteur
for i in 1 2 3 4 5; do ./compteur 1000000; done`

const HELGRIND_JUSTE = `cd "$(mktemp -d)" && ${COMPTEUR_C}
cc -Wall -Wextra -Werror -pthread -O2 -g compteur.c -o compteur
valgrind --tool=helgrind ./compteur 1000 > sortie.txt 2> rapport.txt
cat sortie.txt
grep -E "Possible data race|ERROR SUMMARY" rapport.txt | sed 's/^==[0-9]*== *//; s/ (suppressed.*//'`

const DRAPEAU_C = `cat > drapeau.c <<'EOF'
#include <pthread.h>

typedef struct s_drapeau
{
	int				leve;
	char			mode;
	pthread_mutex_t	a;
	pthread_mutex_t	b;
}	t_drapeau;

static void	*lever(void *arg)
{
	t_drapeau	*d;

	d = arg;
	pthread_mutex_lock(&d->a);
	d->leve = 1;
	pthread_mutex_unlock(&d->a);
	return (NULL);
}

static void	*regarder(void *arg)
{
	t_drapeau		*d;
	pthread_mutex_t	*m;
	int				vu;

	d = arg;
	m = &d->a;
	if (d->mode == 'd')
		m = &d->b;
	if (d->mode != 's')
		pthread_mutex_lock(m);
	vu = d->leve;
	if (d->mode != 's')
		pthread_mutex_unlock(m);
	return ((void *)(long)vu);
}

/* ./drapeau meme | ./drapeau deux | ./drapeau sans */
int	main(int argc, char **argv)
{
	t_drapeau	d;
	pthread_t	t1;
	pthread_t	t2;

	if (argc != 2)
		return (1);
	d.leve = 0;
	d.mode = argv[1][0];
	pthread_mutex_init(&d.a, NULL);
	pthread_mutex_init(&d.b, NULL);
	pthread_create(&t1, NULL, lever, &d);
	pthread_create(&t2, NULL, regarder, &d);
	pthread_join(t1, NULL);
	pthread_join(t2, NULL);
	pthread_mutex_destroy(&d.a);
	pthread_mutex_destroy(&d.b);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -pthread -g drapeau.c -o drapeau`

const HELGRIND_FILTRE = `grep -E "Possible data race|ERROR SUMMARY" | sed 's/^==[0-9]*== *//; s/ at 0x[0-9A-F]*//; s/ (suppressed.*//'`

const DEUX_MUTEX = `cd "$(mktemp -d)" && ${DRAPEAU_C}
for m in deux meme; do echo "-- $m"; valgrind --tool=helgrind ./drapeau $m 2>&1 | ${HELGRIND_FILTRE}; done`

const SANS = `cd "$(mktemp -d)" && ${DRAPEAU_C}
valgrind --tool=helgrind ./drapeau sans 2>&1 | ${HELGRIND_FILTRE}`

const DETRUIRE_C = `cat > detruire.c <<'EOF'
#include <pthread.h>
#include <stdio.h>
#include <string.h>

static void	montrer(const char *etape, int r)
{
	printf("%-22s -> %d (%s)\\n", etape, r, strerror(r));
}

int	main(void)
{
	pthread_mutex_t	m;

	montrer("init", pthread_mutex_init(&m, NULL));
	montrer("lock", pthread_mutex_lock(&m));
	montrer("destroy, verrouille", pthread_mutex_destroy(&m));
	montrer("unlock", pthread_mutex_unlock(&m));
	montrer("destroy, deverrouille", pthread_mutex_destroy(&m));
	return (0);
}
EOF
cc -Wall -Wextra -Werror -pthread -g detruire.c -o detruire`

const DETRUIRE = `cd "$(mktemp -d)" && ${DETRUIRE_C}
./detruire`

const HELGRIND_DETRUIRE = `cd "$(mktemp -d)" && ${DETRUIRE_C}
valgrind --tool=helgrind ./detruire 2>&1 >/dev/null | grep -E "^==[0-9]+== +(Thread #|with error|ERROR SUMMARY)" | sed 's/^==[0-9]*== *//; s/ at 0x[0-9A-F]*$//; s/ (suppressed.*//' | grep -v "root thread"`

export const mutex: DocsPage = {
  projet: 'philosophers',
  slug: 'mutex',
  titre: 'Mutex',
  intro: `Après cette page, tu sauras créer, prendre, rendre et détruire un **mutex**, pourquoi il rend le compteur juste à coup sûr, pourquoi deux mutex différents autour de la même donnée ne protègent rien, et ce que rend \`pthread_mutex_destroy\` sur un mutex encore pris.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'data-races', titre: 'Mémoire partagée et data race' },
  mans: [],
  comprendre: [
    { type: 'titre', id: 'verrou', texte: 'Un seul thread à la fois' },
    {
      type: 'texte',
      texte: `Un mutex (pour «${N}mutual exclusion${N}») est un verrou que deux threads ne peuvent pas tenir en même temps. \`pthread_mutex_lock(&m)\` le prend${N}; \`pthread_mutex_unlock(&m)\` le rend. POSIX${N}: «${N}If the mutex is already locked by another thread, the calling thread shall block until the mutex becomes available.${N}» Le thread qui demande un mutex déjà pris attend dans \`lock\`, sans rien faire d'autre, jusqu'à ce que celui qui le tient le rende. C'est la «${N}porte fermée${N}» de la page [Threads](/comprendre/philosophers/threads)${N}: tant que \`main\` tenait le mutex, le thread ne pouvait pas avancer.`,
    },
    {
      type: 'texte',
      texte: `Ce qui se passe entre \`lock\` et \`unlock\` s'appelle une **section critique**. Si tous les threads qui touchent une donnée le font dans une section critique du **même** mutex, leurs accès ne se chevauchent jamais${N}: chaque \`unlock\` «${N}happens before${N}» le \`lock\` suivant, au sens de la norme C vue sur la page [Mémoire partagée et data race](/comprendre/philosophers/data-races). Plus de data race. Le sujet l'annonce dès son introduction${N}: «${N}You will learn how to create threads and explore the use of mutexes.${N}»`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'pthread_mutex_init(&m, NULL)', texte: `Prépare le mutex, une fois, avant que le moindre thread ne s'en serve. Le second argument est un jeu d'attributs${N}; \`NULL\` donne le type par défaut. Les fonctions \`pthread_mutexattr_*\` qui en choisiraient un autre ne sont pas autorisées dans \`philo\`.` },
        { titre: 'pthread_mutex_lock(&m)', texte: `Prend le mutex, ou attend qu'il soit libre. Aucun délai${N}: si personne ne le rend jamais, l'attente ne finit pas (page [Deadlock et famine](/comprendre/philosophers/deadlock)).` },
        { titre: 'pthread_mutex_unlock(&m)', texte: `Rend le mutex. Seul le thread qui l'a pris doit le rendre${N}: pour le type par défaut, le tableau de \`pthread_mutex_lock(3posix)\` classe «${N}Unlock When Not Owner${N}» en «${N}undefined behavior${N}».` },
        { titre: 'pthread_mutex_destroy(&m)', texte: `Libère le mutex quand plus aucun thread ne s'en sert. «${N}It shall be safe to destroy an initialized mutex that is unlocked.${N}» Un mutex détruit ne se reprend pas sans un nouveau \`init\`.` },
      ],
    },
    {
      type: 'texte',
      texte: `Les quatre suivent la convention de \`pthread_create\`${N}: \`0\` si tout va bien, sinon un **numéro d'erreur** rendu directement, jamais \`-1\` ni \`errno\`. «${N}If successful, the pthread_mutex_destroy() and pthread_mutex_init() functions shall return zero${N}», et de même pour \`lock\` et \`unlock\`.`,
    },

    { type: 'titre', id: 'compteur', texte: 'Le compteur, juste cette fois' },
    {
      type: 'texte',
      texte: `Reprends \`compteur.c\` de la page précédente${N}: deux threads, \`n\` ajouts chacun sur le même \`p->compteur\`. Seul changement${N}: la structure partagée porte un \`pthread_mutex_t verrou\`, \`main\` l'initialise avant de créer les threads et le détruit après les avoir joints, et chaque \`p->compteur++\` est entouré de \`lock\` et \`unlock\` sur ce verrou. Cinq lancements avec \`n\`${N}= 1${N}000${N}000.`,
    },
    {
      type: 'prediction',
      id: 'compteur-juste',
      terminal: 'bash',
      commande: JUSTE,
      placeholder: 'Les 5 valeurs obtenues',
      sortie: 'attendu 2000000, obtenu 2000000\nattendu 2000000, obtenu 2000000\nattendu 2000000, obtenu 2000000\nattendu 2000000, obtenu 2000000\nattendu 2000000, obtenu 2000000',
      surligner: ['obtenu 2000000'],
      explication: `2${N}000${N}000 à chaque fois, et cette fois ce n'est pas de la chance${N}: la vérification de cette page exige la valeur exacte. Lire, ajouter, écrire se font maintenant d'un bloc${N}: un thread qui veut lire le compteur attend que l'autre ait écrit et rendu le verrou. Aucun ajout ne peut se perdre, sur n'importe quelle machine, avec n'importe quel nombre de cœurs. Le prix, c'est l'attente${N}: deux millions de \`lock\` et d'\`unlock\`, et à chaque fois qu'un thread tient le verrou, l'autre est arrêté.`,
      verif: { commande: JUSTE, attendu: '(?<![\\s\\S])(?:attendu 2000000, obtenu 2000000\\n){5}\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `\`atol\` (ici) et \`strerror\` (plus bas) ne sont pas autorisées dans \`philo\`${N}; elles ne servent qu'à garder les programmes jouets courts.`,
    },

    { type: 'titre', id: 'meme-mutex', texte: 'Le même mutex des deux côtés' },
    {
      type: 'texte',
      texte: `Un mutex ne protège pas une donnée par sa seule existence${N}: il ne fait qu'empêcher deux threads de tenir **ce mutex-là** en même temps. \`drapeau.c\` reprend le drapeau de la page précédente. \`lever\` l'écrit sous le mutex \`a\`. \`regarder\` le lit sous un mutex qui dépend de l'argument${N}: \`a\` avec \`meme\`, \`b\` avec \`deux\`. helgrind juge les deux versions${N}; on garde le résumé.`,
    },
    {
      type: 'prediction',
      id: 'deux-mutex',
      terminal: 'bash',
      commande: DEUX_MUTEX,
      placeholder: 'Ce que dit helgrind avec deux mutex, puis avec le même',
      sortie: '-- deux\nPossible data race during read of size 4 by thread #3\nERROR SUMMARY: 1 errors from 1 contexts\n-- meme\nERROR SUMMARY: 0 errors from 0 contexts',
      surligner: ['Possible data race during read of size 4', 'ERROR SUMMARY: 0 errors'],
      explication: `Avec \`deux\`, chaque thread prend un verrou, mais pas le même${N}: \`a\` et \`b\` sont libres en même temps, rien n'ordonne l'écriture et la lecture, et helgrind signale la data race comme s'il n'y avait aucun mutex. Avec \`meme\`, les deux accès passent par \`a\`${N}: zéro erreur. Si \`regarder\` passe en premier, helgrind rapporte la même paire dans l'autre sens («${N}during write${N}»)${N}; le verdict ne change pas. La bonne question n'est donc pas «${N}ai-je mis un mutex${N}? » mais «${N}quel mutex garde cette donnée, et **chaque** accès, lecture comprise, passe-t-il par lui${N}? »`,
      verif: { commande: DEUX_MUTEX, attendu: '(?<![\\s\\S])-- deux\\nPossible data race during (?:read|write) of size 4 by thread #\\d+\\nERROR SUMMARY: 1 errors from 1 contexts\\n-- meme\\nERROR SUMMARY: 0 errors from 0 contexts\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Un mutex garde donc une **donnée** (ou un groupe de données), pas une fonction ni un bout de code. Pour chaque donnée partagée de ta liste (page précédente), il doit y avoir une réponse à «${N}quel mutex${N}? », toujours la même. Combien de mutex faut-il à ton programme, et lequel garde quoi${N}: c'est à toi de le déduire de cette liste.`,
    },

    { type: 'titre', id: 'destroy', texte: 'Détruire un mutex encore pris' },
    {
      type: 'texte',
      texte: `POSIX est net${N}: «${N}Attempting to destroy a locked mutex [...] results in undefined behavior.${N}» Sa partie RATIONALE ajoute qu'une implémentation qui s'en aperçoit devrait plutôt échouer avec \`EBUSY\`, sans l'exiger. La page glibc-doc de \`pthread_mutex_lock(3)\` (LinuxThreads, une ancienne implémentation) dit «${N}The mutex must be unlocked on entrance.${N}» et liste \`EBUSY${N}: the mutex is currently locked\`. \`detruire.c\` affiche ce que rend chaque appel, avec \`strerror\`, sur la glibc 2.35 du banc.`,
    },
    {
      type: 'prediction',
      id: 'destroy-ebusy',
      terminal: 'bash',
      commande: DETRUIRE,
      placeholder: 'La valeur rendue par chacun des cinq appels',
      sortie: 'init                   -> 0 (Success)\nlock                   -> 0 (Success)\ndestroy, verrouille    -> 16 (Device or resource busy)\nunlock                 -> 0 (Success)\ndestroy, deverrouille  -> 0 (Success)',
      surligner: ['-> 16 (Device or resource busy)'],
      explication: `Cette glibc refuse${N}: 16, c'est \`EBUSY\`, et le mutex n'est pas détruit. Une fois rendu, le second \`destroy\` réussit. Un programme qui ne regarde pas ce que rend \`pthread_mutex_destroy\` ne voit rien${N}: pas de message, pas de plantage, le mutex encore pris passe inaperçu. Et ce refus est une politesse de la glibc, pas une promesse${N}: pour POSIX, c'est un comportement indéfini, et la feuille de correction (copie publique de 2023) met tout «${N}undefined behavior${N}» à 0. À la fin de ton programme, sais-tu dire, pour chaque mutex, qu'aucun thread ne le tient et qu'aucun ne va le demander${N}?`,
      verif: { commande: DETRUIRE, attendu: '(?<![\\s\\S])init +-> 0 \\(Success\\)\\nlock +-> 0 \\(Success\\)\\ndestroy, verrouille +-> 16 \\(Device or resource busy\\)\\nunlock +-> 0 \\(Success\\)\\ndestroy, deverrouille +-> 0 \\(Success\\)\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'longtemps', texte: 'Tenir un mutex longtemps' },
    {
      type: 'texte',
      texte: `\`pthread_mutex_lock\` «${N}suspends the calling thread until the mutex is unlocked${N}» (glibc-doc). Tout ce que le thread fait entre \`lock\` et \`unlock\`, les autres threads qui demandent ce mutex l'attendent. Dans \`compteur.c\`, la section critique ne contient qu'un \`++\`. Que se passerait-il pour l'autre thread si elle contenait aussi un \`printf\`, ou un \`usleep\`${N}?`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** Sur Ubuntu, \`man pthread_mutex_lock\` dépend de ce qui est installé${N}: rien avec \`manpages-dev\` seul, la page POSIX avec \`manpages-posix-dev\`, celle de glibc-doc sinon. En ligne${N}: [pthread_mutex_lock(3posix)](https://manpages.ubuntu.com/manpages/jammy/man3/pthread_mutex_lock.3posix.html) (DESCRIPTION et le tableau des types), [pthread_mutex_init(3posix)](https://manpages.ubuntu.com/manpages/jammy/man3/pthread_mutex_init.3posix.html), [pthread_mutex_destroy(3posix)](https://manpages.ubuntu.com/manpages/jammy/man3/pthread_mutex_destroy.3posix.html), et la page plus lisible de [glibc-doc](https://manpages.ubuntu.com/manpages/jammy/man3/pthread_mutex_lock.3.html), avec une réserve${N}: elle décrit LinuxThreads, dont les noms de types («${N}fast${N}», «${N}error checking${N}») ne sont plus ceux de POSIX. Pour aller plus loin${N}: la partie «${N}Mutex Variables${N}» du tutoriel [POSIX Threads Programming du LLNL](https://hpc-tutorials.llnl.gov/posix/) (en anglais, archivé), et [Threads, mutex et programmation concurrente en C](https://www.codequoi.com/threads-mutex-et-programmation-concurrente-en-c/) sur codequoi.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'ecriture-seule', texte: 'Protéger l\'écriture seulement' },
    {
      type: 'texte',
      texte: `Avec \`sans\`, \`lever\` écrit toujours sous \`a\`, mais \`regarder\` lit sans prendre aucun mutex. «${N}Seul l'écrivain a besoin du verrou, la lecture ne change rien${N}»${N}: prédis ce que dit helgrind avant de lancer.`,
    },
    {
      type: 'prediction',
      id: 'lecture-sans-mutex',
      terminal: 'bash',
      commande: SANS,
      placeholder: 'helgrind signale-t-il une erreur',
      sortie: 'Possible data race during read of size 4 by thread #3\nERROR SUMMARY: 1 errors from 1 contexts',
      surligner: ['Possible data race during read of size 4'],
      explication: `Une erreur, comme avec \`deux\`. Le mutex de \`lever\` n'empêche personne de lire${N}: il n'empêche que les autres \`lock\` sur \`a\`, et \`regarder\` n'en fait aucun. Une lecture pendant une écriture est un conflit (page précédente)${N}; les deux accès doivent passer par le même mutex.`,
      verif: { commande: SANS, attendu: '(?<![\\s\\S])Possible data race during (?:read|write) of size 4 by thread #\\d+\\nERROR SUMMARY: 1 errors from 1 contexts\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'helgrind-juste', texte: 'helgrind sur le compteur protégé' },
    {
      type: 'texte',
      texte: `Sur la page précédente, helgrind trouvait des erreurs dans le compteur sans mutex, en \`-O0\` comme en \`-O2\`, alors que la valeur affichée était juste. Même expérience avec le compteur protégé, en \`-O2\`, 1${N}000 ajouts par thread.`,
    },
    {
      type: 'prediction',
      id: 'helgrind-compteur-juste',
      terminal: 'bash',
      commande: HELGRIND_JUSTE,
      placeholder: 'La valeur affichée, puis ce que dit helgrind',
      sortie: 'attendu 2000, obtenu 2000\nERROR SUMMARY: 0 errors from 0 contexts',
      surligner: ['ERROR SUMMARY: 0 errors'],
      explication: `Valeur juste, comme sans mutex, mais cette fois helgrind ne trouve rien${N}: c'est **ça** qui change, pas l'affichage. C'est le résumé que tu dois obtenir sur ton propre programme avant la soutenance${N}: «${N}In case of any data-race, the evaluation stops here.${N}»`,
      verif: { commande: HELGRIND_JUSTE, attendu: '(?<![\\s\\S])attendu 2000, obtenu 2000\\nERROR SUMMARY: 0 errors from 0 contexts\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'helgrind-destroy', texte: 'helgrind sur detruire.c' },
    {
      type: 'texte',
      texte: `\`detruire.c\` n'a qu'un thread. helgrind a-t-il quelque chose à dire${N}? On garde les titres de ses rapports.`,
    },
    {
      type: 'prediction',
      id: 'helgrind-detruire',
      terminal: 'bash',
      commande: HELGRIND_DETRUIRE,
      placeholder: 'Combien d\'erreurs, et lesquelles',
      sortie: 'Thread #1: pthread_mutex_destroy of a locked mutex\nThread #1\'s call to pthread_mutex_destroy failed\nwith error code 16 (EBUSY: Device or resource busy)\nThread #1 unlocked an invalid lock\nERROR SUMMARY: 3 errors from 3 contexts',
      surligner: ['pthread_mutex_destroy of a locked mutex', 'unlocked an invalid lock'],
      explication: `Trois erreurs pour une seule faute. Les deux premières disent la même chose${N}: \`destroy\` sur un mutex pris, qui a rendu \`EBUSY\`. La troisième est une conséquence${N}: helgrind considère le mutex comme détruit dès l'appel à \`destroy\`, même refusé, donc l'\`unlock\` suivant porte pour lui sur un verrou qui n'existe plus. Leçon de lecture${N}: dans un rapport, commence par la première erreur, les suivantes en découlent souvent.`,
      verif: { commande: HELGRIND_DETRUIRE, attendu: '(?<![\\s\\S])Thread #1: pthread_mutex_destroy of a locked mutex\\nThread #1\'s call to pthread_mutex_destroy failed\\nwith error code 16 \\(EBUSY: Device or resource busy\\)\\nThread #1 unlocked an invalid lock\\nERROR SUMMARY: 3 errors from 3 contexts\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ton-code', texte: 'Sur ton propre code' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Une colonne de plus', texte: `Reprends la liste des données partagées de la page précédente et ajoute une colonne${N}: le mutex qui garde chacune. Une case vide, ou deux noms différents pour la même donnée, c'est une data race.` },
        { titre: 'Chaque accès', texte: `Pour chaque donnée, cherche tous ses accès dans ton code, lectures comprises, \`main\` compris. Chacun est-il entre \`lock\` et \`unlock\` du mutex de ta colonne${N}?` },
        { titre: 'Les sections critiques', texte: `Qu'y a-t-il entre chaque \`lock\` et son \`unlock\`${N}? Un \`usleep\`, un \`printf\`, une boucle${N}? Qui attend pendant ce temps${N}? Et chaque chemin qui sort de la section critique (un \`return\` au milieu, une erreur) rend-il le mutex${N}?` },
        { titre: 'La fin', texte: `Chaque mutex initialisé est-il détruit, une fois, après que plus aucun thread ne peut le prendre${N}? Regarde ce que rend \`pthread_mutex_destroy\`${N}: un \`16\` dit qu'un thread le tient encore.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Deux threads protègent la même variable, chacun avec son propre mutex. Est-elle protégée${N}?`,
      options: [
        `Oui, chaque accès est sous un mutex`,
        `Non${N}: deux mutex différents peuvent être tenus en même temps, rien n'ordonne les accès`,
        `Oui, si les deux mutex sont initialisés`,
      ],
      bonne: 1,
      explication: `Un mutex n'exclut que les autres \`lock\` sur **lui-même**. Avec \`drapeau deux\`, helgrind signale la data race${N}; avec \`meme\`, zéro erreur.`,
      revoir: 'meme-mutex',
    },
    {
      question: `Que rend \`pthread_mutex_destroy\` sur un mutex verrouillé, avec la glibc 2.35 du banc${N}?`,
      options: [
        `0, le mutex est détruit`,
        `-1, et \`errno\` vaut \`EBUSY\``,
        `16 (\`EBUSY\`), et le mutex n'est pas détruit${N}; pour POSIX, c'est un comportement indéfini`,
      ],
      bonne: 2,
      explication: `Les fonctions \`pthread_mutex_*\` rendent le numéro d'erreur directement. La glibc refuse avec \`EBUSY\`, comme le recommande POSIX, qui ne l'exige pas${N}: ailleurs, rien n'est promis.`,
      revoir: 'destroy',
    },
    {
      question: `Faut-il un mutex pour une donnée que plusieurs threads lisent, mais que personne n'écrit après la création des threads${N}?`,
      options: [
        `Oui, tout accès partagé demande un mutex`,
        `Non${N}: sans écriture concurrente, il n'y a pas de conflit`,
        `Seulement si c'est un \`long\``,
      ],
      bonne: 1,
      explication: `Un conflit demande qu'au moins un des deux accès soit une écriture (N1570, 5.1.2.4p4). Une donnée écrite par \`main\` avant \`pthread_create\`, puis seulement lue, n'en a pas besoin${N}: la création du thread ordonne l'écriture avant ses lectures.`,
      revoir: 'meme-mutex',
    },
    {
      question: `\`pthread_mutexattr_settype\`, qui permet de choisir un mutex qui détecte un \`unlock\` par le mauvais thread, est-elle autorisée dans \`philo\`${N}?`,
      options: [
        `Oui, elle fait partie des fonctions mutex`,
        `Non${N}: seules \`pthread_mutex_init\`, \`destroy\`, \`lock\` et \`unlock\` sont dans la liste`,
        `Seulement dans le bonus`,
      ],
      bonne: 1,
      explication: `La liste du sujet ne contient aucune fonction \`pthread_mutexattr_*\`${N}: dans \`philo\`, \`init\` reçoit \`NULL\`, et le mutex est du type par défaut, pour lequel un \`unlock\` sans tenir le mutex est un comportement indéfini. Le bonus n'a aucune fonction mutex.`,
      revoir: 'verrou',
    },
    {
      question: `Un thread tient un mutex et appelle \`usleep\` avant de le rendre. Que font les autres threads qui demandent ce mutex${N}?`,
      options: [
        `Ils continuent, le mutex est rendu pendant le sommeil`,
        `Ils attendent dans \`lock\` tout le temps du sommeil`,
        `\`lock\` échoue et rend \`EBUSY\``,
      ],
      bonne: 1,
      explication: `\`lock\` attend que le mutex soit rendu, sans délai ni erreur. Dormir ne rend rien${N}: tout le temps passé dans la section critique est du temps d'attente pour les autres.`,
      revoir: 'longtemps',
    },
  ],
  defi: `Ton correcteur te demande d'ajouter un compteur partagé du nombre total de messages affichés, protégé par un mutex, que \`main\` affiche à la fin. Dis-lui quel mutex le garde et pourquoi celui-là, montre-lui chaque accès et dis ce qui ordonne la lecture finale de \`main\`, puis montre que helgrind ne signale rien et que chaque \`pthread_mutex_destroy\` rend 0. Fais-le sans IA, en quelques minutes.`,
  precedent: { slug: 'data-races', titre: 'Mémoire partagée et data race' },
  suivant: { slug: 'deadlock', titre: 'Deadlock et famine' },
}
