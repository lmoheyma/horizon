// Page « Déconnexions et SIGPIPE » : carte ft_irc, concept 4, §2.1 (Networking specials), §2.3, annexe A (sonde, sigpipe, ngircd.sh). Sorties de l'image
// amd64 du banc (noyau 6.12 de Docker Desktop, ngircd 26.1, --network none). Sondes sur le pid du process observe (ss -tnp), jamais sur le seul port ni sur un
// numero de fd (Rosetta en ouvre d'autres) ; ngircd attendu sur son journal ; chaque commande tue et attend ses process (trap). Anti-corrige (§5.C) : aucun
// nettoyage de client ecrit, pas meme un close apres recv ; signal(SIGPIPE, SIG_IGN) et MSG_NOSIGNAL n'apparaissent que dans le jouet ecrit (§5.B.13).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «
const exacte = (s: string) => '(?<![\\s\\S])' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*(?![\\s\\S])' // sortie exacte, ancree aux deux bouts

// Seul outil commun aux jouets C++ (annexe A, connecte.hpp).
const CONNECTE = `cd "$(mktemp -d)" && cat > connecte.hpp <<'EOF'
// Outil commun aux jouets : un socket TCP connecte a 127.0.0.1:6667 (ou -1).
#include <arpa/inet.h>
#include <cstring>
#include <netinet/in.h>
#include <sys/socket.h>

static int	connecte()
{
	int			fd = socket(AF_INET, SOCK_STREAM, 0);
	sockaddr_in	a;

	std::memset(&a, 0, sizeof a);
	a.sin_family = AF_INET;
	a.sin_port = htons(6667);
	a.sin_addr.s_addr = inet_addr("127.0.0.1");
	if (connect(fd, reinterpret_cast<sockaddr *>(&a), sizeof a) < 0)
		return (-1);
	return (fd);
}
EOF`

// Tue (-9 : un nc stoppe ignore TERM) et attend les process de fond ; ATTEND_NC vise le socket du nc lance juste avant (pid $P).
const NETTOIE = `trap 'kill -9 $(jobs -p) 2>/dev/null; wait' EXIT`
const ATTEND_NC = `until ss -ltnp | grep -q "pid=$P,"; do [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done`
// Le jouet lit sa ligne sur une fifo ouverte en lecture-ecriture par bash (fd 4) : il avance quand la sonde a vu ce qu'elle attendait.
const FIFO = 'mkfifo go; exec 4<>go'

const SONDE = `SECONDS=0; ${NETTOIE}
${CONNECTE}
cat > sonde.cpp <<'EOF'
// Un seul poll(), puis un seul recv() ; garde ensuite le socket jusqu'a une ligne sur l'entree.
// Argument "abc" : attend d'abord une ligne, puis envoie abc au pair (qui ne le lira pas).
#include "connecte.hpp"
#include <cerrno>
#include <iostream>
#include <poll.h>
#include <string>

int	main(int argc, char **argv)
{
	pollfd	p;
	char	buf[512];
	ssize_t	n;

	p.fd = connecte();
	if (p.fd < 0)
		return (1);
	if (argc > 1 && std::strcmp(argv[1], "abc") == 0)
	{
		std::cin.get();
		send(p.fd, "abc", 3, 0);
	}
	p.events = POLLIN;
	p.revents = 0;
	std::cout << "poll -> " << poll(&p, 1, 10000) << ", revents =" << (p.revents & POLLIN ? " POLLIN" : "");
	std::cout << (p.revents & POLLHUP ? " POLLHUP" : "") << (p.revents & POLLERR ? " POLLERR" : "") << std::endl;
	n = recv(p.fd, buf, sizeof buf, 0);
	std::cout << "recv -> " << n << (n < 0 ? std::string(" (") + std::strerror(errno) + ")" : "") << std::endl;
	std::cin.get();
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 sonde.cpp -o sonde
${FIFO}
for cas in tue stoppe-tue; do
	echo "-- $cas"
	nc -l 127.0.0.1 6667 > /dev/null & P=$!
	${ATTEND_NC}
	if [ $cas = tue ]; then ./sonde < go > sortie & S=$!; else ./sonde abc < go > sortie & S=$!; fi
	until ss -tnp state established | grep -q "pid=$P,"; do [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done
	if [ $cas = stoppe-tue ]; then
		kill -STOP $P; echo >&4
		until ss -tnp state established | grep "pid=$P," | grep -q '^3 '; do [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done
		ss -tnp state established | grep "pid=$P," | awk '{print "Recv-Q du nc =", $1}'
	fi
	kill -9 $P; wait $P
	until grep -q recv sortie; do [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done
	cat sortie
	ss -tanp | grep "pid=$S," | awk '{e = $1} END {print "socket de sonde =", (e ? e : "plus liste par ss")}'
	echo >&4; wait $S
done`

