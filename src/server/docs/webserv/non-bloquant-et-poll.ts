// Page « Non bloquant et poll » : matiere dans docs/ressources/webserv-carte.md, concept 3, section 2.3 (poll, send, fichiers) et annexe A (attente.cpp, nonbloc.cpp, plein.cpp).
// Les sorties sont celles de l'image amd64 du banc (g++ 11.4, netcat-openbsd 1.218, iproute2 5.15, noyau 6.12), --network none : tout passe par le loopback.
// Anti-corrige (5.B.1, relecture stricte) : aucune boucle d'evenements ; un appel par jouet (plein.cpp repete send sans poll) ; POLLOUT, partage entre clients, send partiel : des questions.
// Pas de sleep pour synchroniser : un tube nomme (mkfifo) et wait choisissent quand l'ecrivain ecrit et ferme ; nc est attendu par ss puis par wait.
import type { DocsPage } from '../../../partage/docs.js'

const N = '\u00a0' // espace insecable avant : ; ? ! » et apres «

// Un seul poll, sur un seul fd. Quand la sortie est le fd surveille, le resultat part sur la sortie d'erreur.
const ATTENTE = `cat > attente.cpp <<'F'
// Un seul poll sur un seul fd : ./attente MS [out]. POLLIN sur l'entree standard, ou POLLOUT sur la sortie.
#include <cstdio>
#include <cstdlib>
#include <poll.h>
int main(int argc, char **argv)
{
	struct pollfd p;
	p.fd = argc > 2 ? 1 : 0;
	p.events = argc > 2 ? POLLOUT : POLLIN;
	p.revents = 0;
	int r = poll(&p, 1, std::atoi(argv[1]));
	std::fprintf(argc > 2 ? stderr : stdout, "poll -> %d, revents =%s%s%s%s%s\\n", r, p.revents ? "" : " 0",
		(p.revents & POLLIN) ? " POLLIN" : "", (p.revents & POLLOUT) ? " POLLOUT" : "",
		(p.revents & POLLHUP) ? " POLLHUP" : "", (p.revents & POLLERR) ? " POLLERR" : "");
	return 0;
}
F
c++ -Wall -Wextra -Werror -std=c++98 attente.cpp -o attente`

// Un seul read, sur l'entree standard passee en O_NONBLOCK. errno n'est lu que pour l'afficher.
const NONBLOC = `cat > nonbloc.cpp <<'F'
// Un seul read, sur l'entree standard passee en O_NONBLOCK : ./nonbloc
#include <cstdio>
#include <cstring>
#include <cerrno>
#include <fcntl.h>
#include <unistd.h>
int main()
{
	char b[64];
	fcntl(0, F_SETFL, O_NONBLOCK);
	ssize_t r = read(0, b, sizeof(b));
	if (r < 0)
		std::printf("read -> %zd (%s)\\n", r, std::strerror(errno));
	else
		std::printf("read -> %zd\\n", r);
	return 0;
}
F
c++ -Wall -Wextra -Werror -std=c++98 nonbloc.cpp -o nonbloc`

const READ = `cd "$(mktemp -d)" && mkfifo t && ${NONBLOC}
./nonbloc < t & exec 4> t; wait $!; exec 4>&-
printf abc > t & exec 3< t; wait $!; ./nonbloc <&3; ./nonbloc <&3`

const POLL = `cd "$(mktemp -d)" && mkfifo t && ${ATTENTE}
./attente 200 < t & exec 4> t; wait $!; exec 4>&-
./attente 5000 < t & exec 4> t; printf abc >&4; wait $!; exec 4>&-`

const HUP_TUBE = `cd "$(mktemp -d)" && mkfifo t && ${ATTENTE}
printf abc > t & exec 3< t; wait $!; ./attente 5000 <&3; exec 3<&-
: > t & exec 3< t; wait $!; ./attente 5000 <&3`

// nc -l envoie abc et quitte ; bash ouvre la connexion sur son fd 3, attend nc, puis sa propre socket en CLOSE-WAIT. Port 8111, pas 8080 (celui du serveur de l'etudiant) ;
// si le port est deja pris, nc quitte et la commande sort en echec ; les sondes CLOSE-WAIT abandonnent apres 5 s (SECONDS remis a 0 apres les compilations).
const NC_PARTI = `SECONDS=0; printf abc | nc -q 0 -l 127.0.0.1 8111 > /dev/null & n=$!
until ss -ltnp | grep -q "pid=$n,"; do kill -0 $n || exit 1; done
exec 3<>/dev/tcp/127.0.0.1/8111; wait $n; until ss -tnp state close-wait | grep -q "pid=$$,fd=3)"; do [ $SECONDS -lt 5 ] || exit 1; done`

