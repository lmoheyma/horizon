// Page « Sockets TCP » : matiere dans docs/ressources/webserv-carte.md, concept 2, section 2.3 (sockets) et annexe A (bind.cpp, octets.cpp).
// Les sorties sont celles de l'image amd64 du banc (g++ 11.4, curl 7.81.0, Python 3.10.12, netcat-openbsd 1.218, iproute2 5.15), --network none : tout passe par le loopback.
// Anti-corrige (carte 5.B.1) : chaque appel est montre seul. Le seul C++ est bind.cpp (socket + bind, sans listen ni accept) et octets.cpp (htons) ;
// listen et accept s'observent sur des serveurs existants (nc -l, python3 -m http.server) avec ss, jamais dans un programme ecrit.
// Les numeros de fd, de pid et de port client changent d'un essai a l'autre (et l'emulation du banc occupe des fd) : jamais dans une regex.
import type { DocsPage } from '../../../partage/docs.js'

const N = '\u00a0' // espace insecable avant : ; ? ! » et apres «

// Le jouet de l'annexe A : un seul bind, rien d'autre.
const BIND = `cd "$(mktemp -d)" && cat > bind.cpp <<'F'
// Un seul bind : ./bind ADRESSE PORT [reuse]. Rien d'autre (ni listen, ni accept).
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cerrno>
#include <unistd.h>
#include <sys/socket.h>
#include <netinet/in.h>
#include <arpa/inet.h>

int main(int argc, char **argv)
{
	if (argc < 3)
		return 2;
	int s = socket(AF_INET, SOCK_STREAM, 0);
	int un = 1;
	if (argc > 3)
		setsockopt(s, SOL_SOCKET, SO_REUSEADDR, &un, sizeof(un));
	struct sockaddr_in a;
	std::memset(&a, 0, sizeof(a));
	a.sin_family = AF_INET;
	a.sin_port = htons(std::atoi(argv[2]));
	inet_pton(AF_INET, argv[1], &a.sin_addr);
	int r = bind(s, (struct sockaddr *)&a, sizeof(a));
	std::printf("bind %s:%s%s -> %d (%s)\\n", argv[1], argv[2], argc > 3 ? " avec SO_REUSEADDR" : "", r, r ? std::strerror(errno) : "ok");
	close(s);
	return 0;
}
F
c++ -Wall -Wextra -Werror -std=c++98 bind.cpp -o bind`

const BIND_PRIS = `${BIND}
./bind 127.0.0.1 8080
nc -l 127.0.0.1 8080 & until ss -ltn | grep -q ':8080 '; do :; done
./bind 127.0.0.1 8080; ./bind 127.0.0.1 8080 reuse; ./bind 0.0.0.0 8080 reuse; ./bind 127.0.0.2 8080`

const OCTETS = `cd "$(mktemp -d)" && cat > octets.cpp <<'F'
// htons : le port 8080 en mémoire, avant et après.
#include <cstdio>
#include <netinet/in.h>

int main()
{
	unsigned short h = 8080;
	unsigned short n = htons(h);
	unsigned char *p = (unsigned char *)&h;
	unsigned char *q = (unsigned char *)&n;
	std::printf("8080 = 0x%04x ; en memoire : %02x %02x\\n", h, p[0], p[1]);
	std::printf("htons(8080) = %u ; en memoire : %02x %02x\\n", n, q[0], q[1]);
	return 0;
}
F
c++ -Wall -Wextra -Werror -std=c++98 octets.cpp -o octets && ./octets`

// Un serveur qui ecoute mais n'appelle plus accept : python suspendu par SIGSTOP, attendu par une sonde.
const PY_STOP = `python3 -m http.server --bind 127.0.0.1 8080 --directory /tmp > /dev/null 2>&1 &
p=$!; until ss -ltn | grep -q ':8080 '; do :; done
kill -STOP $p`

const FILE = `${PY_STOP}
curl -sv --max-time 2 http://127.0.0.1:8080/ 2>&1 | grep -E 'Connected|timed out'
ss -ltn | grep ':8080 ' | awk '{print $1, $2, $3, $4}'`

const ACCEPT = `${PY_STOP}
curl -s -o /dev/null -w 'curl : %{http_code}\\n' --max-time 10 http://127.0.0.1:8080/ & c=$!
until ss -ltn | grep -q '^LISTEN 1 '; do :; done
ss -ltn | grep ':8080 ' | awk '{print $1, $2, $3, $4}'
kill -CONT $p; wait $c
ss -ltn | grep ':8080 ' | awk '{print $1, $2, $3, $4}'`

const DEUX_SOCKETS = `nc -l 127.0.0.1 8080 > /dev/null & until ss -ltn | grep -q ':8080 '; do :; done
sleep 5 | nc 127.0.0.1 8080 & until ss -tnp state established '( sport = :8080 )' | grep -q nc; do :; done
ss -tanp '( sport = :8080 )' | sed 's/pid=[0-9]*,//' | awk 'NR > 1 {print $1, $4, $5, $6}' | sort -r`