const ECRIT = `SECONDS=0; ${NETTOIE}
${CONNECTE}
cat > ecrit.cpp <<'EOF'
// Attend une ligne sur l'entree, puis ecrit deux fois au pair, avec un poll entre les deux.
// Argument "ignore" : signal(SIGPIPE, SIG_IGN) d'abord ; "nosignal" : MSG_NOSIGNAL dans chaque send.
#include "connecte.hpp"
#include <cerrno>
#include <csignal>
#include <iostream>
#include <poll.h>
#include <string>

static void	ecrit(int fd, int drapeaux)
{
	ssize_t	n = send(fd, "PRIVMSG\\r\\n", 9, drapeaux);

	std::cout << "send -> " << n << (n < 0 ? std::string(" (") + std::strerror(errno) + ")" : "") << std::endl;
}

int	main(int argc, char **argv)
{
	std::string	mode = argc > 1 ? argv[1] : "";
	int			drapeaux = mode == "nosignal" ? MSG_NOSIGNAL : 0;
	pollfd		p;

	if (mode == "ignore")
		signal(SIGPIPE, SIG_IGN);
	p.fd = connecte();
	if (p.fd < 0)
		return (1);
	std::cin.get();
	ecrit(p.fd, drapeaux);
	p.events = 0;
	p.revents = 0;
	poll(&p, 1, 10000);
	std::cout << "poll -> revents =" << (p.revents & POLLHUP ? " POLLHUP" : "") << (p.revents & POLLERR ? " POLLERR" : "") << std::endl;
	ecrit(p.fd, drapeaux);
	std::cout << "toujours vivant" << std::endl;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 ecrit.cpp -o ecrit
${FIFO}
for mode in rien ignore nosignal; do
	echo "-- $mode"
	nc -l 127.0.0.1 6667 > /dev/null & P=$!
	${ATTEND_NC}
	./ecrit $mode < go & E=$!
	until ss -tnp state established | grep -q "pid=$P,"; do [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done
	kill -9 $P; wait $P
	until ss -tnp state close-wait | grep -q "pid=$E,"; do [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done
	echo >&4; wait $E; echo "exit $?"
done`

// ngircd attendu par « ready » dans son journal, sans delai anti-flood (MaxPenaltyTime = 0, comme ngircd.sh de la carte) ; alice (nc) lit une fifo tenue par bash ; chaque etape attend une ligne recue, un Recv-Q ou un Send-Q (bob stoppe apres son 366 et l'accuse de reception de moiti), jamais une duree.
const NGIRCD = `SECONDS=0; ${NETTOIE}
cd "$(mktemp -d)" && cat > ngircd.conf <<'EOF'
[Global]
Name = irc.banc.test
Password = secret
Ports = 6667
Listen = 127.0.0.1
[Limits]
MaxPenaltyTime = 0
[Options]
DNS = no
Ident = no
PAM = no
EOF
ngircd -n -f "$PWD/ngircd.conf" > journal 2>&1 & G=$!
until grep -q ' ready' journal; do [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done
entre() { printf 'PASS secret\\r\\nNICK %s\\r\\nUSER %s 0 * :%s\\r\\nQUIT\\r\\n' $1 $1 $1 | nc -N 127.0.0.1 6667 | grep -a ' 001 ' | tr -d '\\r'; }
mkfifo a; exec 4<>a
nc 127.0.0.1 6667 < a > alice &
printf 'PASS secret\\r\\nNICK alice\\r\\nUSER alice 0 * :alice\\r\\nJOIN #banc\\r\\n' >&4
until grep -q ' 366 ' alice; do [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done
printf 'PASS secret\\r\\nNICK bob\\r\\nUSER bob 0 * :bob\\r\\nJOIN #banc\\r\\nPRIVMSG #banc :moiti' | nc 127.0.0.1 6667 > bob & B=$!
until grep -q '^:bob.* JOIN' alice && grep -q ' 366 ' bob; do [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done
until ss -tnp state established | grep "pid=$B," | awk '$2 == 0 {f = 1} END {exit !f}'; do [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done
kill -STOP $B; echo "-- bob stoppe, une moitie de commande envoyee"; entre carol
printf 'PRIVMSG #banc :tu es la ?\\r\\n' >&4
until ss -tnp state established | grep "pid=$B," | grep -q '^51 '; do [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done
ss -tnp state established | grep "pid=$B," | awk '{print "Recv-Q de bob =", $1}'
kill -9 $B; wait $B
until grep -q '^:bob.* QUIT' alice; do [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done
echo "-- bob tue"; grep -a '^:bob' alice | tr -d '\\r'
grep -a -o 'Read error on .*' journal | sed 's/ on connection [0-9]* (socket [0-9]*)//'
entre dave
m=$(awk '/SigIgn/ {print $2}' /proc/$G/status); echo "SIGPIPE ignore par ngircd = $(( 0x$m >> 12 & 1 ))"`

