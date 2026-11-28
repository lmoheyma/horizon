// Page « Ce qu'un handler peut faire » : matiere dans docs/ressources/minitalk-carte.md, concept 5, sections 2.3 et 5.A.5-7 (experiences 06 et 16 de l'annexe A).
// attente.c (06) pose son handler avec sigaction ; la garde « sleep 5 ; kill -KILL » remplace le kill -0 de la carte (stable sous charge). clang 14 du banc amd64 supprime la boucle comme clang 14 arm64 et Apple clang 17.
// errno.c est propre a cette page (pas dans la carte) : un write qui echoue dans le handler ecrase l'errno de main. sig_atomic_t = int de 4 octets au banc (sizeof, SIG_ATOMIC_MAX).
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, clang 14, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Citations : signal-safety(7) lu dans manpages 5.10-1ubuntu1 extrait au banc ; N1570 7.14p2 et 7.14.1.1p5 par les phrases de la carte, 6.8.5p6 (boucle supposee finir) relu dans N1570, hors carte.
// Aucune page ne transmet de donnees par signaux : les handlers posent un drapeau, comptent ou appellent write ; aucun ne decale de bits ni ne reconstruit d'octet.
// non_sur.c (16) est non deterministe et peut bloquer : `verif: null`, et la commande montree porte sa propre garde (kill -KILL apres 20 s, attente de « pret » bornee).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

// Meme source pour gcc et clang : sans -D AVEC_VOLATILE, g_recu est un simple int.
const ATTENTE_C = `#include <signal.h>
#include <unistd.h>

#ifdef AVEC_VOLATILE
static volatile sig_atomic_t	g_recu;
#else
static int						g_recu;
#endif

static void	noter(int sig)
{
	(void)sig;
	g_recu = 1;
}

int	main(void)
{
	struct sigaction	sa;

	sa.sa_handler = noter;
	sigemptyset(&sa.sa_mask);
	sa.sa_flags = 0;
	sigaction(SIGUSR1, &sa, NULL);
	if (write(1, "pret\\n", 5) < 0)
		return (1);
	while (!g_recu)
		;
	if (write(1, "signal vu, fin\\n", 15) < 0)
		return (1);
	return (0);
}
`

const ATTENTE = `cd "$(mktemp -d)" && cat > attente.c <<'EOF'
${ATTENTE_C}EOF
for v in "" "-D AVEC_VOLATILE"; do
	cc -Wall -Wextra -Werror -O2 $v attente.c -o attente || exit 1
	: > sortie
	./attente > sortie & p=$!
	timeout 10 sh -c 'until grep -q pret sortie; do sleep 0.1; done'
	kill -USR1 $p
	(sleep 5; kill -KILL $p) 2>/dev/null & garde=$!
	wait $p; st=$?
	kill $garde 2>/dev/null
	if [ $st -eq 137 ]; then
		echo "-O2 \${v:-sans volatile} : toujours dans la boucle 5 s apres le signal"
	else
		echo "-O2 \${v:-sans volatile} : $(tail -1 sortie)"
	fi
done`

const CLANG = `cd "$(mktemp -d)" && cat > attente.c <<'EOF'
${ATTENTE_C}EOF
clang -Wall -Wextra -Werror -O2 attente.c -o attente || exit 1
timeout 5 ./attente
echo "status $?, sans aucun signal"`

const ERRNO = `cd "$(mktemp -d)" && cat > errno.c <<'EOF'
#include <errno.h>
#include <signal.h>
#include <stdio.h>
#include <string.h>
#include <unistd.h>

static volatile sig_atomic_t	g_vu;

/* Le handler appelle write, qui echoue ici : errno change. */
static void	ecrire(int sig)
{
	int	sauve;

	(void)sig;
	sauve = errno;
	if (write(-1, "?", 1) < 0)
		g_vu = 1;
#ifdef RESTAURER
	errno = sauve;
#else
	(void)sauve;
#endif
}

int	main(void)
{
	struct sigaction	sa;

	sa.sa_handler = ecrire;
	sigemptyset(&sa.sa_mask);
	sa.sa_flags = 0;
	sigaction(SIGUSR1, &sa, NULL);
	if (kill(99999999, 0) < 0)
	{
		kill(getpid(), SIGUSR1);
		printf("kill a echoue : %s\\n", strerror(errno));
	}
	return (0);
}
EOF
for v in "" "-D RESTAURER"; do
	cc -Wall -Wextra -Werror $v errno.c -o errno || exit 1
	printf '%s -> ' "\${v:-sans restaurer}"
	./errno
done`

