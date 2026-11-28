// Page « Les signaux ne font pas la queue » : matiere dans docs/ressources/minitalk-carte.md, concept 6, sections 2.3 et 5 (experiences 04, 05 et 14 de l'annexe A).
// Propres a cette page (pas dans la carte) : bloque.c (sigprocmask de 05 sur un seul signal, 5 envois ; -D TEMPS_REEL = SIGRTMIN de 04) et la case ShdPnd de /proc (shell seul, SIGSTOP, Linux seulement).
// Le handler qui s'envoie 5 fois son signal (04 : 2 appels, 6 avec SA_NODEFER) est cite sans programme (densite) ; ordre.c reprend 05 ; compte.c et rafale.c reprennent 14 (une rafale par essai, trois essais).
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier). La rafale n'est verifiee que par motif (au moins 1, moins de 1000) ; aucune verif ne peut bloquer (attente de « pret » bornee, SIGTERM repete puis SIGKILL).
// Citations : sujet v5.0 au mot pres (carte 1.2) ; signal(7) et sigaction(2) par les phrases de la carte (concept 6, 2.3). L'empilement des handlers (ordre) est une deduction de la carte (5.A.8).
// Aucune page ne transmet de donnees par signaux : les programmes comptent des signaux ou s'en envoient a eux-memes ; la page pose la question de la synchronisation sans y repondre.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const EN_ATTENTE = `cd "$(mktemp -d)" || exit 1
sh -c 'trap : USR1 USR2; echo pret; while :; do sleep 30; done' > sortie & p=$!
for i in $(seq 100); do grep -q pret sortie && break; sleep 0.1; done
kill -STOP $p
for i in $(seq 100); do grep -q '^State:.*T' /proc/$p/status && break; sleep 0.1; done
voir() { echo "$1 : $(awk '/^ShdPnd/ {print $2}' /proc/$p/status)"; }
voir "aucun envoi          "
kill -USR1 $p; voir "1 SIGUSR1            "
kill -USR1 $p; kill -USR1 $p; voir "3 SIGUSR1            "
kill -USR2 $p; voir "3 SIGUSR1 + 1 SIGUSR2"
pkill -KILL -P $p; kill -KILL $p; wait $p || true`

// Meme source pour SIGUSR1 et SIGRTMIN : -D TEMPS_REEL change le signal.
const BLOQUE_C = `#include <signal.h>
#include <stdio.h>
#include <unistd.h>

#ifdef TEMPS_REEL
# define SIG SIGRTMIN
# define NOM "SIGRTMIN"
#else
# define SIG SIGUSR1
# define NOM "SIGUSR1"
#endif

static volatile sig_atomic_t	g_appels;

static void	noter(int sig)
{
	(void)sig;
	g_appels++;
}

/* A NE PAS FAIRE dans le projet : sigprocmask n'est pas autorise.
   Il sert ici a bloquer le signal le temps de l'envoyer 5 fois. */
int	main(void)
{
	struct sigaction	sa;
	sigset_t			bloque;
	int					i;

	sa.sa_handler = noter;
	sigemptyset(&sa.sa_mask);
	sa.sa_flags = 0;
	sigaction(SIG, &sa, NULL);
	sigemptyset(&bloque);
	sigaddset(&bloque, SIG);
	sigprocmask(SIG_BLOCK, &bloque, NULL);
	i = 0;
	while (i++ < 5)
		kill(getpid(), SIG);
	printf("%s bloque, 5 envois : handler appele %d fois\\n", NOM, g_appels);
	sigprocmask(SIG_UNBLOCK, &bloque, NULL);
	printf("%s debloque : handler appele %d fois\\n", NOM, g_appels);
	return (0);
}
`

const BLOQUE = `cd "$(mktemp -d)" && cat > bloque.c <<'EOF'
${BLOQUE_C}EOF
cc -Wall -Wextra -Werror bloque.c -o bloque && ./bloque`

const TEMPS_REEL = `cd "$(mktemp -d)" && cat > bloque.c <<'EOF'
${BLOQUE_C}EOF
cc -Wall -Wextra -Werror -D TEMPS_REEL bloque.c -o bloque && ./bloque`

const RAFALE = `cd "$(mktemp -d)" && cat > compte.c <<'EOF'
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
		pause();
	printf("SIGUSR1 recus : %d\\n", g_compte[0]);
	return (0);
}
EOF
cat > rafale.c <<'EOF'
#include <signal.h>
#include <stdlib.h>