const SORTIE_SONDE = '-- tue\npoll -> 1, revents = POLLIN\nrecv -> 0\nsocket de sonde = CLOSE-WAIT\n-- stoppe-tue\nRecv-Q du nc = 3\npoll -> 1, revents = POLLIN POLLHUP POLLERR\nrecv -> -1 (Connection reset by peer)\nsocket de sonde = plus liste par ss'
const SORTIE_ECRIT = '-- rien\nsend -> 9\npoll -> revents = POLLHUP POLLERR\nexit 141\n-- ignore\nsend -> 9\npoll -> revents = POLLHUP POLLERR\nsend -> -1 (Broken pipe)\ntoujours vivant\nexit 0\n-- nosignal\nsend -> 9\npoll -> revents = POLLHUP POLLERR\nsend -> -1 (Broken pipe)\ntoujours vivant\nexit 0'
const SORTIE_NGIRCD = '-- bob stoppe, une moitie de commande envoyee\n:irc.banc.test 001 carol :Welcome to the Internet Relay Network carol!~carol@127.0.0.1\nRecv-Q de bob = 51\n-- bob tue\n:bob!~bob@127.0.0.1 JOIN :#banc\n:bob!~bob@127.0.0.1 QUIT :Client closed connection\nRead error: Connection reset by peer!\n:irc.banc.test 001 dave :Welcome to the Internet Relay Network dave!~dave@127.0.0.1\nSIGPIPE ignore par ngircd = 1'

