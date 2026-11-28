// Page « Se synchroniser » : matiere dans docs/ressources/minitalk-carte.md, concept 8, sections 1.3, 1.4, 2.1, 2.3 et 5.B.1 a 5.B.3 (resultats des experiences 07 et 15 de l'annexe A, rappeles sans programme).
// Propres a cette page (pas dans la carte) : compte.c gele par SIGSTOP pendant 5 envois espaces (le delai cote expediteur ne dit rien du recepteur) et course.c (la fenetre entre le test et pause(), forcee par un kill vers soi-meme).
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier). Les deux verif sont deterministes : le gel est attendu dans /proc avant les envois, et la fenetre de course.c ne depend d'aucun ordonnanceur.
// course.c en mode pause bloque a coup sur : il tourne sous `timeout 5`, et la verif lit le status 124. Aucune autre attente sans borne.
// Citations : sujet v5.0 au mot pres (carte 1.2 a 1.4) ; la fiche (capture du 2022-12-23, carte 2.1) est etiquetee ; usleep(3), pause(2), signal(7) par les phrases de la carte ou relues sur manpages.ubuntu.com/jammy (5.10).
// Limite anti-corrige (rulings 5.B.1 a 5.B.3) : aucune valeur de usleep, aucun programme qui transmet des donnees, aucune reponse a « quand envoyer le signal suivant ? » ; le droit du serveur a signaler le client est dit tel quel, sans conseil.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const GELE = `cd "$(mktemp -d)" && cat > compte.c <<'EOF'
#include <signal.h>
#include <stdio.h>
#include <unistd.h>

/* Une seule globale : [0] SIGUSR1 recus, [1] fin demandee. */
static volatile sig_atomic_t	g_compte[2];

static void	noter(int sig)
{
	if (sig == SIGUSR1)
		g_compte[0]++;
	else
		g_compte[1] = 1;
}

int	main(void)
{
	struct sigaction	sa;

	sa.sa_handler = noter;
	sigemptyset(&sa.sa_mask);
	sa.sa_flags = 0;
	sigaction(SIGUSR1, &sa, NULL);
	sigaction(SIGTERM, &sa, NULL);
	printf("pret\\n");
	fflush(stdout);
	while (!g_compte[1])
		sleep(1);
	printf("SIGUSR1 recus : %d\\n", g_compte[0]);
	return (0);
}
EOF
cc -Wall -Wextra -Werror compte.c -o compte || exit 1
: > sortie
./compte > sortie & p=$!
timeout 10 sh -c 'until grep -q pret sortie; do sleep 0.1; done'
kill -STOP $p
timeout 10 sh -c 'until grep -q "^State:.*T" /proc/'$p'/status; do sleep 0.1; done'
for i in 1 2 3 4 5; do kill -USR1 $p; sleep 0.2; done
kill -CONT $p
sleep 0.2
kill -TERM $p; wait $p
echo "5 envoyes pendant le gel, $(grep recus sortie)"`

const COURSE = `cd "$(mktemp -d)" && cat > course.c <<'EOF'
#include <signal.h>
#include <stdio.h>
#include <string.h>
#include <unistd.h>

static volatile sig_atomic_t	g_recu;

static void	noter(int sig)
{
	(void)sig;
	g_recu = 1;
}

/* ./course pause ou ./course sleep : la meme attente, deux fonctions. */
int	main(int argc, char **argv)
{
	struct sigaction	sa;
	int					tours;

	sa.sa_handler = noter;
	sigemptyset(&sa.sa_mask);
	sa.sa_flags = 0;
	sigaction(SIGUSR1, &sa, NULL);
	tours = 0;
	while (!g_recu)
	{
		/* La fenetre : apres le test, avant l'attente. Le programme s'y
		   envoie SIGUSR1 lui-meme, a la place d'un expediteur exterieur. */
		kill(getpid(), SIGUSR1);
		printf("tour %d : signal recu, g_recu = %d, j'attends\\n", ++tours, g_recu);
		fflush(stdout);
		if (argc > 1 && strcmp(argv[1], "pause") == 0)
			pause();
		else
			sleep(1);
	}
	printf("fini apres %d tour\\n", tours);
	return (0);
}
EOF
cc -Wall -Wextra -Werror course.c -o course || exit 1
for f in sleep pause; do
	echo "--- ./course $f"
	timeout 5 ./course $f
	echo "status $?"
done`

const FENETRE = `cat > fenetre.c <<'EOF'
#include <signal.h>
#include <stdio.h>
#include <unistd.h>

static volatile sig_atomic_t	g_recu;