/* Envoie N fois SIGUSR1 a un PID, sans attendre : rien d'autre. */
int	main(int argc, char **argv)
{
	int	n;

	if (argc != 3)
		return (1);
	n = atoi(argv[2]);
	while (n-- > 0)
		if (kill(atoi(argv[1]), SIGUSR1) < 0)
			return (1);
	return (0);
}
EOF
cc -Wall -Wextra -Werror compte.c -o compte && cc -Wall -Wextra -Werror rafale.c -o rafale || exit 1
for essai in 1 2 3; do
	./compte > sortie & p=$!
	for i in $(seq 100); do grep -q pret sortie && break; sleep 0.1; done
	./rafale $p 1000
	sleep 0.3
	for i in $(seq 20); do kill -TERM $p 2>/dev/null || break; sleep 0.1; done
	kill -KILL $p 2>/dev/null
	wait $p
	echo "1000 envoyes, $(grep recus sortie)"
done`

const ORDRE = `cd "$(mktemp -d)" && cat > ordre.c <<'EOF'
#include <signal.h>
#include <stdio.h>
#include <unistd.h>

/* Une seule globale : [0] handlers vus, [1] et [2] leurs signaux. */
static volatile sig_atomic_t	g_vus[3];

static void	noter(int sig)
{
	if (g_vus[0] < 2)
		g_vus[++g_vus[0]] = sig;
}

static const char	*nom(int sig)
{
	if (sig == SIGUSR1)
		return ("SIGUSR1");
	return ("SIGUSR2");
}

/* A NE PAS FAIRE dans le projet : sigprocmask n'est pas autorise.
   Il sert ici a mettre les deux signaux en attente ensemble. */
static void	essai(int premier, int second, int masquer_l_autre)
{
	struct sigaction	sa;
	sigset_t			deux;

	sigemptyset(&deux);
	sigaddset(&deux, SIGUSR1);
	sigaddset(&deux, SIGUSR2);
	sa.sa_handler = noter;
	sa.sa_mask = deux;
	if (!masquer_l_autre)
		sigemptyset(&sa.sa_mask);
	sa.sa_flags = 0;
	sigaction(SIGUSR1, &sa, NULL);
	sigaction(SIGUSR2, &sa, NULL);
	g_vus[0] = 0;
	sigprocmask(SIG_BLOCK, &deux, NULL);
	kill(getpid(), premier);
	kill(getpid(), second);
	sigprocmask(SIG_UNBLOCK, &deux, NULL);
	printf("envoyes %s puis %s, sa_mask %s : vus %s puis %s\\n",
		nom(premier), nom(second), masquer_l_autre ? "avec l'autre" : "vide",
		nom(g_vus[1]), nom(g_vus[2]));
}

