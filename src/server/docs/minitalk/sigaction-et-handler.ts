// Page « sigaction et handler » : matiere dans docs/ressources/minitalk-carte.md, concept 4, sections 2.3 et 5 (experiences 07, 09 et 10 de l'annexe A).
// masque.c est une experience propre a cette page (pas dans la carte) : le handler de SIGUSR1 s'envoie SIGUSR2, avec et sans SIGUSR2 dans sa_mask.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Citations : sujet v5.0 au mot pres (carte 1.3) ; sigaction(2), signal(2) et signal(7) cites par les phrases de la carte ou relus sur manpages.ubuntu.com/jammy (5.10).
// Aucune page ne transmet de donnees par signaux : les programmes s'envoient des signaux a eux-memes, ou affichent qui les a signales (si_pid), sans jamais repondre.
// Aucune pause() qui attend un signal possiblement perdu : qui.c attend par sleep(1) en boucle bornee, interrompu.c recoit des SIGUSR1 jusqu'a sa fin. PID par reference arriere.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const MASQUE = `cd "$(mktemp -d)" && cat > masque.c <<'EOF'
#include <signal.h>
#include <stdio.h>
#include <unistd.h>

/* Une seule globale : [0] nombre d'evenements, puis les evenements.
   +sig : debut du handler de sig ; -sig : fin du handler de sig. */
static volatile sig_atomic_t	g_trace[5];

static void	noter(int sig)
{
	g_trace[++g_trace[0]] = sig;
	if (sig == SIGUSR1)
		kill(getpid(), SIGUSR2);
	g_trace[++g_trace[0]] = -sig;
}

static void	essai(const char *titre, int bloquer_usr2)
{
	struct sigaction	sa;
	int					i;

	sa.sa_handler = noter;
	sigemptyset(&sa.sa_mask);
	if (bloquer_usr2)
		sigaddset(&sa.sa_mask, SIGUSR2);
	sa.sa_flags = 0;
	sigaction(SIGUSR1, &sa, NULL);
	sigaction(SIGUSR2, &sa, NULL);
	g_trace[0] = 0;
	kill(getpid(), SIGUSR1);
	printf("%s :", titre);
	i = 1;
	while (i <= g_trace[0])
	{
		printf(" %s %s", g_trace[i] > 0 ? "debut" : "fin",
			g_trace[i] == SIGUSR1 || g_trace[i] == -SIGUSR1 ? "USR1" : "USR2");
		i++;
	}
	printf("\\n");
}

int	main(void)
{
	essai("sa_mask vide        ", 0);
	essai("sa_mask avec SIGUSR2", 1);
	return (0);
}
EOF
cc -Wall -Wextra -Werror masque.c -o masque && ./masque`

const DEUX_FOIS = `cd "$(mktemp -d)" && cat > deux_fois.c <<'EOF'
#include <signal.h>
#include <stdio.h>
#include <unistd.h>

static volatile sig_atomic_t	g_appels;

static void	noter(int sig)
{
	(void)sig;
	g_appels++;
}

/* Handler pose UNE fois avec signal(), puis deux SIGUSR1. */
int	main(void)
{
	signal(SIGUSR1, noter);
	kill(getpid(), SIGUSR1);
	kill(getpid(), SIGUSR1);
	printf("handler appele %d fois\\n", g_appels);
	return (0);
}
EOF
for std in "" "-std=c99 -D_POSIX_C_SOURCE=200809L"; do
	cc -Wall -Wextra -Werror $std deux_fois.c -o deux_fois || exit 1
	printf 'cc %s : ' "\${std:-(sans option)}"
	./deux_fois
	echo "status $?"
done`

const QUI = `cd "$(mktemp -d)" && cat > qui.c <<'EOF'
#include <signal.h>
#include <stdio.h>
#include <unistd.h>

/* Avec SA_SIGINFO, le handler recoit aussi une description du signal,
   dont le PID de l'expediteur. Le programme l'affiche, c'est tout.
   Une seule globale : [0] signaux recus, [1] PID du dernier expediteur. */
static volatile sig_atomic_t	g_qui[2];

static void	noter(int sig, siginfo_t *info, void *contexte)
{
	(void)sig;
	(void)contexte;
	g_qui[1] = info->si_pid;
	g_qui[0]++;
}