export const deconnexionsEtSigpipe: DocsPage = {
  projet: 'ft_irc',
  slug: 'deconnexions-et-sigpipe',
  titre: 'Déconnexions et SIGPIPE',
  intro: `Après cette page, tu sauras ce que voit un serveur quand un client est tué (\`recv\` à 0, puis \`CLOSE-WAIT\`) ou tué avec des messages qu'il n'a pas lus (\`ECONNRESET\`), quand \`POLLHUP\` arrive vraiment, pourquoi écrire à un client parti peut tuer ton serveur (\`SIGPIPE\`, exit 141) et ce qui l'évite, et ce que fait un vrai serveur face aux tests «${N}kill a client${N}» de la feuille de correction.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'non-bloquant-et-poll', titre: 'Non bloquant et poll' },
  mans: ['man 2 recv', 'man 2 send', 'man 2 poll', 'man 7 socket', 'man 7 signal', 'man 2 signal'],
  comprendre: [
    { type: 'titre', id: 'partir', texte: 'Un client part sans prévenir' },
    {
      type: 'texte',
      texte: `Le sujet${N}: «${N}Your program should not crash in any circumstances (even when it runs out of memory), and should not quit unexpectedly.${N}» Sinon, 0. Il ne dit pas comment s'en assurer${N}; la feuille de correction, si. **Fiche seule**, dans ses Networking specials${N}: «${N}Unexpectedly kill a client. Then check that the server is still operational for the other connections and for any new incoming client.${N}» et «${N}Unexpectedly kill a nc with just half of a command sent. Check again that the server is not in an odd state or blocked.${N}» Un serveur ne voit jamais son client${N}: il ne voit que ce que le noyau dépose sur le socket. La page [Non bloquant et poll](/comprendre/ft_irc/non-bloquant-et-poll) a montré un pair qui ferme proprement${N}: \`POLLIN\`, puis \`recv\` à 0. Ici, deux départs brutaux, face au jouet \`sonde\` (un seul \`poll\`, un seul \`recv\`). D'abord un \`nc -l\` tué par \`kill -9\`. Puis un \`nc -l\` stoppé par \`kill -STOP\` (l'effet d'un Ctrl-Z), à qui la sonde envoie \`abc\` qu'il ne lit pas, puis tué. Après son \`recv\`, la sonde garde son socket ouvert jusqu'à ce que la commande lui envoie une ligne${N}; entre les deux, \`ss\` affiche l'état TCP de ce socket.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Les deux jouets de cette page font exprès ce que le sujet note 0${N}: \`sonde abc\` et \`ecrit\` appellent \`send\` sans \`poll\` avant, et tous deux lisent \`errno\` après \`recv\` ou \`send\` pour l'afficher. Ils servent à observer le noyau, pas de modèle${N}: «${N}After a read/recv or a write/send, you must not rely on errno to decide what to do next${N}».`,
    },
    {
      type: 'prediction',
      id: 'tue',
      terminal: 'bash',
      commande: SONDE,
      placeholder: `revents, recv et l'état du socket, pour chaque départ`,
      sortie: SORTIE_SONDE,
      surligner: ['recv -> 0', 'CLOSE-WAIT', 'recv -> -1 (Connection reset by peer)'],
      explication: `**Tué**${N}: le noyau ferme les fd de \`nc\` à sa place et envoie la même fin de connexion qu'un départ propre. \`POLLIN\`, \`recv\` à 0${N}: le serveur ne peut pas distinguer un client tué d'un client qui ferme sans \`QUIT\`. Le socket de la sonde reste ensuite en \`CLOSE-WAIT\`${N}: l'autre bout a fini, ce bout-ci attend que son propriétaire le ferme. Tant que ce fd reste ouvert, la connexion existe et compte parmi les fd du process. **Stoppé avec 3 octets non lus**${N}: sous Linux, un socket TCP fermé avec des octets reçus mais jamais lus envoie une réinitialisation (RST) au lieu de la fin normale. \`recv\` rend alors -1, «${N}Connection reset by peer${N}» (\`ECONNRESET\`), et \`ss\` ne liste plus la connexion${N}: seul le fd reste. \`man 2 recv\` ne nomme pas cette erreur${N}: «${N}Additional errors may be generated and returned from the underlying protocol modules; see their manual pages.${N}» \`man 2 send\` la liste${N}: «${N}ECONNRESET Connection reset by peer.${N}» Un départ arrive donc en 0 **ou** en -1${N}: sans lire \`errno\`, que fait ton serveur de chacun${N}?`,
      verif: { commande: SONDE, attendu: exacte(SORTIE_SONDE) },
    },
    { type: 'titre', id: 'pollhup', texte: `Quand POLLHUP arrive` },
    {
      type: 'texte',
      texte: `\`POLLHUP\` n'est apparu qu'au second départ, avec \`POLLERR\`, sans avoir été demandé. Les man pages annoncent pourtant autre chose. \`man 2 poll\`${N}: «${N}Note that when reading from a channel such as a pipe or a stream socket, this event merely indicates that the peer closed its end of the channel.${N}» \`man 7 socket\`, dans son tableau des événements${N}: «${N}POLLHUP A disconnection request has been initiated by the other end.${N}» Le banc Linux (noyau 6.12) montre le contraire pour un socket TCP${N}: un pair qui ferme, proprement ou tué, donne \`POLLIN\` seul et \`recv\` à 0. \`POLLHUP\` arrive quand la connexion est **cassée**${N}: une réinitialisation reçue, comme ici, ou une écriture vers un pair déjà parti, la section suivante. Le même tableau de \`socket(7)\` le dit d'ailleurs à la ligne suivante${N}: «${N}POLLHUP A connection is broken (only for connection-oriented protocols). When the socket is written SIGPIPE is also sent.${N}» Ton serveur ne peut donc compter ni sur \`POLLHUP\` seul pour voir un départ, ni sur son absence pour croire un client présent.`,
    },
    { type: 'titre', id: 'sigpipe', texte: `Écrire à un client parti` },
    {
      type: 'texte',
      texte: `Un serveur IRC écrit souvent à un client qui ne lui a rien demandé${N}: un message de canal, le départ d'un autre membre. Ce client peut être parti avant que le serveur l'ait lu. Le jouet \`ecrit\` se connecte à un \`nc -l\`${N}; la commande tue \`nc\`, attend que le socket du jouet soit en \`CLOSE-WAIT\`, puis lui envoie une ligne. Le jouet appelle alors \`send\` (9 octets), puis \`poll\` avec \`events\` à 0 (rien demandé), puis \`send\` une seconde fois. Trois lancements${N}: sans rien${N}; après \`signal(SIGPIPE, SIG_IGN)\`${N}; avec le drapeau \`MSG_NOSIGNAL\` dans chaque \`send\`. Ces deux lignes sont des appels documentés par le man, montrés sur ce seul jouet.`,
    },
    {
      type: 'prediction',
      id: 'deux-send',
      terminal: 'bash',
      commande: ECRIT,
      placeholder: `Que rend chaque send, et le programme survit-il${N}?`,
      sortie: SORTIE_ECRIT,
      surligner: ['poll -> revents = POLLHUP POLLERR', 'exit 141', 'send -> -1 (Broken pipe)'],
      explication: `Le premier \`send\` réussit${N}: les 9 octets partent, et c'est le noyau du pair, qui n'a plus personne pour les lire, qui répond par une réinitialisation. C'est là que \`POLLHUP\` et \`POLLERR\` apparaissent, alors que \`events\` ne demandait rien. Sans rien de prévu, le second \`send\` **tue** le programme${N}: ni ligne \`send ->\`, ni «${N}toujours vivant${N}», et \`exit 141\`, soit 128 + 13, le numéro de \`SIGPIPE\`. \`man 7 signal\`${N}: «${N}Broken pipe: write to pipe with no readers${N}», avec l'action «${N}Term${N}»${N}: «${N}Default action is to terminate the process.${N}» \`man 2 send\`${N}: «${N}EPIPE The local end has been shut down on a connection oriented socket. In this case, the process will also receive a SIGPIPE unless MSG_NOSIGNAL is set.${N}» Avec \`SIG_IGN\` ou \`MSG_NOSIGNAL\`, \`send\` rend -1 et le programme continue. Pour \`MSG_NOSIGNAL\`${N}: «${N}Don't generate a SIGPIPE signal if the peer on a stream-oriented socket has closed the connection. The EPIPE error is still returned.${N}» Si ce programme était ton serveur, il serait mort sans un message, avec tous ses clients${N}: c'est le drapeau «${N}Crash${N}» de la feuille de correction.`,
      verif: { commande: ECRIT, attendu: exacte(SORTIE_ECRIT) },
    },
    {
      type: 'texte',
      texte: `Deux parades, deux portées. \`man 2 send\`${N}: «${N}whereas MSG_NOSIGNAL is a per-call feature, ignoring SIGPIPE sets a process attribute that affects all threads in the process.${N}» \`signal\` et \`sigaction\` sont tous deux dans la liste des fonctions du sujet${N}; \`man 2 signal\`${N}: «${N}The only portable use of signal() is to set a signal's disposition to SIG_DFL or SIG_IGN.${N}» Quant à \`MSG_NOSIGNAL\`, «${N}POSIX.1-2008 adds a specification of MSG_NOSIGNAL.${N}» Le banc ne dit rien du Mac du cluster${N}: si ton serveur en dépend, compile-le et teste-le là-bas. Laquelle choisis-tu, à quel endroit de ton code, et que se passe-t-il pour le \`send\` que tu aurais oublié${N}?`,
    },
    { type: 'titre', id: 'nettoyage', texte: 'Ce qui part avec le client' },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Cette page montre ce que le noyau rend${N}; elle ne dit pas ce que ton serveur en fait, et c'est à toi de le décider. Quand un client disparaît, par un \`recv\` à 0 ou à -1, par \`POLLHUP\`, ou par un \`send\` qui échoue, qu'est-ce qui doit disparaître avec lui, et qui doit l'apprendre${N}? La RFC 1459 (§4.1.6) dit seulement${N}: «${N}If, for some other reason, a client connection is closed without the client issuing a QUIT command (e.g. client dies and EOF occurs on socket), the server is required to fill in the quit message with some sort of message reflecting the nature of the event which caused it to happen.${N}» Si le départ se découvre en écrivant, au milieu d'un message envoyé à tout un canal, que deviennent les autres destinataires${N}? Et un client dont la machine s'éteint d'un coup n'envoie rien du tout, ni fin ni réinitialisation${N}: que voit ton serveur${N}?`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'ngircd', texte: `Un vrai serveur face à un client tué` },
    {
      type: 'texte',
      texte: `ngircd 26.1, un vrai serveur IRC, tourne sur \`127.0.0.1:6667\` avec le mot de passe \`secret\`. D'abord alice (un \`nc\`) entre dans \`#banc\`. Ensuite bob (un autre \`nc\`) s'enregistre, entre dans \`#banc\`, envoie une moitié de commande, \`PRIVMSG #banc :moiti\` sans \`\\r\\n\`, puis il est stoppé, une fois ses réponses lues et sa moitié de commande reçue par le noyau de ngircd (\`Send-Q\` à 0). Pendant ce temps, carol s'enregistre. Puis alice parle dans le canal${N}; bob ne lit pas, et la commande attend que les 51 octets du message soient dans son socket. Enfin bob est tué par \`kill -9\`, et dave s'enregistre. La commande affiche le \`001\` de carol et de dave, les lignes qu'alice a reçues au sujet de bob, la ligne du journal de ngircd sur l'erreur de lecture (sans les numéros de connexion), et le bit de \`SIGPIPE\` dans le masque \`SigIgn\` de ngircd, lu dans \`/proc/<pid>/status\` (1 si le signal est ignoré).`,
    },
    {
      type: 'prediction',
      id: 'ngircd-tue',
      terminal: 'bash',
      commande: NGIRCD,
      placeholder: `ngircd sert-il carol et dave${N}? Que voit alice${N}?`,
      sortie: SORTIE_NGIRCD,
      surligner: ['001 carol', 'QUIT :Client closed connection', 'Read error: Connection reset by peer!', '001 dave', 'SIGPIPE ignore par ngircd = 1'],
      explication: `ngircd 26.1 tient les deux tests de la fiche${N}: bob stoppé, avec une moitié de commande, n'empêche pas carol d'entrer${N}; bob tué n'empêche pas dave. La moitié de commande, \`moiti\`, n'arrive jamais chez alice. alice reçoit en revanche un \`QUIT\` que bob n'a jamais envoyé${N}: ngircd l'écrit lui-même, avec le motif «${N}Client closed connection${N}», alors que son journal note une erreur de lecture, la même réinitialisation que dans la sonde. La RFC 1459 demande un motif qui reflète l'événement${N}; celui de ngircd ne dit rien de la réinitialisation que son journal a vue. Et ngircd ignore \`SIGPIPE\`. Ce sont **ses** choix, observés de l'extérieur${N}: ton serveur fera les siens, et devra les défendre.`,
      verif: { commande: NGIRCD, attendu: exacte(SORTIE_NGIRCD) },
    },
    { type: 'titre', id: 'ton-serveur', texte: 'Sur ton serveur' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Tuer un client', texte: `Deux \`nc -C\` dans le même canal, puis \`kill -9\` sur l'un des deux depuis un autre terminal. L'autre peut-il encore parler${N}? Un troisième peut-il s'enregistrer${N}? Ce que voit le survivant, sais-tu le dire avant de regarder${N}?` },
        { titre: 'Une moitié de commande', texte: `Le test de la fiche${N}: dans un \`nc -C\`, tape \`PRIVMSG #canal :moi\`, puis Ctrl-D, sans Entrée, et tue ce \`nc\`. Que devient cette moitié dans ton serveur${N}? Les autres clients sont-ils servis pendant qu'elle attend${N}?` },
        { titre: 'Stoppé, puis tué', texte: `Ctrl-Z sur un \`nc\` membre d'un canal, quelques messages d'un autre client, puis \`kill -9 %1\`. \`ss -tnp | grep nc\` montre son \`Recv-Q\` avant le \`kill\`. Ton serveur passe-t-il par le cas où \`recv\` rend -1${N}? Survit-il${N}?` },
        { titre: 'Les sockets qui restent', texte: `Après une dizaine de clients tués, sous Linux, \`ss -tanp state close-wait | grep ircserv\` et \`ls /proc/$(pgrep ircserv)/fd | wc -l\`${N}; sur macOS, \`lsof -a -p $(pgrep ircserv) -i\` montre chaque connexion avec son état, \`(CLOSE_WAIT)\` compris. Combien de lignes, combien de fd, et combien en attendais-tu${N}? Refais le compte après dix départs par \`QUIT\`.` },
        { titre: 'Chaque send', texte: `Pour chaque \`send\` de ton code, sache dire ce qui se passe si le client est parti juste avant. Lance tout cela sous \`valgrind\`${N}: la fiche cherche aussi les fuites.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Un client connecté est tué par \`kill -9\`. Que rend le \`recv\` de ton serveur sur ce socket${N}?`,
      options: [`-1, avec \`ECONNRESET\``, `0, comme une fermeture propre`, `Rien${N}: \`recv\` bloque jusqu'à un délai`],
      bonne: 1,
      explication: `Le noyau ferme les fd du process tué et envoie une fin de connexion ordinaire${N}: \`POLLIN\`, puis \`recv\` à 0. \`ECONNRESET\` demande en plus des octets non lus de son côté.`,
      revoir: 'partir',
    },
    {
      question: `Un client stoppé par Ctrl-Z a reçu des messages qu'il n'a pas lus, puis il est tué. Que voit ton serveur${N}?`,
      options: [`\`POLLIN POLLHUP POLLERR\`, puis \`recv\` à -1`, `\`POLLIN\` seul, puis \`recv\` à 0`, `Rien tant que le client ne revient pas`],
      bonne: 0,
      explication: `Des octets reçus mais jamais lus font partir une réinitialisation au lieu de la fin normale${N}: \`recv\` rend -1, «${N}Connection reset by peer${N}». C'est l'un des deux cas où le banc montre \`POLLHUP\`.`,
      revoir: 'partir',
    },
    {
      question: `Après le \`recv\` à 0, \`ss\` montre le socket de ton serveur en \`CLOSE-WAIT\`. Jusqu'à quand y reste-t-il${N}?`,
      options: [`Tant que ton serveur garde ce fd ouvert`, `Une minute, puis le noyau le libère`, `Jusqu'à ce que le client se reconnecte`],
      bonne: 0,
      explication: `\`CLOSE-WAIT\`${N}: l'autre bout a terminé, le tien attend son propriétaire. Au banc, il est resté là tant que la sonde gardait son fd ouvert. Une écriture qui fait répondre le pair par une réinitialisation la retire aussi de \`ss\`${N}; le fd, lui, reste ouvert.`,
      revoir: 'partir',
    },
    {
      question: `Ton serveur écrit à un client parti, puis écrit encore, une fois arrivée la réinitialisation renvoyée par le pair, sans rien de prévu pour \`SIGPIPE\`. Comment finit-il${N}?`,
      options: [`Le second \`send\` rend -1 et il continue`, `Il est tué par \`SIGPIPE\`${N}: exit 141`, `Le second \`send\` bloque`],
      bonne: 1,
      explication: `141 = 128 + 13, et 13 est \`SIGPIPE\`, dont l'action par défaut est «${N}Term${N}». Avec \`SIG_IGN\` ou \`MSG_NOSIGNAL\`, \`send\` rendrait -1 (\`EPIPE\`) et le programme continuerait.`,
      revoir: 'sigpipe',
    },
    {
      question: `Au banc, sur un socket TCP, quand \`poll\` rend-il \`POLLHUP\`${N}?`,
      options: [`Dès que le pair ferme sa connexion`, `Seulement si \`POLLHUP\` est dans \`events\``, `Quand la connexion est cassée${N}: réinitialisation reçue, par exemple après une écriture vers un pair parti`],
      bonne: 2,
      explication: `Un pair qui ferme donne \`POLLIN\` seul, quoi qu'en disent \`poll(2)\` et \`socket(7)\`. \`POLLHUP\` est venu après la réinitialisation, et il est rendu même avec \`events\` à 0.`,
      revoir: 'pollhup',
    },
  ],
  defi: `Ton correcteur tue un \`nc\` membre d'un canal, puis un autre, stoppé alors que ton serveur lui avait envoyé des messages qu'il n'a pas lus. Il te demande que le motif du \`QUIT\` que les autres membres reçoivent devienne «${N}Connexion perdue${N}» quand \`recv\` a rendu 0, et «${N}Erreur de lecture${N}» quand il a rendu -1, sans lire \`errno\` (un -1 ne dit pas lequel des incidents est arrivé). Fais-le dans ton ircserv, sans IA, et chronomètre-toi.`,
  precedent: { slug: 'non-bloquant-et-poll', titre: 'Non bloquant et poll' },
  suivant: { slug: 'protocole-irc', titre: 'Le protocole IRC' },
}