const TCP = `cd "$(mktemp -d)" && ${ATTENTE}
${NONBLOC}
${NC_PARTI}
./attente 1000 <&3; ./nonbloc <&3; ./nonbloc <&3
p=$(ss -tnp | grep "pid=$$,fd=3)" | awk '{print $4}'); ss -tan | awk -v p="$p" '$4 == p || $5 == p {print $1}' | sort`

const POLLOUT = `cd "$(mktemp -d)" && mkfifo t && ${ATTENTE}
./attente 5000 out > t & exec 3< t; wait $!
{ timeout 1 head -c 1000000 /dev/zero; ./attente 200 out; } > t`

// send repete jusqu'au refus, sans poll : un seul appel systeme observe, sur une socketpair que personne ne lit.
const PLEIN = `cd "$(mktemp -d)" && cat > plein.cpp <<'F'
// send non bloquant vers une socket dont personne ne lit l'autre bout, jusqu'au refus.
#include <cstdio>
#include <cstring>
#include <cerrno>
#include <fcntl.h>
#include <unistd.h>
#include <sys/socket.h>
int main()
{
	static char bloc[100000];
	int sv[2];
	socketpair(AF_UNIX, SOCK_STREAM, 0, sv);
	fcntl(sv[0], F_SETFL, O_NONBLOCK);
	ssize_t r;
	while ((r = send(sv[0], bloc, sizeof(bloc), 0)) > 0)
		std::printf("send(%zu) -> %zd\\n", sizeof(bloc), r);
	std::printf("send(%zu) -> %zd (%s)\\n", sizeof(bloc), r, std::strerror(errno));
	return 0;
}
F
c++ -Wall -Wextra -Werror -std=c++98 plein.cpp -o plein && ./plein`

const FICHIER = `cd "$(mktemp -d)" && ${ATTENTE}
: > vide; ./attente 5000 < vide; ./attente 5000 out > vide`

const ECRIRE_PARTI = `cd "$(mktemp -d)" && ${ATTENTE}
${NC_PARTI}
./attente 1000 <&3
echo x >&3; while ss -tnp state close-wait | grep -q "pid=$$,fd=3)"; do [ $SECONDS -lt 5 ] || exit 1; done
./attente 1000 <&3`

const MAN = 'https://manpages.ubuntu.com/manpages/jammy'