int	main(void)
{
	essai(SIGUSR2, SIGUSR1, 0);
	essai(SIGUSR1, SIGUSR2, 0);
	essai(SIGUSR2, SIGUSR1, 1);
	essai(SIGUSR1, SIGUSR2, 1);
	return (0);
}
EOF
cc -Wall -Wextra -Werror ordre.c -o ordre && ./ordre`

export const signauxNonMisEnFile: DocsPage = {
  projet: 'minitalk',
  slug: 'signaux-non-mis-en-file',
  titre: 'Les signaux ne font pas la queue',
  intro: `Après cette page, tu sauras ce qu'est un signal en attente, pourquoi cinq SIGUSR1 envoyés trop vite n'en font qu'un, combien de signaux arrivent quand on en envoie mille d'affilée, pourquoi l'ordre de SIGUSR1 et SIGUSR2 peut se perdre, et pourquoi les signaux temps réel, qui font la queue, ne te sont pas permis.`,
  duree: '25 min avec les tests',
  prerequis: { slug: 'sigaction-et-handler', titre: 'sigaction et handler' },
  mans: ['man 7 signal', 'man 2 sigaction'],
  comprendre: [
    { type: 'titre', id: 'en-attente', texte: 'Entre kill et le handler : en attente' },
    {
      type: 'texte',
      texte: `La page [Les signaux et kill](/comprendre/minitalk/signaux-et-kill) l'a dit${N}: \`kill\` rend la main dès que le noyau a noté le signal, pas quand le destinataire l'a traité. Entre les deux, le signal est **en attente** (*pending* dans \`man 7 signal\`). Il le reste tant que le destinataire n'a pas eu le processeur pour exécuter son handler, ou tant que ce signal est **bloqué** chez lui. Pour noter qu'un signal attend, le noyau ne garde pas une liste${N}: il garde **une case par signal**, un bit qui vaut 0 ou 1. Linux la montre dans \`/proc/<PID>/status\`, à la ligne \`ShdPnd\`. Ce test lance un petit \`sh\` qui attrape SIGUSR1 et SIGUSR2, le gèle avec SIGSTOP (qui ne s'attrape pas) pour qu'il ne puisse plus exécuter ses handlers, puis lui envoie des signaux en lisant la ligne après chaque envoi.`,
    },
    {
      type: 'prediction',
      id: 'case',
      terminal: 'bash',
      commande: EN_ATTENTE,
      placeholder: `Que devient la ligne après trois SIGUSR1 au lieu d'un${N}?`,
      sortie: 'aucun envoi           : 0000000000000000\n1 SIGUSR1             : 0000000000000200\n3 SIGUSR1             : 0000000000000200\n3 SIGUSR1 + 1 SIGUSR2 : 0000000000000a00',
      surligner: ['1 SIGUSR1             : 0000000000000200', '3 SIGUSR1             : 0000000000000200'],
      explication: `La ligne est un nombre en hexadécimal, un bit par signal${N}: le signal *n* occupe le bit *n* − 1. \`200\` en hexadécimal vaut 512, soit 2 puissance 9${N}: le bit 9, donc le signal 10, SIGUSR1 sur Linux. Après **trois** SIGUSR1, la ligne n'a pas bougé${N}: le bit était déjà à 1, les deux envois suivants n'ont rien changé. SIGUSR2 (signal 12) allume un autre bit, \`800\`, et les deux ensemble donnent \`a00\`. Lire l'hexadécimal bit par bit est expliqué dans [Octets et bits](/comprendre/minitalk/octets-et-bits). \`/proc\` n'existe pas sur macOS${N}: ce test ne marche que sous Linux.`,
      verif: { commande: EN_ATTENTE, attendu: '(?<![\\s\\S])aucun envoi\\s+: 0000000000000000\\n1 SIGUSR1\\s+: 0000000000000200\\n3 SIGUSR1\\s+: 0000000000000200\\n3 SIGUSR1 \\+ 1 SIGUSR2 : 0000000000000a00\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `\`man 7 signal\` le dit en une phrase, dans la section sur la mise en file des signaux standard${N}: «${N}Standard signals do not queue. If multiple instances of a standard signal are generated while that signal is blocked, then only one instance of the signal is marked as pending.${N}» SIGUSR1 et SIGUSR2 sont des signaux standard. Le sujet met la même idée dans un encadré${N}: «${N}Linux system does NOT queue signals when you already have pending signals of this type! Bonus time?${N}»`,
    },

    { type: 'titre', id: 'fusion', texte: 'Cinq envois, un handler' },
    {
      type: 'texte',
      texte: `Le programme \`bloque.c\` pose un handler qui compte ses appels, **bloque** SIGUSR1, se l'envoie cinq fois, affiche le compteur, puis débloque le signal et affiche à nouveau. Tout se passe dans un seul programme, qui s'envoie les signaux à lui-même${N}: le résultat ne dépend ni de la vitesse de la machine ni de l'ordonnanceur.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `\`bloque.c\` utilise \`sigprocmask\`, qui bloque un signal n'importe où dans le programme. Cette fonction **n'est pas autorisée** dans minitalk${N}: elle n'est pas dans la liste du sujet. Elle sert ici seulement à fabriquer la situation à coup sûr. Ne la recopie pas dans ton projet${N}; \`nm -u\` la trahirait (voir la [Vue d'ensemble](/comprendre/minitalk/vue-ensemble)).`,
    },
    {
      type: 'prediction',
      id: 'bloque',
      terminal: 'bash',
      commande: BLOQUE,
      placeholder: `Combien d'appels du handler avant le déblocage, et après${N}?`,
      sortie: 'SIGUSR1 bloque, 5 envois : handler appele 0 fois\nSIGUSR1 debloque : handler appele 1 fois',
      surligner: ['handler appele 1 fois'],
      explication: `Pendant le blocage, les cinq \`kill\` ont réussi, mais aucun handler n'a tourné${N}: le signal est resté en attente. Au déblocage, le noyau a trouvé la case à 1 et a exécuté le handler **une** fois. Les quatre autres envois n'ont laissé aucune trace${N}: ni erreur pour l'expéditeur, ni compteur chez le destinataire. Un \`kill\` qui rend 0 veut dire «${N}noté${N}», pas «${N}traité une fois de plus${N}».`,
      verif: { commande: BLOQUE, attendu: '(?<![\\s\\S])SIGUSR1 bloque, 5 envois : handler appele 0 fois\\nSIGUSR1 debloque : handler appele 1 fois\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'pendant-le-handler', texte: 'Le blocage que tu as déjà' },
    {
      type: 'texte',
      texte: `Sans \`sigprocmask\`, ton programme bloque quand même des signaux. La page [sigaction et handler](/comprendre/minitalk/sigaction-et-handler) a cité \`man 2 sigaction\`${N}: «${N}the signal which triggered the handler will be blocked, unless the SA_NODEFER flag is used.${N}» Pendant que le handler de SIGUSR1 tourne, SIGUSR1 est donc bloqué, exactement comme dans \`bloque.c\`. Un SIGUSR1 qui arrive à ce moment-là attend dans la case${N}; un troisième qui arrive avant la fin du handler tombe dans la même case, et les deux ne donneront qu'un appel. C'est le comportement par défaut, celui de ton serveur. Au banc, un handler qui s'envoie cinq fois son propre signal à son premier appel est appelé **deux** fois en tout${N}; avec \`SA_NODEFER\` dans \`sa_flags\`, six fois. Mais \`SA_NODEFER\` retire seulement le blocage **pendant** le handler. Il ne crée pas de file${N}: la case reste unique, et la section suivante montre que des signaux se fusionnent aussi quand aucun n'est bloqué. Des handlers emboîtés touchent aussi les mêmes variables en même temps, ce que la page [Ce qu'un handler peut faire](/comprendre/minitalk/handler-async-signal-safe) apprend à éviter.`,
    },

    { type: 'titre', id: 'rafale', texte: 'Mille envois sans rien bloquer' },
    {
      type: 'texte',
      texte: `Dernier cas, le plus proche de ton projet${N}: rien n'est bloqué, deux programmes séparés. \`compte\` compte les SIGUSR1 qu'il reçoit et affiche le total quand on lui envoie SIGTERM${N}; \`rafale\` lui envoie 1${N}000 SIGUSR1 d'affilée, sans attendre entre deux \`kill\`. Le shell fait trois essais.`,
    },
    {
      type: 'prediction',
      id: 'mille-envois',
      terminal: 'bash',
      commande: RAFALE,
      placeholder: `Combien de SIGUSR1 reçus sur 1${N}000${N}? Toujours le même nombre${N}?`,
      sortie: '1000 envoyes, SIGUSR1 recus : 17\n1000 envoyes, SIGUSR1 recus : 11\n1000 envoyes, SIGUSR1 recus : 19',
      surligner: ['SIGUSR1 recus : 17', 'SIGUSR1 recus : 11'],
      explication: `Une poignée sur mille, et un nombre différent à chaque essai. Entre deux \`kill\` de \`rafale\`, \`compte\` n'a pas forcément eu le processeur${N}: si le SIGUSR1 précédent attend encore, le nouveau tombe dans une case déjà à 1. Et pendant que le handler tourne, SIGUSR1 est bloqué, comme dans \`bloque.c\`. Le nombre reçu dépend donc de la machine, de sa charge et de l'essai. Sur plusieurs essais, le banc (amd64 émulé) en a reçu 2 à 20${N}; un Linux arm64, 53 à 68${N}; macOS, 40 à 428. Chez toi, ce sera encore autre chose${N}: la seule chose sûre est «${N}moins de 1${N}000${N}».`,
      verif: { commande: RAFALE, attendu: '(?<![\\s\\S])(?:1000 envoyes, SIGUSR1 recus : [1-9]\\d{0,2}\\n){2}1000 envoyes, SIGUSR1 recus : [1-9]\\d{0,2}\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Un test à la main ne montre pas ce problème${N}: la [Vue d'ensemble](/comprendre/minitalk/vue-ensemble) envoie 5 SIGUSR1 puis 3 SIGUSR2 espacés de 0,2 s, et tout arrive. C'est quand l'expéditeur va plus vite que le destinataire que les signaux se perdent. La feuille de correction publique (capture du 23 décembre 2022) demande qu'«${N}It's possible to pass on a message of any size${N}» et que «${N}The server should never get stuck or print wrong characters.${N}»`,
    },

    { type: 'titre', id: 'ordre', texte: 'L\'ordre se perd aussi' },
    {
      type: 'texte',
      texte: `Deux signaux **différents** ont chacun leur case. Mais quand SIGUSR1 et SIGUSR2 attendent ensemble, lequel passe en premier${N}? \`ordre.c\` les bloque tous les deux (encore avec \`sigprocmask\`, **non autorisée** dans le projet${N}: voir l'encadré de la section «${N}Cinq envois, un handler${N}»), s'envoie l'un puis l'autre, débloque et note l'ordre des handlers. Il essaie les deux ordres d'envoi, avec \`sa_mask\` vide puis avec l'autre signal dans \`sa_mask\`.`,
    },
    {
      type: 'prediction',
      id: 'deux-en-attente',
      terminal: 'bash',
      commande: ORDRE,
      placeholder: `Les handlers suivent-ils l'ordre d'envoi${N}?`,
      sortie: 'envoyes SIGUSR2 puis SIGUSR1, sa_mask vide : vus SIGUSR2 puis SIGUSR1\nenvoyes SIGUSR1 puis SIGUSR2, sa_mask vide : vus SIGUSR2 puis SIGUSR1\nenvoyes SIGUSR2 puis SIGUSR1, sa_mask avec l\'autre : vus SIGUSR1 puis SIGUSR2\nenvoyes SIGUSR1 puis SIGUSR2, sa_mask avec l\'autre : vus SIGUSR1 puis SIGUSR2',
      surligner: ['envoyes SIGUSR1 puis SIGUSR2, sa_mask vide : vus SIGUSR2 puis SIGUSR1', 'envoyes SIGUSR2 puis SIGUSR1, sa_mask avec l\'autre : vus SIGUSR1 puis SIGUSR2'],
      explication: `L'ordre d'envoi n'a aucun effet${N}: avec \`sa_mask\` vide, le handler de SIGUSR2 passe toujours en premier${N}; avec l'autre signal dans \`sa_mask\`, c'est SIGUSR1. Le banc amd64, Linux arm64 et macOS donnent les mêmes quatre lignes, mais \`man 7 signal\` ne promet rien${N}: «${N}the order in which they are delivered is unspecified${N}». Une lecture possible, déduite et non écrite dans le man${N}: le noyau prépare un handler pour chaque signal en attente, et le dernier préparé s'exécute le premier. Ce qui compte pour toi${N}: une fois deux signaux différents en attente ensemble, le destinataire ne peut plus savoir lequel est parti en premier.`,
      verif: { commande: ORDRE, attendu: '(?<![\\s\\S])envoyes SIGUSR2 puis SIGUSR1, sa_mask vide : vus SIGUSR2 puis SIGUSR1\\nenvoyes SIGUSR1 puis SIGUSR2, sa_mask vide : vus SIGUSR2 puis SIGUSR1\\nenvoyes SIGUSR2 puis SIGUSR1, sa_mask avec l\'autre : vus SIGUSR1 puis SIGUSR2\\nenvoyes SIGUSR1 puis SIGUSR2, sa_mask avec l\'autre : vus SIGUSR1 puis SIGUSR2\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'expediteur', texte: `Qui a envoyé le signal fusionné${N}?` },
    {
      type: 'texte',
      texte: `Avec \`SA_SIGINFO\`, le handler reçoit un \`siginfo_t\` dont le champ \`si_pid\` donne le PID de l'expéditeur (page [sigaction et handler](/comprendre/minitalk/sigaction-et-handler)). Quand plusieurs occurrences du même signal se fusionnent, \`man 7 signal\` précise que «${N}the process will receive the information associated with the first instance${N}». Si deux programmes envoient SIGUSR1 au même moment, le handler peut ne voir que le premier${N}: le second a disparu sans que personne le sache. Le sujet demande des clients «${N}in a row${N}», l'un après l'autre${N}; deux clients en même temps ne sont pas exigés.`,
    },

    { type: 'titre', id: 'temps-reel', texte: 'Des signaux qui font la queue, interdits' },
    {
      type: 'texte',
      texte: `Linux a une autre famille de signaux, les signaux **temps réel**, de SIGRTMIN à SIGRTMAX. Eux sont mis en file${N}: chaque envoi compte. Le même \`bloque.c\`, compilé avec \`-D TEMPS_REEL\`, refait l'expérience avec SIGRTMIN.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Les signaux temps réel **ne sont pas autorisés** dans minitalk. Le sujet est net${N}: «${N}You can only use these two signals: SIGUSR1 and SIGUSR2.${N}» \`sigqueue\`, qui va avec eux, n'est pas non plus dans la liste, et le programme utilise encore \`sigprocmask\`. macOS n'a pas de signaux temps réel${N}: ce test ne compile que sous Linux.`,
    },
    {
      type: 'prediction',
      id: 'cinq-appels',
      terminal: 'bash',
      commande: TEMPS_REEL,
      placeholder: `Et avec SIGRTMIN, combien d'appels après le déblocage${N}?`,
      sortie: 'SIGRTMIN bloque, 5 envois : handler appele 0 fois\nSIGRTMIN debloque : handler appele 5 fois',
      surligner: ['handler appele 5 fois'],
      explication: `Cinq envois, cinq appels${N}: pour un signal temps réel, le noyau garde chaque occurrence. C'est ce qui manque à SIGUSR1 et SIGUSR2, et c'est pour ça que l'encadré du sujet existe. Tu dois composer avec deux signaux qui n'ont qu'une case chacun.`,
      verif: { commande: TEMPS_REEL, attendu: '(?<![\\s\\S])SIGRTMIN bloque, 5 envois : handler appele 0 fois\\nSIGRTMIN debloque : handler appele 5 fois\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'question', texte: 'La question que ça pose' },
    {
      type: 'texte',
      texte: `Tu as maintenant les faits${N}: un signal standard en attente n'a qu'une case, deux envois identiques trop rapprochés n'en font qu'un, un expéditeur rapide en perd la plupart, et l'ordre de deux signaux différents en attente n'est pas garanti. \`kill\`, lui, rend 0 dans tous les cas. D'où la question que cette page te laisse${N}: **puisque deux signaux identiques envoyés trop vite n'en font qu'un, comment l'expéditeur peut-il être sûr que ce qu'il envoie arrive${N}?** Garde-la en tête, avec tes propres idées, avant d'ouvrir la page [Se synchroniser](/comprendre/minitalk/synchronisation-accuse-reception)${N}: elle examine ce que permettent les fonctions du sujet, et ce que chacune a de fragile.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'man', texte: 'Lire le man toi-même' },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Ouvre man 7 signal',
          texte: `Cherche les sections «${N}Signal mask and pending signals${N}», «${N}Queueing and delivery semantics for standard signals${N}» et «${N}Real-time signals${N}». Tape \`/\` suivi d'un mot (\`pending\`, \`queue\`) pour chercher, \`n\` pour l'occurrence suivante. Trouve la phrase sur l'ordre de livraison et celle sur le \`siginfo_t\` de la première occurrence.`,
          commande: { terminal: 'bash', commande: 'man 7 signal' },
        },
      ],
    },

    { type: 'titre', id: 'variantes', texte: 'Faire varier la rafale' },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Une rafale depuis le shell',
          texte: `Remplace \`./rafale $p 1000\` par une boucle du shell${N}: \`i=0; while [ $i -lt 1000 ]; do kill -USR1 $p; i=$((i+1)); done\`. Chaque \`kill\` du shell est plus lent qu'un \`kill\` en C. Prédis avant de lancer${N}: plus ou moins de signaux reçus${N}? Tous${N}? Pour comparer, le banc amd64 en a reçu 504 à 941 sur 1${N}000, un Linux arm64 681 à 824, macOS 868 à 974${N}: davantage, jamais tous, et pas le même nombre d'une machine à l'autre. Essaie aussi \`./rafale $p 10\`, puis \`10000\`${N}: ces nombres sont ceux de **ta** machine, pas une règle.`,
        },
        {
          titre: 'Lis la case de ton serveur',
          texte: `Quand ton serveur tournera, gèle-le avec \`kill -STOP\`, envoie-lui quelques signaux, et lis sa ligne \`ShdPnd\`${N}; relance-le ensuite avec \`kill -CONT\`. Combien de handlers vont s'exécuter, et qu'est-ce que ton serveur va en faire${N}?`,
          commande: { terminal: 'bash', commande: 'grep ShdPnd /proc/<PID>/status' },
        },
      ],
    },
  ],
  verifie: [
    {
      question: `SIGUSR1 est bloqué${N}; on l'envoie 5 fois, puis on le débloque. Combien de fois le handler tourne-t-il${N}?`,
      options: ['Cinq', 'Une', 'Zéro'],
      bonne: 1,
      explication: `«${N}only one instance of the signal is marked as pending${N}»${N}: une case, un handler. Les quatre autres envois ont réussi côté \`kill\`, sans laisser de trace.`,
      revoir: 'fusion',
    },
    {
      question: `Même question avec SIGRTMIN, un signal temps réel.`,
      options: ['Cinq', 'Une', 'Deux'],
      bonne: 0,
      explication: `Les signaux temps réel sont mis en file${N}: chaque occurrence est délivrée. Ils ne sont pas autorisés dans minitalk, qui n'accepte que SIGUSR1 et SIGUSR2.`,
      revoir: 'temps-reel',
    },
    {
      question: `Un handler de SIGUSR1, posé avec \`sa_flags = 0\`, s'envoie 5 SIGUSR1 à son premier appel. Combien d'appels en tout${N}?`,
      options: ['Six', 'Un', 'Deux'],
      bonne: 2,
      explication: `Pendant le handler, SIGUSR1 est bloqué («${N}unless the SA_NODEFER flag is used${N}»)${N}: les cinq envois deviennent un seul signal en attente, exécuté après le premier appel. Avec \`SA_NODEFER\`, ce serait six.`,
      revoir: 'pendant-le-handler',
    },
    {
      question: `1${N}000 SIGUSR1 envoyés d'affilée par un programme C. Combien de handlers au minimum, et combien en réalité${N}?`,
      options: [`Au moins un${N}; le nombre réel varie selon la machine et l'essai`, `Exactement 1${N}000, si le handler est court`, `Zéro${N}: une rafale tue le destinataire`],
      bonne: 0,
      explication: `Au banc, 2 à 20 selon les essais${N}; ailleurs, d'autres nombres. Seul «${N}moins de 1${N}000${N}» est stable. Un handler court n'y change rien${N}: le signal se perd quand le destinataire n'a pas encore eu le processeur.`,
      revoir: 'rafale',
    },
    {
      question: `SIGUSR1 puis SIGUSR2 sont envoyés et attendent ensemble. L'ordre d'exécution des handlers est-il garanti${N}?`,
      options: [`Oui${N}: celui de l'envoi`, `Non${N}: «${N}unspecified${N}» selon le man, et au banc SIGUSR2 passe d'abord quel que soit l'ordre d'envoi`, `Oui${N}: toujours le plus petit numéro d'abord`],
      bonne: 1,
      explication: `\`ordre.c\` montre que l'ordre d'envoi est perdu${N}; l'ordre observé change même avec \`sa_mask\`. Le man ne promet rien.`,
      revoir: 'ordre',
    },
  ],
  defi: `Ton correcteur te demande que le serveur affiche, à la fin de chaque message, le nombre de signaux qu'il a reçus, et que le client affiche le nombre de signaux qu'il pense avoir envoyés. Fais-le dans ton minitalk, sans IA, et chronomètre-toi${N}: les deux nombres sont-ils égaux sur un message de 20${N}000 caractères, et sinon, que t'apprend l'écart${N}?`,
  precedent: { slug: 'handler-async-signal-safe', titre: 'Ce qu\'un handler peut faire' },
  suivant: { slug: 'octets-et-bits', titre: 'Octets et bits' },
}