int	main(void)
{
	struct sigaction	sa;
	int					vus;
	int					attentes;

	sa.sa_sigaction = noter;
	sigemptyset(&sa.sa_mask);
	sa.sa_flags = SA_SIGINFO;
	sigaction(SIGUSR1, &sa, NULL);
	printf("pret\\n");
	fflush(stdout);
	vus = 0;
	attentes = 0;
	while (vus < 2 && attentes++ < 10)
	{
		sleep(1);
		if (g_qui[0] > vus)
		{
			vus = g_qui[0];
			printf("SIGUSR1 envoye par le PID %d\\n", g_qui[1]);
			fflush(stdout);
		}
	}
	return (0);
}
EOF
cc -Wall -Wextra -Werror qui.c -o qui || exit 1
echo "PID du shell : $$"
: > sortie
./qui > sortie & p=$!
timeout 10 sh -c 'until grep -q pret sortie; do sleep 0.1; done'
kill -USR1 $p
timeout 10 sh -c 'until grep -q envoye sortie; do sleep 0.1; done'
sh -c 'echo "PID du sh qui envoie : $$"; kill -USR1 '$p
wait $p
grep envoye sortie`

const INTERROMPU = `cd "$(mktemp -d)" && cat > interrompu.c <<'EOF'
#include <errno.h>
#include <signal.h>
#include <stdio.h>
#include <string.h>
#include <unistd.h>

static void	rien(int sig)
{
	(void)sig;
}

/* Sans argument : sa_flags = 0. Avec un argument : sa_flags = SA_RESTART. */
int	main(int argc, char **argv)
{
	struct sigaction	sa;
	unsigned int		reste;
	int					r;

	(void)argv;
	sa.sa_handler = rien;
	sigemptyset(&sa.sa_mask);
	sa.sa_flags = 0;
	if (argc > 1)
		sa.sa_flags = SA_RESTART;
	sigaction(SIGUSR1, &sa, NULL);
	printf("pret, sa_flags = %s\\n", argc > 1 ? "SA_RESTART" : "0");
	fflush(stdout);
	reste = sleep(5);
	printf("sleep(5) a rendu %u\\n", reste);
	r = usleep(3000000);
	printf("usleep(3000000) a rendu %d (%s)\\n", r, strerror(errno));
	r = pause();
	printf("pause() a rendu %d (%s)\\n", r, strerror(errno));
	return (0);
}
EOF
cc -Wall -Wextra -Werror interrompu.c -o interrompu || exit 1
for option in "" restart; do
	: > sortie
	./interrompu $option > sortie & p=$!
	(sleep 15; kill -KILL $p) 2>/dev/null & garde=$!
	timeout 10 sh -c 'until grep -q pret sortie; do sleep 0.1; done'
	for i in $(seq 12); do
		grep -q 'pause()' sortie && break; sleep 0.5; kill -USR1 $p 2>/dev/null
	done
	wait $p
	kill $garde 2>/dev/null
	cat sortie
