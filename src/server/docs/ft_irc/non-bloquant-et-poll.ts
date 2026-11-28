// Page « Non bloquant et poll » : carte ft_irc, concept 3, §2.3, annexe A (attendre, sonde, herite, plein). Sorties de l'image amd64 du banc
// (noyau 6.12 de Docker Desktop, --network none). Un nc -l est attendu sur son pid (ss -ltnp), ngircd sur son journal, jamais par une duree ;
// chaque commande tue ses process de fond (trap) et rend la meme sortie relancee dans le meme conteneur, sauf plein (nombres variables sous charge, seule la regex est stable). Anti-corrige (§5.C) : aucune boucle
// autour de poll, un appel observe par jouet. Banc : un pair qui ferme donne POLLIN seul et recv 0, sans POLLHUP. herite.py ne fait pas de poll : ss attend la connexion dans la file de listen, puis accept.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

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

const ATTENDRE = `SECONDS=0; ${NETTOIE}
${CONNECTE}
cat > attendre.cpp <<'EOF'
// Un seul recv, sans poll, face a un pair muet. Argument "nb" : rend d'abord le socket non bloquant.
#include "connecte.hpp"
#include <cerrno>
#include <fcntl.h>
#include <iostream>
#include <unistd.h>

int	main(int argc, char **argv)
{
	int		fd = connecte();
	char	buf[512];
	ssize_t	n;

	if (fd < 0)
		return (1);
	if (argc > 1 && std::strcmp(argv[1], "nb") == 0)
		fcntl(fd, F_SETFL, O_NONBLOCK);
	std::cout << "recv..." << std::endl;
	n = recv(fd, buf, sizeof buf, 0);
	std::cout << "recv -> " << n;
	if (n < 0)
		std::cout << " (" << std::strerror(errno) << ")";
	std::cout << std::endl;
	close(fd);
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 attendre.cpp -o attendre
nc -l 127.0.0.1 6667 > /dev/null & P=$!
${ATTEND_NC}`

const BLOQUANT = `${ATTENDRE}
timeout 2 ./attendre; echo "exit $?"`

const NON_BLOQUANT = `${ATTENDRE}
./attendre nb`

const SONDE = `SECONDS=0; ${NETTOIE}
${CONNECTE}
cat > sonde.cpp <<'EOF'
// Un seul poll(), puis un seul recv(). Argument "out" : demande POLLOUT, et s'arrete apres poll.
#include "connecte.hpp"
#include <iostream>
#include <poll.h>
#include <unistd.h>

int	main(int argc, char **argv)
{
	bool	out = argc > 1 && std::strcmp(argv[1], "out") == 0;
	pollfd	p;
	char	buf[512];

	p.fd = connecte();
	if (p.fd < 0)
		return (1);
	p.events = out ? POLLOUT : POLLIN;
	p.revents = 0;
	std::cout << "poll -> " << poll(&p, 1, 10000) << ", revents =";
	std::cout << (p.revents & POLLIN ? " POLLIN" : "") << (p.revents & POLLOUT ? " POLLOUT" : "");
	std::cout << (p.revents & POLLHUP ? " POLLHUP" : "") << (p.revents & POLLERR ? " POLLERR" : "");
	std::cout << std::endl;
	if (!out)
		std::cout << "recv -> " << recv(p.fd, buf, sizeof buf, 0) << std::endl;
	close(p.fd);
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 sonde.cpp -o sonde`

const POLLIN = `${SONDE}
printf 'PING :x\\r\\n' | nc -l 127.0.0.1 6667 & P=$!
${ATTEND_NC}
echo "-- le pair envoie 9 octets"; ./sonde; wait $P
nc -N -l 127.0.0.1 6667 < /dev/null & P=$!
${ATTEND_NC}
echo "-- le pair ferme sans rien envoyer"; ./sonde`

const POLLOUT = `${SONDE}
nc -l 127.0.0.1 6667 > /dev/null & P=$!
${ATTEND_NC}
./sonde out`

