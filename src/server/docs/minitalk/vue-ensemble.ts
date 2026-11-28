// Page « Vue d'ensemble » : matiere dans docs/ressources/minitalk-carte.md, sections 1, 2 et concept 1 (experience 03 de l'annexe A).
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Citations : sujet v5.0 au mot pres (carte 1.2 a 1.5) ; ce que seule la fiche demande est etiquete (capture du 2022-12-23, carte 2.1).
// Aucune page ne transmet de donnees par signaux : le programme ci-dessous compte des signaux envoyes par le shell, sans client ni serveur.
// Un PID se verifie par motif, jamais par valeur ; le compteur attend par sleep(1) en boucle (jamais pause(), qui peut rater SIGTERM et bloquer) et finit seul sur SIGTERM.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const COMPTE = `cd "$(mktemp -d)" && cat > compte.c <<'EOF'
#include <signal.h>
#include <stdio.h>
#include <unistd.h>

/* Une seule globale : [0] SIGUSR1 recus, [1] SIGUSR2 recus, [2] fin demandee. */
static volatile sig_atomic_t	g_compte[3];

static void	noter(int sig)
{
	if (sig == SIGUSR1)
		g_compte[0]++;
	else if (sig == SIGUSR2)
		g_compte[1]++;
	else
		g_compte[2] = 1;
}

int	main(void)
{
	struct sigaction	sa;

	sa.sa_handler = noter;
	sigemptyset(&sa.sa_mask);
	sa.sa_flags = 0;
	sigaction(SIGUSR1, &sa, NULL);
	sigaction(SIGUSR2, &sa, NULL);
	sigaction(SIGTERM, &sa, NULL);
	printf("pret, PID %d\\n", getpid());
	fflush(stdout);
	while (!g_compte[2])
		sleep(1);
	printf("SIGUSR1 recus : %d\\nSIGUSR2 recus : %d\\n", g_compte[0], g_compte[1]);
	return (0);
}
EOF
cc -Wall -Wextra -Werror compte.c -o compte || exit 1
: > sortie
./compte > sortie & p=$!
for i in $(seq 50); do grep -q pret sortie && break; sleep 0.1; done
grep -q pret sortie || { kill -KILL $p 2>/dev/null; echo 'compte ne demarre pas'; exit 1; }
for i in 1 2 3 4 5; do kill -USR1 $p; sleep 0.2; done
for i in 1 2 3; do kill -USR2 $p; sleep 0.2; done
kill -TERM $p; wait $p
cat sortie`

const NM_U = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <signal.h>
#include <stdio.h>
#include <unistd.h>

int	essai(void)
{
	sigset_t	s;

	sigemptyset(&s);
	sigaddset(&s, SIGUSR1);
	sigprocmask(SIG_BLOCK, &s, NULL);
	printf("PID %d\\n", getpid());
	return (kill(getpid(), 0));
}
EOF
cc -Wall -Wextra -Werror -c t.c && nm -u t.o`

const LONGUE = `s=$(head -c 20000 /dev/zero | tr '\\0' 'a')
printf '%s' "$s" | wc -c`

