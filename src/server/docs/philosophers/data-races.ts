// Page « Mémoire partagée et data race » : matiere dans docs/ressources/philosophers-carte.md, concept 3 (regle anti-corrige en 5).
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35, valgrind 3.18.1) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Aucune verif ne depend d'une duree ni de l'ordre des threads :
// - compteur faux : la regex accepte toute valeur (sur un seul coeur, 10 lancements sur 10 donnent 2000000 : relecture I1) ;
//   la preuve de la course est helgrind sur le meme compteur, en -O0 et en -O2 (helgrind-compteur). Plage citee (~1,0 a ~1,75 M,
//   parfois 2000000) : mesures de cette page au banc amd64 (max 1 757 654), plus larges que celles de la carte (25/25 faux, max 1 656 986) ;
// - -O2 : les lancements passent par une regex large (toute valeur) ; ce qui est verifie, c'est l'assembleur, deterministe pour un gcc donne
//   (le sed suppose les labels .L3/.L2 de gcc 11.4 : avec un autre gcc, la verif echoue bruyamment, sans faux positif) ;
// - helgrind ne depend pas d'une course reelle, mais l'ordre lecture/ecriture qu'il rapporte peut s'inverser : la regex accepte les deux.
// Programmes jouets seulement (compteur, drapeau) ; la liste des donnees partagees du projet reste une question.
// Citations : sujet v13.0 (chapitre V), N1570 5.1.2.4p4 et p25, pthreads(7) (man-pages 5.10).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' '

const COMPTEUR_C = `cat > compteur.c <<'EOF'
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>

typedef struct s_partage
{
	long	compteur;
	long	n;
}	t_partage;

static void	*ajouter(void *arg)
{
	t_partage	*p;
	long		i;

	p = arg;
	i = 0;
	while (i < p->n)
	{
		p->compteur++;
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
	pthread_create(&a, NULL, ajouter, &p);
	pthread_create(&b, NULL, ajouter, &p);
	pthread_join(a, NULL);
	pthread_join(b, NULL);
	printf("attendu %ld, obtenu %ld\\n", 2 * p.n, p.compteur);
	return (0);
}
EOF`

const COPIE = `cd "$(mktemp -d)" && cat > copie.c <<'EOF'
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/wait.h>
#include <unistd.h>

static void	*changer(void *arg)
{
	*(int *)arg = 42;
	return (NULL);
}

int	main(void)
{
	int			valeur;
	int			vu_thread;
	pthread_t	t;
	pid_t		pid;

	valeur = 0;
	pthread_create(&t, NULL, changer, &valeur);
	pthread_join(t, NULL);
	vu_thread = valeur;
	valeur = 0;
	pid = fork();
	if (pid == 0)
	{
		valeur = 42;
		exit(0);
	}
	waitpid(pid, NULL, 0);
	printf("thread : main lit %d\\n", vu_thread);
	printf("fork   : main lit %d\\n", valeur);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -pthread copie.c -o copie && ./copie`

const COURSE = `cd "$(mktemp -d)" && ${COMPTEUR_C}
cc -Wall -Wextra -Werror -pthread compteur.c -o compteur
i=0; while [ $i -lt 10 ]; do ./compteur 1000000; i=$((i + 1)); done`

const O2 = `cd "$(mktemp -d)" && ${COMPTEUR_C}
cc -Wall -Wextra -Werror -pthread -O2 compteur.c -o compteur
for i in 1 2 3 4 5; do ./compteur 1000000; done`

const ASM = `cd "$(mktemp -d)" && ${COMPTEUR_C}
cc -Wall -Wextra -Werror -pthread -O0 -S compteur.c -o o0.s
cc -Wall -Wextra -Werror -pthread -O2 -S compteur.c -o o2.s
echo "-- O0, la boucle"; sed -n '/^\\.L3:/,/^\\.L2:/p' o0.s
echo "-- O2, toute la fonction"; sed -n '/^ajouter:/,/^\\s*ret/p' o2.s | grep -vE '^\\s+\\.|^\\.LFB'`