const NON_SUR = `cd "$(mktemp -d)" && cat > non_sur.c <<'EOF'
#include <signal.h>
#include <stdio.h>
#include <unistd.h>

/* A NE PAS FAIRE : printf dans le handler, pendant que main fait printf. */
static void	bavard(int sig)
{
	(void)sig;
	printf("[handler]\\n");
}

int	main(void)
{
	long	i;

	signal(SIGUSR1, bavard);
	printf("pret\\n");
	fflush(stdout);
	i = 0;
	while (i < 3000000)
		printf("main %ld\\n", i++);
	return (0);
}
EOF
cat > rafale.c <<'EOF'
#include <signal.h>
#include <stdlib.h>

int	main(int argc, char **argv)
{
	int	n;

	if (argc != 3)
		return (1);
	n = atoi(argv[2]);
	while (n-- > 0)
		if (kill(atoi(argv[1]), SIGUSR1) < 0)
			return (0);
	return (0);
}
EOF
cc -Wall -Wextra -Werror non_sur.c -o non_sur && cc -Wall -Wextra -Werror rafale.c -o rafale || exit 1
./non_sur > sortie & p=$!
(sleep 20; kill -KILL $p) 2>/dev/null & garde=$!
for i in $(seq 100); do grep -q pret sortie && break; sleep 0.1; done
./rafale $p 200000
wait $p; echo "status $?"
kill $garde 2>/dev/null
echo "lignes main : $(grep -c '^main [0-9]*$' sortie) pour 3000000"
echo "lignes [handler] : $(grep -c '^\\[handler\\]$' sortie)"
echo "lignes abimees : $(grep -vc -e '^main [0-9]*$' -e '^\\[handler\\]$' -e '^pret$' sortie)"`