export const vueDEnsemble: DocsPage = {
  projet: 'minitalk',
  slug: 'vue-ensemble',
  titre: "Vue d'ensemble",
  intro: `Après cette page, tu sauras ce que le sujet 5.0 de minitalk te demande, ce qui change par rapport à get_next_line, ce que le sujet ne dit pas, ce que vérifie la feuille de correction, et dans quel ordre lire les concepts.`,
  duree: '10 min avec les tests',
  prerequis: null,
  mans: ['man 7 signal', 'man 2 kill'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet 5.0 demande' },
    {
      type: 'texte',
      texte: `Le résumé tient en une phrase${N}: «${N}The purpose of this project is to code a small data exchange program using UNIX signals.${N}» Cette fois, tu ne rends ni une fonction ni une bibliothèque, mais **deux programmes** qui se parlent${N}: «${N}You must create a communication program in the form of a client and a server.${N}» et «${N}Name your executable files client and server.${N}»`,
    },
    {
      type: 'texte',
      texte: `Le chapitre V décrit leur rôle. «${N}The server must be started first. Upon launch, it must print its PID.${N}» Puis «${N}The client takes two parameters: ◦ The server PID. ◦ The string to send.${N}» Enfin «${N}The client must send the specified string to the server. Once received, the server must print it.${N}» Un PID est le numéro d'un processus${N}: c'est la seule adresse que le client connaît. La page [Processus et PID](/comprendre/minitalk/processus-et-pid) explique d'où il vient et pourquoi il change à chaque lancement.`,
    },
    {
      type: 'texte',
      texte: `Le canal est imposé, et étroit${N}: «${N}Communication between the client and server must exclusively use UNIX signals.${N}» et «${N}You can only use these two signals: SIGUSR1 and SIGUSR2.${N}» Pas de fichier, pas de pipe, pas d'autre signal. Le serveur ne s'arrête pas après un message${N}: «${N}Your server should be able to receive strings from several clients in a row without needing to restart.${N}»`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Le sujet fixe une vitesse${N}: «${N}The server must display the string without delay. If it seems slow, it is likely too slow.${N}» et l'encadré «${N}If displaying 100 characters takes 1 second, the program is too slow!${N}» Garde ce seuil en tête${N}: la page [Octets et bits](/comprendre/minitalk/octets-et-bits) calcule ce qu'il impose. Un deuxième encadré annonce la vraie difficulté du projet${N}: «${N}Linux system does NOT queue signals when you already have pending signals of this type! Bonus time?${N}» La page [Les signaux ne font pas la queue](/comprendre/minitalk/signaux-non-mis-en-file) le montre.`,
    },
    {
      type: 'texte',
      texte: `Ce qui change par rapport à get_next_line${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Un Makefile', texte: `«${N}You must submit a Makefile that compiles your source files. It must not perform unnecessary relinking.${N}» Il compile **deux** exécutables${N}; le chapitre II demande toujours les règles \`$(NAME)\`, \`all\`, \`clean\`, \`fclean\` et \`re\`, sans dire ce que vaut \`$(NAME)\` quand il y a deux programmes. La [Vue d'ensemble de libft](/comprendre/libft/vue-ensemble) reprend ces règles communes.` },
        { titre: 'La libft permise', texte: `«${N}You are allowed to use your libft.${N}» C'est l'inverse de get_next_line. Le chapitre II précise comment${N}: tu copies ses sources et son Makefile dans un dossier \`libft\`, et ton Makefile la compile avec son propre Makefile avant le projet.` },
        { titre: 'Une globale par programme', texte: `«${N}You are allowed to use one global variable per program (one for the client and one for the server), but its usage must be justified.${N}» get_next_line les interdisait toutes. Ici, une au plus dans chaque programme, et tu dois savoir dire pourquoi (voir l'encadré ci-dessous).` },
        { titre: 'Des erreurs et de la mémoire', texte: `«${N}You have to handle errors thoroughly. Under no circumstances should your program quit unexpectedly (segmentation fault, bus error, double free, and so forth).${N}» et «${N}Your program must be free of memory leaks.${N}» \`malloc\` est permis${N}: si un programme alloue, il libère, y compris entre deux messages.` },
      ],
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Pourquoi le sujet autorise-t-il une globale${N}? Un handler, la fonction appelée quand un signal arrive, ne reçoit que le numéro du signal (et, avec une option, quelques informations sur l'expéditeur)${N}: en pratique, la façon simple de laisser une trace au reste du programme est une variable qui survit à l'appel, et le sujet autorise pour cela une globale. Le sujet ne dit rien d'une globale \`static\` (visible dans un seul fichier)${N}: par prudence, compte-la comme une globale, et vérifie avec ton correcteur. La page [Ce qu'un handler peut faire](/comprendre/minitalk/handler-async-signal-safe) explique quel type lui donner et pourquoi.`,
    },
    {
      type: 'texte',
      texte: `Les fonctions autorisées sont \`write\`, \`ft_printf\` «${N}or any equivalent YOU coded${N}», \`signal\`, \`sigemptyset\`, \`sigaddset\`, \`sigaction\`, \`kill\`, \`getpid\`, \`malloc\`, \`free\`, \`pause\`, \`sleep\`, \`usleep\` et \`exit\`, plus ta libft. Ce qui **manque** compte autant${N}: \`printf\` de la libc, \`sigprocmask\`, \`sigsuspend\`, \`sigqueue\` (et les signaux temps réel), \`strerror\` et \`perror\` ne sont pas dans la liste. Beaucoup de tutoriels s'en servent${N}: lis-les avec cette liste à côté.`,
    },

    { type: 'titre', id: 'compteur', texte: 'Un PID, des signaux' },
    {
      type: 'texte',
      texte: `Avant de penser client et serveur, regarde le mécanisme seul. Ce programme ne transmet rien${N}: il **compte** les SIGUSR1 et SIGUSR2 qu'il reçoit, puis affiche ses compteurs quand il reçoit SIGTERM. Il affiche son PID au démarrage, comme le sujet le demande au serveur. Le shell le lance en arrière-plan, attend le mot \`pret\`, puis lui envoie 5 SIGUSR1 et 3 SIGUSR2 avec la commande \`kill\`, un toutes les 0,2 s. Entre deux signaux, le compteur attend avec \`sleep(1)\` dans une boucle${N}: un signal attrapé interrompt \`sleep\`, et la boucle relit ses compteurs. Pourquoi pas \`pause()\`${N}? La page [Se synchroniser](/comprendre/minitalk/synchronisation-accuse-reception) montre comment il peut rater un signal.`,
    },
    {
      type: 'prediction',
      id: 'compte',
      terminal: 'bash',
      commande: COMPTE,
      placeholder: 'Ce que le programme affiche, ligne par ligne',
      sortie: 'pret, PID 14\nSIGUSR1 recus : 5\nSIGUSR2 recus : 3',
      surligner: ['PID 14', 'SIGUSR1 recus : 5', 'SIGUSR2 recus : 3'],
      explication: `Les 8 signaux sont tous comptés${N}: espacés de 0,2 s, chacun a le temps d'être traité avant le suivant. Le PID, lui, change d'un lancement à l'autre (14 ici, dans un conteneur où les PID sont minuscules)${N}; ne le prédis jamais, lis-le. Remarque la globale unique, un tableau de trois cases, et la fonction \`noter\`${N}: \`sigaction\` la pose comme handler, et le noyau l'appelle à chaque signal. Ce que fait \`sigaction\` est dans la page [sigaction et handler](/comprendre/minitalk/sigaction-et-handler). Ce test «${N}à la main${N}» prouve peu${N}: envoyés par milliers sans pause, les signaux ne sont plus tous comptés.`,
      verif: { commande: COMPTE, attendu: '(?<![\\s\\S])pret, PID \\d+\\nSIGUSR1 recus : 5\\nSIGUSR2 recus : 3\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Le programme utilise \`printf\` et \`fflush\`, interdits dans ton rendu${N}: c'est un outil d'expérience, pas un morceau de projet. Il appelle \`printf\` seulement dans \`main\`, jamais dans le handler${N}; la page [Ce qu'un handler peut faire](/comprendre/minitalk/handler-async-signal-safe) dit pourquoi.`,
    },

    { type: 'titre', id: 'indefini', texte: 'Ce que le sujet ne dit pas' },
    {
      type: 'texte',
      texte: `Le sujet se tait sur plusieurs points. C'est à toi de choisir, puis de défendre ton choix en soutenance${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'La taille du message', texte: `Le sujet ne fixe aucune limite. La feuille de correction, elle, dit «${N}It's possible to pass on a message of any size.${N}»` },
        { titre: 'La chaîne vide', texte: `\`./client PID ""\` n'est pas évoqué. Un tester l'envoie${N}; ton serveur ne doit ni planter ni rester bloqué.` },
        { titre: 'Entre deux messages', texte: `Rien sur ce que le serveur affiche entre deux chaînes, un retour à la ligne ou rien.` },
        { titre: 'Un PID faux', texte: `Rien sur la validation du PID, ni sur ce que fait le client si aucun processus ne porte ce numéro. Seulement «${N}handle errors thoroughly${N}». La page [Les signaux et kill](/comprendre/minitalk/signaux-et-kill) montre ce que \`kill\` fait d'un PID absurde.` },
        { titre: 'À la suite, pas en même temps', texte: `«${N}several clients in a row${N}»${N}: un client après l'autre. Deux clients qui envoient **en même temps** ne sont pas exigés.` },
        { titre: 'Le sens des signaux', texte: `«${N}exclusively use UNIX signals${N}» ne dit pas dans quel sens ils passent. Le sujet n'interdit pas au serveur de signaler le client dans la partie obligatoire${N}; il ne le demande pas non plus.` },
      ],
    },

    { type: 'titre', id: 'bonus-readme', texte: 'Le bonus, le README et la soutenance' },
    {
      type: 'texte',
      texte: `Le chapitre VII a deux lignes${N}: «${N}The server must acknowledge each received message by sending a signal to the client.${N}» et «${N}Unicode characters support!${N}» Le chapitre II ajoute «${N}Bonuses must be placed in _bonus.{c/h} files, unless the subject specifies otherwise.${N}» et une règle \`bonus\` dans le Makefile. Le sujet ne dit pas comment s'appellent les exécutables bonus${N}: vérifie-le sur la feuille de correction de ton intra. Les pages [Se synchroniser](/comprendre/minitalk/synchronisation-accuse-reception) et [Unicode et UTF-8](/comprendre/minitalk/unicode-utf8) posent les questions de chaque bonus.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `«${N}The bonus part will only be assessed if the mandatory part is PERFECT. Perfect means the mandatory part has been fully completed and functions without any errors. If you have not met ALL the mandatory requirements, the bonus part will not be evaluated.${N}» Un seul caractère faux sur un long message, et le bonus n'est pas évalué.`,
    },
    {
      type: 'texte',
      texte: `Le README suit le chapitre VI, comme pour les projets précédents${N}: \`README.md\` à la racine, première ligne en italique, sections Description, Instructions et Resources (avec l'usage de l'IA). Contrairement à get_next_line, rien n'est ajouté pour minitalk. Le chapitre VIII prévoit, si la feuille de correction le mentionne, une courte modification de ton code en soutenance${N}: «${N}a minor behavior change, a few lines of code to write or rewrite, or an easy-to-add feature${N}». Le chapitre III sur l'IA est le même que dans les autres sujets.`,
    },

    { type: 'titre', id: 'parcours', texte: 'Par où commencer' },
    {
      type: 'texte',
      texte: `Les concepts se lisent dans cet ordre${N}: ce qu'est un processus, comment lui envoyer un signal, comment l'attraper, ce qu'on a le droit de faire en l'attrapant, pourquoi des signaux se perdent, puis les octets, la synchronisation et l'Unicode. Tu les retrouves dans le menu, sous la Vue d'ensemble.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Processus et PID', texte: `\`getpid\`, \`$$\` et \`$!\`, un PID qui change à chaque lancement, l'afficher sans le perdre, attendre sans occuper le processeur. [Lire la page](/comprendre/minitalk/processus-et-pid).` },
        { titre: 'Les signaux et kill', texte: `Ce que fait SIGUSR1 à un programme qui ne l'attend pas, \`kill\` du shell et \`kill(2)\`, et ce que deviennent les PID 0, -1 ou faux. [Lire la page](/comprendre/minitalk/signaux-et-kill).` },
        { titre: 'sigaction et handler', texte: `\`struct sigaction\`, \`sa_mask\`, \`sa_flags\`, pourquoi préférer \`sigaction\` à \`signal\`, et qui a envoyé le signal. [Lire la page](/comprendre/minitalk/sigaction-et-handler).` },
        { titre: `Ce qu'un handler peut faire`, texte: `Les fonctions sûres dans un handler, \`volatile sig_atomic_t\`, et la justification de ta globale. [Lire la page](/comprendre/minitalk/handler-async-signal-safe).` },
        { titre: 'Les signaux ne font pas la queue', texte: `Un signal en attente, pas deux${N}: fusion, rafale, ordre perdu. [Lire la page](/comprendre/minitalk/signaux-non-mis-en-file).` },
        { titre: 'Octets et bits', texte: `\`od\`, l'hexadécimal, les opérateurs de bits en bash, et ce que le seuil des 100 caractères impose. [Lire la page](/comprendre/minitalk/octets-et-bits).` },
        { titre: 'Se synchroniser', texte: `Pourquoi un délai fixe est fragile, une attente interrompue, et ce que le bonus appelle accusé de réception. [Lire la page](/comprendre/minitalk/synchronisation-accuse-reception).` },
        { titre: 'Unicode et UTF-8', texte: `Des caractères de plusieurs octets, \`wc -c\` contre \`wc -m\`, et le signe de \`char\`. [Lire la page](/comprendre/minitalk/unicode-utf8).` },
      ],
    },

    { type: 'titre', id: 'fiche', texte: 'La feuille de correction' },
    {
      type: 'texte',
      texte: `La seule copie publique, [une capture de l'intra avec sa transcription](https://github.com/wormav/42_eval/tree/main/Cursus/Minitalk), date du 23 décembre 2022${N}: elle précède la 5.0 et ne parle ni du README ni de la modification en soutenance. Celle de ton intra peut différer${N}; tout ce qui suit vient de cette capture, pas du sujet.`,
    },
    {
      type: 'texte',
      texte: `Les instructions générales valent 5 points${N}: «${N}The Makefile compiles both executables${N}» (1 point), «${N}The server name is 'server' and it prints his PID at launch${N}» (2 points), «${N}The client name is 'client' and is run as follows: './client PID_SERVER STRING_TO_PASS'${N}» (2 points). La partie obligatoire commence par une consigne au correcteur${N}: «${N}Check the code and ensure the signals are used only for the communication between the server and the client.${N}» Il **lit** ton code.`,
    },
    {
      type: 'texte',
      texte: `Le bloc «${N}Message transmission${N}» est en Yes/No${N}: «${N}It's possible to pass on a message of any size. Received messages must be displayed by the server, and must be obviously corrects! The server should never get stuck or print wrong characters.${N}» Le bloc «${N}Simple setup${N}» vaut 5 points${N}: plusieurs chaînes sans relancer le serveur (1 point), «${N}Only one global variable per program is allowed, or no global. Ask for explanations.${N}» (1 point), et «${N}The communication is done only using the signals SIGUSR1 and SIGUSR2.${N}» (3 points). La fiche ne chronomètre pas${N}: la vitesse vient du sujet seul. Le bonus n'est évalué que si l'obligatoire est parfait «${N}and the error management handles unexpected or bad usage${N}».`,
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `«${N}any size${N}» et «${N}never get stuck${N}»${N}: un message court qui passe ne prouve rien. C'est sur un long message, ou sur dix messages à la suite, que les signaux perdus se voient. Et «${N}Ask for explanations${N}» veut dire qu'on te demandera pourquoi ta globale existe${N}: prépare une phrase.`,
    },
    {
      type: 'texte',
      texte: `Côté testers, le plus cité est [minitalk-Tester de ThibaudM13](https://github.com/ThibaudM13/minitalk-Tester), un script zsh qui lance ton \`client\` avec le PID de ton serveur. Il envoie une phrase, la chaîne vide, 20${N}000 caractères, puis 25 longs messages à la suite, jamais en même temps. Il ne compare rien${N}: c'est toi qui lis le terminal du serveur. Il ne teste ni l'accusé de réception ni un PID faux, et aucun tester ne vérifie ce que la fiche lit dans le code (une globale, SIGUSR1 et SIGUSR2 seulement). Lance-le **après** tes propres essais.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'mes-cas', texte: 'Écrire ses cas avant de coder' },
    {
      type: 'texte',
      texte: `Avant d'écrire une ligne, fais la liste de ce que tu testeras${N}: un message court, la chaîne vide, un message de 20${N}000 caractères, dix messages à la suite sans relancer le serveur, un PID faux, un PID qui n'est pas un nombre, puis des emojis pour le bonus. Un long message se fabrique dans le shell, sans le taper${N}:`,
    },
    { type: 'commande', terminal: 'bash', commande: LONGUE },
    {
      type: 'texte',
      texte: `Tu dois lire \`20000\`. \`./client "$PID" "$s"\` enverra cette chaîne d'un coup${N}; si ton serveur en affiche moins, ou d'autres caractères, des signaux se sont perdus. Compte ce qu'il affiche avec \`wc -c\` plutôt qu'à l'œil.`,
    },

    { type: 'titre', id: 'interdites', texte: 'Repérer une fonction interdite' },
    {
      type: 'texte',
      texte: `La feuille de correction a un flag «${N}Forbidden function${N}». \`nm -u\` liste les symboles **utilisés mais non définis** dans un fichier objet${N}: les fonctions qu'il appelle sans les contenir. Ce fichier n'a pas de \`main\`${N}: il se compile avec \`-c\` en \`t.o\`, sans être exécuté.`,
    },
    {
      type: 'prediction',
      id: 'nm-u',
      terminal: 'bash',
      commande: NM_U,
      placeholder: 'Les symboles que nm -u affiche, et lesquels sont interdits',
      sortie: '                 U __stack_chk_fail\n                 U getpid\n                 U kill\n                 U printf\n                 U sigaddset\n                 U sigemptyset\n                 U sigprocmask',
      surligner: ['U printf', 'U sigprocmask'],
      explication: `\`U\` veut dire «${N}undefined${N}»${N}: \`t.o\` appelle ces fonctions, l'éditeur de liens les trouvera dans la libc. \`getpid\`, \`kill\`, \`sigaddset\` et \`sigemptyset\` sont autorisées. \`printf\` ne l'est pas${N}: seul \`ft_printf\`, ou un équivalent que tu as écrit, l'est. \`sigprocmask\` n'est pas dans la liste non plus, même si beaucoup de tutoriels l'utilisent. Lance \`nm -u\` sur chacun de tes \`.o\`${N}: chaque \`U\` doit être une fonction autorisée ou une fonction définie dans tes fichiers ou ta libft. \`__stack_chk_fail\` n'est pas de toi${N}: le gcc d'Ubuntu l'ajoute pour protéger la pile dès qu'une fonction a un tableau local, ici dans \`sigset_t\`. Sur macOS, chaque nom commence par \`_\`.`,
      verif: { commande: NM_U, attendu: '(?<![\\s\\S])\\s*U __stack_chk_fail\\n\\s*U getpid\\n\\s*U kill\\n\\s*U printf\\n\\s*U sigaddset\\n\\s*U sigemptyset\\n\\s*U sigprocmask\\s*(?![\\s\\S])' },
    },
  ],
  verifie: [
    {
      question: `Combien de variables globales le client peut-il avoir${N}?`,
      options: [
        `Aucune${N}: les globales sont interdites, comme dans get_next_line`,
        `Une au plus${N}: une par programme, et son usage doit être justifié`,
        `Autant que nécessaire${N}: le sujet les autorise pour les handlers`,
      ],
      bonne: 1,
      explication: `«${N}You are allowed to use one global variable per program (one for the client and one for the server), but its usage must be justified.${N}» La fiche ajoute «${N}or no global. Ask for explanations.${N}»`,
      revoir: 'sujet',
    },
    {
      question: `Peut-on envoyer SIGINT au serveur pour signaler la fin d'un message${N}?`,
      options: [
        `Non${N}: seuls SIGUSR1 et SIGUSR2 sont permis pour communiquer`,
        `Oui${N}: c'est un signal UNIX, donc «${N}exclusively use UNIX signals${N}» est respecté`,
        `Oui${N}: à condition de lui poser un handler avec \`sigaction\``,
      ],
      bonne: 0,
      explication: `«${N}You can only use these two signals: SIGUSR1 and SIGUSR2.${N}» La fiche y met 3 points sur 5 et le correcteur le vérifie en lisant le code.`,
      revoir: 'sujet',
    },
    {
      question: `Le serveur doit-il gérer deux clients qui envoient leur message en même temps${N}?`,
      options: [
        `Oui${N}: «${N}several clients${N}» veut dire plusieurs clients à la fois`,
        `Oui${N}: sinon la fiche met «${N}Crash${N}»`,
        `Non${N}: le sujet demande plusieurs clients à la suite, «${N}in a row${N}»`,
      ],
      bonne: 2,
      explication: `«${N}Your server should be able to receive strings from several clients in a row without needing to restart.${N}» À la suite, pas en même temps${N}; la fiche demande seulement «${N}multiple strings without needing to be restarted${N}».`,
      revoir: 'indefini',
    },
  ],
  defi: `Ton correcteur te demande que le serveur affiche, après chaque message, le nombre de caractères reçus${N}; ou que le client affiche un message d'erreur si le PID ne correspond à aucun processus. Fais l'une des deux dans ton minitalk, sans IA, et chronomètre-toi${N}: combien d'endroits de ton code as-tu touchés, et ton serveur reçoit-il toujours dix messages à la suite sans être relancé${N}?`,
  precedent: null,
  suivant: { slug: 'processus-et-pid', titre: 'Processus et PID' },
}
