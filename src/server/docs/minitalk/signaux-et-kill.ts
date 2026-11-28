// Page « Les signaux et kill » : matiere dans docs/ressources/minitalk-carte.md, concept 3, sections 2.3 et 5 (experiences 02 et 08 de l'annexe A).
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Citations : sujet v5.0 au mot pres (carte 1.2) ; la fiche (capture du 2022-12-23) est etiquetee ; kill(2) cite par les phrases de la carte, signal(7) paraphrase.
// Hors carte : « sauf le PID 1 » (kill(2) DESCRIPTION) et « l'appelant est epargne sous Linux » (kill(2) NOTES), man-pages 5.10.
// Aucune page ne transmet de donnees par signaux : les programmes ci-dessous envoient SIGUSR1 a un sleep ou demandent kill(pid, 0), sans client ni serveur.
// Jamais de vrai signal vers 0 ou un PID negatif : ces valeurs ne sont essayees qu'avec le signal 0. Pas de code de validation du PID, seulement les questions.
// Un PID se verifie par motif ou reference arriere, jamais par valeur ; les erreurs du shell passent par 2>&1 pour garder l'ordre. Aucune pause() : chaque verif finit seule.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const DEFAUT = `sleep 5 & p=$!
kill -USR1 $p
wait $p
echo "status : $?"
sleep 5 & p=$!
kill -USR2 $p
wait $p
echo "status : $?"`

const NUMEROS = `kill -l 10 12
kill -l USR1 USR2`

const KILL0 = `sleep 30 & p=$!
kill -0 $p 2>&1; echo "kill -0 $p : $?"
kill -0 99999999 2>&1; echo "kill -0 99999999 : $?"
kill -0 abc 2>&1; echo "kill -0 abc : $?"
kill $p; wait $p; echo "sleep, apres kill sans option : $?"`

const EXISTE = `cd "$(mktemp -d)" && cat > existe.c <<'EOF'
#include <errno.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* kill(pid, 0) n'envoie rien : il dit seulement si l'envoi serait possible. */
int	main(int argc, char **argv)
{
	int	i;
	int	pid;

	i = 1;
	while (i < argc)
	{
		pid = atoi(argv[i]);
		errno = 0;
		if (kill(pid, 0) == 0)
			printf("\\"%s\\" -> atoi : %d -> kill(%d, 0) = 0\\n", argv[i], pid, pid);
		else
			printf("\\"%s\\" -> atoi : %d -> kill(%d, 0) = -1 (%s)\\n",
				argv[i], pid, pid, strerror(errno));
		i++;
	}
	return (0);
}
EOF
cc -Wall -Wextra -Werror existe.c -o existe || exit 1
sleep 30 & vivant=$!
sleep 0.1 & mort=$!; wait $mort
./existe $vivant $mort 99999999 abc "" 0 -1 2147483648
echo "-- utilisateur nobody, vers le PID 1 :"
chmod 755 . existe; setpriv --reuid=65534 --regid=65534 --clear-groups ./existe 1 2>&1
kill $vivant`

const EXISTE_SORTIE = [
  '"14" -> atoi : 14 -> kill(14, 0) = 0',
  '"15" -> atoi : 15 -> kill(15, 0) = -1 (No such process)',
  '"99999999" -> atoi : 99999999 -> kill(99999999, 0) = -1 (No such process)',
  '"abc" -> atoi : 0 -> kill(0, 0) = 0',
  '"" -> atoi : 0 -> kill(0, 0) = 0',
  '"0" -> atoi : 0 -> kill(0, 0) = 0',
  '"-1" -> atoi : -1 -> kill(-1, 0) = 0',
  '"2147483648" -> atoi : -2147483648 -> kill(-2147483648, 0) = -1 (No such process)',
  '-- utilisateur nobody, vers le PID 1 :',
  '"1" -> atoi : 1 -> kill(1, 0) = -1 (Operation not permitted)',
].join('\n')

export const signauxEtKill: DocsPage = {
  projet: 'minitalk',
  slug: 'signaux-et-kill',
  titre: 'Les signaux et kill',
  intro: `Après cette page, tu sauras ce que SIGUSR1 fait à un programme qui ne l'attend pas, pourquoi on écrit toujours le nom d'un signal et jamais son numéro, comment \`kill\` envoie un signal depuis le shell et depuis le C, ce que deviennent les PID 0 et -1, et comment savoir si un PID existe sans rien lui envoyer.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'processus-et-pid', titre: 'Processus et PID' },
  mans: ['man 7 signal', 'man 2 kill', 'man 1 kill'],
  comprendre: [
    { type: 'titre', id: 'notification', texte: 'Un signal ne transporte rien' },
    {
      type: 'texte',
      texte: `Un **signal** est une notification que le noyau remet à un processus${N}: «${N}il s'est passé quelque chose${N}». Il n'a pas de contenu. Le processus qui le reçoit apprend seulement **lequel** est arrivé (son numéro), et, s'il le demande, qui l'a envoyé${N}; la page [sigaction et handler](/comprendre/minitalk/sigaction-et-handler) montre comment. Avec deux signaux permis, SIGUSR1 et SIGUSR2, chaque envoi dit «${N}l'un${N}» ou «${N}l'autre${N}», rien de plus. Tout le projet tient dans cette contrainte.`,
    },
    {
      type: 'texte',
      texte: `Les signaux de ctrl-C et ctrl-\\, la règle «${N}128 + le numéro${N}» pour un \`$?\` et \`kill -l\` sur un status sont expliqués dans la page [Signals et le terminal](/comprendre/minishell/signals) de minishell. Ici, on s'en tient aux deux signaux de minitalk et à la façon de les envoyer.`,
    },

    { type: 'titre', id: 'defaut', texte: "L'action par défaut" },
    {
      type: 'texte',
      texte: `Chaque signal a une **action par défaut**, celle que le noyau applique quand le programme n'a rien prévu. La section «${N}Standard signals${N}» de \`man 7 signal\` la donne pour chacun${N}: pour SIGUSR1 et SIGUSR2, c'est **Term**, le processus se termine. Ce \`sleep 5\` n'a rien prévu pour SIGUSR1. Le shell le lance, lui envoie le signal, l'attend avec \`wait\` et affiche son status${N}; puis il recommence avec SIGUSR2.`,
    },
    {
      type: 'prediction',
      id: 'action-defaut',
      terminal: 'bash',
      commande: DEFAUT,
      placeholder: `Deux status${N}: 0, ou autre chose${N}?`,
      sortie: 'status : 138\nstatus : 140',
      surligner: ['138', '140'],
      explication: `\`sleep\` n'a pas fini ses 5 secondes${N}: il est mort du signal, et le shell met 128 + son numéro dans \`$?\`. SIGUSR1 vaut 10 sous Linux, d'où 138${N}; SIGUSR2 vaut 12, d'où 140. Sur macOS, le même script affiche 158 et 159. Retiens la conséquence pour ton projet${N}: un signal qui arrive **avant** que le programme ait posé son handler le tue. Un serveur qui reçoit un SIGUSR1 pendant qu'il démarre ne l'ignore pas, il meurt.`,
      verif: { commande: DEFAUT, attendu: '(?<![\\s\\S])status : 138\\nstatus : 140\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Lancé dans ton terminal, un programme tué par SIGUSR1 fait écrire au shell une ligne comme \`User defined signal 1\`. Un script lancé par \`bash -c\` n'écrit rien, seul le status le dit. La section Essaie te le fait voir.`,
    },

    { type: 'titre', id: 'numeros', texte: 'Des noms, pas des numéros' },
    {
      type: 'texte',
      texte: `Le numéro d'un signal dépend du système. Le tableau des numéros de \`man 7 signal\` a plusieurs colonnes, une par famille d'architectures. \`kill -l\` traduit dans les deux sens${N}: un numéro en nom, un nom en numéro.`,
    },
    {
      type: 'prediction',
      id: 'kill-l',
      terminal: 'bash',
      commande: NUMEROS,
      placeholder: 'Deux noms, puis deux nombres',
      sortie: 'USR1\nUSR2\n10\n12',
      surligner: ['USR1', 'USR2'],
      explication: `Sous Linux, x86 comme ARM, 10 et 12 sont SIGUSR1 et SIGUSR2. Sur macOS, la même commande affiche \`BUS\` et \`SYS\`, puis 30 et 31${N}: le 10 de macOS est SIGBUS, qui n'a rien à voir. Un \`kill(pid, 10)\` écrit sur un poste Linux enverrait autre chose sur un Mac. Écris toujours \`SIGUSR1\` et \`SIGUSR2\`${N}: \`<signal.h>\` donne la bonne valeur sur chaque système. Même chose dans le shell${N}: \`kill -USR1\` plutôt que \`kill -10\`.`,
      verif: { commande: NUMEROS, attendu: '(?<![\\s\\S])USR1\\nUSR2\\n10\\n12\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'envoyer', texte: 'kill du shell et kill(2)' },
    {
      type: 'texte',
      texte: `Malgré son nom, \`kill\` ne tue pas${N}: il **envoie** un signal. Dans le shell, \`kill -USR1 PID\` (ou \`kill -s USR1 PID\`) envoie SIGUSR1 au processus PID${N}; sans option, \`kill PID\` envoie SIGTERM. Bash a son propre \`kill\` (un builtin, celui que tu tapes) et il existe aussi un programme \`/bin/kill\`, décrit par \`man 1 kill\`${N}; les deux font la même chose ici.`,
    },
    {
      type: 'texte',
      texte: `En C, c'est \`int kill(pid_t pid, int sig)\`, déclarée dans \`<signal.h>\` et autorisée par le sujet. Elle rend 0 si le signal a été envoyé, -1 sinon, et range la cause dans \`errno\` (\`man 2 kill\`, sections RETURN VALUE et ERRORS). Un -1 ne fait rien planter${N}: si tu ne regardes pas ce que rend \`kill\`, ton programme continue comme si le signal était parti.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `\`kill\` rend la main dès que le signal est **remis au noyau**. Un 0 ne veut pas dire que le destinataire l'a traité, ni même qu'il a déjà eu le processeur pour le faire. Ce que ça change quand on en envoie beaucoup est dans la page [Les signaux ne font pas la queue](/comprendre/minitalk/signaux-non-mis-en-file).`,
    },

    { type: 'titre', id: 'pid-speciaux', texte: 'pid 0, -1 et les négatifs' },
    {
      type: 'texte',
      texte: `Le premier argument de \`kill\` n'est pas toujours un seul processus. \`man 2 kill\` donne quatre cas${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'pid > 0', texte: `Le processus qui porte ce numéro, et lui seul. C'est le seul cas dont ton client a besoin.` },
        { titre: 'pid == 0', texte: `«${N}If pid equals 0, then sig is sent to every process in the process group of the calling process.${N}» Tout le **groupe** de l'appelant, l'appelant compris. Ce qu'est un groupe est expliqué dans la page [Signals et le terminal](/comprendre/minishell/signals) de minishell${N}: en gros, la commande tapée et ce qu'elle a lancé, ou tout un script et son shell.` },
        { titre: 'pid == -1', texte: `«${N}If pid equals -1, then sig is sent to every process for which the calling process has permission…${N}», sauf le PID 1. Sous Linux, l'appelant lui-même est épargné (\`man 2 kill\`, DESCRIPTION puis NOTES)${N}; tous tes autres processus, eux, reçoivent le signal.` },
        { titre: 'pid < -1', texte: `Le groupe dont le numéro est \`-pid\`${N}: \`kill(-4242, sig)\` vise le groupe 4242.` },
      ],
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Ne lance jamais \`kill -USR1 0\`, \`kill -USR1 -1\` ni \`kill -KILL -1\` sur ton poste pour voir. Avec 0, ton shell et tout ce qui est dans son groupe reçoivent le signal${N}; avec -1, **tous** les processus de ton utilisateur, ta session graphique comprise, et ceux qui n'ont rien prévu meurent (action Term). Les expériences de cette page ne passent 0 et -1 qu'avec le signal 0, qui n'envoie rien. Si tu veux voir le vrai effet, fais-le dans un conteneur que tu jettes après.`,
    },

    { type: 'titre', id: 'signal-zero', texte: `Le signal 0${N}: demander sans envoyer` },
    {
      type: 'texte',
      texte: `Il n'existe pas de signal numéro 0, et c'est exprès${N}: avec \`sig\` à 0, «${N}no signal is sent, but existence and permission checks are still performed${N}» (\`man 2 kill\`). \`kill\` répond seulement à la question «${N}pourrais-je envoyer un signal à ce PID${N}?${N}». Deux erreurs t'intéressent${N}: **ESRCH** («${N}No such process${N}»), aucun processus ne porte ce numéro${N}; **EPERM** («${N}Operation not permitted${N}»), il existe mais tu n'as pas le droit de lui envoyer un signal, en général parce qu'il appartient à un autre utilisateur.`,
    },
    {
      type: 'texte',
      texte: `Le shell sait le faire avec \`kill -0\`. Ici, un \`sleep 30\` vivant, un PID que personne ne porte, puis un argument qui n'est pas un nombre. À la fin, \`kill\` sans option arrête le \`sleep\`.`,
    },
    {
      type: 'prediction',
      id: 'kill-0-shell',
      terminal: 'bash',
      commande: KILL0,
      placeholder: `Que répond \`kill -0\` dans chaque cas, et quel status pour le sleep${N}?`,
      sortie: 'kill -0 7 : 0\nbash: line 3: kill: (99999999) - No such process\nkill -0 99999999 : 1\nbash: line 4: kill: abc: arguments must be process or job IDs\nkill -0 abc : 1\nsleep, apres kill sans option : 143',
      surligner: ['No such process', 'arguments must be process or job IDs', '143'],
      explication: `Le \`sleep\` vivant donne 0, sans recevoir quoi que ce soit${N}: il tourne toujours. 99999999 donne ESRCH, que le builtin écrit «${N}No such process${N}». Et \`abc\` est **refusé** avant tout envoi${N}: le \`kill\` du shell vérifie que son argument est un nombre. Garde ça en tête pour la suite, car \`atoi\` ne le fait pas. Le dernier status, 143, c'est 128 + 15${N}: SIGTERM, envoyé par \`kill\` sans option. Dans ton terminal, les messages commencent par \`bash: kill:\`, sans le \`line 3:\` qu'ajoute un script.`,
      verif: { commande: KILL0, attendu: '(?<![\\s\\S])kill -0 \\d+ : 0\\nbash: (line \\d+: )?kill: \\(99999999\\) - No such process\\nkill -0 99999999 : 1\\nbash: (line \\d+: )?kill: abc: arguments must be process or job IDs\\nkill -0 abc : 1\\nsleep, apres kill sans option : 143\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Ton client, lui, reçoit le PID sous forme de texte dans \`argv[1]\`, et doit le convertir en \`int\` avant d'appeler \`kill(2)\`. Le programme suivant fait exactement ce qu'un client naïf ferait${N}: \`atoi(argv[i])\`, puis \`kill(pid, 0)\`, et il affiche les deux étapes. Il reçoit huit arguments${N}: le PID d'un \`sleep\` vivant, celui d'un \`sleep\` fini, un nombre trop grand pour un PID, \`abc\`, la chaîne vide, \`0\`, \`-1\` et 2${N}147${N}483${N}648 (un de plus que le plus grand \`int\`). Puis il est relancé sous l'utilisateur \`nobody\` vers le PID 1. Prédis chaque ligne, surtout la conversion.`,
    },
    {
      type: 'prediction',
      id: 'existe',
      terminal: 'bash',
      commande: EXISTE,
      placeholder: `Pour chaque argument${N}: ce que rend atoi, puis 0, ESRCH ou EPERM`,
      sortie: EXISTE_SORTIE,
      surligner: ['"abc" -> atoi : 0 -> kill(0, 0) = 0', '"-1" -> atoi : -1 -> kill(-1, 0) = 0', 'atoi : -2147483648', 'Operation not permitted'],
      explication: `Le vivant donne 0, le fini et 99999999 donnent ESRCH. Puis le piège${N}: \`atoi\` ne signale **aucune erreur**. \`"abc"\` et \`""\` donnent 0, comme \`"0"\`, et \`kill(0, 0)\` **réussit**, puisque le groupe de l'appelant existe toujours. Avec SIGUSR1 au lieu de 0, ce client se l'enverrait à lui-même et à tout son groupe. \`"-1"\` rend 0 aussi${N}: il existe au moins un autre processus que l'appelant peut signaler, ici le \`sleep\` vivant. Avec SIGUSR1, il serait mort, et avec lui tous les autres processus de l'utilisateur. Enfin 2${N}147${N}483${N}648 ne tient pas dans un \`int\`${N}: pour \`atoi\`, c'est un comportement indéfini (N1570 7.22.1p1), et la glibc rend -2${N}147${N}483${N}648, un PID négatif, donc un groupe. Ne retiens pas cette valeur, retiens que rien ne t'avertit. La dernière ligne est EPERM${N}: \`nobody\` n'a pas le droit de signaler le PID 1, qui appartient à root.`,
      verif: { commande: EXISTE, attendu: '(?<![\\s\\S])"(\\d+)" -> atoi : \\1 -> kill\\(\\1, 0\\) = 0\\n"(\\d+)" -> atoi : \\2 -> kill\\(\\2, 0\\) = -1 \\(No such process\\)\\n"99999999" -> atoi : 99999999 -> kill\\(99999999, 0\\) = -1 \\(No such process\\)\\n"abc" -> atoi : 0 -> kill\\(0, 0\\) = 0\\n"" -> atoi : 0 -> kill\\(0, 0\\) = 0\\n"0" -> atoi : 0 -> kill\\(0, 0\\) = 0\\n"-1" -> atoi : -1 -> kill\\(-1, 0\\) = 0\\n"2147483648" -> atoi : -2147483648 -> kill\\(-2147483648, 0\\) = -1 \\(No such process\\)\\n-- utilisateur nobody, vers le PID 1 :\\n"1" -> atoi : 1 -> kill\\(1, 0\\) = -1 \\(Operation not permitted\\)\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Ce programme utilise \`printf\`, \`strerror\` et \`atoi\` de la libc${N}: c'est un outil d'expérience, et les deux premiers ne sont pas autorisés dans ton rendu. Dans le conteneur du banc, on est root, et root a le droit de tout signaler${N}: \`setpriv\` sert seulement à redevenir un utilisateur ordinaire pour voir EPERM. Sur le cluster, pas besoin de ce détour${N}: un PID qui appartient à un autre étudiant te donne EPERM.`,
    },

    { type: 'titre', id: 'valider', texte: 'Valider le PID donné au client' },
    {
      type: 'texte',
      texte: `Le sujet ne parle pas de la validation du PID. Il dit seulement «${N}You have to handle errors thoroughly. Under no circumstances should your program quit unexpectedly${N}». La fiche publique (capture du 2022-12-23) n'évalue le bonus que si «${N}the error management handles unexpected or bad usage${N}». Un correcteur qui tape \`./client abc "salut"\` ou \`./client 0 "salut"\` regarde ce qui se passe.`,
    },
    {
      type: 'texte',
      texte: `Reprends les huit lignes ci-dessus. Pour chacune, demande-toi si ton client doit la refuser, et **à quel moment**${N}: en lisant le texte, avant toute conversion, ou après un premier appel à \`kill\`. Quelques questions pour t'y aider, sans réponse${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Le texte', texte: `Quels caractères acceptes-tu${N}? Un signe \`+\` ou \`-\`, des espaces au début (que \`atoi\` saute sans rien dire), une chaîne vide${N}? Ton \`ft_atoi\` se comporte comme \`atoi\` (page [Nombres et texte](/comprendre/libft/nombres-et-texte))${N}; \`strtol\`, qui signale les erreurs, n'est pas dans la liste des fonctions autorisées.` },
        { titre: 'La valeur', texte: `Quelles valeurs un PID ne peut-il jamais prendre, vu les quatre cas de \`kill\`${N}? À partir de combien de chiffres ton \`int\` déborde-t-il, et comment le vois-tu **avant** que la conversion dépasse${N}?` },
        { titre: 'Le processus', texte: `Un nombre correct peut ne correspondre à aucun processus (ESRCH), ou à celui d'un autre utilisateur (EPERM). Faut-il un \`kill(pid, 0)\` d'abord, ou suffit-il de regarder ce que rend le premier vrai envoi${N}?` },
        { titre: 'Pendant l\'envoi', texte: `Le serveur peut s'arrêter au milieu d'un message. Un \`kill(pid, 0)\` qui a réussi au départ ne dit rien des envois suivants${N}: que fait ton client si le centième \`kill\` rend -1${N}?` },
      ],
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Un nombre valide n'est pas forcément ton serveur. Si tu as relancé le serveur, l'ancien PID peut ne plus exister, ou appartenir à un autre de tes programmes, qui meurt en recevant SIGUSR1 (action Term). Ni \`kill(pid, 0)\` ni aucune vérification ne peut savoir que c'est le mauvais processus${N}: relis le PID affiché à chaque lancement (page [Processus et PID](/comprendre/minitalk/processus-et-pid)).`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'terminal', texte: 'Dans ton terminal' },
    {
      type: 'texte',
      texte: `Ces étapes se tapent à la main, dans un terminal interactif${N}: c'est là que le shell annonce un programme mort d'un signal.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Lance un sleep en arrière-plan',
          texte: `Le shell affiche le numéro de job entre crochets, puis le PID.`,
          commande: { terminal: 'bash', commande: 'sleep 30 &' },
        },
        {
          titre: 'Envoie-lui SIGUSR1',
          texte: `\`%1\` désigne le job 1, sans avoir à recopier le PID.`,
          prediction: {
            id: 'user-defined',
            terminal: 'bash',
            commande: 'kill -USR1 %1',
            placeholder: `Que dit le shell, et quand${N}?`,
            sortie: '[1]+  User defined signal 1   sleep 30',
            surligner: ['User defined signal 1'],
            explication: `Le shell annonce la mort du job, en général au prompt suivant (appuie sur Entrée si rien ne s'affiche). «${N}User defined signal 1${N}» est le nom long de SIGUSR1. Dans un script, ce message n'apparaît pas${N}: seul \`$?\` vaut 138. Le vieux bash de macOS écrit aussi le numéro, \`User defined signal 1: 30\`.`,
            verif: null,
            noteVerif: `message écrit par un bash interactif seulement ; vérifié au banc en lançant bash -i sous script (util-linux) : « [1]+  User defined signal 1   sleep 30 ». bash --posix -c n'écrit rien.`,
          },
        },
        {
          titre: 'La liste complète',
          texte: `\`kill -l\` liste tous les signaux de ton système avec leur numéro. Cherche SIGUSR1 et SIGUSR2, puis SIGTERM et SIGKILL${N}: ce sont ceux qui arrêtent tes programmes d'expérience.`,
          commande: { terminal: 'bash', commande: 'kill -l' },
        },
      ],
    },

    { type: 'titre', id: 'tes-pid', texte: 'Tes propres PID' },
    {
      type: 'texte',
      texte: `Recopie \`existe.c\` (le programme ci-dessus) dans un dossier à toi et compile-le avec \`cc -Wall -Wextra -Werror existe.c -o existe\`. Il n'envoie jamais de signal, tu peux lui donner n'importe quel argument. Avant chaque commande, écris ce que tu attends.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Ton shell et le PID 1',
          texte: `Sur ton poste, tu n'es pas root${N}: le PID 1 doit répondre autrement que dans le conteneur. Et \`-1\`${N}?`,
          commande: { terminal: 'bash', commande: './existe $$ 1 -1' },
        },
        {
          titre: `Les arguments qu'un correcteur tapera`,
          texte: `Ajoute les tiens. Pour chaque ligne qui rend 0 alors que ce n'est pas un PID, note ce qu'aurait fait un vrai SIGUSR1.`,
          commande: { terminal: 'bash', commande: `./existe " 42" +42 42abc 0042 -0 4294967296` },
        },
        {
          titre: `Le processus d'un autre`,
          texte: `\`ps -o pid=,user= -U root | head -3\` te donne trois PID qui appartiennent à root. Passe-les à \`existe\`${N}: EPERM, ou ESRCH${N}?`,
          commande: { terminal: 'bash', commande: 'ps -o pid=,user= -U root | head -3' },
        },
      ],
    },
  ],
  verifie: [
    {
      question: `Un programme qui n'a posé aucun handler reçoit SIGUSR1. Que se passe-t-il${N}?`,
      options: [
        `Rien${N}: un signal sans handler est ignoré`,
        `Il se termine${N}: l'action par défaut de SIGUSR1 est Term`,
        `Le signal attend qu'un handler soit posé`,
      ],
      bonne: 1,
      explication: `\`man 7 signal\` donne Term pour SIGUSR1 et SIGUSR2. Le \`sleep\` de l'expérience meurt avec le status 138 (128 + 10, sous Linux).`,
      revoir: 'defaut',
    },
    {
      question: `Pourquoi écrire \`SIGUSR1\` plutôt que \`10\`${N}?`,
      options: [
        `Parce que le numéro change d'un système à l'autre`,
        `Parce que la Norme interdit les nombres dans le code`,
        `Parce que \`kill\` refuse les numéros`,
      ],
      bonne: 0,
      explication: `SIGUSR1 vaut 10 sous Linux et 30 sur macOS, où 10 est SIGBUS. \`<signal.h>\` donne la bonne valeur partout.`,
      revoir: 'numeros',
    },
    {
      question: `\`kill(0, SIGUSR1)\`${N}: qui reçoit le signal${N}?`,
      options: [
        `Personne${N}: 0 n'est pas un PID valide, \`kill\` rend -1`,
        `Le processus 0 du système`,
        `Tout le groupe de l'appelant, l'appelant compris`,
      ],
      bonne: 2,
      explication: `«${N}If pid equals 0, then sig is sent to every process in the process group of the calling process.${N}» Un client qui convertit \`"abc"\` avec \`atoi\` en arrive là.`,
      revoir: 'pid-speciaux',
    },
    {
      question: `Comment savoir si un PID existe sans lui envoyer de signal${N}?`,
      options: [
        `\`kill(pid, 0)\``,
        `\`kill(pid, SIGUSR1)\`, puis regarder s'il répond`,
        `\`getpid()\``,
      ],
      bonne: 0,
      explication: `Avec le signal 0, rien n'est envoyé, mais l'existence et les droits sont vérifiés${N}: 0, ou -1 avec ESRCH ou EPERM.`,
      revoir: 'signal-zero',
    },
    {
      question: `Que rend \`atoi("abc")\`${N}?`,
      options: [
        `-1, pour signaler l'erreur`,
        `0, sans aucune erreur signalée`,
        `Un nombre au hasard`,
      ],
      bonne: 1,
      explication: `\`atoi\` ne signale rien${N}: \`"abc"\`, \`""\` et \`"0"\` donnent tous 0. C'est à ton client de regarder le texte avant de le convertir.`,
      revoir: 'valider',
    },
  ],
  defi: `Ton correcteur te demande que le client refuse, avec un message d'erreur, tout PID qui n'est pas un nombre strictement positif${N}: \`abc\`, la chaîne vide, \`0\`, \`-1\`, \`42abc\`. Fais-le dans ton minitalk, sans IA, et chronomètre-toi${N}: ton client refuse-t-il ces cinq arguments **avant** d'envoyer le moindre signal, et accepte-t-il toujours le vrai PID de ton serveur${N}?`,
  precedent: { slug: 'processus-et-pid', titre: 'Processus et PID' },
  suivant: { slug: 'sigaction-et-handler', titre: 'sigaction et handler' },
}