export const handlerAsyncSignalSafe: DocsPage = {
  projet: 'minitalk',
  slug: 'handler-async-signal-safe',
  titre: 'Ce qu\'un handler peut faire',
  intro: `Après cette page, tu sauras quelles fonctions du sujet un handler peut appeler sans risque, pourquoi \`printf\` n'en fait pas partie, ce que \`volatile\` et \`sig_atomic_t\` changent pour le compilateur, ce que le standard C garantit vraiment, pourquoi sauvegarder \`errno\`, et comment justifier ta globale en soutenance.`,
  duree: '25 min avec les tests',
  prerequis: { slug: 'sigaction-et-handler', titre: 'sigaction et handler' },
  mans: ['man 7 signal-safety', 'man 2 sigaction', 'man 7 signal'],
  comprendre: [
    { type: 'titre', id: 'interrompre', texte: 'Un handler tombe n\'importe où' },
    {
      type: 'texte',
      texte: `La page [sigaction et handler](/comprendre/minitalk/sigaction-et-handler) l'a montré${N}: quand un signal arrive, ton programme est suspendu **entre deux instructions**, le handler s'exécute, puis le programme reprend. Entre deux instructions, c'est n'importe où${N}: au milieu d'un \`malloc\`, qui est en train de mettre à jour ses listes de blocs libres, ou au milieu d'un \`printf\`, qui a rempli la moitié de son tampon. Si le handler rappelle la même fonction, il la trouve dans un état à moitié modifié.`,
    },
    {
      type: 'texte',
      texte: `\`man 7 signal-safety\` prend justement l'exemple de stdio, la bibliothèque de \`printf\`, «${N}all of whose functions are not async-signal-safe${N}». Ses fonctions gardent un tampon et des compteurs qui disent où elles en sont. «${N}Suppose that the main program is in the middle of a call to a stdio function such as printf(3) where the buffer and associated variables have been partially updated. If, at that moment, the program is interrupted by a signal handler that also calls printf(3), then the second call to printf(3) will operate on inconsistent data, with unpredictable results.${N}» Le tampon de stdio est expliqué dans la page [Écrire avec write et compter](/comprendre/ft_printf/ecrire-et-compter) de ft_printf.`,
    },
    {
      type: 'texte',
      texte: `Le man propose deux issues. Soit le handler n'appelle que des fonctions **async-signal-safe**, «${N}one that can be safely called from within a signal handler${N}», et reste lui-même réentrant vis-à-vis des globales du programme principal, soit le programme principal bloque les signaux pendant qu'il appelle une fonction dangereuse ou touche une globale que le handler utilise aussi. Il ajoute que la seconde est difficile dans un programme un peu complexe, «${N}so the first choice is taken${N}». Pour toi, la question est vite réglée${N}: bloquer les signaux n'importe où demande \`sigprocmask\`, qui n'est pas dans la liste du sujet.`,
    },

    { type: 'titre', id: 'liste', texte: 'Les fonctions async-signal-safe' },
    {
      type: 'texte',
      texte: `POSIX fixe une liste de fonctions qui doivent être sûres dans un handler${N}; \`man 7 signal-safety\` la donne en entier. Croisée avec les fonctions autorisées du sujet, elle donne ceci${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Sûres', texte: `\`write\`, \`kill\`, \`getpid\`, \`pause\`, \`sleep\`, \`sigaction\`, \`signal\`, \`sigemptyset\` et \`sigaddset\` sont dans la liste. \`write\` est donc le seul moyen d'afficher quelque chose depuis un handler sans risque.` },
        { titre: 'Pas sûres', texte: `\`malloc\`, \`free\`, \`exit\`, \`usleep\` et \`printf\` n'y sont pas. Pour \`exit\`, c'est parce qu'il vide les tampons de stdio avant de quitter${N}; sa variante \`_exit\` est dans la liste, mais pas dans les fonctions autorisées.` },
        { titre: 'Tes fonctions à toi', texte: `\`ft_printf\` et les fonctions de ta libft ne sont dans aucune liste. Une fonction à toi est sûre si tout ce qu'elle appelle l'est, et si elle ne touche aucune variable \`static\` ou globale qu'une exécution interrompue aurait laissée à moitié à jour${N}: c'est une déduction tirée du man, à appliquer à ton code. Un \`ft_printf\` qui garde un tampon \`static\` ou appelle \`malloc\` ne passe pas${N}; un \`ft_putnbr_fd\` qui n'appelle que \`write\` passe.` },
        { titre: 'errno', texte: `Même une fonction sûre peut changer \`errno\`. Le man le dit dans sa section «${N}errno${N}»${N}: le lire et l'écrire est sûr «${N}provided that the signal handler saves errno on entry and restores its value before returning${N}». La section «${N}errno, la globale que tu ne vois pas${N}», plus bas, le montre.` },
      ],
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `La liste dit ce qu'un handler **peut** appeler, pas ce qu'il **doit** faire${N}: ce que ton serveur ou ton client fait dans son handler reste une question de conception, que cette page ne tranche pas.`,
    },

    { type: 'titre', id: 'printf', texte: 'printf dans un handler' },
    {
      type: 'texte',
      texte: `Voici le danger en vrai, à ne **pas** reproduire dans ton projet. Le handler de \`non_sur.c\` appelle \`printf\`, pendant que \`main\` écrit 3${N}000${N}000 lignes \`main N\` avec \`printf\`. Un second programme, \`rafale\`, lui envoie 200${N}000 SIGUSR1 aussi vite qu'il peut. Le shell compte ensuite les lignes \`main\` (il devrait y en avoir exactement 3${N}000${N}000), les lignes \`[handler]\`, et les lignes qui ne ressemblent à aucune des deux. Une garde tue le programme au bout de 20 s s'il reste bloqué.`,
    },
    {
      type: 'prediction',
      id: 'non-sur',
      terminal: 'bash',
      commande: NON_SUR,
      placeholder: `Combien de lignes main, et des lignes abîmées${N}?`,
      sortie: 'status 0\nlignes main : 3000340 pour 3000000\nlignes [handler] : 4914\nlignes abimees : 3',
      surligner: ['3000340 pour 3000000', 'lignes abimees : 3'],
      explication: `340 lignes \`main\` de trop, et 3 lignes coupées en deux${N}: le \`printf\` du handler a travaillé sur un tampon que celui de \`main\` était en train de remplir. Les lignes en trop font penser que des morceaux du tampon ont été écrits deux fois${N}; c'est une lecture du résultat, pas une trace observée. Lancé une seconde fois, le même programme a donné 3${N}000${N}000 lignes et aucune ligne abîmée${N}: rien ne garantit que le problème se voie. Sur un Linux arm64 et sur macOS, le programme ne finit pas du tout${N}: il reste bloqué sur un futex, un verrou interne de la libc (lequel exactement n'est pas établi), et c'est la garde qui le tue (status 137). Il y a aussi bien moins de lignes \`[handler]\` que de signaux envoyés${N}: la page suivante explique pourquoi.`,
      verif: null,
      noteVerif: `non déterministe, et peut bloquer en natif : jamais en vérification (carte §2.3 et §5.A.5). Au banc amd64 (Rosetta), deux essais : 3000340 lignes main, 4914 [handler], 3 abîmées, status 0 ; puis 3000000, 4496, 0, status 0. La carte a observé le blocage (futex) en arm64 natif et sur macOS.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Un \`printf\` (ou un \`ft_printf\` à tampon) dans ton handler peut passer tous tes tests et casser en soutenance, sur un message plus long ou une autre machine. Le résultat dépend de l'endroit exact où tombe le signal${N}: un essai qui marche ne prouve rien. Les programmes de ces pages appellent \`printf\` seulement dans \`main\`, jamais dans un handler.`,
    },

    { type: 'titre', id: 'volatile', texte: 'volatile : le compilateur ne voit pas le handler' },
    {
      type: 'texte',
      texte: `Deuxième danger, celui-là côté compilateur. \`attente.c\` attend un signal dans une boucle vide, \`while (!g_recu) ;\`, et son handler met \`g_recu\` à 1. Il est compilé avec gcc en \`-O2\` deux fois${N}: avec \`g_recu\` déclarée \`int\`, puis \`volatile sig_atomic_t\`. Au banc, \`cc\` est gcc${N}; sur macOS, \`cc\` est clang, qui se comporte autrement (voir plus bas), et la commande \`timeout\` n'existe pas. Le shell attend \`pret\`, envoie SIGUSR1, puis laisse 5 s au programme pour finir${N}; passé ce délai, une garde le tue.`,
    },
    {
      type: 'prediction',
      id: 'sans-volatile',
      terminal: 'bash',
      commande: ATTENTE,
      placeholder: `Le programme sort-il de la boucle dans chaque cas${N}?`,
      sortie: '-O2 sans volatile : toujours dans la boucle 5 s apres le signal\n-O2 -D AVEC_VOLATILE : signal vu, fin',
      surligner: ['toujours dans la boucle', 'signal vu, fin'],
      explication: `Sans \`volatile\`, le handler a bien mis \`g_recu\` à 1, mais la boucle ne la relit jamais. gcc regarde \`main\`${N}: rien dans la boucle ne modifie \`g_recu\`, et il ignore qu'une autre fonction peut s'exécuter au milieu. Il lit donc la variable **une fois**, avant la boucle, et transforme le reste en boucle sans fin. Avec \`volatile\`, chaque tour relit la variable en mémoire, et le programme voit le signal. Sans \`-O2\`, la première version marcherait${N}: c'est l'optimisation de gcc qui révèle le problème, pas le code qui change. Avec clang (le \`cc\` de macOS), les deux lignes affichent \`signal vu, fin\`${N}: la suite explique pourquoi ce n'est pas une bonne nouvelle.`,
      verif: { commande: ATTENTE, attendu: '(?<![\\s\\S])-O2 sans volatile : toujours dans la boucle 5 s apres le signal\\n-O2 -D AVEC_VOLATILE : signal vu, fin\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Le même source, sans \`volatile\`, compilé cette fois avec clang (la version 14 du banc), et lancé **sans lui envoyer aucun signal**${N}:`,
    },
    {
      type: 'prediction',
      id: 'clang',
      terminal: 'bash',
      commande: CLANG,
      placeholder: `Que fait le programme si personne ne lui envoie de signal${N}?`,
      sortie: 'pret\nsignal vu, fin\nstatus 0, sans aucun signal',
      surligner: ['signal vu, fin'],
      explication: `Le programme annonce un signal qu'il n'a jamais reçu. clang a fait l'inverse de gcc${N}: il a **supprimé** la boucle. Le standard C l'y autorise en deux temps. Lire \`g_recu\` une seule fois est permis parce que le handler touche une variable qui n'est pas \`volatile sig_atomic_t\`, ce qui rend le comportement indéfini (N1570 7.14.1.1p5, plus bas). Et une boucle dont la condition n'est pas une constante, qui ne fait aucune entrée-sortie, ne touche aucun objet \`volatile\` et ne fait ni synchronisation ni opération atomique «${N}may be assumed by the implementation to terminate${N}» (N1570 6.8.5p6)${N}: la boucle vide qui reste peut disparaître. Deux compilateurs, deux symptômes opposés${N}: l'un ne finit jamais, l'autre n'attend pas. Apple clang, sur macOS, donne le même résultat que clang 14. Avec \`volatile\`, la boucle lit un objet \`volatile\` à chaque tour, et ni l'un ni l'autre n'a le droit d'y toucher.`,
      verif: { commande: CLANG, attendu: '(?<![\\s\\S])pret\\nsignal vu, fin\\nstatus 0, sans aucun signal\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'sig-atomic', texte: 'sig_atomic_t, et ce que le standard garantit' },
    {
      type: 'texte',
      texte: `\`volatile\` règle la question du compilateur, pas celle de la lecture à moitié faite. Une variable de plusieurs octets peut être écrite en deux fois${N}; si le signal tombe entre les deux, \`main\` lit un mélange de l'ancienne et de la nouvelle valeur. \`sig_atomic_t\`, déclaré dans \`<signal.h>\`, est l'entier fait pour ça${N}: le standard le décrit comme le type d'un objet «${N}that can be accessed as an atomic entity, even in the presence of asynchronous interrupts${N}» (N1570 7.14p2). Lu ou écrit d'un seul coup, jamais à moitié.`,
    },
    {
      type: 'texte',
      texte: `Le standard C est très restrictif sur ce que le handler peut toucher (N1570 7.14.1.1p5)${N}: le comportement est indéfini si le handler accède à un objet de durée de stockage statique (une variable globale ou \`static\`, en C11 aussi un objet propre à un thread) qui n'est pas un atomique sans verrou, «${N}other than by assigning a value to an object declared as volatile sig_atomic_t${N}». Seule l'**affectation** est garantie, \`g_recu = 1\`. POSIX ajoute la liste des fonctions sûres, mais ne change rien à cette règle sur les variables.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Les compteurs de la [Vue d'ensemble](/comprendre/minitalk/vue-ensemble) et de [sigaction et handler](/comprendre/minitalk/sigaction-et-handler) font \`g_compte[0]++\` ou \`g_qui[0]++\` dans le handler. Incrémenter **lit** la variable avant de l'écrire${N}: c'est plus que ce que le texte du standard garantit. Ça marche au banc, et c'est un usage très répandu${N}; mais si tu veux rester dans ce que le standard promet, la forme la plus sûre reste l'affectation. Même prudence pour la plage${N}: \`sig_atomic_t\` vaut un \`int\` avec la glibc, mais le standard ne lui garantit que de -127 à 127 (ou de 0 à 255). Un compteur qui monte haut n'est pas portable en théorie.`,
    },

    { type: 'titre', id: 'errno', texte: 'errno, la globale que tu ne vois pas' },
    {
      type: 'texte',
      texte: `\`errno\` se comporte comme une variable globale que la libc met à jour quand un appel échoue. Si un signal tombe juste après un échec dans \`main\`, et que le handler appelle une fonction qui échoue à son tour, \`main\` lira l'erreur du handler. \`errno.c\` le provoque à coup sûr${N}: \`kill(99999999, 0)\` échoue (aucun processus ne porte ce numéro), puis le programme s'envoie SIGUSR1, ce qui fait tomber le handler pile entre l'échec et la lecture d'\`errno\`. Le handler appelle \`write\` sur un fd invalide, qui échoue aussi. Compilé deux fois${N}: le handler restaure \`errno\` ou non.`,
    },
    {
      type: 'prediction',
      id: 'errno-ecrase',
      terminal: 'bash',
      commande: ERRNO,
      placeholder: `Quel message d'erreur main affiche-t-il dans chaque cas${N}?`,
      sortie: 'sans restaurer -> kill a echoue : Bad file descriptor\n-D RESTAURER -> kill a echoue : No such process',
      surligner: ['Bad file descriptor', 'No such process'],
      explication: `Sans restauration, \`main\` affiche l'erreur de \`write\` (EBADF, «${N}Bad file descriptor${N}») au lieu de celle de \`kill\` (ESRCH, «${N}No such process${N}»)${N}: le handler a écrasé \`errno\`. En le sauvegardant à l'entrée et en le remettant avant de rendre la main, le handler ne laisse aucune trace. \`write\` est pourtant une fonction sûre${N}: async-signal-safe ne veut pas dire «${N}sans effet sur errno${N}». Ici, le signal tombe au bon endroit parce que le programme se l'envoie${N}; un vrai signal peut tomber là par hasard, une fois sur des milliers.`,
      verif: { commande: ERRNO, attendu: '(?<![\\s\\S])sans restaurer -> kill a echoue : Bad file descriptor\\n-D RESTAURER -> kill a echoue : No such process\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'globale', texte: 'Une globale, et sa justification' },
    {
      type: 'texte',
      texte: `Le sujet${N}: «${N}You are allowed to use one global variable per program (one for the client and one for the server), but its usage must be justified.${N}» La feuille de correction publique (capture du 23 décembre 2022) ajoute «${N}Only one global variable per program is allowed, or no global. Ask for explanations.${N}» On te demandera donc **pourquoi** elle existe.`,
    },
    {
      type: 'texte',
      texte: `Le raisonnement tient au handler. Il ne reçoit que le numéro du signal (et, avec \`SA_SIGINFO\`, un \`siginfo_t\`)${N}; il ne rend rien, et c'est le noyau qui l'appelle, pas ton code. En pratique, la façon simple de laisser une trace au reste du programme est une variable qui survit à l'appel, visible du handler et de \`main\`${N}: une globale, que le sujet autorise pour cela. Cette justification est une déduction, pas une phrase du sujet${N}: formule-la avec tes mots. Le sujet ne dit rien d'une globale \`static\`${N}; par prudence, compte-la comme une globale.`,
    },
    {
      type: 'texte',
      texte: `Ce qui précède dit quel type lui donner pour rester dans ce que le standard garantit${N}: \`volatile sig_atomic_t\`, et le handler qui l'affecte. Un handler qui pose un drapeau ou note un numéro de signal, puis rend la main, reste court${N}; \`main\` lit la variable et fait le vrai travail, avec les fonctions qu'il veut. Plus le handler en fait, plus il touche de choses que \`main\` peut être en train de modifier. Le sujet dit une variable${N}; il ne dit pas ce qu'il en est d'un tableau ou d'une structure. Demande à ton correcteur, ne le suppose pas.`,
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Prépare une phrase pour «${N}Ask for explanations${N}»${N}: ce que ta globale contient, qui l'écrit, qui la lit, et pourquoi elle ne pouvait pas être locale. minishell a une règle voisine, plus stricte, pour la même raison${N}: voir [Signals](/comprendre/minishell/signals).`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'man', texte: 'Lire la liste toi-même' },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Ouvre le man',
          texte: `Dans le tableau, cherche \`write\`, \`kill\` et \`sleep\`, puis \`printf\`, \`malloc\`, \`usleep\` et \`exit\`. Tape \`/\` suivi du nom pour chercher, \`n\` pour l'occurrence suivante. Trouve aussi la section «${N}errno${N}».`,
          commande: { terminal: 'bash', commande: 'man 7 signal-safety' },
        },
        {
          titre: 'Regarde la boucle de gcc',
          texte: `Recopie \`attente.c\` sans \`volatile\`, compile-le en \`-O2 -c\` et désassemble \`main\`. Cherche un \`mov\` qui lit \`g_recu\`, un \`test\`, puis un \`jmp\` qui saute sur **sa propre adresse**, au banc \`74: jmp 74 <main+0x74>\`. Ajoute \`volatile\` et recommence${N}: où est passée la lecture${N}? Avec clang ou sur macOS, tu ne trouveras pas de boucle du tout.`,
          commande: { terminal: 'bash', commande: 'cc -O2 -c attente.c && objdump -d --no-show-raw-insn attente.o | sed -n \'/<main>/,/^$/p\'' },
        },
      ],
    },

    { type: 'titre', id: 'ton-handler', texte: 'Relis ton propre handler' },
    {
      type: 'texte',
      texte: `Quand tu auras écrit les handlers de ton client et de ton serveur, relis-les avec ces questions, une par une. Ne cherche pas la réponse ici${N}: elle est dans ton code et dans \`man 7 signal-safety\`.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Les appels', texte: `Liste chaque fonction que ton handler appelle, puis chaque fonction qu'elles appellent à leur tour, jusqu'à la libc. Chacune est-elle dans la liste, ou à toi et sans état caché${N}?` },
        { titre: 'Les variables', texte: `Quelles variables ton handler lit ou écrit${N}? Sont-elles toutes \`volatile sig_atomic_t\`${N}? Lesquelles \`main\` modifie-t-il aussi, et que se passe-t-il si le signal tombe au milieu${N}?` },
        { titre: 'errno', texte: `Une des fonctions appelées peut-elle échouer, et donc changer \`errno\`${N}? \`main\` lit-il \`errno\` quelque part${N}?` },
        { titre: 'La compilation', texte: `Ton programme marche-t-il encore compilé en \`-O2\`, et avec clang${N}? S'il attend dans une boucle, relis le type de la variable qu'il teste.` },
      ],
    },
  ],
  verifie: [
    {
      question: `\`malloc\` peut-il être appelé sans risque dans un handler${N}?`,
      options: [`Oui${N}: c'est une fonction autorisée par le sujet`, `Non${N}: il n'est pas dans la liste de \`man 7 signal-safety\``, `Oui, si \`sa_flags\` contient \`SA_RESTART\``],
      bonne: 1,
      explication: `Autorisé par le sujet ne veut pas dire sûr dans un handler. Si le signal tombe pendant un \`malloc\` de \`main\`, un second \`malloc\` trouve ses structures à moitié modifiées. \`free\` non plus n'est pas dans la liste.`,
      revoir: 'liste',
    },
    {
      question: `\`static int g_recu;\`, mise à 1 par le handler, et \`while (!g_recu) ;\` dans \`main\`, compilé avec gcc en \`-O2\`. Que se passe-t-il après le signal${N}?`,
      options: [`Le programme reste dans la boucle${N}: gcc a lu la variable une seule fois, avant la boucle`, `Le programme sort de la boucle, comme sans \`-O2\``, `Le programme plante${N}: la variable n'est pas atomique`],
      bonne: 0,
      explication: `gcc ne voit rien qui modifie \`g_recu\` dans la boucle et ignore le handler${N}: la boucle devient sans fin. Avec \`volatile\`, chaque tour relit la variable. clang, lui, supprime la boucle.`,
      revoir: 'volatile',
    },
    {
      question: `Ton handler appelle \`printf\`, et tes dix essais ont tous affiché le bon message. Qu'en conclure${N}?`,
      options: [`Que \`printf\` est sûr dans ce handler`, `Qu'il est sûr tant que le handler reste court`, `Rien${N}: le problème dépend de l'endroit où tombe le signal, et peut ne jamais se voir en essai`],
      bonne: 2,
      explication: `\`non_sur.c\` a donné des lignes en double et abîmées au premier essai, rien au second, et bloque sur d'autres machines. stdio n'est pas async-signal-safe${N}: un essai qui passe ne prouve rien.`,
      revoir: 'printf',
    },
    {
      question: `Que garantit le standard C quand un handler touche une variable globale${N}?`,
      options: [`Tout accès, pourvu que la variable soit \`volatile\``, `L'affectation d'une valeur à une variable \`volatile sig_atomic_t\``, `La lecture et l'écriture de n'importe quel \`int\``],
      bonne: 1,
      explication: `N1570 7.14.1.1p5${N}: «${N}other than by assigning a value to an object declared as volatile sig_atomic_t${N}». Un \`n++\` lit la variable en plus${N}: c'est au-delà du texte, même si ça marche au banc.`,
      revoir: 'sig-atomic',
    },
    {
      question: `Pourquoi un handler qui appelle \`write\` devrait-il sauvegarder et restaurer \`errno\`${N}?`,
      options: [`Parce que \`write\` n'est pas async-signal-safe`, `Parce que le noyau remet \`errno\` à zéro à chaque signal`, `Parce que \`write\` peut échouer et écraser l'erreur que \`main\` allait lire`],
      bonne: 2,
      explication: `\`write\` est sûr, mais il change \`errno\` quand il échoue. Dans \`errno.c\`, \`main\` affiche «${N}Bad file descriptor${N}» au lieu de «${N}No such process${N}» quand le handler ne restaure pas \`errno\`.`,
      revoir: 'errno',
    },
    {
      question: `En soutenance, on te demande pourquoi ton serveur a une globale. Quelle réponse tient${N}?`,
      options: [`Le handler ne reçoit que le signal${N}: il lui faut une variable que \`main\` voit aussi`, `Le sujet impose d'en avoir une, au client comme au serveur`, `Une globale est plus rapide à lire qu'une variable locale`],
      bonne: 0,
      explication: `Le sujet l'autorise sans l'imposer (la fiche dit «${N}or no global${N}»), à condition de la justifier. La raison vient du handler, que le noyau appelle sans autre argument.`,
      revoir: 'globale',
    },
  ],
  defi: `Ton correcteur te demande que le serveur affiche, à la fin de chaque message, le nombre de signaux qu'il a reçus pour ce message, sans ajouter de deuxième globale et sans appeler \`ft_printf\` dans un handler. Fais-le dans ton minitalk, sans IA, et chronomètre-toi${N}: ton handler touche-t-il toujours seulement des \`volatile sig_atomic_t\`, et le serveur reçoit-il encore dix messages à la suite sans être relancé${N}?`,
  precedent: { slug: 'sigaction-et-handler', titre: 'sigaction et handler' },
  suivant: { slug: 'signaux-non-mis-en-file', titre: 'Les signaux ne font pas la queue' },
}