const TIME_WAIT = `${BIND}
python3 -m http.server --bind 127.0.0.1 8080 > /dev/null 2>&1 &
until ss -ltn | grep -q ':8080 '; do :; done
printf 'GET / HTTP/1.0\\r\\n\\r\\n' | nc 127.0.0.1 8080 > reponse; head -1 reponse | tr -d '\\r'
kill $!; while ss -ltn | grep -q ':8080 '; do :; done
ss -tan | grep ':8080 ' | awk '{print $1, $4, $5}'
./bind 127.0.0.1 8080; ./bind 127.0.0.1 8080 reuse`

const DEUX_SERVEURS = `python3 -m http.server --bind 127.0.0.1 8080 > /dev/null 2>&1 &
until ss -ltn | grep -q '127.0.0.1:8080 '; do :; done
python3 -m http.server --bind 127.0.0.1 8080 2>&1 | tail -1
python3 -m http.server --bind 127.0.0.2 8080 > /dev/null 2>&1 &
until ss -ltn | grep -q '127.0.0.2:8080 '; do :; done
ss -ltn | grep ':8080 ' | awk '{print $1, $4}' | sort
ip -4 -o addr show lo | awk '{print $4, $2}'`

const LOCALHOST = `getent ahosts localhost | awk '$2 == "STREAM" {print $1}'`

const FILE_PLEINE = `${PY_STOP}
for i in 1 2 3 4 5 6 7 8; do
  curl -s -o /dev/null --max-time 10 http://127.0.0.1:8080/ &
  until [ "$(ss -tan | grep -cE '^(ESTAB|SYN-SENT) .* 127\\.0\\.0\\.1:8080 *$')" -eq $i ] && ! ss -tan | grep -q '^SYN-RECV'; do :; done
done
ss -ltn | grep ':8080 ' | awk '{print $1, $2, $3, $4}'
ss -tan | grep -E ' 127\\.0\\.0\\.1:8080 *$' | awk '{print $1}' | sort | uniq -c | awk '{print $2, $1}'`

const MAN = 'https://manpages.ubuntu.com/manpages/jammy'