// En Python expres (carte §5.C) : F_GETFL lit les drapeaux, ce que le sujet n'autorise pas dans le projet.
const HERITE = `SECONDS=0; ${NETTOIE}
cd "$(mktemp -d)" && cat > herite.py <<'EOF'
# accept() herite-t-il de O_NONBLOCK ? F_GETFL lit les drapeaux pour OBSERVER (interdit dans le projet).
import fcntl, os, socket, sys
e = socket.socket()
e.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
e.bind(("127.0.0.1", 6667))
e.listen(1)
e.setblocking(False)
nb = lambda fd: int(bool(fcntl.fcntl(fd, fcntl.F_GETFL) & os.O_NONBLOCK))
print("ecoute -> O_NONBLOCK =", nb(e.fileno()), flush=True)
sys.stdin.readline()  # feu vert donne de dehors, quand ss voit la connexion dans la file
c, _ = e.accept()
print("accept -> O_NONBLOCK =", nb(c.fileno()))
EOF
mkfifo go; exec 4<>go; python3 herite.py < go >> sortie & P=$!
until grep -q ecoute sortie 2>/dev/null; do [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done
nc 127.0.0.1 6667 < /dev/null &
until ss -ltn '( sport = :6667 )' | grep -q '^LISTEN *1 '; do [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done
ss -ltn '( sport = :6667 )' | awk 'NR == 2 {print "ss -> file de listen (Recv-Q) =", $2}' >> sortie
echo >&4; wait $P; cat sortie`

const PLEIN = `SECONDS=0; ${NETTOIE}
${CONNECTE}
cat > plein.cpp <<'EOF'
// Combien send() accepte-t-il vers un pair qui ne lit plus ? Sans poll, pour observer seulement.
#include "connecte.hpp"
#include <cerrno>
#include <fcntl.h>
#include <iostream>
#include <unistd.h>

int	main()
{
	int		fd = connecte();
	char	bloc[1000];
	long	total = 0;
	ssize_t	n;

	if (fd < 0)
		return (1);
	fcntl(fd, F_SETFL, O_NONBLOCK);
	std::memset(bloc, 'x', sizeof bloc);
	while ((n = send(fd, bloc, sizeof bloc, 0)) >= 0)
	{
		if (n < static_cast<ssize_t>(sizeof bloc))
			std::cout << "send partiel -> " << n << " octets sur 1000\\n";
		total += n;
	}
	std::cout << "send -> -1 (" << std::strerror(errno) << ")\\n";
	std::cout << total << " octets acceptes en tout\\n";
	close(fd);
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 plein.cpp -o plein
nc -l 127.0.0.1 6667 > /dev/null & P=$!
${ATTEND_NC}
kill -STOP $P
./plein
kill -9 $P; wait $P 2>/dev/null`

// ngircd, serveur IRC reel, attendu par la ligne « ready » de son journal.
const EPOLL = `SECONDS=0; ${NETTOIE}
cd "$(mktemp -d)" && cat > ngircd.conf <<'EOF'
[Global]
Name = irc.banc.test
Ports = 6667
Listen = 127.0.0.1
[Options]
DNS = no
Ident = no
PAM = no
EOF
ngircd -n -f "$PWD/ngircd.conf" > journal 2>&1 &
until grep -q ' ready' journal; do [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done
grep -o 'IO subsystem: [a-z]*' journal`

