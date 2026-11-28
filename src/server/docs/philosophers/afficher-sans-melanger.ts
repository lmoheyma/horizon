// Page « Afficher sans melanger les lignes » : matiere dans docs/ressources/philosophers-carte.md, concept 8 (regle anti-corrige en 5).
// Sorties de l'image amd64 du banc (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Aucune verif ne depend d'une duree ni de l'ordre des threads : bavards `un` exige 0 ligne mal formee (verrou du FILE), `deux` accepte
// tout nombre (0 compris, carte 5.A.5) ; stylos et ordre : une barriere place les appels de bleu entre ceux de rouge, a coup sur
// (l'heure d'ordre.c est un compteur, ordonne par la barriere) ; tampon : un seul thread ; format : lignes ecrites a la main.
// Anti-corrige : aucune fonction d'affichage ni verrou propose ; les lignes apres `died` restent une question (carte 5.B.5).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' '

const BAVARDS = `cd "$(mktemp -d)" && cat > bavards.c <<'EOF'
#include <pthread.h>
#include <stdio.h>
#include <unistd.h>

/* Par defaut, une ligne = un printf ; avec -D DEUX, deux write. */
static void	*parler(void *arg)
{
	char	debut[8];
	int		i;

	debut[0] = 'T';
	debut[1] = '0' + *(int *)arg;
	debut[2] = '\\0';
	i = 0;
	while (i++ < 2000)
	{
#ifdef DEUX
		write(1, debut, 2);
		write(1, " ligne complete\\n", 16);
#else
		printf("%s ligne complete\\n", debut);
#endif
	}
	return (NULL);
}

int	main(void)
{
	pthread_t	t[8];
	int			n[8];
	int			i;

	i = 0;
	while (i < 8)
	{
		n[i] = i;
		pthread_create(&t[i], NULL, parler, &n[i]);
		i++;
	}
	i = 0;
	while (i < 8)
		pthread_join(t[i++], NULL);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -pthread bavards.c -o un && cc -Wall -Wextra -Werror -pthread -D DEUX bavards.c -o deux || exit 1
for m in un deux; do
	./$m > sortie_$m
	echo "-- $m : $(wc -l < sortie_$m) lignes, dont $(grep -cvE '^T[0-7] ligne complete$' sortie_$m) mal formees"
done`

const STYLOS = `cd "$(mktemp -d)" && cat > stylos.c <<'EOF'
#include <pthread.h>
#include <stdio.h>
#include <unistd.h>

/* ./stylos write | ./stylos printf */
typedef struct s_stylos
{
	pthread_barrier_t	rdv;
	char				mode;
}	t_stylos;

static void	ecrire(t_stylos *s, char *texte, int n)
{
	if (s->mode == 'w')
		write(1, texte, n);
	else
		printf("%s", texte);
}

static void	*rouge(void *arg)
{
	ecrire(arg, "rouge : debut de ligne", 22);
	pthread_barrier_wait(&((t_stylos *)arg)->rdv);
	pthread_barrier_wait(&((t_stylos *)arg)->rdv);
	ecrire(arg, ", fin de ligne\\n", 15);
	return (NULL);
}

static void	*bleu(void *arg)
{
	pthread_barrier_wait(&((t_stylos *)arg)->rdv);
	ecrire(arg, "bleu : une ligne entiere\\n", 25);
	pthread_barrier_wait(&((t_stylos *)arg)->rdv);
	return (NULL);
}

int	main(int argc, char **argv)
{
	t_stylos	s;
	pthread_t	r;
	pthread_t	b;

	if (argc != 2)
		return (1);
	s.mode = argv[1][0];
	pthread_barrier_init(&s.rdv, NULL, 2);
	pthread_create(&r, NULL, rouge, &s);
	pthread_create(&b, NULL, bleu, &s);
	pthread_join(r, NULL);
	pthread_join(b, NULL);
	pthread_barrier_destroy(&s.rdv);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -pthread stylos.c -o stylos || exit 1
for m in write printf; do echo "-- $m"; ./stylos $m; done`