static void	noter(int sig)
{
	(void)sig;
	g_recu = 1;
}

/* La fenetre entre le test et pause() elargie a 10 secondes. */
int	main(void)
{
	signal(SIGUSR1, noter);
	printf("PID %d\\n", getpid());
	while (!g_recu)
	{
		printf("teste : rien recu, j'appelle pause() dans 10 s\\n");
		fflush(stdout);
		sleep(10);
		printf("j'appelle pause()\\n");
		fflush(stdout);
		pause();
	}
	printf("fini\\n");
	return (0);
}
EOF
cc -Wall -Wextra -Werror fenetre.c -o fenetre && ./fenetre`

const DODO = `cat > dodo.c <<'EOF'
#include <stdlib.h>
#include <unistd.h>

/* ./dodo N D : N appels a usleep(D), rien d'autre. */
int	main(int argc, char **argv)
{
	int	n;

	if (argc != 3)
		return (1);
	n = atoi(argv[1]);
	while (n-- > 0)
		usleep(atoi(argv[2]));
	return (0);
}
EOF
cc -Wall -Wextra -Werror dodo.c -o dodo && time ./dodo 1000 D`

export const synchronisationAccuseReception: DocsPage = {
  projet: 'minitalk',
  slug: 'synchronisation-accuse-reception',
  titre: 'Se synchroniser',
  intro: `Après cette page, tu sauras pourquoi attendre un temps fixe entre deux signaux est un pari, ce qu'un signal fait à un \`usleep\` en cours, comment \`pause()\` peut attendre un signal déjà arrivé, et ce que le bonus appelle accusé de réception. La page pose la question de la synchronisation${N}; elle ne la résout pas.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'signaux-non-mis-en-file', titre: 'Les signaux ne font pas la queue' },
  mans: ['man 2 pause', 'man 3 usleep', 'man 3 sleep', 'man 7 signal'],
  comprendre: [
    { type: 'titre', id: 'probleme', texte: 'Le problème : envoyer quand' },
    {
      type: 'texte',
      texte: `La page [Les signaux ne font pas la queue](/comprendre/minitalk/signaux-non-mis-en-file) l'a mesuré${N}: 1${N}000 \`kill\` envoyés d'affilée n'arrivent pas tous. Un signal qui tombe pendant qu'un autre du même type attend se fond avec lui. Le compteur de la [Vue d'ensemble](/comprendre/minitalk/vue-ensemble), lui, recevait tout${N}: ses signaux étaient espacés de 0,2 s. Cette page regarde ce que valent les outils d'attente du sujet${N}: \`usleep\`, \`sleep\` et \`pause\`.`,
    },

    { type: 'titre', id: 'delai-fixe', texte: 'Un délai fixe est un pari' },
    {
      type: 'texte',
      texte: `L'idée la plus simple${N}: après chaque signal, l'expéditeur attend un temps fixe, puis envoie le suivant. Le problème est dans les deux mots. **Fixe**${N}: \`man 3 usleep\` promet une attente «${N}for (at least) usec microseconds${N}», allongée selon l'activité du système et «${N}the granularity of system timers${N}». Au banc d'Horizon, une VM Docker, aucun \`usleep\` ne dure moins d'environ une milliseconde, quelle que soit la valeur demandée${N}; sur un Mac, le même appel dure bien moins. C'est un ordre de grandeur du banc, pas la durée du cluster. La même valeur ne donne donc pas le même temps d'une machine à l'autre.`,
    },
    {
      type: 'texte',
      texte: `**Attendre**, ensuite${N}: le délai se mesure chez l'expéditeur, alors que ce qui compte se passe chez le récepteur. A-t-il eu la main${N}? Le délai ne le dit pas. Pour le voir, ce programme compte ses SIGUSR1, comme celui de la Vue d'ensemble. Le shell le **gèle** avec SIGSTOP, attend que \`/proc\` confirme qu'il est arrêté (état \`T\`), lui envoie 5 SIGUSR1 espacés de 0,2 s, le même écart qui suffisait dans la Vue d'ensemble, puis le relance avec SIGCONT. SIGSTOP exagère ce qui arrive en petit chaque fois que le récepteur n'a pas la main${N}: machine chargée, autre programme sur le processeur.`,
    },
    {
      type: 'prediction',
      id: 'gele',
      terminal: 'bash',
      commande: GELE,
      placeholder: `Combien de SIGUSR1 le programme compte-t-il${N}?`,
      sortie: '5 envoyes pendant le gel, SIGUSR1 recus : 1',
      surligner: ['SIGUSR1 recus : 1'],
      explication: `L'expéditeur a respecté son délai, cinq fois. Mais pendant ce temps, le récepteur ne tournait pas${N}: le premier SIGUSR1 est resté en attente, et les quatre suivants sont tombés dans la même case. Au réveil, un seul appel au handler. Sur un vrai poste, rien ne gèle ton programme aussi longtemps${N}; mais personne ne te garantit qu'il aura la main dans le temps que ton délai lui laisse. Un délai est un pari sur la vitesse de l'autre${N}: trop court, des signaux se perdent quand la machine est chargée${N}; trop long, le message devient lent, et le sujet fixe un plafond (la page [Octets et bits](/comprendre/minitalk/octets-et-bits) le chiffre). \`/proc\` n'existe que sous Linux${N}: sur macOS, ce test ne marche pas tel quel.`,
      verif: { commande: GELE, attendu: '(?<![\\s\\S])5 envoyes pendant le gel, SIGUSR1 recus : 1\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'interrompu', texte: 'Un usleep interrompu' },
    {
      type: 'texte',
      texte: `Un délai a un second défaut, quand le programme qui attend reçoit lui-même des signaux. La page [sigaction et handler](/comprendre/minitalk/sigaction-et-handler) l'a montré${N}: un \`usleep\` de 3 secondes, coupé par un SIGUSR1 au bout d'une demi-seconde, rend -1 avec \`errno\` à EINTR, et \`SA_RESTART\` n'y change rien. \`man 7 signal\` range \`usleep\` et \`pause\` parmi les appels «${N}never restarted after being interrupted by a signal handler, regardless of the use of SA_RESTART${N}». \`sleep\` rend le nombre de secondes restantes, \`usleep\` seulement -1${N}: il ne dit pas combien de temps il a vraiment attendu.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Conséquence${N}: dans un programme qui reçoit des signaux, un \`usleep\` n'est pas un délai **minimal**. Chaque handler qui s'exécute pendant l'attente la termine. Si ton programme compte sur «${N}j'ai attendu au moins tant${N}», vérifie ce que rend \`usleep\`, et demande-toi ce que ton programme fait quand l'attente s'arrête trop tôt.`,
    },

    { type: 'titre', id: 'course', texte: 'Je vérifie, puis j\'attends' },
    {
      type: 'texte',
      texte: `Troisième fonction d'attente de la liste${N}: \`pause()\`. \`man 2 pause\`${N}: «${N}pause() causes the calling process (or thread) to sleep until a signal is delivered that either terminates the process or causes the invocation of a signal-catching function.${N}» Le handler note l'arrivée dans une globale, et le programme fait${N}: tant que la globale dit «${N}rien reçu${N}», \`pause()\`. Ça a l'air juste. Dessine la frise sur papier avant de lire la suite${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: '1. Le test', texte: `Le programme lit la globale${N}: elle vaut 0, rien reçu. Il décide d'attendre.` },
        { titre: '2. Le signal', texte: `Le signal arrive **maintenant**, entre le test et l'appel. Le handler s'exécute et met la globale à 1. Personne ne la relit.` },
        { titre: '3. L\'appel', texte: `Le programme appelle \`pause()\`, qui attend le **prochain** signal. Celui qu'il attendait est déjà passé. Combien de temps attend-il${N}?` },
      ],
    },
    {
      type: 'texte',
      texte: `Avec un expéditeur extérieur, le signal tombe rarement dans cette fenêtre, de quelques instructions${N}: le bug apparaît une fois sur mille, ou en soutenance. Pour la voir à chaque fois, ce programme s'envoie SIGUSR1 **lui-même**, exactement entre le test et l'attente. Un \`kill\` vers soi-même d'un signal non bloqué est traité avant que \`kill\` rende la main (POSIX, programme à un seul thread)${N}: le handler a donc déjà tourné quand le programme attend. La même boucle est lancée deux fois, avec \`sleep(1)\` puis avec \`pause()\`, chacune sous \`timeout 5\`, qui tue le programme au bout de 5 secondes et rend alors 124.`,
    },
    {
      type: 'prediction',
      id: 'course-pause',
      terminal: 'bash',
      commande: COURSE,
      placeholder: `Quel status pour chaque version, et pourquoi${N}?`,
      sortie: '--- ./course sleep\ntour 1 : signal recu, g_recu = 1, j\'attends\nfini apres 1 tour\nstatus 0\n--- ./course pause\ntour 1 : signal recu, g_recu = 1, j\'attends\nstatus 124',
      surligner: ['g_recu = 1, j\'attends', 'status 124'],
      explication: `Dans les deux cas, la globale vaut déjà 1 au moment d'attendre. \`sleep(1)\` dort sa seconde, rend la main, et la boucle relit la globale${N}: fini. \`pause()\`, lui, attend un signal qui ne viendra plus${N}; sans \`timeout\`, le programme dormirait pour toujours, sans consommer de processeur, et sans erreur. C'est la course «${N}je vérifie puis j'attends${N}»${N}: entre le test et l'attente, le monde a changé. Pourquoi la plupart des programmes de ces pages attendent-ils avec \`sleep(1)\` en boucle${N}? Pour ne jamais rester bloqués. La fonction faite pour attendre sans cette course, \`sigsuspend\`, n'est pas dans la liste du sujet.`,
      verif: { commande: COURSE, attendu: '(?<![\\s\\S])--- \\./course sleep\\ntour 1 : signal recu, g_recu = 1, j\'attends\\nfini apres 1 tour\\nstatus 0\\n--- \\./course pause\\ntour 1 : signal recu, g_recu = 1, j\'attends\\nstatus 124\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'accuse', texte: 'Ce que le bonus appelle accusé de réception' },
    {
      type: 'texte',
      texte: `Le chapitre VII du sujet${N}: «${N}The server must acknowledge each received message by sending a signal to the client.${N}» La feuille de correction (capture du 23 décembre 2022, antérieure à la 5.0) l'évalue en Yes/No${N}: «${N}The server acknowledges every message received by sending back a signal to the client.${N}» Lis bien l'unité${N}: «${N}each received message${N}», un accusé **par message**. Le client apprend ainsi que le serveur a reçu sa chaîne entière.`,
    },
    {
      type: 'texte',
      texte: `Pour envoyer un signal au client, le serveur a besoin de son PID. La page [sigaction et handler](/comprendre/minitalk/sigaction-et-handler) a montré où un handler le trouve${N}: \`si_pid\`, avec \`SA_SIGINFO\`.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Le client du bonus **reçoit** un signal. Ce que la page [Les signaux et kill](/comprendre/minitalk/signaux-et-kill) a montré pour le serveur vaut pour lui${N}: sans handler posé, SIGUSR1 et SIGUSR2 tuent le programme.`,
    },

    { type: 'titre', id: 'questions', texte: 'Les questions qui restent' },
    {
      type: 'texte',
      texte: `Ces questions sont le cœur du projet. La page ne les résout pas${N}: écris tes réponses sur papier avant d'écrire du code, puis confronte-les aux expériences ci-dessus.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Un signal trop tôt', texte: `Dans le bonus, que se passe-t-il si le signal du serveur arrive au client avant que celui-ci ait posé son handler${N}?` },
        { titre: 'Un client qui disparaît', texte: `Si le client est tué au milieu d'un message, dans quel état est le serveur quand le client suivant commence${N}?` },
        { titre: 'Attendre sans rater', texte: `Ton programme attend-il quelque part avec \`pause()\`${N}? Que se passe-t-il si le signal attendu tombe juste avant l'appel${N}?` },
        { titre: 'Le signal suivant', texte: `Le client vient d'envoyer un signal. Quand peut-il envoyer le suivant${N}?` },
      ],
    },
  ],
  essaie: [
    { type: 'titre', id: 'fenetre', texte: 'Élargir la fenêtre' },
    {
      type: 'texte',
      texte: `Ce programme ouvre une fenêtre de 10 secondes entre son test et son \`pause()\`. Il pose son handler avec \`signal\` pour faire court${N}; la page [sigaction et handler](/comprendre/minitalk/sigaction-et-handler) dit pourquoi ton projet préférera \`sigaction\`. Lance-le dans un premier terminal, dans un dossier à toi.`,
    },
    { type: 'commande', terminal: 'terminal 1', commande: FENETRE },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Dans la fenêtre', texte: `Pendant les 10 secondes, envoie-lui un SIGUSR1 depuis un second terminal, avec le PID affiché. Avant d'appuyer sur Entrée, écris ce que tu attends. Le programme finit-il${N}? S'il reste bloqué, \`Ctrl-C\` l'arrête.`, commande: { terminal: 'terminal 2', commande: 'kill -USR1 PID' } },
        { titre: 'Après la fenêtre', texte: `Relance-le, et attends cette fois la ligne \`j'appelle pause()\` avant d'envoyer le signal. Qu'est-ce qui change${N}? Le signal a-t-il été reçu dans les deux cas${N}?` },
      ],
    },

    { type: 'titre', id: 'mesurer', texte: 'Mesurer usleep chez toi' },
    {
      type: 'texte',
      texte: `Ce programme fait 1${N}000 \`usleep\` d'affilée, rien d'autre. Remplace \`D\` par une valeur de ton choix, puis divise le temps \`real\` affiché par 1${N}000${N}: combien dure vraiment un appel, comparé à ce que tu as demandé${N}? Essaie plusieurs valeurs, puis la même sur un autre poste, dans une VM ou sur ton ordinateur${N}: les rapports sont-ils les mêmes${N}?`,
    },
    { type: 'commande', terminal: 'bash', commande: DODO },
    {
      type: 'texte',
      texte: `Recommence pendant qu'un autre programme occupe le processeur (une compilation, un \`yes > /dev/null\` que tu arrêtes ensuite avec \`Ctrl-C\`). Ce que tu mesures là, c'est la marge que prendrait un délai fixe${N}: est-elle la même pour ton correcteur${N}?`,
    },
  ],
  verifie: [
    {
      question: `\`usleep(d)\` dure-t-il exactement d microsecondes${N}?`,
      options: [
        `Oui, c'est sa définition`,
        `Au moins d, souvent plus selon la machine${N}; et moins si un handler l'interrompt`,
        `Jamais plus de d${N}: il rend la main au plus tard à la fin du délai`,
      ],
      bonne: 1,
      explication: `«${N}for (at least) usec microseconds${N}», allongé par «${N}the granularity of system timers${N}»${N}; et un handler qui s'exécute pendant l'attente la termine, avec -1 et EINTR.`,
      revoir: 'delai-fixe',
    },
    {
      question: `Un programme gelé par SIGSTOP reçoit 5 SIGUSR1 espacés de 0,2 s, puis SIGCONT. Combien de fois son handler est-il appelé${N}?`,
      options: [`5 fois${N}: l'expéditeur a laissé 0,2 s entre chaque`, `1 fois${N}: les 5 signaux sont tombés dans la même case en attente`, `0 fois${N}: les signaux envoyés à un programme arrêté sont détruits`],
      bonne: 1,
      explication: `Le délai se mesure chez l'expéditeur. Le récepteur ne tournait pas${N}: le premier SIGUSR1 attendait encore quand les autres sont arrivés.`,
      revoir: 'delai-fixe',
    },
    {
      question: `\`pause()\` peut-il attendre indéfiniment alors que le signal attendu a déjà été reçu${N}?`,
      options: [`Non${N}: \`pause()\` voit les signaux déjà reçus`, `Non${N}: le handler réveille toujours le prochain \`pause()\``, `Oui${N}: s'il est arrivé entre le test de la globale et l'appel à \`pause()\``],
      bonne: 2,
      explication: `\`pause()\` attend le **prochain** signal. \`course.c\` le montre${N}: la globale vaut 1, et \`pause()\` attend jusqu'au \`timeout\`.`,
      revoir: 'course',
    },
    {
      question: `Que demande le bonus à propos de l'accusé de réception${N}?`,
      options: [`Un signal du serveur au client pour chaque message reçu`, `Un signal du serveur au client une seule fois, à son lancement`, `Un signal du client au serveur à la fin de chaque message`],
      bonne: 0,
      explication: `«${N}The server must acknowledge each received message by sending a signal to the client.${N}» Du serveur vers le client, par message.`,
      revoir: 'accuse',
    },
    {
      question: `Pour envoyer l'accusé du bonus, où le serveur trouve-t-il le PID du client${N}?`,
      options: [`Dans \`si_pid\`, avec un handler \`SA_SIGINFO\``, `Avec \`getpid()\``, `Dans \`argv[1]\` du serveur`],
      bonne: 0,
      explication: `\`getpid()\` rend le PID du serveur lui-même, et le serveur ne reçoit aucun argument. «${N}Signals sent with kill(2) and sigqueue(3) fill in si_pid and si_uid.${N}»`,
      revoir: 'accuse',
    },
  ],
  defi: `Si tu as fait le bonus${N}: ton correcteur te demande que le client affiche «${N}message reçu par le serveur${N}» quand l'accusé de réception arrive, et un message d'erreur s'il n'arrive pas dans les 5 secondes. Fais-le dans ton minitalk, sans IA, et chronomètre-toi${N}: avec quelle fonction autorisée ton client attend-il, et que se passe-t-il si tu arrêtes le serveur (\`kill -STOP\`) au milieu d'un long message${N}?`,
  precedent: { slug: 'octets-et-bits', titre: 'Octets et bits' },
  suivant: { slug: 'unicode-utf8', titre: 'Unicode et UTF-8' },
}