const DRAPEAU = `cd "$(mktemp -d)" && cat > drapeau.c <<'EOF'
#include <pthread.h>

static void	*lever(void *arg)
{
	*(int *)arg = 1;
	return (NULL);
}

static void	*regarder(void *arg)
{
	return ((void *)(long)*(int *)arg);
}

int	main(void)
{
	int			drapeau;
	pthread_t	a;
	pthread_t	b;

	drapeau = 0;
	pthread_create(&a, NULL, lever, &drapeau);
	pthread_create(&b, NULL, regarder, &drapeau);
	pthread_join(a, NULL);
	pthread_join(b, NULL);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -pthread -g drapeau.c -o drapeau
valgrind --tool=helgrind ./drapeau 2>&1 | grep -E "Possible data race|conflicts with|at 0x.*drapeau.c|ERROR SUMMARY" | sed 's/^==[0-9]*== *//; s/ at 0x[0-9A-F]*//; s/0x[0-9A-F]*: //'`

const HELGRIND = `cd "$(mktemp -d)" && ${COMPTEUR_C}
for o in O0 O2; do
	cc -Wall -Wextra -Werror -pthread -$o -g compteur.c -o compteur_$o
	echo "-- $o"
	valgrind --tool=helgrind ./compteur_$o 100 > sortie.txt 2> rapport.txt
	cat sortie.txt
	grep -E "Possible data race|ERROR SUMMARY" rapport.txt | sed 's/^==[0-9]*== *//; s/ at 0x[0-9A-F]*//'
done`

