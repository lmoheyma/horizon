// Page « Processus et PID » : matiere dans docs/ressources/minitalk-carte.md, concept 2, sections 2.2 et 2.3 (experiences 01, 13 et 18 de l'annexe A).
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Citations : sujet v5.0 au mot pres (carte 1.2) ; getpid(2), pause(2) et ps(1) sont paraphrases, la page renvoie au man.
// Aucune page ne transmet de donnees par signaux : les programmes affichent leur PID ou attendent un signal, sans client ni serveur.
// Un PID se verifie par motif ou par reference arriere (« different du precedent »), jamais par valeur ; pid_max n'est donne que pour le banc.
// Le temps CPU de la boucle depend de la charge : seul l'etat (S ou R) et le 00:00:00 de pause() sont verifies. Chaque verif finit seule.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const PID = `cd "$(mktemp -d)" && cat > pid.c <<'EOF'
#include <stdio.h>
#include <unistd.h>

int	main(void)
{
	printf("mon PID : %d\\n", getpid());
	return (0);
}
EOF
cc -Wall -Wextra -Werror pid.c -o pid && ./pid && ./pid && echo "PID du shell : $$"`

const DERNIER = `sleep 30 & echo "PID de sleep : $!"
ps -o pid=,args= -p $!
kill $!`

const TAMPON = `cd "$(mktemp -d)" && cat > affiche_pid.c <<'EOF'
#include <stdio.h>
#include <unistd.h>

int	main(void)
{
#ifdef AVEC_WRITE
	char	msg[] = "PID affiche avec write\\n";

	if (write(1, msg, sizeof(msg) - 1) < 0)
		return (1);
#else
	printf("PID affiche avec printf : %d\\n", getpid());
#endif
	pause();
	return (0);
}
EOF
cc -Wall -Wextra -Werror affiche_pid.c -o avec_printf || exit 1
cc -Wall -Wextra -Werror -D AVEC_WRITE affiche_pid.c -o avec_write || exit 1
echo "-- avec_printf, dans un pipe, arrete au bout de 1 s :"
timeout 1 ./avec_printf | cat
echo "-- avec_write, dans un pipe, arrete au bout de 1 s :"
timeout 1 ./avec_write | cat`

const ATTEND_C = `#include <signal.h>
#include <unistd.h>

static volatile sig_atomic_t	g_recu;

static void	noter(int sig)
{
	(void)sig;
	g_recu = 1;
}