const ORDRE = `cd "$(mktemp -d)" && cat > ordre.c <<'EOF'
#include <pthread.h>
#include <stdio.h>

/* L'heure est un compteur qui avance a chaque lecture. */
typedef struct s_ordre
{
	pthread_barrier_t	rdv;
	long				horloge;
}	t_ordre;

static void	*rouge(void *arg)
{
	t_ordre	*o;
	long	h;

	o = arg;
	h = ++o->horloge;
	pthread_barrier_wait(&o->rdv);
	pthread_barrier_wait(&o->rdv);
	printf("%ld rouge\\n", h);
	return (NULL);
}

static void	*bleu(void *arg)
{
	t_ordre	*o;

	o = arg;
	pthread_barrier_wait(&o->rdv);
	printf("%ld bleu\\n", ++o->horloge);
	pthread_barrier_wait(&o->rdv);
	return (NULL);
}

int	main(void)
{
	t_ordre		o;
	pthread_t	r;
	pthread_t	b;

	o.horloge = 0;
	pthread_barrier_init(&o.rdv, NULL, 2);
	pthread_create(&r, NULL, rouge, &o);
	pthread_create(&b, NULL, bleu, &o);
	pthread_join(r, NULL);
	pthread_join(b, NULL);
	pthread_barrier_destroy(&o.rdv);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -pthread ordre.c -o ordre && ./ordre`

const FORMAT = `cd "$(mktemp -d)" && printf '%s\\n' '0 1 has taken a fork' '0 1 is eating' '[200] 2 is sleeping' '200 3 is thinking ' '200 1 is eat200 2 is sleeping' '410 4 died' '410 4 is dead' > sortie.txt
grep -nvE '^[0-9]+ [0-9]+ (has taken a fork|is eating|is sleeping|is thinking|died)$' sortie.txt
echo "lignes hors format : $(grep -cvE '^[0-9]+ [0-9]+ (has taken a fork|is eating|is sleeping|is thinking|died)$' sortie.txt)"`

const TAMPON = `cd "$(mktemp -d)" && cat > tampon.c <<'EOF'
#include <stdio.h>
#include <unistd.h>

int	main(void)
{
	printf("1 printf\\n");
	write(1, "2 write\\n", 8);
	printf("3 printf\\n");
	return (0);
}
EOF
cc -Wall -Wextra -Werror tampon.c -o tampon || exit 1
./tampon > fichier.txt
echo "-- vers un fichier"; cat fichier.txt
echo "-- vers un pipe"; ./tampon | cat`