export const dataRaces: DocsPage = {
  projet: 'philosophers',
  slug: 'data-races',
  titre: 'Mémoire partagée et data race',
  intro: `Après cette page, tu sauras ce qu'est une **data race**, pourquoi deux threads qui ajoutent 1 au même compteur perdent des ajouts, pourquoi un résultat juste ne prouve rien, et pourquoi un thread qui ne fait que lire peut être dans une data race.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'threads', titre: 'Threads' },
  mans: ['man 7 pthreads'],
  comprendre: [
    { type: 'titre', id: 'partage', texte: 'Une même case pour tous les threads' },
    {
      type: 'texte',
      texte: `La page [Threads](/comprendre/philosophers/threads) l'a dit avec \`pthreads(7)\`${N}: les threads d'un processus partagent le tas et les variables \`static\`, chacun a sa pile, et une adresse donnée à un thread lui ouvre la case qu'elle désigne, même sur la pile d'un autre. \`copie.c\` met côte à côte les deux façons d'avoir un second fil d'exécution. Un thread reçoit l'adresse de \`valeur\`, une variable locale de \`main\`, et y écrit 42. Puis un processus enfant, créé par \`fork\`, écrit 42 dans sa \`valeur\`. Après chaque essai, \`main\` lit la sienne.`,
    },
    {
      type: 'prediction',
      id: 'thread-ou-fork',
      terminal: 'bash',
      commande: COPIE,
      placeholder: 'Ce que main lit après le thread, puis après l\'enfant',
      sortie: 'thread : main lit 42\nfork   : main lit 0',
      surligner: ['main lit 42', 'main lit 0'],
      explication: `Le thread a écrit dans la case de \`main\`${N}: il n'y en a qu'une. L'enfant a écrit dans **sa copie** de la mémoire${N}: \`fork\` duplique le processus, et ce que l'enfant change, le parent ne le voit jamais. C'est pourquoi deux processus ne peuvent pas être dans une data race sur une variable ordinaire, et deux threads si. Ici, \`main\` ne lit \`valeur\` qu'après \`pthread_join\`, qui garantit que le thread a fini${N}: aucun des deux n'y touche en même temps que l'autre.`,
      verif: { commande: COPIE, attendu: '(?<![\\s\\S])thread : main lit 42\\nfork   : main lit 0\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `\`fork\`, \`exit\` et \`waitpid\` ne sont pas autorisées dans \`philo\`${N}; elles le sont dans \`philo_bonus\`, où chaque philosophe est un processus. Elles ne servent ici qu'à la comparaison.`,
    },

    { type: 'titre', id: 'definition', texte: 'Ce qu\'est une data race' },
    {
      type: 'texte',
      texte: `Le sujet, chapitre V${N}: «${N}Your program must not have any data races.${N}» La définition vient de la norme C (C11, brouillon N1570, 5.1.2.4). Deux accès à la même case sont en **conflit** «${N}if one of them modifies a memory location and the other one reads or modifies the same memory location${N}» (p4). Et p25${N}: «${N}The execution of a program contains a data race if it contains two conflicting actions in different threads, at least one of which is not atomic, and neither happens before the other. Any such data race results in undefined behavior.${N}»`,
    },
    {
      type: 'texte',
      texte: `Trois conditions, donc${N}: deux threads touchent la **même** case, au moins un des deux **écrit**, et **rien n'ordonne** les deux accès. «${N}Happens before${N}» veut dire qu'un mécanisme garantit que l'un est fini avant que l'autre commence${N}: \`pthread_join\` en est un (c'est ce qui rend \`copie.c\` correct), le mutex de la [page suivante](/comprendre/philosophers/mutex) en est un autre. «${N}Les deux threads ne tombent jamais au même moment${N}» n'en est pas un. Et la sanction n'est pas «${N}une valeur un peu fausse${N}»${N}: c'est un **comportement indéfini**, comme lire hors d'un tableau.`,
    },

    { type: 'titre', id: 'compteur', texte: 'compteur++ : trois actions, pas une' },
    {
      type: 'texte',
      texte: `\`compteur.c\` crée deux threads qui reçoivent l'adresse de la même structure${N}; chacun ajoute 1 à \`p->compteur\`, \`n\` fois. \`main\` les joint, puis affiche ce qu'il attend (\`2 * n\`) et ce qu'il obtient. Pas de mutex. Le programme est lancé 10 fois avec \`n\`${N}= 1${N}000${N}000. \`atol\`, qui lit \`n\`, n'est pas autorisée dans \`philo\`${N}: elle ne sert qu'à garder le jouet court.`,
    },
    {
      type: 'prediction',
      id: 'compteur-faux',
      terminal: 'bash',
      commande: COURSE,
      placeholder: 'Les 10 lignes : la valeur obtenue, et si elle change',
      sortie: 'attendu 2000000, obtenu 1101980\nattendu 2000000, obtenu 1041110\nattendu 2000000, obtenu 1064868\nattendu 2000000, obtenu 1075139\nattendu 2000000, obtenu 1053607\nattendu 2000000, obtenu 1021557\nattendu 2000000, obtenu 1058793\nattendu 2000000, obtenu 1056412\nattendu 2000000, obtenu 1060257\nattendu 2000000, obtenu 1017139',
      surligner: ['obtenu 1101980', 'obtenu 1041110'],
      explication: `Ta sortie aura d'autres nombres, et c'est le point${N}: la valeur change à chaque lancement, et elle n'a aucun sens. Au banc, elle allait d'environ 1${N}000${N}000 à 1${N}750${N}000 en préparant cette page${N}; il arrive qu'une ligne tombe sur 2${N}000${N}000, par hasard, au milieu des fausses. Le compilateur traduit \`p->compteur++\` par trois instructions${N}: **lire** la valeur en mémoire dans un registre, lui **ajouter** 1, l'**écrire**. Si les deux threads lisent 41 l'un après l'autre, ils écrivent tous deux 42${N}: un ajout est perdu. Avec plusieurs cœurs, ça arrive très souvent en un lancement. Cette sortie montre la course, elle ne la prouve pas${N}: sur un seul cœur, les dix lignes peuvent être justes. La preuve vient de helgrind, sur ce même compteur, dans l'onglet Essaie.`,
      verif: { commande: COURSE, attendu: '(?<![\\s\\S])(?:attendu 2000000, obtenu \\d+\\n){10}\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Sur une machine à un seul cœur, ou très chargée, les deux threads tournent moins souvent en même temps, et les lignes justes sont plus fréquentes. Un programme qui affiche le bon résultat sur ta machine n'en affichera pas forcément un sur celle du correcteur, et l'inverse ne prouve rien non plus.`,
    },

    { type: 'titre', id: 'o2', texte: 'Le même programme en -O2' },
    {
      type: 'texte',
      texte: `Même source, compilée avec \`-O2\`${N}: le compilateur optimise. Cinq lancements, même \`n\`.`,
    },
    {
      type: 'prediction',
      id: 'o2-juste',
      terminal: 'bash',
      commande: O2,
      placeholder: 'Les 5 valeurs obtenues',
      sortie: 'attendu 2000000, obtenu 2000000\nattendu 2000000, obtenu 2000000\nattendu 2000000, obtenu 2000000\nattendu 2000000, obtenu 2000000\nattendu 2000000, obtenu 2000000',
      surligner: ['obtenu 2000000'],
      explication: `Au banc, 2${N}000${N}000 à chaque lancement (40 sur 40 en préparant cette page). La data race a-t-elle disparu${N}? Non${N}: le code source n'a pas changé, deux threads écrivent toujours la même case sans que rien n'ordonne leurs accès. Ce résultat n'est d'ailleurs **pas garanti**${N}: la vérification de cette page accepte n'importe quelle valeur. Pour comprendre pourquoi il paraît juste, il faut regarder ce que le compilateur a produit.`,
      verif: { commande: O2, attendu: '(?<![\\s\\S])(?:attendu 2000000, obtenu \\d+\\n){5}\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `\`cc -S\` s'arrête avant l'assemblage et écrit le code assembleur. On garde la boucle de \`ajouter\` en \`-O0\` (sans optimisation, ce que \`cc\` fait par défaut) et toute la fonction en \`-O2\`. Pas besoin de lire l'assembleur couramment${N}: \`(%rax)\` ou \`(%rdi)\` entre parenthèses désigne une case mémoire, ici \`p->compteur\`.`,
    },
    {
      type: 'prediction',
      id: 'o2-assembleur',
      terminal: 'bash',
      commande: ASM,
      placeholder: 'Combien de fois chaque version lit et écrit p->compteur',
      sortie: '-- O0, la boucle\n.L3:\n\tmovq\t-8(%rbp), %rax\n\tmovq\t(%rax), %rax\n\tleaq\t1(%rax), %rdx\n\tmovq\t-8(%rbp), %rax\n\tmovq\t%rdx, (%rax)\n\taddq\t$1, -16(%rbp)\n.L2:\n-- O2, toute la fonction\najouter:\n\tendbr64\n\tmovq\t8(%rdi), %rax\n\ttestq\t%rax, %rax\n\tjle\t.L2\n\taddq\t%rax, (%rdi)\n.L2:\n\txorl\t%eax, %eax\n\tret',
      surligner: ['movq\t(%rax), %rax', 'movq\t%rdx, (%rax)', 'addq\t%rax, (%rdi)'],
      explication: `En \`-O0\`, chaque tour de boucle lit le compteur (\`movq (%rax), %rax\`), calcule \`+ 1\` dans un autre registre (\`leaq\`), et le réécrit (\`movq %rdx, (%rax)\`)${N}: les trois actions, un million de fois. En \`-O2\`, la boucle a disparu. Le compilateur a le droit de supposer qu'aucun autre thread ne touche \`p->compteur\` pendant la boucle (le contraire serait une data race, donc un comportement indéfini)${N}: il remplace un million de \`+ 1\` par un seul \`compteur += n\`, \`addq %rax, (%rdi)\`. Chaque thread lit et écrit donc la case **une** fois, en quelques nanosecondes${N}: la fenêtre où l'autre thread peut s'intercaler est minuscule, mais elle existe. Un autre compilateur, une autre option ou une autre boucle peut donner un autre résultat.`,
      verif: { commande: ASM, attendu: '^-- O0, la boucle\\n\\.L3:\\n[\\s\\S]*?\\tmovq\\t%rdx, \\(%rax\\)\\n[\\s\\S]*?^-- O2, toute la fonction\\najouter:\\n(?:\\t.*\\n)*?\\taddq\\t%rax, \\(%rdi\\)\\n' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Leçon des deux expériences${N}: le résultat d'un programme ne dit pas s'il contient une data race. Dix sorties justes de suite ne prouvent rien${N}; il faut un outil qui regarde **les accès**, pas les valeurs. La feuille de correction cite helgrind et drd. La page [Les outils](/comprendre/philosophers/outils-data-races) apprend à lire leurs rapports${N}; la section suivante en montre un.`,
    },

    { type: 'titre', id: 'lire', texte: 'Lire aussi est une course' },
    {
      type: 'texte',
      texte: `Relis la définition${N}: «${N}the other one reads or modifies${N}». Il suffit qu'**un** des deux accès soit une écriture. Dans \`drapeau.c\`, un thread met un drapeau à 1, l'autre ne fait que le lire. Personne ne modifie la case deux fois, personne ne «${N}perd${N}» de valeur. helgrind, un outil de valgrind, suit chaque accès mémoire et chaque synchronisation entre threads${N}; on garde le résumé de son rapport.`,
    },
    {
      type: 'prediction',
      id: 'lecture-helgrind',
      terminal: 'bash',
      commande: DRAPEAU,
      placeholder: 'helgrind signale-t-il une erreur, et sur quel accès',
      sortie: 'Possible data race during read of size 4 by thread #3\nat regarder (drapeau.c:11)\nThis conflicts with a previous write of size 4 by thread #2\nat lever (drapeau.c:5)\nERROR SUMMARY: 1 errors from 1 contexts (suppressed: 0 from 0)',
      surligner: ['Possible data race during read of size 4', 'previous write of size 4'],
      explication: `Une erreur${N}: la **lecture** de la ligne 11 est en conflit avec l'**écriture** de la ligne 5, et rien ne les ordonne. Un \`int\` fait 4 octets, d'où \`size 4\`. Le thread qui lit peut voir 0 ou 1. Si le thread qui lit passe en premier, helgrind rapporte la même paire dans l'autre sens («${N}during write${N}», «${N}previous read${N}»)${N}: il signale le conflit quel que soit l'ordre réel, sans attendre qu'il cause un résultat faux.`,
      verif: { commande: DRAPEAU, attendu: '^Possible data race during (read|write) of size 4 by thread #\\d+\\nat (regarder|lever) \\(drapeau\\.c:\\d+\\)\\nThis conflicts with a previous (write|read) of size 4 by thread #\\d+\\nat (lever|regarder) \\(drapeau\\.c:\\d+\\)\\nERROR SUMMARY: 1 errors from 1 contexts' },
    },
    {
      type: 'texte',
      texte: `Ce qui échappe aux data races, ce sont les données qu'un seul thread touche${N}: les variables locales d'un thread, tant que leur adresse ne sort pas de ce thread, et les données que les threads ne font que lire, sans que personne ne les écrive pendant qu'ils tournent. Tout le reste doit être ordonné.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** \`man 7 pthreads\`${N}: les premiers paragraphes de DESCRIPTION, sur ce que les threads partagent. En ligne${N}: [pthreads(7)](https://manpages.ubuntu.com/manpages/jammy/man7/pthreads.7.html), et le [manuel de Helgrind](https://valgrind.org/docs/manual/hg-manual.html#hg-manual.data-races), section «${N}Detected errors: Data Races${N}» (en anglais${N}; version en ligne plus récente que la 3.18 du banc). En français, [Threads, mutex et programmation concurrente en C](https://www.codequoi.com/threads-mutex-et-programmation-concurrente-en-c/) sur codequoi montre le même compteur partagé.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'papier', texte: 'Entrelacer à la main' },
    {
      type: 'texte',
      texte: `Avant de relancer quoi que ce soit, prends un papier. Deux threads A et B font chacun \`compteur++\` une fois, en trois étapes${N}: lire, ajouter, écrire. Le compteur vaut 5 au départ. Écris un ordre des six étapes qui donne 7, puis un ordre qui donne 6. Combien d'ordres donnent 6${N}? Tu viens de jouer le rôle de l'ordonnanceur${N}: lui ne demande l'avis de personne.`,
    },

    { type: 'titre', id: 'helgrind', texte: 'helgrind sur le compteur' },
    {
      type: 'texte',
      texte: `Reprends \`compteur.c\`, compilé en \`-O0\` puis en \`-O2\` (celui qui affichait 2${N}000${N}000). Sous helgrind, 100 ajouts par thread suffisent${N}: l'outil ne compte pas sur une collision réelle, il regarde si les accès sont ordonnés. La sortie du programme et le rapport de helgrind sont séparés.`,
    },
    {
      type: 'prediction',
      id: 'helgrind-compteur',
      terminal: 'bash',
      commande: HELGRIND,
      placeholder: 'La valeur affichée, puis ce que dit helgrind',
      sortie: '-- O0\nattendu 200, obtenu 200\nPossible data race during read of size 8 by thread #3\nPossible data race during write of size 8 by thread #3\nERROR SUMMARY: 2 errors from 2 contexts (suppressed: 0 from 0)\n-- O2\nattendu 200, obtenu 200\nPossible data race during read of size 8 by thread #3\nPossible data race during write of size 8 by thread #3\nERROR SUMMARY: 2 errors from 2 contexts (suppressed: 0 from 0)',
      surligner: ['-- O0', 'ERROR SUMMARY: 2 errors'],
      explication: `Avec 100 ajouts, le résultat sort juste dans les deux versions, et helgrind signale pourtant deux erreurs sur \`p->compteur\` (un \`long\`, 8 octets) dans chacune${N}: la lecture et l'écriture d'un thread, en conflit avec celles de l'autre. Cette réponse ne dépend ni du nombre de cœurs ni de la chance. C'est ce que fait le correcteur${N}: «${N}In case of any data-race, the evaluation stops here.${N}» Le nombre exact d'erreurs peut varier avec l'ordre dans lequel helgrind voit passer les threads${N}; ce qui compte, c'est qu'il y en a.`,
      verif: { commande: HELGRIND, attendu: '(?<![\\s\\S])-- O0\\nattendu 200, obtenu \\d+\\n(?:Possible data race during (?:read|write) of size 8 by thread #\\d+\\n)+ERROR SUMMARY: [1-9]\\d* errors? from.*\\n-- O2\\nattendu 200, obtenu \\d+\\n(?:Possible data race during (?:read|write) of size 8 by thread #\\d+\\n)+ERROR SUMMARY: [1-9]\\d* errors? from' },
    },

    { type: 'titre', id: 'ton-code', texte: 'Sur ton propre code' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'La liste', texte: `Fais la liste de toutes les données que plus d'un thread lit ou écrit, \`main\` compris. Pour chacune${N}: qui l'écrit, qui la lit, et à quel moment du programme${N}? Une donnée oubliée dans cette liste est une data race possible.` },
        { titre: '« Je ne fais que lire »', texte: `Dans ta liste, cherche les données qu'un thread lit pendant qu'un autre peut les écrire. Qu'est-ce qui ordonne ces deux accès${N}? Si la réponse est «${N}en pratique, ils ne tombent jamais en même temps${N}», ce n'est pas un ordre.` },
        { titre: 'Les adresses', texte: `Pour chaque adresse passée à \`pthread_create\`, quelles cases deviennent accessibles au thread${N}? Une variable locale de \`main\` dont tu donnes l'adresse fait partie de la mémoire partagée.` },
        { titre: 'helgrind', texte: `Lance ton programme sous \`valgrind --tool=helgrind\`, avec peu de threads et un cas qui s'arrête seul. Le résumé doit dire \`ERROR SUMMARY: 0 errors\`. Chaque «${N}Possible data race${N}» donne deux lignes de ton code${N}: retrouve-les dans ta liste.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Deux threads ajoutent 1${N}000${N}000 chacun au même compteur, sans mutex. Que peut afficher le programme${N}?`,
      options: [
        `Toujours 2${N}000${N}000${N}: chaque thread fait bien ses 1${N}000${N}000 ajouts`,
        `Toujours 1${N}000${N}000${N}: un seul des deux threads arrive à écrire`,
        `Une valeur qui change, souvent sous 2${N}000${N}000`,
      ],
      bonne: 2,
      explication: `\`compteur++\` lit, ajoute, écrit${N}: deux threads qui lisent la même valeur perdent un ajout. Au banc, entre 1${N}000${N}000 et 1${N}750${N}000 environ, parfois 2${N}000${N}000 par hasard. Et la norme parle de comportement indéfini${N}: rien n'est promis.`,
      revoir: 'compteur',
    },
    {
      question: `Ton programme affiche le bon résultat dix fois de suite. Est-il sans data race${N}?`,
      options: [
        `Oui${N}: dix lancements justes de suite excluent une course`,
        `Impossible à dire${N}: il faut un outil`,
        `Oui, s'il est compilé en \`-O2\`, qui supprime la course`,
      ],
      bonne: 1,
      explication: `En \`-O2\`, \`compteur.c\` a affiché 2${N}000${N}000 à chaque lancement au banc, et helgrind y trouve au moins une erreur. Le résultat ne dit rien${N}; helgrind ou drd, oui.`,
      revoir: 'o2',
    },
    {
      question: `Un thread écrit un drapeau, un autre ne fait que le lire, rien ne les ordonne. Data race${N}?`,
      options: [
        `Non${N}: il faut deux threads qui écrivent la même case`,
        `Oui${N}: une écriture et une lecture suffisent`,
        `Seulement si le drapeau est un \`long\` de 8 octets`,
      ],
      bonne: 1,
      explication: `N1570, 5.1.2.4p4${N}: «${N}one of them modifies a memory location and the other one reads or modifies${N}». helgrind le signale sur \`drapeau.c\`.`,
      revoir: 'lire',
    },
    {
      question: `Une variable locale d'un thread, dont l'adresse n'est jamais donnée à un autre thread, peut-elle être dans une data race${N}?`,
      options: [
        `Non${N}: aucun autre thread ne peut l'atteindre`,
        `Oui, toutes les variables sont partagées entre threads`,
        `Oui, si elle est sur la pile`,
      ],
      bonne: 0,
      explication: `Chaque thread a sa pile. Une variable locale ne devient partagée que si son adresse sort du thread${N}: c'est ce qui arrive à \`valeur\` dans \`copie.c\`, ou à \`p\` dans \`compteur.c\`.`,
      revoir: 'partage',
    },
    {
      question: `Pourquoi le thread de \`copie.c\` et \`main\` ne sont-ils pas dans une data race sur \`valeur\`${N}?`,
      options: [
        `Le join ordonne les deux accès`,
        `Parce que \`valeur\` est une variable locale de \`main\`, sur sa pile`,
        `Parce que le thread écrit 42 avant que \`main\` ait le temps de lire`,
      ],
      bonne: 0,
      explication: `\`pthread_join\` garantit que le thread a fini${N}: son écriture «${N}happens before${N}» la lecture de \`main\`. Sans le join, ou en lisant avant, ce serait une data race, quelle que soit la vitesse du thread.`,
      revoir: 'definition',
    },
  ],
  defi: `Ton correcteur te demande d'ajouter un compteur du nombre total de messages affichés, que \`main\` lit et affiche à la fin. Avant de toucher au code, dis-lui qui écrira ce compteur, qui le lira, et ce qui ordonnera ces accès${N}; puis montre-lui que helgrind ne signale rien. Fais-le sans IA, en quelques minutes.`,
  precedent: { slug: 'threads', titre: 'Threads' },
  suivant: { slug: 'mutex', titre: 'Mutex' },
}