export const socketsTcp: DocsPage = {
  projet: 'webserv',
  slug: 'sockets-tcp',
  titre: 'Sockets TCP',
  intro: `Après cette page, tu sauras ce que font \`socket\`, \`bind\`, \`listen\` et \`accept\`, chacun de son côté, ce que recouvre une paire \`interface:port\`, pourquoi «${N}Address already in use${N}» arrive au démarrage comme au redémarrage, ce que change \`htons\`, et ce qu'est la file d'attente d'une socket qui écoute.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  mans: ['man 2 socket', 'man 2 bind', 'man 2 listen', 'man 2 accept', 'man 7 socket', 'man 7 ip', 'man 3 byteorder', 'man 3 getaddrinfo'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que dit le sujet' },
    {
      type: 'texte',
      texte: `Le sujet ne nomme pas les sockets${N}: il les suppose. «${N}Your server must be able to listen to multiple ports to deliver different content (see Configuration file).${N}» Et, au chapitre IV.3, la configuration doit permettre de «${N}Define all the interface:port pairs on which your server will listen to (defining multiple websites served by your program).${N}» La liste des fonctions autorisées contient ce qu'il faut${N}: \`socket\`, \`bind\`, \`listen\`, \`accept\`, \`setsockopt\`, \`getsockname\`, \`getaddrinfo\` et \`freeaddrinfo\`, \`htons\`, \`htonl\`, \`ntohs\`, \`ntohl\`. Et l'unique \`poll\` couvre aussi l'écoute${N}: «${N}for all the I/O operations between the clients and the server (listen included)${N}».`,
    },
    {
      type: 'texte',
      texte: `Cette page prend les quatre appels un par un. Chacun est observé seul${N}: sur un petit programme qui ne fait que \`bind\`, ou sur des serveurs qui existent déjà (\`nc -l\`, \`python3 -m http.server\`), regardés avec \`ss\`, qui liste les sockets TCP de la machine. Comment les enchaîner dans ton serveur, et combien en ouvrir, c'est à toi.`,
    },

    { type: 'titre', id: 'socket', texte: `socket${N}: un fd, sans adresse` },
    {
      type: 'texte',
      texte: `socket(2)${N}: «${N}socket() creates an endpoint for communication and returns a file descriptor that refers to that endpoint.${N}» Un fd comme ceux d'\`open\` ou de \`pipe\`${N}: même table, même règle de numéro («${N}the lowest-numbered file descriptor not currently open for the process${N}»), même \`close\`. Avec \`AF_INET\` et \`SOCK_STREAM\`, c'est une socket TCP sur IPv4. Elle n'a encore ni adresse ni port. bind(2)${N}: «${N}When a socket is created with socket(2), it exists in a name space (address family) but has no address assigned to it.${N}»`,
    },
    {
      type: 'texte',
      texte: `Un serveur a deux sortes de sockets. Celle qui **écoute**, attachée à une paire \`interface:port\`, ne transporte aucune donnée${N}: elle reçoit des demandes de connexion. Et une socket **par client**, que rend \`accept\`. Les deux apparaissent plus bas, dans un même \`nc -l\`.`,
    },

    { type: 'titre', id: 'bind', texte: `bind${N}: une interface et un port` },
    {
      type: 'texte',
      texte: `\`bind\` donne à la socket son adresse locale. Pour TCP sur IPv4, c'est une interface (une adresse IP de la machine) et un port. ip(7)${N}: «${N}only one IP socket may be bound to any given local (address, port) pair. When INADDR_ANY is specified in the bind call, the socket will be bound to all local interfaces.${N}» \`INADDR_ANY\`, c'est \`0.0.0.0\`${N}: toutes les interfaces à la fois.`,
    },
    {
      type: 'texte',
      texte: `Ce petit programme ne fait **qu'un** \`bind\`${N}: il crée une socket, met l'option \`SO_REUSEADDR\` si on lui donne un troisième argument, tente \`bind\` sur l'adresse et le port reçus, affiche le résultat et ferme. Ni \`listen\`, ni \`accept\`. Il est lancé une fois sur un port libre, puis quatre fois pendant que \`nc -l\` écoute sur \`127.0.0.1:8080\`.`,
    },
    {
      type: 'prediction',
      id: 'bind-pris',
      terminal: 'bash',
      commande: BIND_PRIS,
      placeholder: `Le résultat de chacun des cinq bind${N}: lesquels échouent${N}?`,
      sortie: 'bind 127.0.0.1:8080 -> 0 (ok)\nbind 127.0.0.1:8080 -> -1 (Address already in use)\nbind 127.0.0.1:8080 avec SO_REUSEADDR -> -1 (Address already in use)\nbind 0.0.0.0:8080 avec SO_REUSEADDR -> -1 (Address already in use)\nbind 127.0.0.2:8080 -> 0 (ok)',
      surligner: ['avec SO_REUSEADDR -> -1 (Address already in use)', 'bind 127.0.0.2:8080 -> 0 (ok)'],
      explication: `Port libre${N}: 0. Port où une socket écoute${N}: -1, \`EADDRINUSE\`, **même avec** \`SO_REUSEADDR\`. socket(7) le dit${N}: «${N}For AF_INET sockets this means that a socket may bind, except when there is an active listening socket bound to the address.${N}» \`0.0.0.0:8080\` échoue aussi, puisqu'il couvre \`127.0.0.1\`. Mais \`127.0.0.2:8080\` passe${N}: c'est une autre interface, sur le même port. Le banc n'a pas de réseau, seulement l'interface \`lo\`, et toutes les adresses \`127.x.y.z\` y mènent (voir l'onglet Essaie). Le programme convertit le texte \`127.0.0.1\` avec \`inet_pton\`, pour faire court${N}: cette fonction **n'est pas** dans la liste du sujet. Chez toi, c'est le travail de \`getaddrinfo\`.`,
      verif: { commande: BIND_PRIS, attendu: '(?<![\\s\\S])bind 127\\.0\\.0\\.1:8080 -> 0 \\(ok\\)\\nbind 127\\.0\\.0\\.1:8080 -> -1 \\(Address already in use\\)\\nbind 127\\.0\\.0\\.1:8080 avec SO_REUSEADDR -> -1 \\(Address already in use\\)\\nbind 0\\.0\\.0\\.0:8080 avec SO_REUSEADDR -> -1 \\(Address already in use\\)\\nbind 127\\.0\\.0\\.2:8080 -> 0 \\(ok\\)\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `C'est ce que recouvrent les «${N}interface:port pairs${N}» du sujet. Deux paires peuvent partager un port si leurs interfaces diffèrent, mais \`0.0.0.0:8080\` et \`127.0.0.1:8080\` se recouvrent. socket(7), encore${N}: «${N}When the listening socket is bound to INADDR_ANY with a specific port then it is not possible to bind to this port for any local address.${N}» Combien de sockets d'écoute ton serveur ouvre-t-il pour une configuration donnée, et que fait-il de deux paires qui se recouvrent${N}? Le sujet ne le dit pas${N}: c'est une décision à prendre, et à savoir expliquer.`,
    },

    { type: 'titre', id: 'htons', texte: `Le port en ordre réseau${N}: htons` },
    {
      type: 'texte',
      texte: `Dans \`struct sockaddr_in\`, le port tient sur deux octets, **poids fort en premier**. byteorder(3)${N}: «${N}The htons() function converts the unsigned short integer hostshort from host byte order to network byte order.${N}» Puis${N}: «${N}On the i386 the host byte order is Least Significant Byte first, whereas the network byte order, as used on the Internet, is Most Significant Byte first.${N}» Un processeur x86-64, comme celui du banc, range comme l'i386. Ce programme affiche 8080 et \`htons(8080)\`, en nombre puis octet par octet.`,
    },
    {
      type: 'prediction',
      id: 'octets',
      terminal: 'bash',
      commande: OCTETS,
      placeholder: 'Les deux octets de 8080 en mémoire, et la valeur de htons(8080)',
      sortie: '8080 = 0x1f90 ; en memoire : 90 1f\nhtons(8080) = 36895 ; en memoire : 1f 90',
      surligner: ['36895'],
      explication: `8080 vaut \`0x1f90\`, et la machine range \`90\` puis \`1f\`${N}: poids faible d'abord. \`htons\` échange les deux octets, pour que \`1f\` parte en premier. Lu comme un nombre de la machine, le résultat vaut 36895 (\`0x901f\`). Oublie \`htons\` dans \`sin_port\`${N}: ton serveur écoute sur le port 36895, sans aucune erreur, et \`curl http://127.0.0.1:8080/\` répond «${N}Connection refused${N}». \`ntohs\` fait le chemin inverse, par exemple pour afficher le port d'un client. L'adresse IP suit la même règle, sur quatre octets, avec \`htonl\`${N}; \`getaddrinfo\` la rend déjà dans le bon ordre.`,
      verif: { commande: OCTETS, attendu: '(?<![\\s\\S])8080 = 0x1f90 ; en memoire : 90 1f\\nhtons\\(8080\\) = 36895 ; en memoire : 1f 90\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'listen', texte: `listen${N}: une file d'attente` },
    {
      type: 'texte',
      texte: `listen(2)${N}: «${N}listen() marks the socket referred to by sockfd as a passive socket, that is, as a socket that will be used to accept incoming connection requests using accept(2).${N}» Dès cet appel, c'est le **noyau** qui répond aux clients${N}: la poignée de main TCP se fait sans ton programme. Les connexions établies attendent dans une file, dont le second argument de \`listen\` fixe la taille${N}: «${N}The backlog argument defines the maximum length to which the queue of pending connections for sockfd may grow.${N}» Sous Linux, précisent les NOTES, cette file compte «${N}completely established sockets waiting to be accepted${N}».`,
    },
    {
      type: 'texte',
      texte: `Pour le voir, il faut un serveur qui écoute mais n'appelle jamais \`accept\`. \`python3 -m http.server\` est lancé sur \`127.0.0.1:8080\`, puis suspendu par \`kill -STOP\`${N}: le processus existe toujours, sa socket écoute toujours, mais il n'exécute plus rien. curl tente une requête, avec 2 secondes de patience. Puis \`ss -ltn\` montre la socket d'écoute${N}: son état, puis les colonnes Recv-Q et Send-Q, puis son adresse.`,
    },
    {
      type: 'prediction',
      id: 'file',
      terminal: 'bash',
      commande: FILE,
      placeholder: `curl arrive-t-il à se connecter à un serveur qui dort${N}? Que montre ss${N}?`,
      sortie: '* Connected to 127.0.0.1 (127.0.0.1) port 8080 (#0)\n* Operation timed out after 2000 milliseconds with 0 bytes received\nLISTEN 1 5 127.0.0.1:8080',
      surligner: ['Connected to 127.0.0.1', 'LISTEN 1 5'],
      explication: `curl est **connecté** alors que le serveur dort${N}: le noyau a fait la poignée de main à sa place. curl envoie sa requête, n'obtient rien, et abandonne au bout de 2 secondes. Pour une socket qui écoute, \`ss\` met dans Recv-Q le nombre de connexions en file (1, celle de curl, toujours là après son départ) et dans Send-Q la taille de file en vigueur${N}: 5, la valeur que demande le serveur de Python (son attribut \`request_queue_size\`), sous la limite du système (voir l'onglet Essaie). Vu du client, un serveur qui n'appelle pas \`accept\` ne renvoie aucune erreur${N}: il pend. Exactement ce que le sujet interdit${N}: «${N}A request to your server should never hang indefinitely.${N}»`,
      verif: { commande: FILE, attendu: '(?<![\\s\\S])\\* Connected to 127\\.0\\.0\\.1 \\(127\\.0\\.0\\.1\\) port 8080 \\(#0\\)\\n\\* Operation timed out after \\d+ milliseconds with 0 bytes received\\nLISTEN 1 5 127\\.0\\.0\\.1:8080\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'accept', texte: `accept${N}: retirer une connexion de la file` },
    {
      type: 'texte',
      texte: `accept(2)${N}: «${N}It extracts the first connection request on the queue of pending connections for the listening socket, sockfd, creates a new connected socket, and returns a new file descriptor referring to that socket. The newly created socket is not in the listening state. The original socket sockfd is unaffected by this call.${N}» \`accept\` n'établit rien${N}: il **retire** de la file une connexion déjà faite, et te rend un nouveau fd pour lui parler.`,
    },
    {
      type: 'texte',
      texte: `Même serveur suspendu, même curl, lancé cette fois en arrière-plan avec 10 secondes de patience. Une fois la connexion dans la file, \`kill -CONT\` réveille Python.`,
    },
    {
      type: 'prediction',
      id: 'accept-reveil',
      terminal: 'bash',
      commande: ACCEPT,
      placeholder: 'La file avant le réveil, la réponse de curl, la file après',
      sortie: 'LISTEN 1 5 127.0.0.1:8080\ncurl : 200\nLISTEN 0 5 127.0.0.1:8080',
      surligner: ['LISTEN 0 5'],
      explication: `Réveillé, Python appelle \`accept\`, qui trouve la connexion de curl dans la file et l'en retire${N}: la file revient à 0, et curl reçoit sa réponse. Si la file est vide, \`accept\` attend${N}: «${N}If no pending connections are present on the queue, and the socket is not marked as nonblocking, accept() blocks the caller until a connection is present.${N}» Un serveur bloqué dans \`accept\` ne sert plus personne. Quand appeler \`accept\` sans risquer d'attendre${N}? La page [Non bloquant et poll](/comprendre/webserv/non-bloquant-et-poll) montre ce que \`poll\` annonce pour une socket d'écoute.`,
      verif: { commande: ACCEPT, attendu: '(?<![\\s\\S])LISTEN 1 5 127\\.0\\.0\\.1:8080\\ncurl : 200\\nLISTEN 0 5 127\\.0\\.0\\.1:8080\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Et ce nouveau fd${N}? \`nc -l\` écoute sur \`127.0.0.1:8080\`${N}; un second \`nc\` s'y connecte et reste ouvert. \`ss -tanp '( sport = :8080 )'\` liste les sockets dont le port **local** est 8080, avec le processus et le fd qui les tiennent (les pid sont retirés).`,
    },
    {
      type: 'prediction',
      id: 'deux-sockets',
      terminal: 'bash',
      commande: DEUX_SOCKETS,
      placeholder: `Combien de sockets sur le port 8080, et dans quel état${N}?`,
      sortie: 'LISTEN 127.0.0.1:8080 0.0.0.0:* users:(("nc",fd=9))\nESTAB 127.0.0.1:8080 127.0.0.1:39816 users:(("nc",fd=10))',
      surligner: ['ESTAB 127.0.0.1:8080 127.0.0.1:39816'],
      explication: `Deux sockets dans le même processus, sur le même port local. La première écoute toujours. La seconde est celle qu'a rendue \`accept\`${N}: elle est reliée à **un** client, \`127.0.0.1:39816\`, dont le port a été choisi par le système côté client. Une connexion TCP se reconnaît à ses deux bouts, adresse et port de chaque côté${N}: c'est pourquoi des centaines de clients peuvent parler au même port 8080, chacun par sa socket. Les numéros de fd sont ceux du banc, un conteneur émulé où plusieurs fd sont déjà pris au démarrage${N}; le port du client change à chaque essai.`,
      verif: { commande: DEUX_SOCKETS, attendu: '(?<![\\s\\S])LISTEN 127\\.0\\.0\\.1:8080 0\\.0\\.0\\.0:\\* users:\\(\\("nc",fd=\\d+\\)\\)\\nESTAB 127\\.0\\.0\\.1:8080 127\\.0\\.0\\.1:\\d+ users:\\(\\("nc",fd=\\d+\\)\\)\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Une règle propre à Linux, dans accept(2)${N}: «${N}On Linux, the new socket returned by accept() does not inherit file status flags such as O_NONBLOCK and O_ASYNC from the listening socket.${N}» Une socket d'écoute non bloquante ne rend pas les sockets de ses clients non bloquantes.`,
    },

    { type: 'titre', id: 'redemarrer', texte: 'Address already in use au redémarrage' },
    {
      type: 'texte',
      texte: `Le piège le plus courant arrive quand tu relances ton serveur juste après l'avoir arrêté. ip(7)${N}: «${N}A TCP local socket address that has been bound is unavailable for some time after closing, unless the SO_REUSEADDR flag has been set.${N}» Ce «${N}some time${N}» est l'état \`TIME-WAIT\` de TCP${N}: le côté qui envoie le premier sa demande de fermeture (FIN) garde la connexion un moment, pour pouvoir renvoyer son dernier accusé de réception s'il se perd, et pour que de vieux paquets en retard ne soient pas pris pour ceux d'une connexion nouvelle. Si les deux côtés ferment en même temps, les deux passent en \`TIME-WAIT\`.`,
    },
    {
      type: 'texte',
      texte: `\`python3 -m http.server\` répond en HTTP/1.0 et ferme la connexion après chaque réponse${N}: c'est lui qui ferme en premier. \`nc\` lui envoie une requête (sans \`-N\`, il attend que le serveur ferme), puis le serveur est arrêté. \`ss -tan\` montre ce qui reste sur le port 8080, et le programme \`bind\` essaie de reprendre le port, sans puis avec \`SO_REUSEADDR\`.`,
    },
    {
      type: 'prediction',
      id: 'time-wait',
      terminal: 'bash',
      commande: TIME_WAIT,
      placeholder: `Plus personne n'écoute${N}: les deux bind passent-ils${N}?`,
      sortie: 'HTTP/1.0 200 OK\nTIME-WAIT 127.0.0.1:8080 127.0.0.1:41058\nbind 127.0.0.1:8080 -> -1 (Address already in use)\nbind 127.0.0.1:8080 avec SO_REUSEADDR -> 0 (ok)',
      surligner: ['TIME-WAIT', 'bind 127.0.0.1:8080 -> -1 (Address already in use)'],
      explication: `Plus rien n'écoute sur 8080, et pourtant le premier \`bind\` échoue${N}: la connexion fermée par le serveur est en \`TIME-WAIT\`, avec \`127.0.0.1:8080\` pour adresse locale. \`SO_REUSEADDR\` lève ce blocage-là, pas celui d'une socket qui écoute (vu plus haut). Une précision de socket(7), section NOTES${N}: «${N}Linux will allow port reuse only with the SO_REUSEADDR option when this option was set both in the previous program that performed a bind(2) to the port and in the program that wants to reuse the port.${N}» Le serveur de Python met l'option (son attribut \`allow_reuse_address\` est vrai)${N}: c'est pour ça que le second \`bind\` passe. Un serveur qui ne la met pas, et qui a fermé lui-même des connexions, bloque sa propre relance tant que dure leur \`TIME-WAIT\`. Le port du client change à chaque essai.`,
      verif: { commande: TIME_WAIT, attendu: '(?<![\\s\\S])HTTP/1\\.0 200 OK\\nTIME-WAIT 127\\.0\\.0\\.1:8080 127\\.0\\.0\\.1:\\d+\\nbind 127\\.0\\.0\\.1:8080 -> -1 \\(Address already in use\\)\\nbind 127\\.0\\.0\\.1:8080 avec SO_REUSEADDR -> 0 \\(ok\\)\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** Les versions du banc (man-pages 5.10, Ubuntu 22.04)${N}: [socket(2)](${MAN}/man2/socket.2.html), [bind(2)](${MAN}/man2/bind.2.html) (DESCRIPTION, ERRORS), [listen(2)](${MAN}/man2/listen.2.html) (DESCRIPTION, et \`backlog\` dans NOTES), [accept(2)](${MAN}/man2/accept.2.html) (DESCRIPTION, et le passage sur \`O_NONBLOCK\`), [socket(7)](${MAN}/man7/socket.7.html) (\`SO_REUSEADDR\` et NOTES), [ip(7)](${MAN}/man7/ip.7.html) (DESCRIPTION), [byteorder(3)](${MAN}/man3/byteorder.3.html), [getaddrinfo(3)](${MAN}/man3/getaddrinfo.3.html) (DESCRIPTION, \`AI_PASSIVE\`). Les sections EXAMPLES de \`bind(2)\` et de \`getaddrinfo(3)\` contiennent un serveur entier${N}: lis plutôt DESCRIPTION et ERRORS.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'deux-serveurs', texte: 'Deux serveurs sur un port' },
    {
      type: 'texte',
      texte: `La feuille de correction de 2023 fait tester ceci${N}: [fiche] «${N}Launch multiple servers at the same time with different configurations but with common ports. Does it work? If it does, ask why the server should work if one of the configurations isn't functional. Keep going.${N}» Un serveur de Python écoute sur \`127.0.0.1:8080\`${N}; un deuxième est lancé sur la même paire, un troisième sur \`127.0.0.2:8080\`. Puis \`ss\` liste ce qui écoute, et \`ip\` montre l'adresse de l'interface \`lo\`.`,
    },
    {
      type: 'prediction',
      id: 'meme-port',
      terminal: 'bash',
      commande: DEUX_SERVEURS,
      placeholder: `Lesquels des trois serveurs démarrent${N}?`,
      sortie: 'OSError: [Errno 98] Address already in use\nLISTEN 127.0.0.1:8080\nLISTEN 127.0.0.2:8080\n127.0.0.1/8 lo',
      surligner: ['[Errno 98] Address already in use', '127.0.0.1/8'],
      explication: `Le deuxième ne démarre pas${N}: son \`bind\` rend \`EADDRINUSE\` (98 sous Linux), et Python s'arrête sur cette exception. Le troisième démarre. \`/8\` dit que seuls les 8 premiers bits désignent le réseau${N}: toutes les adresses de \`127.0.0.0\` à \`127.255.255.255\` sont sur \`lo\`. La fiche pose la question à **ton** serveur${N}: s'il ne peut pas prendre un de ses ports, s'arrête-t-il, ou continue-t-il avec les autres${N}? Le sujet ne tranche pas. La même fiche ajoute [fiche] «${N}In the configuration, try to setup the same port multiple times. It should not work.${N}» Les deux citations viennent de la capture de juin 2023${N}; vérifie celles de ton intra.`,
      verif: { commande: DEUX_SERVEURS, attendu: '(?<![\\s\\S])OSError: \\[Errno 98\\] Address already in use\\nLISTEN 127\\.0\\.0\\.1:8080\\nLISTEN 127\\.0\\.0\\.2:8080\\n127\\.0\\.0\\.1/8 lo\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'localhost', texte: 'localhost, deux adresses' },
    {
      type: 'texte',
      texte: `Une configuration peut écrire \`localhost\` au lieu d'une adresse. \`getent ahosts\` passe le nom à \`getaddrinfo\` et affiche ce qu'il rend${N}; seules les lignes \`STREAM\` (TCP) sont gardées.`,
    },
    {
      type: 'prediction',
      id: 'getent-localhost',
      terminal: 'bash',
      commande: LOCALHOST,
      placeholder: "Combien d'adresses pour localhost, et lesquelles",
      sortie: '::1\n127.0.0.1',
      surligner: ['::1'],
      explication: `Deux réponses${N}: \`::1\` (IPv6) d'abord, puis \`127.0.0.1\` (IPv4). \`getaddrinfo\` rend une **liste**. Un serveur qui ne parle qu'IPv4 (\`AF_INET\`, comme le programme de cette page) doit le demander dans ses \`hints\` (le champ \`ai_family\`) ou choisir dans la liste. Laquelle prendre, et que faire des autres${N}: à toi.`,
      verif: { commande: LOCALHOST, attendu: '(?<![\\s\\S])::1\\n127\\.0\\.0\\.1\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'file-pleine', texte: 'Quand la file est pleine' },
    {
      type: 'texte',
      texte: `Même serveur de Python suspendu, file de 5${N}; cette fois, huit curl arrivent, l'un après l'autre (chacun attend que le précédent ait sa connexion ou soit en attente). Ensuite, \`ss\` montre la socket d'écoute, puis compte les connexions des clients par état.`,
    },
    {
      type: 'prediction',
      id: 'huit-clients',
      terminal: 'bash',
      commande: FILE_PLEINE,
      placeholder: `Combien de connexions entrent dans une file de 5${N}? Que deviennent les autres${N}?`,
      sortie: 'LISTEN 6 5 127.0.0.1:8080\nESTAB 6\nSYN-SENT 2',
      surligner: ['LISTEN 6 5', 'SYN-SENT 2'],
      explication: `Six connexions dans la file, et deux clients en \`SYN-SENT\`${N}: leur demande de connexion est restée sans réponse. Six pour une file de 5, c'est ce que montre le banc (noyau Linux 6.12), pas une règle${N}; listen(2) promet seulement ceci${N}: «${N}If a connection request arrives when the queue is full, the client may receive an error with an indication of ECONNREFUSED or, if the underlying protocol supports retransmission, the request may be ignored so that a later reattempt at connection succeeds.${N}» TCP retransmet${N}: les deux clients réessaieront, et passeront si une place se libère. Une file pleine ne fait donc pas d'erreur côté client, seulement de l'attente. Elle se remplit quand le serveur n'appelle pas \`accept\` assez vite. Et un \`backlog\` trop grand est réduit sans prévenir${N}: «${N}If the backlog argument is greater than the value in /proc/sys/net/core/somaxconn, then it is silently truncated to that value.${N}» Quelle taille choisir${N}? À toi de la justifier.`,
      verif: { commande: FILE_PLEINE, attendu: '(?<![\\s\\S])LISTEN 6 5 127\\.0\\.0\\.1:8080\\nESTAB 6\\nSYN-SENT 2\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ton-serveur', texte: 'Sur ton propre serveur' },
    {
      type: 'etapes',
      etapes: [
        { titre: "Compte tes sockets d'écoute", texte: `Lance ton serveur, puis \`ss -ltnp\`${N}: une ligne \`LISTEN\` par paire \`interface:port\` de ta configuration${N}? Avec le bon port, pas 36895${N}?` },
        { titre: 'Relance-le aussitôt', texte: `Sers une requête avec curl, arrête ton serveur, relance-le tout de suite. Démarre-t-il${N}? Sinon, \`ss -tan | grep TIME-WAIT\`.` },
        { titre: 'Un port déjà pris', texte: `Lance \`nc -l 127.0.0.1 8080\`, puis ton serveur avec une configuration qui veut ce port. Que dit-il, et que fait-il ensuite${N}?` },
        { titre: 'Regarde tes fd', texte: `Pendant que deux clients sont connectés (deux \`nc\` laissés ouverts), \`ls -l /proc/<pid>/fd\`${N}: combien de \`socket:[…]\`${N}? Lesquels disparaissent quand un client part${N}?` },
      ],
    },
  ],
  verifie: [
    {
      question: `Un programme écoute sur \`127.0.0.1:8080\`. Un second programme met \`SO_REUSEADDR\` puis appelle \`bind\` sur \`127.0.0.1:8080\`. Que rend \`bind\`${N}?`,
      options: [
        `0${N}: \`SO_REUSEADDR\` sert à partager un port`,
        `-1, \`EADDRINUSE\`${N}: une socket écoute déjà sur cette adresse`,
        `0, à condition que le premier programme ait mis l'option lui aussi`,
      ],
      bonne: 1,
      explication: `socket(7)${N}: «${N}a socket may bind, except when there is an active listening socket bound to the address${N}». \`SO_REUSEADDR\` sert au redémarrage (\`TIME-WAIT\`), pas à faire écouter deux programmes sur la même paire.`,
      revoir: 'bind',
    },
    {
      question: `Un client peut-il être connecté avant que le serveur appelle \`accept\`${N}?`,
      options: [
        `Oui${N}: après \`listen\`, le noyau établit la connexion et la met dans la file`,
        `Non${N}: c'est \`accept\` qui fait la poignée de main TCP`,
        `Seulement si la socket d'écoute est non bloquante`,
      ],
      bonne: 0,
      explication: `curl affiche «${N}Connected${N}» face à un serveur suspendu, et \`ss\` montre la connexion dans la file. \`accept\` ne fait que la retirer de la file («${N}extracts the first connection request on the queue${N}»).`,
      revoir: 'listen',
    },
    {
      question: `Sur une machine x86-64, que vaut \`htons(8080)\` lu comme un nombre ordinaire${N}?`,
      options: [
        `8080`,
        `0x1f90`,
        `36895`,
      ],
      bonne: 2,
      explication: `8080 = \`0x1f90\`, rangé \`90 1f\` en mémoire. \`htons\` échange les octets${N}: \`1f 90\`, soit \`0x901f\` = 36895 pour la machine. Sans \`htons\`, le serveur écouterait sur 36895.`,
      revoir: 'htons',
    },
    {
      question: `Dans un même programme, un premier \`bind\` sur \`0.0.0.0:8080\` réussit, puis la socket écoute. Que rend un second \`bind\`, sur \`127.0.0.1:8080\`${N}?`,
      options: [
        `-1, \`EADDRINUSE\`${N}: \`0.0.0.0\` couvre déjà toutes les interfaces`,
        `0${N}: ce sont deux adresses différentes`,
        `0, si la seconde socket met \`SO_REUSEADDR\``,
      ],
      bonne: 0,
      explication: `«${N}When the listening socket is bound to INADDR_ANY with a specific port then it is not possible to bind to this port for any local address.${N}» (socket(7)). Le programme \`bind\` de la page montre le cas symétrique${N}: face à \`127.0.0.1:8080\` qui écoute, \`bind\` sur \`0.0.0.0:8080\` échoue, même avec l'option.`,
      revoir: 'bind',
    },
    {
      question: `Sous Linux, la socket d'écoute est non bloquante. La socket que rend \`accept\` l'est-elle aussi${N}?`,
      options: [
        `Oui, elle hérite des drapeaux de la socket d'écoute`,
        `Oui, si \`accept\` est appelé après \`poll\``,
        `Non${N}: elle n'hérite pas d'\`O_NONBLOCK\``,
      ],
      bonne: 2,
      explication: `«${N}On Linux, the new socket returned by accept() does not inherit file status flags such as O_NONBLOCK and O_ASYNC from the listening socket.${N}» (accept(2)).`,
      revoir: 'accept',
    },
  ],
  defi: `Ton correcteur te demande d'afficher dans le terminal l'adresse IP et le port de chaque client, au moment où ton serveur l'accepte. Fais-le sans IA, et chronomètre-toi${N}: d'où viennent ces deux valeurs, dans quel ordre sont leurs octets, et comment écris-tu l'adresse en texte, alors qu'\`inet_ntoa\` n'est pas dans la liste du sujet${N}? Vérifie ensuite avec \`ss -tn\` que le port affiché est bien celui du client.`,
  precedent: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  suivant: { slug: 'non-bloquant-et-poll', titre: 'Non bloquant et poll' },
}