/* ./attend p : attend avec pause() ; ./attend b : boucle sans rien faire. */
int	main(int argc, char **argv)
{
	signal(SIGUSR1, noter);
	if (write(1, "pret\\n", 5) < 0)
		return (1);
	while (!g_recu)
		if (argc > 1 && argv[1][0] == 'p')
			pause();
	return (0);
}`

const ATTEND = `cd "$(mktemp -d)" && cat > attend.c <<'EOF'
${ATTEND_C}
EOF
cc -Wall -Wextra -Werror attend.c -o attend || exit 1
./attend p > sp & a=$!
./attend b > sb & b=$!
for i in $(seq 50); do grep -q pret sp && grep -q pret sb && break; sleep 0.1; done
sleep 1
ps -o stat=,time=,args= -p $a,$b | sed 's/ *$//'
kill $a $b; wait $a $b; echo "les deux sont finis"`

export const processusEtPid: DocsPage = {
  projet: 'minitalk',
  slug: 'processus-et-pid',
  titre: 'Processus et PID',
  intro: `Après cette page, tu sauras d'où vient le numéro que ton serveur doit afficher, pourquoi il change à chaque lancement, comment le lire depuis le shell, pourquoi un PID affiché peut ne jamais arriver, et comment un programme attend sans occuper le processeur.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  mans: ['man 2 getpid', 'man 2 pause', 'man 1 ps'],
  comprendre: [
    { type: 'titre', id: 'lancements', texte: 'Un lancement, un PID' },
    {
      type: 'texte',
      texte: `Un programme lancé devient un **processus**${N}: le noyau lui réserve de la mémoire, lui donne une place dans sa table et un numéro, le **PID** (process ID). \`getpid()\` rend ce numéro au programme lui-même${N}; elle ne prend aucun argument et ne peut pas échouer (\`man 2 getpid\`). C'est ce que le sujet demande au serveur au démarrage${N}: «${N}The server must be started first. Upon launch, it must print its PID.${N}»`,
    },
    {
      type: 'texte',
      texte: `Ce programme affiche son PID et s'arrête. Le shell le lance deux fois de suite, puis affiche son propre PID avec \`$$\`. Note ce que tu attends sur chaque ligne avant de lancer.`,
    },
    {
      type: 'prediction',
      id: 'deux-lancements',
      terminal: 'bash',
      commande: PID,
      placeholder: `Trois lignes${N}: les deux PID sont-ils égaux${N}?`,
      sortie: 'mon PID : 14\nmon PID : 15\nPID du shell : 1',
      surligner: ['mon PID : 14', 'mon PID : 15'],
      explication: `Le même binaire, lancé deux fois, reçoit deux PID différents${N}: chaque lancement crée un nouveau processus, qui reçoit un autre numéro. C'est pour ça que le sujet fait afficher le PID par le serveur et le fait passer en argument au client${N}: on ne peut pas l'écrire dans le code, ni le deviner d'avance. Les petits numéros viennent du conteneur du banc, où le \`bash\` lancé est le tout premier processus (PID 1). Sur ta machine, tes numéros seront sans doute plus grands, et différents d'un essai à l'autre.`,
      verif: { commande: PID, attendu: '(?<![\\s\\S])mon PID : (\\d+)\\nmon PID : (?!\\1\\n)\\d+\\nPID du shell : \\d+\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Ce programme utilise \`printf\`, interdit dans ton rendu${N}: c'est un outil d'expérience. Qui crée un processus, son parent (PPID), \`fork\`, \`$BASHPID\` et les zombies sont expliqués dans la page [Processes, fork et wait](/comprendre/minishell/processes) de minishell${N}; minitalk n'en a pas besoin, ils ne sont pas répétés ici.`,
    },

    { type: 'titre', id: 'shell', texte: `Le PID vu du shell${N}: $$, $! et ps` },
    {
      type: 'texte',
      texte: `Le shell te donne deux PID sans écrire de C. \`$$\` vaut le PID du shell lui-même. \`$!\` vaut celui du **dernier programme lancé en arrière-plan** avec \`&\`${N}: le shell rend la main tout de suite, et \`$!\` garde le numéro pour la suite (section Special Parameters de \`man bash\`). \`ps\` liste les processus${N}; \`-p\` choisit lesquels par leur PID, et \`-o\` choisit les colonnes (un \`=\` après le nom supprime l'en-tête).`,
    },
    {
      type: 'prediction',
      id: 'dernier-lance',
      terminal: 'bash',
      commande: DERNIER,
      placeholder: `Le nombre affiché par echo et celui de ps sont-ils les mêmes${N}?`,
      sortie: 'PID de sleep : 7\n    7 sleep 30',
      surligner: ['PID de sleep : 7', '    7 sleep 30'],
      explication: `\`$!\` et la colonne PID de \`ps\` donnent le même nombre${N}: c'est bien le processus \`sleep 30\`, qui tourne pendant que le shell continue. Le dernier \`kill\` l'arrête pour ne pas le laisser tourner 30 s${N}; ce que fait \`kill\` est le sujet de la page suivante. C'est ainsi qu'un script lance un programme en arrière-plan et le retrouve ensuite, comme le font les expériences de ces pages${N}: \`./compte > sortie & p=$!\`, puis des \`kill\` vers \`$p\`.`,
      verif: { commande: DERNIER, attendu: '(?<![\\s\\S])PID de sleep : (\\d+)\\n\\s*\\1 sleep 30\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `L'ordre de lancement est imposé${N}: le serveur d'abord, puis le client avec le PID que le serveur a affiché. Tu peux lancer \`./server &\` puis \`./client "$!" "message"\` dans un seul terminal, mais ce que le serveur affiche se mélange alors à ton invite de commande et à ce que tu tapes. Deux terminaux côte à côte sont plus clairs${N}: le serveur dans l'un, les clients dans l'autre.`,
    },

    { type: 'titre', id: 'recycles', texte: 'Un PID se recycle' },
    {
      type: 'texte',
      texte: `Quand un processus se termine, son numéro redevient libre, et le noyau peut le réattribuer plus tard à un autre programme. Les PID ne dépassent pas une limite, \`/proc/sys/kernel/pid_max\`. Dans la VM Docker du banc, cette limite vaut 99${N}999${N}; celle de ton poste peut être différente, la section Essaie te la fait lire.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Un PID ne désigne un programme que tant qu'il tourne. Si tu arrêtes ton serveur et relances un client avec l'ancien numéro, deux cas${N}: aucun processus ne porte ce numéro, ou un **autre** programme l'a reçu entre-temps, et c'est lui qui reçoit tes signaux. La page [Les signaux et kill](/comprendre/minitalk/signaux-et-kill) montre ce que \`kill\` répond dans le premier cas et ce que SIGUSR1 fait à un programme qui ne l'attend pas.`,
    },

    { type: 'titre', id: 'afficher', texte: 'Afficher son PID sans le perdre' },
    {
      type: 'texte',
      texte: `Dans un terminal, une ligne terminée par \`\\n\` et écrite par \`printf\` apparaît tout de suite. Ce n'est plus vrai quand stdout part dans un **pipe**, et c'est ce que fait un tester qui veut lire ton PID${N}: \`printf\` range alors le texte dans un tampon et ne l'envoie qu'une fois le tampon plein ou le programme terminé normalement. La page [Écrire avec write et compter](/comprendre/ft_printf/ecrire-et-compter) de ft_printf détaille les trois modes de ce tampon${N}; ici, une seule question compte${N}: que devient la ligne si le programme ne se termine jamais normalement${N}?`,
    },
    {
      type: 'texte',
      texte: `Le même source est compilé deux fois${N}: \`avec_printf\` affiche son PID avec \`printf\`, \`avec_write\` écrit une ligne fixe avec \`write\`. Les deux attendent ensuite dans \`pause()\`, comme un serveur qui attend son premier signal. \`timeout 1\` les arrête au bout d'une seconde, et \`| cat\` met leur stdout dans un pipe.`,
    },
    {
      type: 'prediction',
      id: 'pid-tampon',
      terminal: 'bash',
      commande: TAMPON,
      placeholder: `Ce qui arrive après chaque ligne --${N}: quelque chose, ou rien${N}?`,
      sortie: '-- avec_printf, dans un pipe, arrete au bout de 1 s :\n-- avec_write, dans un pipe, arrete au bout de 1 s :\nPID affiche avec write',
      surligner: ['PID affiche avec write'],
      explication: `Avec \`printf\`, **rien** n'arrive${N}: la ligne attend dans le tampon pendant \`pause()\`, puis \`timeout\` tue le programme, et le tampon meurt avec lui. Avec \`write\`, la ligne part au moment de l'appel${N}: \`write\` est un appel système, elle ne garde rien. Lancés dans un terminal, sans \`| cat\`, les deux programmes auraient affiché leur ligne. Le \`printf\` de la libc n'est de toute façon pas autorisé${N}; un \`ft_printf\` qui appelle \`write\` à chaque conversion n'a pas ce problème. Pour écrire un nombre avec \`write\`, il faut d'abord le convertir en chiffres, comme le fait ta libft (page [Nombres et texte](/comprendre/libft/nombres-et-texte)).`,
      verif: { commande: TAMPON, attendu: '(?<![\\s\\S])-- avec_printf, dans un pipe, arrete au bout de 1 s :\\n-- avec_write, dans un pipe, arrete au bout de 1 s :\\nPID affiche avec write\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Le sujet ne fixe pas le format de la ligne du PID. Certains testers en supposent un${N}: l'un d'eux lit stdout du serveur par un pipe et cherche le PID sur la deuxième ligne d'une bannière de trois. C'est une convention de ce tester, pas une exigence${N}; retiens seulement que ton PID doit arriver même quand stdout n'est pas un terminal.`,
    },

    { type: 'titre', id: 'attendre', texte: 'Attendre sans occuper le processeur' },
    {
      type: 'texte',
      texte: `Entre deux messages, ton serveur n'a rien à faire. Il y a deux façons de ne rien faire${N}: tourner dans une boucle qui teste une variable, ou dormir jusqu'au prochain signal avec \`pause()\`. \`man 2 pause\` dit qu'elle endort le programme jusqu'à ce qu'un signal arrive, et qu'elle ne revient que si un handler a été appelé${N}; elle rend alors -1.`,
    },
    {
      type: 'texte',
      texte: `\`attend\` fait l'un ou l'autre selon son argument${N}: \`p\` pour \`pause()\`, \`b\` pour la boucle. Les deux finissent quand ils reçoivent SIGUSR1 (le handler \`noter\` met la globale à 1). Le shell les lance tous les deux, attend qu'ils aient écrit \`pret\`, leur laisse une seconde, puis demande à \`ps\` leur état (\`stat\`) et le temps de processeur qu'ils ont consommé (\`time\`). À la fin, il les arrête avec \`kill\` sans option, qui envoie SIGTERM${N}: ce signal-là n'a pas de handler et arrête le programme où qu'il en soit${N}; SIGUSR1, tu l'enverras toi-même dans la section Essaie.`,
    },
    {
      type: 'prediction',
      id: 'pause-ou-boucle',
      terminal: 'bash',
      commande: ATTEND,
      placeholder: 'État et temps de processeur de chacun après une seconde',
      sortie: 'S    00:00:00 ./attend p\nR    00:00:01 ./attend b\nles deux sont finis',
      surligner: ['S    00:00:00 ./attend p', 'R    00:00:01 ./attend b'],
      explication: `\`S\` veut dire «${N}sleeping${N}»${N}: le programme en \`pause()\` dort, le noyau ne lui donne pas le processeur, et son temps reste à zéro. \`R\` veut dire «${N}running${N}» (ou prêt à tourner)${N}: la boucle teste \`g_recu\` sans arrêt et consomme environ une seconde de processeur par seconde, un cœur entier pour ne rien faire. Sur une machine chargée, ce temps peut être un peu plus bas${N}; l'état, lui, ne change pas. Un serveur qui attend en boucle ne marque pas d'erreur, mais il chauffe un cœur pendant toute la soutenance. Le handler, \`signal\` et le type de \`g_recu\` sont expliqués dans les pages [sigaction et handler](/comprendre/minitalk/sigaction-et-handler) et [Ce qu'un handler peut faire](/comprendre/minitalk/handler-async-signal-safe).`,
      verif: { commande: ATTEND, attendu: '(?<![\\s\\S])S\\s+00:00:00 \\./attend p\\nR\\s+\\d\\d:\\d\\d:\\d\\d \\./attend b\\nles deux sont finis\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `\`while (!g_recu) pause();\` cache une question${N}: que se passe-t-il si le signal arrive **après** le test de \`g_recu\` mais **avant** l'appel à \`pause()\`${N}? Si c'est le cas, le programme se rendort et attend un signal qui est déjà passé. C'est pour ça que l'expérience ci-dessus finit par SIGTERM et non par SIGUSR1${N}: elle ne peut pas rester bloquée. La page [Se synchroniser](/comprendre/minitalk/synchronisation-accuse-reception) revient sur ce moment.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'deux-terminaux', texte: 'Deux terminaux' },
    {
      type: 'texte',
      texte: `Ouvre deux terminaux côte à côte, comme pour ton futur serveur et ton client. Dans un dossier à toi, recopie \`attend.c\` (le programme ci-dessus) et compile-le avec \`cc -Wall -Wextra -Werror attend.c -o attend\`.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: `Terminal 1${N}: lance le programme qui attend`,
          texte: `Il écrit \`pret\` puis ne rend pas la main${N}: il dort dans \`pause()\`.`,
          commande: { terminal: 'terminal 1', commande: './attend p' },
        },
        {
          titre: `Terminal 2${N}: retrouve son PID`,
          texte: `\`-C\` choisit les processus par leur nom (Linux seulement). Note le PID, l'état et le temps.`,
          commande: { terminal: 'terminal 2', commande: 'ps -o pid,stat,time,args -C attend' },
        },
        {
          titre: `Terminal 2${N}: réveille-le`,
          texte: `Remplace \`PID\` par le nombre lu. Dans le terminal 1, \`attend\` se termine et l'invite revient.`,
          commande: { terminal: 'terminal 2', commande: 'kill -USR1 PID' },
        },
        {
          titre: 'Recommence',
          texte: `Relance \`./attend p\` dans le terminal 1 et relis son PID dans le terminal 2${N}: il a changé. Envoie SIGUSR1 à l'**ancien** numéro${N}: que répond \`kill\`${N}? La page [Les signaux et kill](/comprendre/minitalk/signaux-et-kill) l'explique.`,
        },
      ],
    },

    { type: 'titre', id: 'pid-max', texte: 'La limite de ton poste' },
    {
      type: 'texte',
      texte: `Regarde jusqu'où montent les PID sur ta machine${N}:`,
    },
    { type: 'commande', terminal: 'bash', commande: 'cat /proc/sys/kernel/pid_max' },
    {
      type: 'texte',
      texte: `Le banc affiche \`99999\`${N}; ton poste peut afficher autre chose. Ce fichier n'existe que sous Linux. Quelle que soit la limite, un numéro libéré peut être réattribué à un autre programme${N}: un vieux PID n'est jamais une adresse sûre.`,
    },
  ],
  verifie: [
    {
      question: `Tu lances \`./server\`, tu l'arrêtes, puis tu le relances. A-t-il le même PID${N}?`,
      options: [
        `Oui${N}: le PID est fixé par le nom du programme`,
        `Non${N}: chaque lancement crée un nouveau processus, avec un nouveau numéro`,
        `Oui${N}: tant que tu restes dans le même terminal`,
      ],
      bonne: 1,
      explication: `Deux lancements du même binaire donnent deux PID différents${N}: c'est pour ça que le serveur l'affiche à chaque démarrage et que le client le reçoit en argument.`,
      revoir: 'lancements',
    },
    {
      question: `Que contient \`$!\` juste après \`./server &\`${N}?`,
      options: [
        `Le PID du shell`,
        `Le code de retour de \`./server\``,
        `Le PID du serveur, lancé en arrière-plan`,
      ],
      bonne: 2,
      explication: `\`$!\` vaut le PID du dernier programme lancé en arrière-plan avec \`&\`. Le PID du shell, c'est \`$$\`${N}; le code de retour du dernier programme fini, \`$?\`.`,
      revoir: 'shell',
    },
    {
      question: `Un programme bloqué dans \`pause()\` consomme-t-il du temps de processeur${N}?`,
      options: [
        `Non${N}: il dort (état \`S\`) jusqu'au prochain signal`,
        `Oui${N}: il vérifie sans arrêt si un signal est arrivé`,
        `Oui, mais moins qu'une boucle vide`,
      ],
      bonne: 0,
      explication: `Après une seconde, \`ps\` affiche \`S\` et \`00:00:00\` pour \`pause()\`, \`R\` et environ une seconde pour la boucle vide. C'est le noyau qui réveille le programme quand le signal arrive.`,
      revoir: 'attendre',
    },
    {
      question: `Un serveur affiche son PID avec le \`printf\` de la libc puis attend dans \`pause()\`. Pourquoi un tester qui lit sa sortie par un pipe peut-il ne jamais voir le PID${N}?`,
      options: [
        `Parce que \`getpid\` échoue quand stdout est un pipe`,
        `Parce que la ligne reste dans le tampon de stdio et meurt avec le programme`,
        `Parce que \`pause()\` efface ce qui a été écrit`,
      ],
      bonne: 1,
      explication: `Vers un pipe, \`printf\` garde le texte dans son tampon, même après \`\\n\`. Le programme ne se termine jamais normalement, le tampon n'est jamais vidé. \`write\` envoie la ligne au moment de l'appel.`,
      revoir: 'afficher',
    },
  ],
  defi: `Ton correcteur te demande que le serveur affiche son PID **et** un message «${N}En attente…${N}» au démarrage puis chaque fois qu'un message est terminé. Fais-le dans ton minitalk, sans IA, et chronomètre-toi${N}: le message arrive-t-il aussi quand la sortie du serveur passe par \`| cat\`${N}?`,
  precedent: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  suivant: { slug: 'signaux-et-kill', titre: 'Les signaux et kill' },
}