export const nonBloquantEtPoll: DocsPage = {
  projet: 'ft_irc',
  slug: 'non-bloquant-et-poll',
  titre: 'Non bloquant et poll',
  intro: `Après cette page, tu sauras pourquoi un seul \`recv\` qui attend fige tout un serveur, ce que changent \`O_NONBLOCK\` et \`EAGAIN\`, pourquoi le sujet met 0 à qui décide d'après \`errno\`, ce que rend \`poll\` (\`POLLIN\`, \`POLLOUT\`, \`POLLHUP\`, \`POLLERR\`), pourquoi \`accept\` ne se comporte pas pareil sous Linux et sous macOS, et ce qui limite \`select\`.`,
  duree: '25 min avec les tests',
  prerequis: { slug: 'sockets-tcp', titre: 'Sockets TCP' },
  mans: ['man 2 recv', 'man 2 fcntl', 'man 2 poll', 'man 2 accept', 'man 2 send', 'man 2 select'],
  comprendre: [
    { type: 'titre', id: 'bloquant', texte: 'Un recv qui attend' },
    {
      type: 'texte',
      texte: `Deux phrases du sujet posent le cadre${N}: «${N}The server must be capable of handling multiple clients simultaneously without hanging.${N}» et «${N}Forking is prohibited. All I/O operations must be non-blocking.${N}» Un seul process sert donc tous les clients. Or un socket neuf est **bloquant**. \`man 2 recv\`${N}: «${N}If no messages are available at the socket, the receive calls wait for a message to arrive, unless the socket is nonblocking (see fcntl(2)), in which case the value -1 is returned and the external variable errno is set to EAGAIN or EWOULDBLOCK.${N}» Le jouet \`attendre\` se connecte à un \`nc -l\` qui n'envoie rien, puis appelle \`recv\` une seule fois. \`timeout 2\` l'arrête s'il n'a pas rendu la main au bout de deux secondes${N}; le code de sortie est alors 124.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Ce jouet fait exprès ce que le sujet note 0${N}: il appelle \`recv\` sans \`poll\`, et, lancé avec \`nb\` plus bas, il lit \`errno\` après \`recv\` pour l'afficher. Il sert à observer le noyau, pas de modèle${N}: «${N}if you attempt to read/recv or write/send in any file descriptor without using poll() (or equivalent), your grade will be 0.${N}»`,
    },
    {
      type: 'prediction',
      id: 'recv-bloquant',
      terminal: 'bash',
      commande: BLOQUANT,
      placeholder: `recv rend-il la main${N}? Quel code de sortie${N}?`,
      sortie: 'recv...\nexit 124',
      surligner: ['exit 124'],
      explication: `\`recv\` n'a jamais rendu la main${N}: «${N}recv...${N}» s'affiche, puis plus rien, jusqu'à ce que \`timeout\` tue le programme (124 est le code que rend \`timeout\` dans ce cas). Dans un serveur, ce client muet figerait tous les autres${N}: aucun nouveau client accepté, aucun message relayé. Un seul suffit. La feuille de correction le cherche exprès${N}: «${N}Unexpectedly kill a nc with just half of a command sent. Check again that the server is not in an odd state or blocked.${N}»`,
      verif: { commande: BLOQUANT, attendu: '(?<![\\s\\S])recv\\.\\.\\.\\nexit 124\\s*(?![\\s\\S])' },
    },
    { type: 'titre', id: 'o-nonblock', texte: 'O_NONBLOCK et EAGAIN' },
    {
      type: 'texte',
      texte: `Un socket devient non bloquant par \`fcntl\`, sous une seule forme permise${N}: «${N}you are allowed to use fcntl() only as follows: fcntl(fd, F_SETFL, O_NONBLOCK); Any other flag is forbidden.${N}» Le sujet range cette phrase sous «${N}For MacOS only${N}». **Fiche seule**${N}: elle l'applique à tout le code, «${N}Verify that each call to fcntl() is done as follows: fcntl(fd, F_SETFL, O_NONBLOCK); Any other use of fcntl() is forbidden.${N}» \`F_SETFL\` veut dire «${N}Set the file status flags to the value specified by arg.${N}» Le même jouet, lancé avec \`nb\`, fait cet appel sur son socket avant le \`recv\`.`,
    },
    {
      type: 'prediction',
      id: 'recv-non-bloquant',
      terminal: 'bash',
      commande: NON_BLOQUANT,
      placeholder: 'Ce que rend recv sur un socket non bloquant, sans données',
      sortie: 'recv...\nrecv -> -1 (Resource temporarily unavailable)',
      surligner: ['recv -> -1 (Resource temporarily unavailable)'],
      explication: `Cette fois, \`recv\` rend -1 tout de suite, et \`errno\` vaut \`EAGAIN\`, que \`strerror\` traduit par «${N}Resource temporarily unavailable${N}». \`man 2 recv\`${N}: «${N}The socket is marked nonblocking and the receive operation would block${N}». Le programme ne reste plus coincé, mais il n'a rien lu${N}: il a seulement appris qu'il était trop tôt. Et maintenant${N}? La section suivante dit ce que le sujet interdit d'en faire.`,
      verif: { commande: NON_BLOQUANT, attendu: '(?<![\\s\\S])recv\\.\\.\\.\\nrecv -> -1 \\(Resource temporarily unavailable\\)\\s*(?![\\s\\S])' },
    },
    { type: 'titre', id: 'errno', texte: `errno ne décide de rien` },
    {
      type: 'texte',
      texte: `Le réflexe serait de réessayer tant que \`errno\` vaut \`EAGAIN\`. Le sujet l'interdit en toutes lettres${N}: «${N}After a read/recv or a write/send, you must not rely on errno to decide what to do next (for instance, reading again after errno == EAGAIN). Doing so will set your grade to 0.${N}» Il dit aussi pourquoi un fd non bloquant ne suffit pas${N}: «${N}Because you have to use non-blocking file descriptors, it is possible to use read/recv or write/send functions with no poll() (or equivalent), and your server wouldn’t be blocking. However, it would consume more system resources.${N}» Un programme qui réessaie sans cesse ne bloque pas${N}: il tourne à vide et occupe un cœur du processeur. Le non bloquant n'est donc qu'un filet. Ce qui dit **quand** un \`recv\`, un \`send\` ou un \`accept\` a quelque chose à faire, c'est \`poll\`, appelé avant. La règle vise la décision prise d'après \`errno\`${N}; le retour de \`recv\` lui-même (un nombre d'octets, 0 ou -1) reste à lire. Si un \`recv\` rend -1 alors que \`poll\` l'avait annoncé prêt, que fait ton serveur, sans regarder \`errno\`${N}?`,
    },
    { type: 'titre', id: 'poll', texte: 'Ce que rend poll' },
    {
      type: 'texte',
      texte: `\`poll\` reçoit un tableau de \`struct pollfd\`, trois champs chacune${N}: \`fd\`, \`events\` et \`revents\`. «${N}The field events is an input parameter, a bit mask specifying the events the application is interested in for the file descriptor fd.${N}» «${N}The field revents is an output parameter, filled by the kernel with the events that actually occurred.${N}» Le troisième argument est un délai en millisecondes${N}: -1 attend sans fin, 0 rend la main tout de suite («${N}Specifying a timeout of zero causes poll() to return immediately, even if no file descriptors are ready.${N}»). Le retour est le nombre d'entrées dont \`revents\` n'est pas nul. Certains bits arrivent sans avoir été demandés. Pour \`POLLERR\`, \`POLLHUP\` et \`POLLNVAL\`${N}: «${N}These three bits are meaningless in the events field, and will be set in the revents field whenever the corresponding condition is true.${N}» Le man les décrit ainsi${N}: «${N}POLLERR Error condition${N}», «${N}POLLHUP Hang up${N}». Le jouet \`sonde\` fait un seul \`poll\`, sur un seul socket connecté, en demandant \`POLLIN\` («${N}There is data to read.${N}»), avec un délai de 10 secondes, puis un seul \`recv\`${N}; il affiche aussi \`POLLHUP\` et \`POLLERR\` s'ils apparaissent. Il est lancé deux fois${N}: face à un \`nc -l\` qui lui envoie une ligne de 9 octets, \`PING\` et \`\\r\\n\` compris, puis face à un \`nc -N -l\` qui ferme son sens d'écriture sans rien envoyer (\`-N\`${N}: un \`shutdown\` à la fin de son entrée).`,
    },
    {
      type: 'prediction',
      id: 'pollin',
      terminal: 'bash',
      commande: POLLIN,
      placeholder: `revents et recv, quand le pair écrit, puis quand il ferme`,
      sortie: '-- le pair envoie 9 octets\npoll -> 1, revents = POLLIN\nrecv -> 9\n-- le pair ferme sans rien envoyer\npoll -> 1, revents = POLLIN\nrecv -> 0',
      surligner: ['recv -> 9', 'recv -> 0'],
      explication: `Les deux \`poll\` rendent la même chose, \`POLLIN\`. Seul \`recv\` les distingue${N}: 9 octets d'un côté, 0 de l'autre (\`man 2 recv\`${N}: «${N}When a stream socket peer has performed an orderly shutdown, the return value will be 0 (the traditional "end-of-file" return).${N}»). \`POLLIN\` veut donc dire «${N}\`recv\` ne bloquera pas${N}», pas «${N}il y a des données${N}». Et \`POLLHUP\` n'apparaît pas, alors que le jouet l'aurait affiché. \`man 2 poll\` dit pourtant${N}: «${N}Note that when reading from a channel such as a pipe or a stream socket, this event merely indicates that the peer closed its end of the channel.${N}» (\`man 7 socket\` aussi). Le banc Linux montre le contraire pour un socket TCP${N}: \`POLLIN\` seul, puis \`recv\` à 0. Ne compte pas sur \`POLLHUP\` pour savoir qu'un client est parti${N}; la page [Déconnexions et SIGPIPE](/comprendre/ft_irc/deconnexions-et-sigpipe) montre quand il arrive.`,
      verif: { commande: POLLIN, attendu: '(?<![\\s\\S])-- le pair envoie 9 octets\\npoll -> 1, revents = POLLIN\\nrecv -> 9\\n-- le pair ferme sans rien envoyer\\npoll -> 1, revents = POLLIN\\nrecv -> 0\\s*(?![\\s\\S])' },
    },
    { type: 'titre', id: 'pollout', texte: 'POLLOUT' },
    {
      type: 'texte',
      texte: `\`POLLOUT\` est l'autre moitié${N}: «${N}Writing is now possible, though a write larger than the available space in a socket or pipe will still block (unless O_NONBLOCK is set)${N}». La sonde, lancée avec \`out\`, demande \`POLLOUT\` au lieu de \`POLLIN\` sur une connexion neuve, où personne n'a encore rien envoyé ni lu, et s'arrête après \`poll\`.`,
    },
    {
      type: 'prediction',
      id: 'pollout-neuf',
      terminal: 'bash',
      commande: POLLOUT,
      placeholder: `poll attend-il, ou répond-il tout de suite${N}?`,
      sortie: 'poll -> 1, revents = POLLOUT',
      surligner: ['revents = POLLOUT'],
      explication: `\`poll\` répond aussitôt${N}: le tampon d'envoi d'un socket neuf est vide, il y a de la place. Demander \`POLLOUT\` ne réserve rien${N}; c'est une question posée au noyau, et sur un socket qui a de la place, la réponse est oui sans attendre. Que ferait le \`poll\` de ton serveur si chaque client demandait \`POLLOUT\` en permanence${N}? Et à quel moment en a-t-il vraiment besoin${N}? La partie Essaie montre un tampon d'envoi qui se remplit.`,
      verif: { commande: POLLOUT, attendu: '(?<![\\s\\S])poll -> 1, revents = POLLOUT\\s*(?![\\s\\S])' },
    },
    { type: 'titre', id: 'accept', texte: 'accept sous Linux et sous macOS' },
    {
      type: 'texte',
      texte: `Le socket d'écoute passe lui aussi par \`poll\`${N}: il devient prêt en lecture quand une connexion attend dans la file de \`listen\`. **Fiche seule**${N}: «${N}Verify that the poll() (or equivalent) is called every time before each accept, read/recv, write/send.${N}» La phrase du sujet qui met 0 ne nomme que \`read/recv\` et \`write/send\`${N}; la fiche ajoute \`accept\`. Reste à savoir si le socket rendu par \`accept\` est non bloquant. Dans le projet, \`fcntl\` ne sert qu'à poser le drapeau, jamais à le lire${N}: ce script est en Python exprès, et lit les drapeaux avec \`F_GETFL\` pour observer seulement. Il rend non bloquant un socket d'écoute sur \`127.0.0.1:6667\` et affiche son \`O_NONBLOCK\`. Un \`nc\` se connecte${N}; dehors, \`ss\` attend que la connexion soit dans la file de \`listen\` (colonne \`Recv-Q\` de la ligne \`LISTEN\` à 1). Alors seulement le script fait un seul \`accept\` et affiche \`O_NONBLOCK\` pour le socket rendu.`,
    },
    {
      type: 'prediction',
      id: 'heritage',
      terminal: 'bash',
      commande: HERITE,
      placeholder: `Le socket du client hérite-t-il du mode non bloquant${N}?`,
      sortie: 'ecoute -> O_NONBLOCK = 1\nss -> file de listen (Recv-Q) = 1\naccept -> O_NONBLOCK = 0',
      surligner: ['accept -> O_NONBLOCK = 0'],
      explication: `Sous Linux, le socket rendu par \`accept\` est **bloquant**, même quand le socket d'écoute ne l'est pas. \`man 2 accept\`${N}: «${N}On Linux, the new socket returned by accept() does not inherit file status flags such as O_NONBLOCK and O_ASYNC from the listening socket. This behavior differs from the canonical BSD sockets implementation.${N}» macOS suit BSD${N}: le même script Python, lancé sur un Mac (macOS 26.3.1, Python 3.9.6, hors du banc, l'attente faite sans \`ss\`), affiche \`accept -> O_NONBLOCK = 1\`. Un serveur écrit et testé sur Mac peut donc avoir des clients bloquants sans que rien ne se voie, jusqu'au jour où il tourne sous Linux. Quels fd de ton serveur passent par \`fcntl\`, et sur quel système l'as-tu vérifié${N}?`,
      verif: { commande: HERITE, attendu: '(?<![\\s\\S])ecoute -> O_NONBLOCK = 1\\nss -> file de listen \\(Recv-Q\\) = 1\\naccept -> O_NONBLOCK = 0\\s*(?![\\s\\S])' },
    },
    { type: 'titre', id: 'un-seul-poll', texte: 'Un seul poll, ou un équivalent' },
    {
      type: 'texte',
      texte: `Le sujet${N}: «${N}Only 1 poll() (or equivalent) can be used for handling all these operations (read, write, but also listen, and so forth).${N}» La fiche le compte dans ses Basic checks, éliminatoires${N}: «${N}Ask and check how many poll() (or equivalent) are present in the code. There must be only one.${N}» Un équivalent **remplace** \`poll\`, il ne s'y ajoute pas${N}: «${N}Even though poll() is mentioned in the subject and the evaluation scale, you may use any equivalent such as select(), kqueue(), or epoll().${N}» \`select\` a une limite que \`poll\` n'a pas (\`man 2 select\`)${N}: «${N}select() can monitor only file descriptors numbers that are less than FD_SETSIZE; poll(2) and epoll(7) do not have this limitation.${N}» Sous Linux, «${N}the glibc implementation makes fd_set a fixed-size type, with FD_SETSIZE defined as 1024${N}», et «${N}Executing FD_CLR() or FD_SET() with a value of fd that is negative or is equal to or larger than FD_SETSIZE will result in undefined behavior.${N}» Avec \`select\`, combien de clients ton serveur peut-il servir avant d'atteindre le fd 1024, sachant que 0, 1, 2 et le socket d'écoute sont déjà pris${N}? Que fait-il du suivant${N}? \`epoll\` (Linux) et \`kqueue\` (macOS) n'ont pas cette limite, mais chacun n'existe que sur son système.`,
    },
    { type: 'titre', id: 'questions', texte: 'Trois questions pour ton serveur' },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Cette page montre chaque appel seul${N}; elle ne dit pas comment organiser ton serveur autour de son unique \`poll\`, et c'est le cœur du projet. Trois questions à trancher toi-même, sur papier, avant d'écrire. Quand faut-il demander \`POLLOUT\` pour un client, et quand faut-il arrêter${N}? Comment servir tous les clients prêts sans qu'un seul, très bavard ou très lent, fasse attendre les autres${N}? Que deviennent les octets qu'un \`send\` n'a pas pris, quand il en écrit moins que demandé${N}? La dernière se voit dans Essaie, et la page [Messages en morceaux et tampons](/comprendre/ft_irc/messages-partiels-et-tampons) y revient, sans y répondre non plus.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'send-partiel', texte: 'Un client qui ne lit plus' },
    {
      type: 'texte',
      texte: `**Fiche seule**${N}: «${N}Stop a client (^-Z) connected on a channel. Then flood the channel using another client. The server should not hang.${N}» Un client stoppé ne lit plus${N}: ce qu'on lui envoie s'entasse dans les tampons du noyau. \`man 2 send\`${N}: «${N}When the message does not fit into the send buffer of the socket, send() normally blocks, unless the socket has been placed in nonblocking I/O mode. In nonblocking mode it would fail with the error EAGAIN or EWOULDBLOCK in this case.${N}» Le jouet \`plein\` se connecte à un \`nc -l\` stoppé par \`kill -STOP\` (l'effet d'un Ctrl-Z)${N}: le noyau établit la connexion et reçoit à sa place, même avant son \`accept\`. Le jouet rend son socket non bloquant, puis appelle \`send\` par blocs de 1000 octets jusqu'au premier refus, en signalant chaque envoi partiel.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Ce jouet fait exprès ce que le sujet note 0${N}: il enchaîne les \`send\` sans \`poll\`, et lit \`errno\` après le dernier pour l'afficher. Il mesure le noyau${N}; ton serveur, lui, n'appelle \`send\` qu'après un \`poll\` qui l'y autorise.`,
    },
    {
      type: 'prediction',
      id: 'plein',
      terminal: 'bash',
      commande: PLEIN,
      placeholder: `Combien d'octets avant le refus${N}? Un bloc est-il coupé${N}?`,
      sortie: 'send partiel -> 400 octets sur 1000\nsend -> -1 (Resource temporarily unavailable)\n2651400 octets acceptes en tout',
      surligner: ['send partiel -> 400 octets sur 1000', '2651400'],
      explication: `Le noyau a pris environ 2,6 Mo au banc avant de refuser${N}; le nombre exact change d'un lancement à l'autre et d'une machine à l'autre, c'est un ordre de grandeur. Ici, juste avant le refus, un \`send\` (parfois deux) n'a pris qu'une partie de son bloc${N}; sur une autre machine, le dernier bloc peut aussi tomber juste. \`man 2 send\`${N}: «${N}On success, these calls return the number of bytes sent.${N}», et ce nombre peut être plus petit que la longueur demandée. Deux leçons pour la soutenance. Sur le loopback, il faut plusieurs mégaoctets avant qu'un \`send\` refuse${N}: une inondation de quelques lignes ne teste rien. Et la fin d'un bloc coupé n'est partie nulle part${N}: où ton serveur la garde-t-il, et jusqu'à quand, si le client ne lit plus jamais${N}?`,
      verif: { commande: PLEIN, attendu: '(?<![\\s\\S])(?:send partiel -> \\d+ octets sur 1000\\n)+send -> -1 \\(Resource temporarily unavailable\\)\\n\\d{7} octets acceptes en tout\\s*(?![\\s\\S])' },
    },
    { type: 'titre', id: 'ngircd-epoll', texte: `Un vrai serveur${N}: ngircd et son équivalent de poll` },
    {
      type: 'texte',
      texte: `ngircd 26.1, un vrai serveur IRC, écrit dans son journal, au démarrage, le mécanisme qu'il utilise pour surveiller ses sockets. La commande le lance sur \`127.0.0.1:6667\`, attend sa ligne «${N}ready${N}», puis cherche ce mécanisme dans le journal.`,
    },
    {
      type: 'prediction',
      id: 'epoll',
      terminal: 'bash',
      commande: EPOLL,
      placeholder: `poll, select, epoll ou kqueue${N}?`,
      sortie: 'IO subsystem: epoll',
      surligner: ['epoll'],
      explication: `ngircd 26.1 se sert d'\`epoll\`, l'équivalent propre à Linux, que le sujet autorise au même titre que \`select\` ou \`kqueue\`. Le choix est libre${N}; la règle reste un seul appel pour tout. Si ton serveur utilise \`epoll\` ou \`kqueue\`, il ne compile plus que sur un système${N}: sur lequel ton correcteur le lancera-t-il${N}?`,
      verif: { commande: EPOLL, attendu: '(?<![\\s\\S])IO subsystem: epoll\\s*(?![\\s\\S])' },
    },
    { type: 'titre', id: 'ton-serveur', texte: 'Sur ton serveur' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Un client muet', texte: `Connecte un \`nc -C 127.0.0.1 <port>\` et ne tape rien. Ton client de référence peut-il se connecter, s'enregistrer et parler pendant ce temps${N}? Recommence après avoir tapé \`PA\` puis Ctrl-D dans \`nc\`, sans Entrée.` },
        { titre: 'Les drapeaux de tes fd', texte: `Sous Linux, \`/proc/<pid>/fdinfo/<fd>\` contient une ligne \`flags:\` en octal, et le bit \`04000\` y est \`O_NONBLOCK\` (sur x86-64). Avec deux clients connectés, \`grep flags /proc/$(pgrep ircserv)/fdinfo/*\`${N}: quels sockets de ton serveur ont ce bit${N}? C'est une façon de vérifier sans \`F_GETFL\`, interdit dans le projet.` },
        { titre: 'Chaque appel et son poll', texte: `Pour chaque \`accept\`, \`recv\` et \`send\` de ton code, sache montrer au correcteur le bit de \`revents\` qui l'autorise, et ce qui se passe quand ce bit manque.` },
        { titre: 'Le délai de poll', texte: `Quel délai passes-tu à \`poll\`${N}? Lance ton serveur sans client et regarde sa ligne dans \`top\`${N}: combien de processeur consomme-t-il quand personne ne parle${N}?` },
      ],
    },
  ],
  verifie: [
    {
      question: `Un socket est non bloquant, et rien n'est arrivé. Que fait \`recv\`${N}?`,
      options: [`Il attend qu'un octet arrive`, `Il rend 0`, `Il rend -1, avec \`errno\` à \`EAGAIN\``],
      bonne: 2,
      explication: `«${N}the value -1 is returned and the external variable errno is set to EAGAIN or EWOULDBLOCK.${N}» Le jouet \`attendre\` lancé avec \`nb\` affiche «${N}Resource temporarily unavailable${N}». Rendre 0 veut dire que le pair a fermé.`,
      revoir: 'o-nonblock',
    },
    {
      question: `\`recv\` vient de rendre -1 avec \`errno == EAGAIN\`. Ton serveur peut-il rappeler \`recv\` pour cette raison${N}?`,
      options: [`Oui${N}: \`EAGAIN\` veut dire «${N}réessaie${N}»`, `Non${N}: le sujet met 0${N}; c'est \`poll\` qui dit quand rappeler \`recv\``, `Oui, à condition que le socket soit non bloquant`],
      bonne: 1,
      explication: `«${N}you must not rely on errno to decide what to do next (for instance, reading again after errno == EAGAIN). Doing so will set your grade to 0.${N}» La fiche le vérifie dans ses Basic checks.`,
      revoir: 'errno',
    },
    {
      question: `\`poll\` rend \`POLLIN\` pour un client, puis \`recv\` rend 0. Que s'est-il passé${N}?`,
      options: [`Le client a fermé sa connexion`, `Le client a envoyé une ligne vide`, `\`poll\` s'est trompé${N}: \`POLLIN\` promettait des données`],
      bonne: 0,
      explication: `«${N}When a stream socket peer has performed an orderly shutdown, the return value will be 0${N}». Une ligne vide ferait au moins 2 octets, \`\\r\\n\`. \`POLLIN\` promet seulement que \`recv\` ne bloquera pas.`,
      revoir: 'poll',
    },
    {
      question: `Sous Linux, ton socket d'écoute est non bloquant. Le socket que rend \`accept\` l'est-il aussi${N}?`,
      options: [`Oui, il hérite des drapeaux du socket d'écoute`, `Non${N}: chaque socket client doit être rendu non bloquant lui-même`, `Seulement si \`poll\` a rendu \`POLLIN\` avant`],
      bonne: 1,
      explication: `«${N}On Linux, the new socket returned by accept() does not inherit file status flags such as O_NONBLOCK${N}». Au banc, \`accept -> O_NONBLOCK = 0\`${N}; sur un Mac, 1.`,
      revoir: 'accept',
    },
    {
      question: `Ton serveur ne met que \`POLLIN\` dans \`events\`. \`revents\` peut-il contenir \`POLLHUP\` ou \`POLLERR\`${N}?`,
      options: [`Non${N}: \`poll\` ne rend que ce qui est demandé`, `Seulement avec un délai de -1`, `Oui${N}: ces bits sont rendus même sans être demandés`],
      bonne: 2,
      explication: `«${N}These three bits are meaningless in the events field, and will be set in the revents field whenever the corresponding condition is true.${N}» Un serveur qui ne regarde que \`POLLIN\` doit savoir quoi faire d'un \`revents\` qui contient autre chose.`,
      revoir: 'poll',
    },
  ],
  defi: `Ton correcteur te demande que \`poll\` rende la main toutes les 5 secondes, même quand personne ne parle, et que ton serveur affiche alors «${N}tic${N}» sur sa sortie. Fais-le dans ton ircserv, sans IA, et chronomètre-toi. Le «${N}tic${N}» doit-il attendre 5 secondes de silence, ou tomber toutes les 5 secondes même si des clients parlent${N}? Choisis, et sache le défendre.`,
  precedent: { slug: 'sockets-tcp', titre: 'Sockets TCP' },
  suivant: { slug: 'deconnexions-et-sigpipe', titre: 'Déconnexions et SIGPIPE' },
}