done`

const INTERROMPU_SORTIE = 'pret, sa_flags = 0\nsleep(5) a rendu 4\nusleep(3000000) a rendu -1 (Interrupted system call)\npause() a rendu -1 (Interrupted system call)\npret, sa_flags = SA_RESTART\nsleep(5) a rendu 4\nusleep(3000000) a rendu -1 (Interrupted system call)\npause() a rendu -1 (Interrupted system call)'

const INTERROMPU_BLOC = 'sleep\\(5\\) a rendu [0-4]\\nusleep\\(3000000\\) a rendu -1 \\(Interrupted system call\\)\\npause\\(\\) a rendu -1 \\(Interrupted system call\\)'

export const sigactionEtHandler: DocsPage = {
  projet: 'minitalk',
  slug: 'sigaction-et-handler',
  titre: 'sigaction et handler',
  intro: `Après cette page, tu sauras poser un handler avec \`sigaction\`, remplir chaque champ de \`struct sigaction\` sans laisser de valeur au hasard, dire quels signaux attendent pendant un handler, pourquoi \`signal()\` ne se comporte pas pareil partout, comment savoir qui t'a envoyé un signal, et ce que deviennent \`sleep\`, \`usleep\` et \`pause\` quand un signal les interrompt.`,
  duree: '25 min avec les tests',
  prerequis: { slug: 'signaux-et-kill', titre: 'Les signaux et kill' },
  mans: ['man 2 sigaction', 'man 3 sigsetops', 'man 2 signal', 'man 7 signal'],
  comprendre: [
    { type: 'titre', id: 'handler', texte: 'Un handler, une fonction que le noyau appelle' },
    {
      type: 'texte',
      texte: `Un **handler** est une fonction de ton programme que le noyau fait exécuter quand un signal arrive. Ton programme ne l'appelle jamais lui-même${N}: il la **déclare**, puis continue. Quand le signal arrive, ce que faisait le programme est suspendu, n'importe où, le handler s'exécute, et le programme reprend là où il en était (\`man 7 signal\`, section «${N}Execution of signal handlers${N}»). Le compteur de la [Vue d'ensemble](/comprendre/minitalk/vue-ensemble) en a un${N}: la fonction \`noter\`. Le handler reçoit en argument le numéro du signal. Un seul handler peut donc servir pour SIGUSR1 et SIGUSR2${N}: il regarde \`sig\` pour savoir lequel est arrivé, comme \`noter\`. Et il doit être posé **avant** que le premier signal arrive${N}: sans handler, c'est l'action par défaut, et pour SIGUSR1 elle tue le programme (page [Les signaux et kill](/comprendre/minitalk/signaux-et-kill)).`,
    },

    { type: 'titre', id: 'struct', texte: 'La struct sigaction' },
    {
      type: 'texte',
      texte: `Le sujet autorise deux fonctions pour poser un handler, \`signal\` et \`sigaction\`. La seconde a ce prototype, dans \`<signal.h>\`${N}: \`int sigaction(int signum, const struct sigaction *act, struct sigaction *oldact)\`. Elle installe pour \`signum\` ce que décrit \`act\`${N}; «${N}If oldact is non-NULL, the previous action is saved in oldact${N}» (\`man 2 sigaction\`). Tout se joue dans la structure, dont trois champs t'intéressent${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'sa_handler ou sa_sigaction', texte: `La fonction à appeler. \`sa_handler\` prend un handler \`void f(int sig)\`. \`sa_sigaction\` prend un handler à trois arguments, \`void f(int sig, siginfo_t *info, void *contexte)\`, et ne sert que si \`sa_flags\` contient \`SA_SIGINFO\`. Jamais les deux${N}: «${N}On some architectures a union is involved: do not assign to both sa_handler and sa_sigaction.${N}»` },
        { titre: 'sa_mask', texte: `Les signaux **bloqués pendant le handler**${N}: s'ils arrivent pendant qu'il tourne, ils attendent qu'il ait fini. C'est un \`sigset_t\`, un ensemble de signaux qu'on vide avec \`sigemptyset\` puis qu'on remplit avec \`sigaddset\` (\`man 3 sigsetops\`), deux fonctions autorisées par le sujet.` },
        { titre: 'sa_flags', texte: `Des options, combinées avec \`|\`. Trois reviennent dans ces pages${N}: \`SA_SIGINFO\` (handler à trois arguments), \`SA_NODEFER\` (ne pas bloquer le signal lui-même pendant son handler) et \`SA_RESTART\` (relancer certains appels interrompus). \`0\` veut dire${N}: aucune option.` },
      ],
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Une \`struct sigaction\` déclarée dans une fonction est une variable locale${N}: tant que tu n'as rien écrit dedans, ses champs valent n'importe quoi. Un \`sa_mask\` jamais vidé peut bloquer des signaux au hasard, un \`sa_flags\` jamais écrit peut contenir \`SA_SIGINFO\` ou \`SA_NODEFER\` sans que tu le saches, et le comportement change d'une compilation à l'autre. Remplis **chaque** champ${N}: \`sigemptyset\` pour le masque, une valeur explicite pour \`sa_flags\`, ou toute la structure mise à zéro d'abord avec ta libft (\`ft_bzero\` ou \`ft_memset\`${N}; ceux de la libc ne sont pas dans la liste).`,
    },

    { type: 'titre', id: 'masque', texte: 'sa_mask : qui attend pendant le handler' },
    {
      type: 'texte',
      texte: `Pour voir le masque à l'œuvre sans rien envoyer de l'extérieur, ce programme s'envoie des signaux à lui-même. Un seul handler, \`noter\`, est posé pour SIGUSR1 et SIGUSR2${N}; il note dans la globale le **début** et la **fin** de chacun de ses appels. Pendant le handler de SIGUSR1, il s'envoie SIGUSR2. \`main\` affiche ensuite l'ordre des événements. Premier essai avec \`sa_mask\` vide, second avec SIGUSR2 dans \`sa_mask\`.`,
    },
    {
      type: 'prediction',
      id: 'sa-mask',
      terminal: 'bash',
      commande: MASQUE,
      placeholder: `Le handler de SIGUSR2 commence-t-il avant ou après la fin de celui de SIGUSR1${N}?`,
      sortie: 'sa_mask vide         : debut USR1 debut USR2 fin USR2 fin USR1\nsa_mask avec SIGUSR2 : debut USR1 fin USR1 debut USR2 fin USR2',
      surligner: ['debut USR1 debut USR2', 'fin USR1 debut USR2'],
      explication: `Avec un masque vide, SIGUSR2 n'est pas bloqué${N}: il interrompt le handler de SIGUSR1, qui est lui-même une interruption. Les handlers **s'emboîtent**, et le premier ne finit qu'après le second. Avec SIGUSR2 dans \`sa_mask\`, le signal reste en attente tant que le handler de SIGUSR1 tourne, et il est délivré dès que celui-ci rend la main. Le masque ne vaut que **pendant** le handler${N}: dans \`main\`, rien n'est bloqué. Avec les fonctions du sujet, c'est le seul moyen de **choisir** les signaux à bloquer${N}: \`sigprocmask\`, qui bloque n'importe où, n'est pas dans la liste.`,
      verif: { commande: MASQUE, attendu: '(?<![\\s\\S])sa_mask vide +: debut USR1 debut USR2 fin USR2 fin USR1\\nsa_mask avec SIGUSR2 : debut USR1 fin USR1 debut USR2 fin USR2\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Et si c'est **le même** signal qui revient pendant son handler${N}? \`man 2 sigaction\` le dit après la description de \`sa_mask\`${N}: «${N}In addition, the signal which triggered the handler will be blocked, unless the SA_NODEFER flag is used.${N}» Pendant le handler de SIGUSR1, un second SIGUSR1 attend donc toujours, même avec un masque vide. Ce qui arrive quand plusieurs attendent en même temps est l'objet de la page [Les signaux ne font pas la queue](/comprendre/minitalk/signaux-non-mis-en-file).`,
    },

    { type: 'titre', id: 'signal', texte: 'signal() et ses deux sémantiques' },
    {
      type: 'texte',
      texte: `\`signal(sig, f)\` est plus court${N}: pas de structure, seulement le signal et la fonction. Mais \`man 2 signal\` commence par prévenir que son comportement «${N}varies across UNIX versions${N}», et conclut${N}: «${N}Avoid its use: use sigaction(2) instead.${N}» La section «${N}Portability${N}» raconte pourquoi. Sous System V, après le premier signal, «${N}the disposition of the signal would be reset to SIG_DFL${N}»${N}: le handler est retiré et l'action par défaut revient. Sous BSD, il reste posé, et le signal est bloqué pendant le handler. La glibc donne la sémantique BSD «${N}as long as a suitable feature test macro is defined${N}», \`_DEFAULT_SOURCE\` depuis la glibc 2.19.`,
    },
    {
      type: 'texte',
      texte: `Ce programme pose un handler **une seule fois** avec \`signal\`, puis s'envoie deux SIGUSR1. Il est compilé deux fois${N}: avec \`cc\` sans option, comme dans ton Makefile, puis en demandant le C99 strict et POSIX seul.`,
    },
    {
      type: 'prediction',
      id: 'deux-fois',
      terminal: 'bash',
      commande: DEUX_FOIS,
      placeholder: `Combien d'appels du handler dans chaque cas, et quel status${N}?`,
      sortie: 'cc (sans option) : handler appele 2 fois\nstatus 0\ncc -std=c99 -D_POSIX_C_SOURCE=200809L : status 138',
      surligner: ['handler appele 2 fois', 'status 138'],
      explication: `Sans option, \`cc\` définit \`_DEFAULT_SOURCE\`${N}: sémantique BSD, le handler reste posé et compte les deux signaux. Avec \`-std=c99 -D_POSIX_C_SOURCE=200809L\`, \`_DEFAULT_SOURCE\` n'est plus défini${N}: sémantique System V. Le premier SIGUSR1 appelle le handler, qui est retiré du même coup${N}; le second trouve l'action par défaut et tue le programme avant le \`printf\`. 138, c'est 128 + 10, comme dans la page précédente. Sur macOS, les deux compilations donnent 2 appels${N}: toujours BSD. Le même code source change de comportement selon une option de compilation, sans aucun avertissement. \`sigaction\` n'a pas ce problème${N}: c'est toi qui écris chaque champ. \`signal\` reste autorisé${N}; si tu le choisis, sache dire en soutenance quelle sémantique tu obtiens, et pourquoi.`,
      verif: { commande: DEUX_FOIS, attendu: '(?<![\\s\\S])cc \\(sans option\\) : handler appele 2 fois\\nstatus 0\\ncc -std=c99 -D_POSIX_C_SOURCE=200809L : status 138\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'qui', texte: 'SA_SIGINFO : qui a envoyé le signal' },
    {
      type: 'texte',
      texte: `Avec \`SA_SIGINFO\` dans \`sa_flags\` et le handler dans \`sa_sigaction\`, le noyau passe au handler un \`siginfo_t\` qui décrit le signal. \`man 2 sigaction\` en liste les champs${N}; l'un d'eux, \`si_pid\`, est le PID de l'expéditeur${N}: «${N}Signals sent with kill(2) and sigqueue(3) fill in si_pid and si_uid.${N}»`,
    },
    {
      type: 'texte',
      texte: `Ce programme note \`si_pid\` dans sa globale, et \`main\` l'affiche. Il ne répond à personne et n'envoie aucun signal. Il attend avec \`sleep(1)\` dans une boucle (un signal attrapé interrompt \`sleep\`, et \`main\` relit la globale) et s'arrête de lui-même après deux signaux, ou après dix secondes. Le shell affiche son propre PID, envoie un SIGUSR1, attend que la première ligne soit écrite, puis fait envoyer le second par un \`sh\`, un autre processus, qui affiche aussi son PID.`,
    },
    {
      type: 'prediction',
      id: 'si-pid',
      terminal: 'bash',
      commande: QUI,
      placeholder: `Quels PID le programme affiche-t-il${N}?`,
      sortie: 'PID du shell : 1\nPID du sh qui envoie : 20\nSIGUSR1 envoye par le PID 1\nSIGUSR1 envoye par le PID 20',
      surligner: ['envoye par le PID 1', 'envoye par le PID 20'],
      explication: `Chaque ligne affichée reprend le PID de celui qui a appelé \`kill\`${N}: d'abord le shell (son \`kill\` est un builtin, c'est donc lui l'expéditeur), puis le \`sh\`. Dans le conteneur du banc, le shell est le premier processus, d'où le PID 1${N}; chez toi, les deux nombres seront autres, et différents à chaque lancement. Un handler peut donc savoir **qui** lui a envoyé le signal. Une limite, tirée de \`man 7 signal\`${N}: si un signal standard est déjà en attente quand le même arrive, «${N}the process will receive the information associated with the first instance${N}»${N}; le \`si_pid\` du second est perdu. La page [Les signaux ne font pas la queue](/comprendre/minitalk/signaux-non-mis-en-file) explique quand cela arrive.`,
      verif: { commande: QUI, attendu: '(?<![\\s\\S])PID du shell : (\\d+)\\nPID du sh qui envoie : (\\d+)\\nSIGUSR1 envoye par le PID \\1\\nSIGUSR1 envoye par le PID \\2\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'interrompu', texte: 'Un handler interrompt les attentes' },
    {
      type: 'texte',
      texte: `Les trois fonctions d'attente du sujet, \`sleep\`, \`usleep\` et \`pause\`, ne vont pas forcément au bout. Si un handler s'exécute pendant qu'elles attendent, elles rendent la main dès qu'il a fini. Ce programme pose un handler qui ne fait **rien**, puis enchaîne \`sleep(5)\`, \`usleep(3000000)\` et \`pause()\`, en affichant ce que rend chacune. Le shell lui envoie un SIGUSR1 toutes les 0,5 s, jusqu'à ce qu'il ait fini. Il est lancé deux fois${N}: avec \`sa_flags\` à 0, puis à \`SA_RESTART\`.`,
    },
    {
      type: 'prediction',
      id: 'attentes-interrompues',
      terminal: 'bash',
      commande: INTERROMPU,
      placeholder: `Que rend chaque attente, et SA_RESTART change-t-il quelque chose${N}?`,
      sortie: INTERROMPU_SORTIE,
      surligner: ['sleep(5) a rendu 4', 'Interrupted system call'],
      explication: `Les trois attentes, prévues pour 8 secondes et plus (\`pause\` attend sans limite), durent environ 1,5 s en tout. \`sleep\` rend le nombre de **secondes restantes**${N}: il a été interrompu au bout d'une demi-seconde, il en restait 4 et des poussières. \`usleep\` et \`pause\` rendent -1, avec \`errno\` à EINTR («${N}Interrupted system call${N}»). Et \`SA_RESTART\` n'y change rien${N}: \`man 7 signal\` range \`pause\` et \`usleep\` parmi les appels «${N}never restarted after being interrupted by a signal handler, regardless of the use of SA_RESTART${N}». \`sleep\`, lui, ne rend pas d'erreur${N}: il rend le nombre de secondes restantes (\`man 3 sleep\`, RETURN VALUE), avec ou sans \`SA_RESTART\`. Cette option relance d'autres appels, comme un \`read\` sur un terminal. Retiens surtout${N}: un \`usleep\` peut finir **bien avant** son délai, et rien dans ce qu'il rend ne dit combien de temps il a vraiment attendu. Sur macOS, \`sleep(5)\` rend 5 au lieu de 4. Sur une machine très chargée, le premier signal peut partir plus tard, et \`sleep\` rendre moins que 4.`,
      verif: { commande: INTERROMPU, attendu: `(?<![\\s\\S])pret, sa_flags = 0\\n${INTERROMPU_BLOC}\\npret, sa_flags = SA_RESTART\\n${INTERROMPU_BLOC}\\s*(?![\\s\\S])` },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `\`pause()\` attend **le prochain** signal. S'il est arrivé juste avant l'appel, déjà traité par le handler, \`pause\` attend le suivant, peut-être pour toujours. C'est pour ça que ce programme reçoit des SIGUSR1 jusqu'à sa fin, et que \`qui.c\` attend avec \`sleep(1)\`. La page [Se synchroniser](/comprendre/minitalk/synchronisation-accuse-reception) revient sur cette course.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'terminal', texte: 'Dans ton terminal' },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Terminal 1 : lance le programme',
          texte: `Recopie \`qui.c\` dans un dossier à toi, change le \`10\` de la boucle en \`60\` pour avoir le temps (il s'arrête quand même après deux signaux), et compile-le avec \`cc -Wall -Wextra -Werror qui.c -o qui\`. Il affiche \`pret\`, puis attend. Il ne dit pas son PID${N}: cherche-le depuis l'autre terminal.`,
          commande: { terminal: 'terminal 1', commande: './qui' },
        },
        {
          titre: 'Terminal 2 : envoie-lui SIGUSR1',
          texte: `\`pgrep -x qui\` donne son PID, \`echo $$\` le tien${N}; remplace PID par le premier. Avant d'appuyer sur Entrée, écris le PID que le terminal 1 va afficher. Recommence depuis un troisième terminal${N}: l'affichage change-t-il${N}?`,
          commande: { terminal: 'terminal 2', commande: 'kill -USR1 PID' },
        },
      ],
    },

    { type: 'titre', id: 'modifier', texte: 'Modifie les expériences' },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'masque.c avec signal()',
          texte: `Recopie \`masque.c\` et écris ta prédiction avant de compiler. Remplace les deux appels à \`sigaction\` par \`signal(SIGUSR1, noter)\` et \`signal(SIGUSR2, noter)\`, sans toucher au reste. Avec la sémantique BSD, quel signal est bloqué pendant le handler${N}? Les deux lignes affichées sont-elles encore différentes${N}?`,
          commande: { terminal: 'bash', commande: 'cc -Wall -Wextra -Werror masque.c -o masque && ./masque' },
        },
        {
          titre: 'deux_fois.c avec sigaction',
          texte: `Recopie \`deux_fois.c\`. Remplace \`signal\` par \`sigaction\` (structure remplie entièrement, \`sa_flags\` à 0), puis recompile avec \`-std=c99 -D_POSIX_C_SOURCE=200809L\`. Le status 138 revient-il${N}?`,
          commande: { terminal: 'bash', commande: 'cc -Wall -Wextra -Werror -std=c99 -D_POSIX_C_SOURCE=200809L deux_fois.c -o deux_fois && ./deux_fois; echo "status $?"' },
        },
      ],
    },
  ],
  verifie: [
    {
      question: `Pendant le handler de SIGUSR1, un second SIGUSR1 arrive. Le handler est-il rappelé tout de suite${N}?`,
      options: [`Oui, les handlers s'emboîtent toujours`, `Non${N}: le signal qui a déclenché le handler est bloqué pendant celui-ci, sauf avec SA_NODEFER`, `Non${N}: le second SIGUSR1 est détruit`],
      bonne: 1,
      explication: `«${N}the signal which triggered the handler will be blocked, unless the SA_NODEFER flag is used${N}». Il attend la fin du handler. Ce qui se passe s'il en arrive plusieurs est dans la page [Les signaux ne font pas la queue](/comprendre/minitalk/signaux-non-mis-en-file).`,
      revoir: 'masque',
    },
    {
      question: `Que faut-il pour que le handler reçoive le PID de l'expéditeur${N}?`,
      options: [`Le handler dans \`sa_sigaction\`, et \`SA_SIGINFO\` dans \`sa_flags\``, `Le handler dans \`sa_handler\`, et \`SA_RESTART\` dans \`sa_flags\``, `Appeler \`getpid()\` dans le handler`],
      bonne: 0,
      explication: `Avec \`SA_SIGINFO\`, le handler reçoit un \`siginfo_t\`, dont \`si_pid\` est rempli pour un signal envoyé par \`kill\`. \`getpid()\` rend le PID du programme lui-même.`,
      revoir: 'qui',
    },
    {
      question: `\`usleep(500000)\` est interrompu par un handler au bout de 0,1 s. Que rend-il${N}?`,
      options: [`0, après avoir attendu les 0,5 s quand même`, `400000, le temps restant`, `-1, avec \`errno\` à EINTR`],
      bonne: 2,
      explication: `\`usleep\` rend -1 et EINTR, et n'est jamais relancé, même avec \`SA_RESTART\`. C'est \`sleep\` qui rend le temps restant, en secondes.`,
      revoir: 'interrompu',
    },
    {
      question: `Pourquoi \`man 2 signal\` conseille-t-il \`sigaction\`${N}?`,
      options: [`Parce que \`signal\` est plus lent`, `Parce que le comportement de \`signal\` dépend du système et des options de compilation`, `Parce que \`signal\` ne marche pas avec SIGUSR1`],
      bonne: 1,
      explication: `Le même \`deux_fois.c\` compte 2 appels avec \`cc\` seul, et meurt au second signal (status 138) avec \`-std=c99 -D_POSIX_C_SOURCE=200809L\`${N}: le handler a été retiré après le premier.`,
      revoir: 'signal',
    },
    {
      question: `\`struct sigaction sa;\` dans \`main\`, puis seulement \`sa.sa_handler = f;\` avant \`sigaction\`. Qu'y a-t-il dans \`sa_mask\` et \`sa_flags\`${N}?`,
      options: [`Des zéros${N}: le compilateur les initialise`, `N'importe quoi${N}: c'est une variable locale jamais remplie`, `Les valeurs par défaut de \`sigaction\``],
      bonne: 1,
      explication: `Une variable locale non initialisée contient ce qui traînait en mémoire. \`sigemptyset\` pour le masque, une valeur explicite pour \`sa_flags\`, ou la structure mise à zéro avec ta libft.`,
      revoir: 'struct',
    },
  ],
  defi: `Ton correcteur te demande que le serveur affiche, au début de chaque message reçu, le PID du client qui l'envoie. Fais-le dans ton minitalk, sans IA, et chronomètre-toi${N}: le PID affiché est-il bien celui de ton client (vérifie-le avec \`pgrep\` ou un \`echo $$\`), et le serveur affiche-t-il toujours les messages correctement, plusieurs clients à la suite${N}?`,
  precedent: { slug: 'signaux-et-kill', titre: 'Les signaux et kill' },
  suivant: { slug: 'handler-async-signal-safe', titre: 'Ce qu\'un handler peut faire' },
}