export const nonBloquantEtPoll: DocsPage = {
  projet: 'webserv',
  slug: 'non-bloquant-et-poll',
  titre: 'Non bloquant et poll',
  intro: `Après cette page, tu sauras ce que change \`O_NONBLOCK\` pour \`read\` et \`send\`, ce que \`poll\` annonce avec \`POLLIN\`, \`POLLOUT\` et \`POLLHUP\` et ce qu'il ne promet pas, comment se voit un client qui ferme, pourquoi un fichier ordinaire est toujours «${N}prêt${N}», et ce que changent \`select\`, \`epoll\` et \`kqueue\`.`,
  duree: '25 min avec les tests',
  prerequis: { slug: 'sockets-tcp', titre: 'Sockets TCP' },
  mans: ['man 2 poll', 'man 2 fcntl', 'man 2 recv', 'man 2 send', 'man 2 select', 'man 7 epoll', 'man 2 epoll_ctl'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que dit le sujet' },
    {
      type: 'texte',
      texte: `Quatre phrases du chapitre IV.1${N}: «${N}Your server must remain non-blocking at all times and properly handle client disconnections when necessary.${N}» «${N}It must be non-blocking and use only 1 poll() (or equivalent) for all the I/O operations between the clients and the server (listen included).${N}» «${N}poll() (or equivalent) must monitor both reading and writing simultaneously.${N}» «${N}You must never do a read or a write operation without going through poll() (or equivalent).${N}»`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `«${N}I/O that can wait for data (sockets, pipes/FIFOs, etc.) must be non-blocking and driven by a single poll() (or equivalent). Calling read/recv or write/send on these descriptors without prior readiness will result in a grade of 0. Regular disk files are exempt.${N}»`,
    },
    {
      type: 'texte',
      texte: `Deux idées, à séparer${N}: un fd **non bloquant** rend la main tout de suite, et \`poll\` dit **quand** un fd est prêt. Cette page les observe chacune sur un petit programme qui fait un seul appel et affiche ce qu'il rend. Comment ton serveur les réunit, c'est à toi de le concevoir.`,
    },

    { type: 'titre', id: 'bloquant', texte: `O_NONBLOCK${N}: rendre la main tout de suite` },
    {
      type: 'texte',
      texte: `Par défaut, un fd est bloquant. recv(2)${N}: «${N}If no messages are available at the socket, the receive calls wait for a message to arrive, unless the socket is nonblocking (see fcntl(2)), in which case the value -1 is returned and the external variable errno is set to EAGAIN or EWOULDBLOCK.${N}» Un serveur qui attend dans \`recv\` un client silencieux ne sert plus personne d'autre. Le drapeau se pose avec les deux noms que cite le sujet (IV.2)${N}: \`fcntl(fd, F_SETFL, O_NONBLOCK)\`. fcntl(2)${N}: «${N}Set the file status flags to the value specified by arg.${N}» \`F_SETFL\` **remplace** les drapeaux d'état, il ne les ajoute pas. Et sous Linux, la socket rendue par \`accept\` n'hérite pas de ce drapeau (page [Sockets TCP](/comprendre/webserv/sockets-tcp)).`,
    },
    {
      type: 'texte',
      texte: `Ce programme passe son entrée standard en non bloquant, fait **un** \`read\` et affiche le retour. Pour choisir quand l'autre bout écrit et ferme, son entrée est un tube nommé (\`mkfifo t\`, un pipe qui a un nom). Premier cas${N}: \`exec 4> t\` garde un bout d'écriture ouvert dans le shell, sans rien écrire. Second cas${N}: \`printf abc > t &\` écrit puis ferme, \`wait $!\` attend qu'il ait fini, puis deux \`read\` à la suite.`,
    },
    {
      type: 'prediction',
      id: 'read-nonbloc',
      terminal: 'bash',
      commande: READ,
      placeholder: `Ce que rend chacun des trois read`,
      sortie: 'read -> -1 (Resource temporarily unavailable)\nread -> 3\nread -> 0',
      surligner: ['-1 (Resource temporarily unavailable)', 'read -> 0'],
      explication: `Tube vide, écrivain présent${N}: -1, **tout de suite**, au lieu d'attendre. Tube qui contient \`abc\`${N}: 3. Écrivain parti et tube vidé${N}: 0, la fin de fichier. Trois retours, trois situations différentes. Le programme lit \`errno\` pour afficher la raison du -1 (\`EAGAIN\`, «${N}Resource temporarily unavailable${N}»)${N}: c'est une démonstration. Dans ton serveur, lire \`errno\` après un \`read\` ou un \`write\` est interdit (plus bas).`,
      verif: { commande: READ, attendu: '(?<![\\s\\S])read -> -1 \\(Resource temporarily unavailable\\)\\nread -> 3\\nread -> 0\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Le sujet limite \`fcntl\`, au chapitre «${N}IV.2 For MacOS only${N}»${N}: «${N}However, you are allowed to use fcntl() only with the following flags: F_SETFL, O_NONBLOCK and, FD_CLOEXEC. Any other flag is forbidden.${N}» Or \`FD_CLOEXEC\` est un drapeau de **descripteur**, qui se pose avec \`F_SETFD\` («${N}Set the file descriptor flags to the value specified by arg.${N}», fcntl(2)), commande absente de la liste. Coquille, ou interdiction voulue${N}? Le texte ne permet pas de trancher, pas plus qu'il ne dit si cette limite vaut aussi sous Linux${N}: demande à ton campus.`,
    },

    { type: 'titre', id: 'poll', texte: `poll${N}: attendre qu'un fd soit prêt` },
    {
      type: 'texte',
      texte: `poll(2)${N}: «${N}it waits for one of a set of file descriptors to become ready to perform I/O.${N}» Tu lui donnes un tableau de \`struct pollfd\`${N}: pour chaque fd, \`events\`, ce que tu attends (\`POLLIN\`, \`POLLOUT\`), et \`revents\`, «${N}an output parameter, filled by the kernel with the events that actually occurred${N}». Le dernier argument est un délai en millisecondes${N}: «${N}Specifying a negative value in timeout means an infinite timeout. Specifying a timeout of zero causes poll() to return immediately, even if no file descriptors are ready.${N}» Le retour est le nombre de fd dont \`revents\` n'est pas nul${N}; 0 veut dire que le délai a expiré.`,
    },
    {
      type: 'texte',
      texte: `Ce second programme fait **un** \`poll\` sur **un** fd${N}: son entrée standard avec \`POLLIN\` (ou sa sortie avec \`POLLOUT\`, s'il reçoit \`out\`), avec le délai donné en argument. Il affiche le retour et \`revents\`, sur la sortie d'erreur quand c'est la sortie qu'il surveille. Deux cas, avec un écrivain qui reste ouvert${N}: il n'écrit rien (délai de 200 ms), puis il écrit \`abc\` (délai de 5 s).`,
    },
    {
      type: 'prediction',
      id: 'poll-pret',
      terminal: 'bash',
      commande: POLL,
      placeholder: `Ce que rend poll dans chaque cas, et ce qu'il met dans revents`,
      sortie: 'poll -> 0, revents = 0\npoll -> 1, revents = POLLIN',
      surligner: ['poll -> 0', 'POLLIN'],
      explication: `Sans données, \`poll\` attend ses 200 ms, puis rend 0${N}: aucun fd prêt. Avec \`abc\`, il rend la main dès l'arrivée des octets${N}: 1 fd prêt, et \`revents\` dit lequel des événements demandés a eu lieu. «${N}Prêt${N}» a un sens précis, que donne POSIX${N}: «${N}When a poll() or ppoll() call indicates a file descriptor is ready for reading, this means that if an attempt to read data had been made at the time that the status of the file descriptor was checked, it would have returned at least one byte of data, an end-of-file indication, or an error, without blocking${N}». Prêt en lecture ne veut donc pas dire «${N}il y a des données${N}»${N}: une fin de fichier ou une erreur suffisent. Le «${N}listen included${N}» du sujet tient dans une autre phrase de POSIX${N}: «${N}A file descriptor for a socket that is listening for connections shall indicate that it is ready for reading, once connections are available.${N}»`,
      verif: { commande: POLL, attendu: '(?<![\\s\\S])poll -> 0, revents = 0\\npoll -> 1, revents = POLLIN\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'fermeture', texte: `Quand l'autre bout ferme` },
    {
      type: 'texte',
      texte: `poll(2) décrit \`POLLHUP\` ainsi${N}: «${N}Hang up (only returned in revents; ignored in events). Note that when reading from a channel such as a pipe or a stream socket, this event merely indicates that the peer closed its end of the channel. Subsequent reads from the channel will return 0 (end of file) only after all outstanding data in the channel has been consumed.${N}» D'abord sur un tube${N}: l'écrivain écrit \`abc\` puis ferme, ou ferme sans rien écrire${N}; dans les deux cas, \`wait\` attend qu'il soit parti avant le \`poll\`.`,
    },
    {
      type: 'prediction',
      id: 'hup-tube',
      terminal: 'bash',
      commande: HUP_TUBE,
      placeholder: `Quels bits dans revents, avec et sans données restantes${N}?`,
      sortie: 'poll -> 1, revents = POLLIN POLLHUP\npoll -> 1, revents = POLLHUP',
      surligner: ['POLLIN POLLHUP'],
      explication: `Avec des octets en attente, \`POLLIN\` **et** \`POLLHUP\`${N}: l'écrivain est parti, mais il reste \`abc\` à lire avant le 0. Sans octets, \`POLLHUP\` seul. Le programme n'a demandé que \`POLLIN\`${N}: \`POLLHUP\` arrive sans être demandé.`,
      verif: { commande: HUP_TUBE, attendu: '(?<![\\s\\S])poll -> 1, revents = POLLIN POLLHUP\\npoll -> 1, revents = POLLHUP\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Et un client TCP${N}? POSIX ne nomme pas les sockets${N}: «${N}A device has been disconnected, or a pipe or FIFO has been closed by the last process that had it open for writing.${N}» Pour le voir, \`nc -l\` envoie \`abc\` puis quitte dès la fin de son entrée (\`-q 0\`, «${N}quit after EOF on stdin and delay of secs${N}», d'après \`nc -h\`). bash ouvre la connexion sur son fd 3 avec \`exec 3<>/dev/tcp/127.0.0.1/8111\` (une fonction de bash), \`wait\` attend que nc soit parti, et une sonde \`ss\` que la socket de bash passe en \`CLOSE-WAIT\`. Ensuite, sur cette socket${N}: le \`poll\`, deux \`read\`, et l'état des deux bouts de cette connexion selon \`ss\`.`,
    },
    {
      type: 'prediction',
      id: 'tcp-ferme',
      terminal: 'bash',
      commande: TCP,
      placeholder: `POLLHUP, ou pas${N}? Et que rendent les deux read${N}?`,
      sortie: 'poll -> 1, revents = POLLIN\nread -> 3\nread -> 0\nCLOSE-WAIT\nFIN-WAIT-2',
      surligner: ['revents = POLLIN', 'read -> 0', 'CLOSE-WAIT'],
      explication: `Pas de \`POLLHUP\`${N}: au banc (Linux 6.12), le départ d'un client TCP se lit comme une **fin de fichier**, le «${N}end-of-file indication${N}» de POSIX, donc \`POLLIN\`. Le premier \`read\` rend \`abc\`, le second 0. Ce second \`read\` se fait sans repasser par \`poll\`${N}: une démonstration, pas ce que permettent le sujet et la fiche. recv(2)${N}: «${N}When a stream socket peer has performed an orderly shutdown, the return value will be 0 (the traditional "end-of-file" return).${N}» \`ss\` montre le côté de nc en \`FIN-WAIT-2\` et celui de bash en \`CLOSE-WAIT\`${N}: nc a fermé et quitté, mais la socket qui le reliait à bash reste ouverte de ce côté-ci, tant que le programme qui la tient ne la ferme pas. Un \`read\` qui rend 0 dit-il que le client ne lira plus ta réponse${N}? Ne compte donc pas sur \`POLLHUP\` pour voir partir un client (constaté sous Linux, non testé sous macOS)${N}; l'onglet Essaie montre un cas où il arrive. poll(2) cite aussi \`POLLRDHUP\` («${N}Stream socket peer closed connection, or shut down writing half of connection${N}»)${N}: propre à Linux, absent de POSIX.`,
      verif: { commande: TCP, attendu: '(?<![\\s\\S])poll -> 1, revents = POLLIN\\nread -> 3\\nread -> 0\\nCLOSE-WAIT\\nFIN-WAIT-2\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'pollout', texte: `POLLOUT${N}: de la place, mais combien${N}?` },
    {
      type: 'texte',
      texte: `poll(2)${N}: «${N}POLLOUT Writing is now possible, though a write larger than the available space in a socket or pipe will still block (unless O_NONBLOCK is set).${N}» Le programme surveille cette fois sa sortie, un tube dont le shell tient le bout de lecture sans jamais lire. Premier \`poll\`${N}: tube vide. Puis \`head\` essaie d'y écrire un million d'octets${N}; \`timeout 1\` l'arrête au bout d'une seconde, et le programme fait son \`poll\`.`,
    },
    {
      type: 'prediction',
      id: 'pollout-tube',
      terminal: 'bash',
      commande: POLLOUT,
      placeholder: `POLLOUT sur un tube vide, puis sur un tube plein${N}?`,
      sortie: 'poll -> 1, revents = POLLOUT\npoll -> 0, revents = 0',
      surligner: ['revents = POLLOUT', 'poll -> 0'],
      explication: `Tube vide${N}: \`POLLOUT\` tout de suite. Tube plein${N}: rien pendant 200 ms. \`head\`, lui, n'a pas écrit son million d'octets${N}: son \`write\` bloquant attendait une place qui ne venait pas, jusqu'au \`timeout\`. Ce que garantit \`POLLOUT\`, POSIX le dit${N}: «${N}if an attempt to write one byte of data had been made at the time that the status of the file descriptor was checked, it would have written that byte or returned an error, without blocking. However, if an attempt to write more than one byte had been made, it might have blocked${N}». Un octet, pas plus.`,
      verif: { commande: POLLOUT, attendu: '(?<![\\s\\S])poll -> 1, revents = POLLOUT\\npoll -> 0, revents = 0\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Une question pour ton serveur${N}: une socket client à qui tu n'as rien à envoyer est-elle prête en écriture${N}? Pour quels clients demandes-tu \`POLLOUT\`, et à quel moment${N}? Le sujet exige seulement que \`poll\` surveille lecture et écriture «${N}simultaneously${N}». Ton choix, tu devras savoir l'expliquer.`,
    },

    { type: 'titre', id: 'envoi-partiel', texte: `send en non bloquant${N}: un envoi partiel` },
    {
      type: 'texte',
      texte: `send(2)${N}: «${N}When the message does not fit into the send buffer of the socket, send() normally blocks, unless the socket has been placed in nonblocking I/O mode. In nonblocking mode it would fail with the error EAGAIN or EWOULDBLOCK in this case.${N}» Ce programme crée deux sockets reliées l'une à l'autre (\`socketpair\`, sans réseau), passe la première en non bloquant, et personne ne lit la seconde. Il envoie des blocs de 100${N}000 octets jusqu'au premier refus. Ce \`while\` autour de \`send\` sert à trouver où s'arrête le tampon${N}; la fiche de juin 2023 [fiche] interdit justement d'écrire plusieurs fois à un client dans un même tour (plus bas). Il lit \`errno\` pour l'afficher, comme \`nonbloc\`.`,
    },
    {
      type: 'prediction',
      id: 'send-partiel',
      terminal: 'bash',
      commande: PLEIN,
      placeholder: `Combien d'octets chaque send prend-il${N}?`,
      sortie: 'send(100000) -> 100000\nsend(100000) -> 100000\nsend(100000) -> 36544\nsend(100000) -> -1 (Resource temporarily unavailable)',
      surligner: ['send(100000) -> 36544'],
      explication: `Les premiers envois passent entiers, puis un \`send\` n'en prend qu'**une partie** et rend ce nombre, puis le suivant est refusé. Le man ne parle que du refus${N}; au banc, sur une \`socketpair\` AF_UNIX, un envoi partiel vient d'abord. Les chiffres viennent du banc${N}: ils dépendent du noyau et de la taille des tampons. Retiens «${N}moins que demandé${N}», pas 36${N}544. Ce que \`send\` n'a pas pris est toujours chez toi${N}: où le gardes-tu, et quand essaies-tu d'envoyer la suite${N}? Une réponse de plusieurs mégaoctets demandera plusieurs \`send\`${N}: que fait ton serveur entre deux, pour les autres clients${N}?`,
      verif: { commande: PLEIN, attendu: '(?<![\\s\\S])(?:send\\(100000\\) -> 100000\\n)+send\\(100000\\) -> (?!100000\\n)\\d+\\nsend\\(100000\\) -> -1 \\(Resource temporarily unavailable\\)\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'fichiers', texte: 'Les fichiers ordinaires, toujours prêts' },
    {
      type: 'texte',
      texte: `Le sujet 24.1 les met à part${N}: «${N}You are not required to use poll() (or an equivalent function) for regular disk files; read() and write() on them do not require readiness notifications.${N}» POSIX explique pourquoi${N}: «${N}Regular files shall always poll TRUE for reading and writing.${N}» Le programme \`attente\` sur un fichier vide, en lecture puis en écriture${N}:`,
    },
    {
      type: 'prediction',
      id: 'fichier',
      terminal: 'bash',
      commande: FICHIER,
      placeholder: `Un fichier vide est-il prêt en lecture${N}?`,
      sortie: 'poll -> 1, revents = POLLIN\npoll -> 1, revents = POLLOUT',
      surligner: ['revents = POLLIN'],
      explication: `Prêt en lecture, alors qu'il est vide${N}: \`read\` y rendrait 0. \`poll\` n'apprend rien sur un fichier ordinaire. \`epoll\` les refuse même, epoll_ctl(2)${N}: «${N}EPERM The target file fd does not support epoll. This error can occur if fd refers to, for example, a regular file or a directory.${N}» La feuille de correction de juin 2023 disait le contraire [fiche]${N}: «${N}Writing or reading ANY file descriptor without going through the select() (or equivalent) is strictly FORBIDDEN.${N}» Le sujet 24.1, plus récent, exempte les fichiers${N}; vérifie la fiche de ton intra. Un pipe vers un CGI, lui, n'est pas un fichier ordinaire${N}: «${N}sockets, pipes/FIFOs${N}», dit l'encadré du sujet.`,
      verif: { commande: FICHIER, attendu: '(?<![\\s\\S])poll -> 1, revents = POLLIN\\npoll -> 1, revents = POLLOUT\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'errno', texte: 'errno, interdit après read et write' },
    {
      type: 'texte',
      texte: `Le sujet${N}: «${N}Checking the value of errno to adjust the server behaviour is strictly forbidden after performing a read or write operation.${N}» La fiche de juin 2023 [fiche] en fait une note éliminatoire («${N}If errno is checked after read/recv/write/send, the grade is 0 and the evaluation process ends now.${N}») et vérifie deux choses${N}: «${N}Search for all read/recv/write/send on a socket and check that, if an error is returned, the client is removed.${N}» et «${N}checking only -1 or 0 values is not enough, both should be checked${N}».`,
    },
    {
      type: 'texte',
      texte: `Pourquoi cette interdiction${N}? Ni le sujet ni la fiche ne le disent. Une **hypothèse**, rien de plus${N}: avec \`poll\`, un fd n'est lu ou écrit qu'une fois annoncé prêt${N}; un -1 n'y est donc pas censé vouloir dire «${N}pas encore${N}», et la fiche le traite comme une erreur qui fait retirer le client. Sans \`errno\`, impossible d'«${N}essayer pour voir${N}» puis de lire \`EAGAIN\`${N}: c'est \`poll\` qui doit dire quand. Une réserve, dans select(2), section BUGS${N}: «${N}On Linux, select() may report a socket file descriptor as "ready for reading", while nevertheless a subsequent read blocks.${N}» Le man donne l'exemple de données reçues puis rejetées, et conclut «${N}it may be safer to use O_NONBLOCK on sockets that should not block${N}».`,
    },

    { type: 'titre', id: 'un-par-tour', texte: `[fiche] Une lecture ou une écriture par client et par tour` },
    {
      type: 'texte',
      texte: `Une règle de la feuille de correction de **juin 2023**, absente du sujet 24.1${N}: [fiche] «${N}There should be only one read or one write per client per select() (or equivalent). Ask the group to show you the code from the select() (or equivalent) to the read and write of a client.${N}» Vérifie qu'elle figure encore sur la fiche de ton intra. Trois questions restent à toi, et le correcteur peut te les poser. Quand demandes-tu \`POLLOUT\`, et pour quels clients${N}? Comment ton serveur partage-t-il son temps entre un client qui envoie 10 Mo et un autre qui attend une page de 200 octets, sans en bloquer aucun${N}? Que fait-il des octets qu'un \`send\` n'a pas pris, ou d'une requête arrivée à moitié${N}?`,
    },

    { type: 'titre', id: 'equivalents', texte: 'select, epoll, kqueue' },
    {
      type: 'texte',
      texte: `Le sujet laisse le choix${N}: «${N}Even though poll() is mentioned in the subject and evaluation sheet, you can use any equivalent function such as select(), kqueue(), or epoll().${N}» Et${N}: «${N}When using poll() or any equivalent call, you can use every associated macro or helper function (e.g., FD_SET for select()).${N}»`,
    },
    {
      type: 'texte',
      texte: `**select** travaille sur des ensembles de taille fixe. select(2), BUGS${N}: «${N}the glibc implementation makes fd_set a fixed-size type, with FD_SETSIZE defined as 1024, and the FD_*() macros operating according to that limit. To monitor file descriptors greater than 1023, use poll(2) or epoll(7) instead.${N}» **epoll** est propre à Linux. epoll(7)${N}: «${N}when used as a level-triggered interface (the default, when EPOLLET is not specified), epoll is simply a faster poll(2), and can be used wherever the latter is used since it shares the same semantics.${N}» En mode edge-triggered (\`EPOLLET\`), au contraire, «${N}edge-triggered mode delivers events only when changes occur on the monitored file descriptor${N}», et le man conseille d'attendre un événement «${N}only after read(2) or write(2) return EAGAIN${N}». Savoir qu'un retour est \`EAGAIN\` demande \`errno\`${N}: que devient ce conseil sous la règle du sujet${N}? **kqueue** (avec \`kevent\`) existe sur macOS et les BSD, pas sous Linux${N}: le banc ne peut pas le montrer.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** Les versions du banc (man-pages 5.10, Ubuntu 22.04)${N}: [poll(2)](${MAN}/man2/poll.2.html) (DESCRIPTION, RETURN VALUE), [fcntl(2)](${MAN}/man2/fcntl.2.html) (\`F_SETFL\`, \`F_SETFD\`), [recv(2)](${MAN}/man2/recv.2.html) et [send(2)](${MAN}/man2/send.2.html) (DESCRIPTION, RETURN VALUE), [select(2)](${MAN}/man2/select.2.html) (BUGS), [epoll(7)](${MAN}/man7/epoll.7.html) (Level-triggered and edge-triggered), [epoll_ctl(2)](${MAN}/man2/epoll_ctl.2.html) (ERRORS). Et le texte POSIX de [poll()](https://pubs.opengroup.org/onlinepubs/9799919799/functions/poll.html) (DESCRIPTION, APPLICATION USAGE). La section EXAMPLES de poll(2) et l'exemple d'epoll(7) contiennent des boucles complètes autour de \`poll\` et d'\`epoll_wait\`${N}: c'est le cœur de ton projet, ne t'en sers pas comme modèle.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'client-parti', texte: 'Écrire à un client parti' },
    {
      type: 'texte',
      texte: `Même départ que dans l'onglet Comprendre${N}: nc envoie \`abc\` et quitte. Cette fois, bash ne lit rien et écrit \`x\` sur la socket (\`echo x >&3\`), puis attend que sa socket quitte l'état \`CLOSE-WAIT\`. Un \`poll\` avant l'écriture, un après.`,
    },
    {
      type: 'prediction',
      id: 'ecrire-parti',
      terminal: 'bash',
      commande: ECRIRE_PARTI,
      placeholder: `Que montre revents après l'écriture${N}?`,
      sortie: 'poll -> 1, revents = POLLIN\npoll -> 1, revents = POLLIN POLLHUP POLLERR',
      surligner: ['POLLIN POLLHUP POLLERR'],
      explication: `Avant l'écriture, \`POLLIN\` seul, comme plus haut. Après, \`POLLHUP\` et \`POLLERR\` («${N}Error condition${N}», poll(2))${N}: le client, déjà parti, a sans doute refusé ces octets${N}; la socket de bash a quitté \`CLOSE-WAIT\`${N}; c'est le «${N}or an error${N}» de POSIX. L'\`echo\`, lui, n'a vu aucune erreur${N}: la première écriture est partie avant le refus. Ce qui arrive à une écriture **suivante**, et le signal \`SIGPIPE\`, c'est le sujet de la page [Ne jamais planter](/comprendre/webserv/robustesse).`,
      verif: { commande: ECRIRE_PARTI, attendu: '(?<![\\s\\S])poll -> 1, revents = POLLIN\\npoll -> 1, revents = POLLIN POLLHUP POLLERR\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'papier', texte: 'Sur papier, trois clients' },
    {
      type: 'texte',
      texte: `Ton serveur a trois clients. A a envoyé la moitié d'une requête, B une requête entière, C vient de fermer sa connexion. Pour chacun, qu'annonce \`poll\`, et que rendrait un \`recv\`${N}? Cette page suffit pour répondre. Puis, sans coder${N}: que peux-tu faire pour chacun **sans bloquer**, et que dois-tu garder en mémoire pour A${N}? Écris ta réponse avant d'écrire ton serveur.`,
    },

    { type: 'titre', id: 'ton-serveur', texte: 'Sur ton propre serveur' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Un client qui se tait', texte: `Ouvre \`nc 127.0.0.1 8080\` sans rien taper. Dans un autre terminal, \`curl -v http://127.0.0.1:8080/\`${N}: la réponse arrive-t-elle${N}?` },
        { titre: 'Une requête en deux fois', texte: `Avec \`nc\`, tape la première ligne d'une requête, attends dix secondes, puis le reste. Pendant l'attente, un \`curl\` est-il servi${N}?` },
        { titre: 'Un client qui ne lit pas', texte: `Demande un fichier de plusieurs mégaoctets avec \`curl -s http://127.0.0.1:8080/gros | sleep 30\`${N}: curl reçoit, mais \`sleep\` ne lit rien. Pendant ce temps, une petite page est-elle servie à un autre curl${N}?` },
        { titre: 'Un client qui part', texte: `Lance \`ls /proc/<pid>/fd | wc -l\` avant et après dix \`curl\` coupés en route (\`--max-time 0.1\` sur un gros fichier). Le nombre de fd revient-il au départ${N}?` },
      ],
    },
  ],
  verifie: [
    {
      question: `\`poll\` rend 0. Que s'est-il passé${N}?`,
      options: [
        `Un fd surveillé a été fermé par l'autre bout`,
        `Le délai a expiré sans qu'aucun fd soit prêt`,
        `Une erreur${N}: il faut lire \`errno\``,
      ],
      bonne: 1,
      explication: `poll(2), RETURN VALUE${N}: le retour est le nombre de fd dont \`revents\` n'est pas nul${N}; 0, le délai a expiré. Une erreur de \`poll\` se signale par -1.`,
      revoir: 'poll',
    },
    {
      question: `Un tube est passé en \`O_NONBLOCK\`. Il est vide, et l'écrivain l'a encore ouvert. Que fait \`read\`${N}?`,
      options: [
        `Il attend que l'écrivain écrive`,
        `Il rend 0`,
        `Il rend -1 tout de suite`,
      ],
      bonne: 2,
      explication: `-1 tout de suite (\`EAGAIN\`). 0 voudrait dire que l'écrivain est parti et que le tube est vide${N}: c'est le troisième \`read\` du programme \`nonbloc\`.`,
      revoir: 'bloquant',
    },
    {
      question: `Au banc (Linux), un client TCP envoie \`abc\` puis ferme. Que rend \`poll\` pour sa socket, avec \`POLLIN\` demandé${N}?`,
      options: [
        `\`POLLIN\`${N}: un \`read\` rendra 3, puis le suivant 0`,
        `\`POLLHUP\` seul`,
        `Rien, jusqu'à la fin du délai`,
      ],
      bonne: 0,
      explication: `La fermeture se lit comme une fin de fichier, donc \`POLLIN\`. Au banc (Linux), \`POLLHUP\` n'est venu, avec \`POLLERR\`, qu'après une écriture vers le client parti${N}; ce n'est qu'un cas parmi d'autres.`,
      revoir: 'fermeture',
    },
    {
      question: `\`POLLOUT\` est levé sur une socket non bloquante. Tu appelles \`send\` avec 1 Mo. Que peut-il se passer${N}?`,
      options: [
        `Il envoie forcément tout, puisque \`poll\` l'a annoncé prêt`,
        `Il peut n'en prendre qu'une partie, et rendre ce nombre`,
        `Il bloque jusqu'à ce que tout soit parti`,
      ],
      bonne: 1,
      explication: `\`POLLOUT\` garantit un octet, pas plus (POSIX). Le programme \`plein\` voit un \`send\` de 100${N}000 octets n'en prendre qu'une partie. Une socket non bloquante ne bloque pas.`,
      revoir: 'envoi-partiel',
    },
    {
      question: `\`poll\` sur un fichier ordinaire vide, avec \`POLLIN\` demandé${N}:`,
      options: [
        `rend 0 à la fin du délai`,
        `rend \`POLLHUP\``,
        `annonce le fd prêt tout de suite`,
      ],
      bonne: 2,
      explication: `«${N}Regular files shall always poll TRUE for reading and writing.${N}» (POSIX). Prêt ne dit rien ici${N}: \`read\` rendrait 0. D'où l'exemption du sujet 24.1.`,
      revoir: 'fichiers',
    },
  ],
  defi: `Ton correcteur te demande d'afficher, à chaque retour de \`poll\`, le nombre de fd surveillés et le nombre de fd prêts. Fais-le sans IA, et chronomètre-toi. Puis connecte deux \`nc\` qui ne disent rien, et fais partir l'un d'eux${N}: les deux nombres changent-ils comme tu l'avais prévu${N}?`,
  precedent: { slug: 'sockets-tcp', titre: 'Sockets TCP' },
  suivant: { slug: 'requetes-et-reponses-http', titre: 'Requêtes et réponses HTTP' },
}