export const afficherSansMelanger: DocsPage = {
  projet: 'philosophers',
  slug: 'afficher-sans-melanger',
  titre: 'Afficher sans mélanger les lignes',
  intro: `Après cette page, tu sauras pourquoi une ligne écrite en un seul appel à \`printf\` ne se coupe jamais, pourquoi une ligne écrite en deux appels peut être coupée par un autre thread, pourquoi deux lignes entières peuvent sortir dans l'ordre inverse de leurs timestamps, ce que le tampon de stdio change quand la sortie va dans un fichier, et comment vérifier que chaque ligne de ta sortie a le format exact du sujet.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'surveiller-la-mort', titre: 'Surveiller la mort' },
  mans: ['man 7 pthreads', 'man 3 flockfile', 'man 3 setbuf', 'man 2 write'],
  comprendre: [
    { type: 'titre', id: 'regle', texte: 'Ce que le sujet exige de l\'affichage' },
    {
      type: 'texte',
      texte: `Le chapitre V donne le format${N}: «${N}Any state change of a philosopher must be formatted as follows:${N}» \`timestamp_in_ms X has taken a fork\`, \`timestamp_in_ms X is eating\`, \`timestamp_in_ms X is sleeping\`, \`timestamp_in_ms X is thinking\`, \`timestamp_in_ms X died\`. Puis la règle${N}: «${N}A displayed state message should not overlap with another message.${N}» La feuille de correction (copie publique de janvier 2023) en fait un contrôle${N}: «${N}Check the outputs are never mixed up.${N}»`,
    },
    {
      type: 'texte',
      texte: `Une ligne «${N}mélangée${N}», c'est une ligne dans laquelle un morceau d'une autre ligne s'est glissé${N}: \`200 1 is eat200 2 is sleeping\`, puis plus loin un \`ing\` orphelin. Ça arrive quand plusieurs threads écrivent sur la même sortie au même moment. Ce qui décide si c'est possible, c'est le nombre d'**appels** qui écrivent une ligne, et ce qu'un autre thread peut faire entre deux de ces appels. Les testers et le visualiseur lisent ta sortie ligne par ligne${N}: une ligne coupée, ils ne la reconnaissent plus.`,
    },

    { type: 'titre', id: 'printf', texte: 'Un appel à printf, une ligne entière' },
    {
      type: 'texte',
      texte: `\`man 7 pthreads\`, section «${N}Thread-safe functions${N}»${N}: «${N}A thread-safe function is one that can be safely (i.e., it will deliver the same results regardless of whether it is) called from multiple threads at the same time.${N}» Et${N}: «${N}POSIX.1-2001 and POSIX.1-2008 require that all functions specified in the standard shall be thread-safe, except for the following functions:${N}» \`printf\` n'est pas dans la liste qui suit. \`man 3 flockfile\` dit comment la glibc tient cette promesse${N}: «${N}The stdio functions are thread-safe. This is achieved by assigning to each FILE object a lockcount and (if the lockcount is nonzero) an owning thread. For each library call, these functions wait until the FILE object is no longer locked by a different thread, then lock it, do the requested I/O, and unlock the object again.${N}»`,
    },
    {
      type: 'texte',
      texte: `\`stdout\` est un \`FILE\`, et chaque appel à \`printf\` le verrouille du début à la fin. Pendant qu'un thread est dans \`printf\`, un autre thread qui appelle \`printf\` attend. \`bavards.c\` le met à l'épreuve${N}: 8 threads écrivent chacun 2${N}000 lignes \`T<n> ligne complete\` dans le même fichier. Par défaut, une ligne est un seul \`printf\`${N}; compilé avec \`-D DEUX\`, une ligne est deux \`write\`, le début puis la fin. \`grep -cvE\` compte les lignes qui n'ont pas la forme attendue.`,
    },
    {
      type: 'prediction',
      id: 'bavards',
      terminal: 'bash',
      commande: BAVARDS,
      placeholder: `Pour un et pour deux${N}: combien de lignes mal formées${N}?`,
      sortie: '-- un : 16000 lignes, dont 0 mal formees\n-- deux : 16000 lignes, dont 9712 mal formees',
      surligner: ['dont 0 mal formees', 'dont 9712 mal formees'],
      explication: `Avec un \`printf\` par ligne, zéro ligne mal formée, et ce n'est pas de la chance${N}: le verrou du \`FILE\` le garantit, et la vérification de cette page exige ce 0. Il ne garantit rien sur l'**ordre**${N}: dans le fichier, les lignes des huit threads alternent comme l'ordonnanceur l'a décidé, et cet ordre change à chaque lancement. Avec deux \`write\`, des milliers de lignes cassées${N}: au banc, de 3${N}631 à plus de 10${N}000 sur 16${N}000 selon le lancement. Aucun octet ne se perd${N}; ce sont les morceaux qui changent de place. La vérification accepte ici n'importe quel nombre, 0 compris${N}: rien n'empêche l'ordonnanceur de laisser chaque thread faire ses deux \`write\` d'affilée. Un 0 sur ta machine ne prouverait donc rien. La section suivante montre la coupure à coup sûr.`,
      verif: { commande: BAVARDS, attendu: '(?<![\\s\\S])-- un : 16000 lignes, dont 0 mal formees\\n-- deux : \\d+ lignes, dont \\d+ mal formees\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'deux-appels', texte: 'Deux appels, deux morceaux' },
    {
      type: 'texte',
      texte: `Le verrou de stdio ne dure que le temps d'**un** appel. \`write\` n'en prend aucun${N}: c'est un appel système qui écrit son morceau, sans rien savoir de la ligne dont il fait partie. Entre deux appels d'un même thread, un autre thread peut écrire. \`stylos.c\` rend ce moment certain. Rouge écrit sa ligne en deux appels, bleu en un seul${N}; une barrière (\`pthread_barrier_wait\`${N}: chaque thread attend que les deux y soient arrivés) place l'appel de bleu entre les deux appels de rouge (les fonctions \`pthread_barrier_*\` ne sont pas autorisées dans \`philo\`${N}: elles ne servent qu'à rendre le jouet certain, comme sur la page [Deadlock et famine](/comprendre/philosophers/deadlock)). Le programme tourne deux fois${N}: avec \`write\`, puis avec \`printf\`.`,
    },
    {
      type: 'prediction',
      id: 'stylos',
      terminal: 'bash',
      commande: STYLOS,
      placeholder: 'Les lignes écrites avec write, puis avec printf',
      sortie: '-- write\nrouge : debut de lignebleu : une ligne entiere\n, fin de ligne\n-- printf\nrouge : debut de lignebleu : une ligne entiere\n, fin de ligne',
      surligner: ['rouge : debut de lignebleu : une ligne entiere', ', fin de ligne'],
      explication: `La même sortie deux fois${N}: la ligne de bleu se retrouve au milieu de celle de rouge. Avec \`write\`, rien d'étonnant. Avec \`printf\`, le verrou du \`FILE\` a bien protégé chaque appel, et chaque appel a écrit son morceau en entier${N}; mais la ligne de rouge, c'était deux appels. La barrière ne fait que rendre certain un moment que l'ordonnanceur peut choisir à n'importe quel instant${N}: c'est ce que \`deux\` a montré au hasard, des milliers de fois. Pour ton programme, la question est donc${N}: combien d'appels écrivent une de tes lignes, et que peut faire un autre thread entre deux${N}?`,
      verif: { commande: STYLOS, attendu: '(?<![\\s\\S])-- write\\nrouge : debut de lignebleu : une ligne entiere\\n, fin de ligne\\n-- printf\\nrouge : debut de lignebleu : une ligne entiere\\n, fin de ligne\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ordre', texte: 'Des lignes entières, dans le désordre' },
    {
      type: 'texte',
      texte: `Des lignes entières ne suffisent pas à faire une sortie lisible${N}: chacune porte un timestamp, et le programme lit l'heure **avant** d'afficher. Entre les deux, un autre thread peut faire les deux. Dans \`ordre.c\`, l'heure est un compteur qui avance à chaque lecture, pour que deux lectures ne donnent jamais la même valeur${N}; \`gettimeofday\` donne aussi une heure qui avance, mais deux lectures peuvent tomber sur la même milliseconde${N}; le compteur évite cette égalité. La barrière ordonne aussi les deux accès au compteur${N}: pas de data race. La barrière place la lecture **et** l'affichage de bleu entre la lecture et l'affichage de rouge. Chaque ligne est un seul \`printf\`.`,
    },
    {
      type: 'prediction',
      id: 'ordre-inverse',
      terminal: 'bash',
      commande: ORDRE,
      placeholder: 'Les deux lignes, dans l\'ordre où elles sortent',
      sortie: '2 bleu\n1 rouge',
      surligner: ['2 bleu', '1 rouge'],
      explication: `Deux lignes entières, et pourtant l'heure 2 sort avant l'heure 1. Rien n'est cassé dans stdio${N}: le verrou du \`FILE\` couvre l'appel à \`printf\`, pas le moment qui sépare la lecture de l'heure de cet appel. Sans barrière, il suffit qu'un thread soit interrompu à cet endroit. Le sujet n'exige pas que les timestamps croissent d'une ligne à l'autre ([Vue d'ensemble](/comprendre/philosophers/vue-ensemble)). Ton programme peut-il afficher \`200 1 is eating\` après \`201 2 is sleeping\`${N}? Est-ce grave pour un correcteur qui lit ta sortie à la main, pour un visualiseur qui dessine une frise, pour ta ligne \`died\`${N}?`,
      verif: { commande: ORDRE, attendu: '(?<![\\s\\S])2 bleu\\n1 rouge\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'format', texte: 'Le format, au caractère près' },
    {
      type: 'texte',
      texte: `«${N}Replace timestamp_in_ms with the current timestamp in milliseconds and X with the philosopher number.${N}» Une espace entre chaque champ, rien avant le timestamp, rien après le message${N}: ni crochets, ni point final, ni espace en fin de ligne, ni couleur. Un code de couleur est fait de caractères en plus${N}: invisibles dans le terminal, ils sont bien là dans un fichier ou dans un pipe. Les testers cherchent \`died\` avec \`grep\`${N}; le [visualiseur](https://github.com/nafuka11/philosophers-visualizer) découpe chaque ligne en champs. Une expression régulière suffit à compter les lignes hors format. Ici, sept lignes écrites à la main, sans aucun programme de philosophes${N}: \`grep -nvE\` affiche celles qui ne collent pas, \`grep -cvE\` les compte.`,
    },
    {
      type: 'prediction',
      id: 'format-exact',
      terminal: 'bash',
      commande: FORMAT,
      placeholder: `Quelles lignes grep refuse-t-il, et combien${N}?`,
      sortie: '3:[200] 2 is sleeping\n4:200 3 is thinking \n5:200 1 is eat200 2 is sleeping\n7:410 4 is dead\nlignes hors format : 4',
      surligner: ['4:200 3 is thinking ', 'lignes hors format : 4'],
      explication: `Quatre refus. Les crochets et \`is dead\` sont des écarts au format. La ligne 4 est la plus traître${N}: une seule espace après \`thinking\`, invisible à l'écran. La ligne 5 est une ligne mélangée, celle de \`bavards\`${N}: le format la repère aussi. \`grep -cvE\` ne dit rien de l'ordre des lignes ni de leurs timestamps${N}; il ne vérifie que la forme. Reste une question que les pages [Vue d'ensemble](/comprendre/philosophers/vue-ensemble) et [Surveiller la mort](/comprendre/philosophers/surveiller-la-mort) laissent ouverte${N}: le sujet ne dit pas si une ligne peut sortir après \`died\`. Que doit voir ton correcteur après cette ligne, et qu'est-ce qui, dans ton programme, le garantit${N}?`,
      verif: { commande: FORMAT, attendu: '(?<![\\s\\S])3:\\[200\\] 2 is sleeping\\n4:200 3 is thinking \\n5:200 1 is eat200 2 is sleeping\\n7:410 4 is dead\\nlignes hors format : 4\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'bonus', texte: `Bonus${N}: plusieurs processus, plusieurs tampons` },
    {
      type: 'texte',
      texte: `Dans \`philo_bonus\`, chaque philosophe est un processus. Après \`fork\`, chaque processus a sa propre copie de la mémoire${N}: son propre \`stdout\`, son propre tampon, son propre verrou de \`FILE\`. Le verrou d'un processus n'arrête pas un autre processus${N}; seul le terminal, ou le fichier, est partagé. La feuille de correction le contrôle dans la partie bonus${N}: «${N}Check the output is protected against multiple access. To avoid a scrambled display.${N}» Avec quoi, dans un programme où aucune fonction \`pthread_mutex_*\` n'est autorisée${N}? La page [Bonus${N}: processus et sémaphores](/comprendre/philosophers/bonus-processus-semaphores) y revient.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** \`man 7 pthreads\`${N}: section «${N}Thread-safe functions${N}». \`man 3 flockfile\`${N}: DESCRIPTION. \`man 3 setbuf\`${N}: DESCRIPTION, les trois types de tampon. \`man 2 write\`${N}: DESCRIPTION. \`man 3 printf\` ne dit rien des threads. En ligne, les versions du banc${N}: [pthreads(7)](https://manpages.ubuntu.com/manpages/jammy/man7/pthreads.7.html), [flockfile(3)](https://manpages.ubuntu.com/manpages/jammy/man3/flockfile.3.html), [setbuf(3)](https://manpages.ubuntu.com/manpages/jammy/man3/setbuf.3.html), [write(2)](https://manpages.ubuntu.com/manpages/jammy/man2/write.2.html). La feuille de correction citée ici est la [copie publique en anglais](https://github.com/wormav/42_eval/tree/main/Cursus/Philosophers)${N}; celle de l'intra peut différer.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'tampon', texte: 'printf et write dans le même programme' },
    {
      type: 'texte',
      texte: `\`man 3 setbuf\`${N}: «${N}The three types of buffering available are unbuffered, block buffered, and line buffered.${N}» Puis${N}: «${N}Normally all files are block buffered. If a stream refers to a terminal (as stdout normally does), it is line buffered.${N}» Quand ta sortie va dans un terminal, chaque ligne de \`printf\` part à son \`\\n\`. Quand tu la rediriges vers un fichier ou un pipe, comme le font les testers, les lignes s'accumulent dans un tampon et partent par blocs. \`write\` ne passe pas par ce tampon. \`tampon.c\` n'a qu'un thread${N}: \`printf\`, \`write\`, \`printf\`, dans cet ordre.`,
    },
    {
      type: 'prediction',
      id: 'printf-write',
      terminal: 'bash',
      commande: TAMPON,
      placeholder: 'L\'ordre des trois lignes, vers un fichier puis vers un pipe',
      sortie: '-- vers un fichier\n2 write\n1 printf\n3 printf\n-- vers un pipe\n2 write\n1 printf\n3 printf',
      surligner: ['2 write'],
      explication: `\`write\` sort tout de suite${N}; les deux \`printf\` attendent dans le tampon jusqu'au \`return\` de \`main\`, qui le vide. Lance \`./tampon\` seul dans un terminal${N}: l'ordre redevient 1, 2, 3. Le même programme n'écrit donc pas dans le même ordre selon l'endroit où va sa sortie. Ton programme mélange-t-il \`printf\` et \`write\` sur la même sortie${N}? Et un tampon qui n'est jamais vidé, parce que le processus est tué par un signal (un Ctrl-C, ou un \`kill\` dans le bonus), que deviennent les lignes qu'il contenait${N}?`,
      verif: { commande: TAMPON, attendu: '(?<![\\s\\S])-- vers un fichier\\n2 write\\n1 printf\\n3 printf\\n-- vers un pipe\\n2 write\\n1 printf\\n3 printf\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ta-sortie', texte: 'Vérifier ta propre sortie' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Le format', texte: `Lance \`./philo 5 800 200 200 7 > sortie.txt\`, puis \`grep -cvE '^[0-9]+ [0-9]+ (has taken a fork|is eating|is sleeping|is thinking|died)$' sortie.txt\`. Tu dois lire 0. Sinon, remplace \`-cvE\` par \`-nvE\` pour voir les lignes fautives.` },
        { titre: '200 philosophes', texte: `Même vérification avec \`./philo 200 800 200 200 7\`, vers un fichier puis à travers \`| cat > sortie.txt\`. Plus de threads, plus d'occasions de s'intercaler${N}: le compte reste-t-il à 0${N}?` },
        { titre: 'L\'ordre', texte: `\`awk '$1 < p { print NR ": " $0 } { p = $1 }' sortie.txt\` affiche chaque ligne dont le timestamp est plus petit que celui de la ligne d'avant. En trouves-tu${N}? Si oui, sais-tu dire, ligne de code à l'appui, pourquoi${N}?` },
        { titre: 'Après died', texte: `Dans les cas où quelqu'un meurt, regarde ce qui suit la ligne \`died\` sur vingt lancements. Est-ce toujours ce que tu as décidé${N}?` },
      ],
    },

    { type: 'titre', id: 'ton-code', texte: 'Sur ton propre code' },
    {
      type: 'etapes',
      etapes: [
        { titre: `Une ligne, combien d'appels${N}?`, texte: `Pour chacun de tes cinq messages, compte les appels qui l'écrivent. S'il y en a plus d'un, qu'est-ce qui empêche un autre thread d'écrire entre deux${N}?` },
        { titre: 'L\'heure et la ligne', texte: `Où ton programme lit-il l'heure d'une ligne, et où l'écrit-il${N}? Que peut faire un autre thread entre les deux${N}?` },
        { titre: 'Ce qui se lit pour afficher', texte: `Ton code d'affichage lit-il une donnée qu'un autre thread peut écrire${N}? Si oui, reprends ton tableau des données partagées de la page [Mutex](/comprendre/philosophers/mutex)${N}: y figure-t-elle${N}?` },
        { titre: 'helgrind', texte: `Lance \`valgrind --tool=helgrind ./philo 4 310 200 100\`. Le résumé doit dire \`ERROR SUMMARY: 0 errors\`, y compris sur le code qui affiche.` },
      ],
    },
  ],
  verifie: [
    {
      question: `8 threads appellent chacun \`printf("%d ligne\\n", n)\` 1${N}000 fois sur la même sortie. Une ligne peut-elle être coupée par une autre${N}?`,
      options: [
        `Non${N}: chaque appel à \`printf\` verrouille \`stdout\` du début à la fin`,
        `Oui, dès que deux threads écrivent en même temps`,
        `Seulement si la sortie va dans un fichier`,
      ],
      bonne: 0,
      explication: `«${N}For each library call, these functions wait until the FILE object is no longer locked by a different thread, then lock it, do the requested I/O, and unlock the object again.${N}» (\`flockfile(3)\`). \`bavards un\`${N}: 0 ligne mal formée.`,
      revoir: 'printf',
    },
    {
      question: `Un thread écrit sa ligne en deux \`printf\`${N}: le début, puis la fin. Un autre thread peut-il écrire entre les deux${N}?`,
      options: [
        `Non${N}: \`printf\` est thread-safe`,
        `Oui${N}: le verrou ne dure que le temps d'un appel`,
        `Non, tant que la ligne n'est pas terminée par \`\\n\``,
      ],
      bonne: 1,
      explication: `Le verrou du \`FILE\` protège chaque appel, pas la suite d'appels. \`stylos printf\` affiche \`rouge : debut de lignebleu : une ligne entiere\`.`,
      revoir: 'deux-appels',
    },
    {
      question: `Deux lignes entières sortent dans cet ordre${N}: \`201 2 is sleeping\` puis \`200 1 is eating\`. Que peut-on en conclure${N}?`,
      options: [
        `\`printf\` a mélangé les lignes`,
        `C'est impossible avec \`gettimeofday\``,
        `Rien n'est cassé dans stdio${N}: un thread a lu l'heure, puis un autre a lu l'heure et affiché avant lui`,
      ],
      bonne: 2,
      explication: `Le verrou couvre l'appel à \`printf\`, pas le moment entre la lecture de l'heure et cet appel. \`ordre.c\` affiche \`2 bleu\` avant \`1 rouge\`.`,
      revoir: 'ordre',
    },
    {
      question: `Le sujet autorise-t-il une couleur par philosophe dans les messages${N}?`,
      options: [
        `Oui, si le texte reste identique`,
        `Non${N}: le format est donné tel quel, et un code de couleur ajoute des caractères`,
        `Oui, dans le bonus seulement`,
      ],
      bonne: 1,
      explication: `«${N}Any state change of a philosopher must be formatted as follows:${N}», suivi des cinq formats. Les codes de couleur sont invisibles à l'écran, mais présents dans un fichier ou un pipe.`,
      revoir: 'format',
    },
    {
      question: `Dans le bonus, le verrou de stdio protège-t-il les lignes de deux processus différents${N}?`,
      options: [
        `Oui, comme entre deux threads`,
        `Oui, si les deux processus viennent du même \`fork\``,
        `Non${N}: chaque processus a son propre \`stdout\`, son tampon et son verrou`,
      ],
      bonne: 2,
      explication: `Après \`fork\`, la mémoire est copiée, le \`FILE\` et son verrou aussi. La feuille de correction demande que la sortie du bonus soit «${N}protected against multiple access${N}»${N}: avec quoi, c'est ta question.`,
      revoir: 'bonus',
    },
  ],
  defi: `Ton correcteur te demande d'écrire chaque message avec \`write\` au lieu de \`printf\`, ou, le temps de la soutenance, d'ajouter un code de couleur par philosophe en début de ligne, avant de la retirer${N}: le format du sujet n'en a pas. Avant de toucher au code, dis-lui combien d'appels écriront chaque ligne et ce qui empêchera un autre thread d'écrire entre deux${N}; puis lance 200 philosophes vers un fichier et montre qu'aucune ligne n'est coupée. Fais-le sans IA, en quelques minutes.`,
  precedent: { slug: 'surveiller-la-mort', titre: 'Surveiller la mort' },
  suivant: { slug: 'outils-data-races', titre: `Les outils${N}: helgrind, drd, ThreadSanitizer` },
}
