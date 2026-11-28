// Page « Sockets TCP » : matiere dans docs/ressources/ft_irc-carte.md, concept 2, §2.3 et annexe A (octets, lier, adresses, timewait).
// Les sorties sont celles de l'image amd64 du banc (g++ 11.4, netcat-openbsd 1.218, ngircd 26.1, noyau 6.12 de Docker Desktop),
// lancee avec --network none ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier). Un port qui ecoute est attendu
// par une sonde (ss), un client accepte par le compte des sockets de nc dans /proc, jamais par une duree.
// Anti-corrige (carte §5.C) : chaque appel se montre seul. Les jouets C++ ne font qu'un bind (lier) ou qu'un connect (joindre) ;
// listen et accept ne se voient que sur nc -l et ngircd, par ss et /proc. Aucune ligne n'enchaine socket, bind, listen et accept.
// Ecart a la carte : le timewait:0 (ancien serveur Python sans SO_REUSEADDR) n'est pas montre ; la regle vient de socket(7), NOTES.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const OCTETS = `cd "$(mktemp -d)" && cat > octets.cpp <<'EOF'
// Ordre des octets : comment le port est range en memoire, avant et apres htons.
#include <arpa/inet.h>
#include <cstdlib>
#include <iostream>

static void	montre(const char *nom, const void *p, size_t n)
{
	const unsigned char	*o = static_cast<const unsigned char *>(p);

	std::cout << nom << " ->";
	for (size_t i = 0; i < n; i++)
		std::cout << ' ' << std::hex << static_cast<int>(o[i]);
	std::cout << std::dec << '\\n';
}

int	main(int argc, char **argv)
{
	int				port = argc > 1 ? std::atoi(argv[1]) : 6667;
	unsigned short	hote = port;
	unsigned short	reseau = htons(port);
	in_addr_t		ip = inet_addr("127.0.0.1");

	montre("port tel quel", &hote, sizeof hote);
	montre("htons(port)", &reseau, sizeof reseau);
	montre("inet_addr(\\"127.0.0.1\\")", &ip, sizeof ip);
	std::cout << "ntohs(htons(port)) = " << ntohs(reseau) << '\\n';
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 octets.cpp -o octets
./octets; ./octets 70000`

// En-tetes communs aux jouets lier et joindre.
const ENTETES = `#include <arpa/inet.h>
#include <cerrno>
#include <cstring>
#include <iostream>
#include <netinet/in.h>
#include <sys/socket.h>
#include <unistd.h>
`

// Jouet qui ne fait qu'un bind (annexe A, lier.cpp) ; « reuse » pose SO_REUSEADDR avant.
const LIER = `cd "$(mktemp -d)" && cat > lier.cpp <<'EOF'
// Un bind sur 127.0.0.1:6667, avec ou sans SO_REUSEADDR, et rien d'autre.
${ENTETES}
int	main(int argc, char **argv)
{
	int			fd = socket(AF_INET, SOCK_STREAM, 0);
	sockaddr_in	a;

	if (argc > 1 && std::strcmp(argv[1], "reuse") == 0)
	{
		int	oui = 1;

		setsockopt(fd, SOL_SOCKET, SO_REUSEADDR, &oui, sizeof oui);
	}
	std::memset(&a, 0, sizeof a);
	a.sin_family = AF_INET;
	a.sin_port = htons(6667);
	a.sin_addr.s_addr = inet_addr("127.0.0.1");
	if (bind(fd, reinterpret_cast<sockaddr *>(&a), sizeof a) < 0)
		std::cout << "bind -> -1 (" << std::strerror(errno) << ")\\n";
	else
		std::cout << "bind -> 0\\n";
	close(fd);
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 lier.cpp -o lier`

// Jouet qui ne fait qu'un connect, cote client, vers <adresse>:6667.
const JOINDRE = `cd "$(mktemp -d)" && cat > joindre.cpp <<'EOF'
// Un connect vers <adresse>:6667 (127.0.0.1 par defaut), et rien d'autre.
${ENTETES}
int	main(int argc, char **argv)
{
	const char	*ip = argc > 1 ? argv[1] : "127.0.0.1";
	int			fd = socket(AF_INET, SOCK_STREAM, 0);
	sockaddr_in	a;

	std::memset(&a, 0, sizeof a);
	a.sin_family = AF_INET;
	a.sin_port = htons(6667);
	a.sin_addr.s_addr = inet_addr(ip);
	if (connect(fd, reinterpret_cast<sockaddr *>(&a), sizeof a) < 0)
		std::cout << "connect " << ip << " -> -1 (" << std::strerror(errno) << ")\\n";
	else
		std::cout << "connect " << ip << " -> 0\\n";
	close(fd);
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 joindre.cpp -o joindre`

// Attend qu'un nc -l ecoute sur 127.0.0.1:6667 (sonde, pas de duree).
const ATTEND = `until ss -ltn | grep -q '127.0.0.1:6667 '; do [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done`

const BIND = `SECONDS=0; ${LIER}
echo "-- port libre"; ./lier
nc -l 127.0.0.1 6667 > /dev/null &
${ATTEND}
echo "-- nc -l ecoute deja"; ./lier; ./lier reuse; kill $(jobs -p) 2>/dev/null; :; wait`

// nc -l n'accepte qu'un client : le second attend dans la file du socket d'ecoute.
const LISTEN = `SECONDS=0; nc -l 127.0.0.1 6667 > /dev/null & N=$!
${ATTEND}
nc 127.0.0.1 6667 < /dev/null &
until [ "$(ls -l /proc/$N/fd | grep -c socket)" -eq 2 ]; do [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done
nc -z -v 127.0.0.1 6667 2>&1
ss -ltn | awk '/:6667 / {print $1, $2, $3, $4}'; kill $(jobs -p) 2>/dev/null; :; wait`

const ACCEPT = `SECONDS=0; nc -l 127.0.0.1 6667 > /dev/null & N=$!
${ATTEND}
ls -lv /proc/$N/fd | grep -o 'socket:.*'
echo "-- un client se connecte"
nc 127.0.0.1 6667 < /dev/null &
until [ "$(ls -l /proc/$N/fd | grep -c socket)" -eq 2 ]; do [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done
ls -lv /proc/$N/fd | grep -o 'socket:.*'
ss -tan exclude time-wait | awk '$4 == "127.0.0.1:6667" {print $1, $4, $5}'; kill $(jobs -p) 2>/dev/null; :; wait`

const ADRESSES = `SECONDS=0; ${JOINDRE}
./joindre
nc -l 127.0.0.1 6667 > /dev/null & N=$!
${ATTEND}
ss -ltn | awk '/:6667 / {print $4}'; ./joindre 127.0.0.2; ./joindre 127.0.0.1; wait $N
nc -l 6667 > /dev/null &
until ss -ltn | grep -q '0.0.0.0:6667 '; do [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done
ss -ltn | awk '/:6667 / {print $4}'; ./joindre 127.0.0.2; kill $(jobs -p) 2>/dev/null; :; wait`

// nc -N -l ferme le premier (son stdin est vide) : c'est lui qui garde la connexion en TIME_WAIT.
const TIMEWAIT = `SECONDS=0; ${LIER}
nc -N -l 127.0.0.1 6667 < /dev/null & N=$!
${ATTEND}
nc 127.0.0.1 6667 < /dev/null; wait $N
ss -tano state time-wait '( sport = :6667 )' | awk 'NR == 2 {print $3, $5}'
echo "-- sans SO_REUSEADDR"; ./lier
echo "-- avec SO_REUSEADDR"; ./lier reuse`

// ngircd, serveur IRC reel, sur 127.0.0.1:6667 (meme configuration que la Vue d'ensemble).
const NGIRCD = `SECONDS=0; cat > /tmp/ngircd.conf <<'EOF'
[Global]
Name = irc.banc.test
Password = secret
Ports = 6667
Listen = 127.0.0.1
MotdPhrase = banc
[Limits]
MaxPenaltyTime = 0
[Options]
DNS = no
Ident = no
PAM = no
EOF
ngircd -n -f /tmp/ngircd.conf > /dev/null 2>&1 & P=$!
${ATTEND}`

const VRAI_SERVEUR = `${NGIRCD}
for i in 1 2 3; do nc 127.0.0.1 6667 < /dev/null > /dev/null & done
until [ "$(ss -tn state established '( sport = :6667 )' | grep -c 6667)" -eq 3 ] && ss -ltn '( sport = :6667 )' | grep -q '^LISTEN *0 '; do [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done
echo "LISTEN = $(ss -ltn '( sport = :6667 )' | grep -c LISTEN), ESTAB = $(ss -tn state established '( sport = :6667 )' | grep -c 6667)"
C=$(ss -tn state established '( sport = :6667 )' | awk 'NR > 1 {print $4}')
kill $P; wait $P
until [ "$(ss -tn state time-wait '( sport = :6667 )' | grep -cwF "$C")" -eq 3 ]; do [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done
echo "-- ngircd arrete, TIME-WAIT = $(ss -tn state time-wait '( sport = :6667 )' | grep -cwF "$C")"
ngircd -n -f /tmp/ngircd.conf > /dev/null 2>&1 &
${ATTEND}
echo "-- ngircd relance"; ss -ltn | awk '/:6667 / {print $1, $3, $4}'; kill $(jobs -p) 2>/dev/null; :; wait`

export const socketsTcp: DocsPage = {
  projet: 'ft_irc',
  slug: 'sockets-tcp',
  titre: 'Sockets TCP',
  intro: `Après cette page, tu sauras ce que font \`socket\`, \`bind\`, \`listen\`, \`accept\` et \`connect\`, chacun observé seul, pourquoi le port passe par \`htons\`, ce que change \`0.0.0.0\` par rapport à \`127.0.0.1\`, et pourquoi un serveur relancé trop vite répond «${N}Address already in use${N}».`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  mans: ['man 2 socket', 'man 2 bind', 'man 2 listen', 'man 2 accept', 'man 2 connect', 'man 7 socket', 'man 7 ip', 'man 3 byteorder'],
  comprendre: [
    { type: 'titre', id: 'socket', texte: 'Un socket est un fd' },
    {
      type: 'texte',
      texte: `«${N}Communication between client and server has to be done via TCP/IP (v4 or v6).${N}» Côté programme, une connexion TCP passe par un **socket**, et un socket est un fd${N}: «${N}socket() creates an endpoint for communication and returns a file descriptor that refers to that endpoint.${N}» Comme \`open\`, il rend «${N}the lowest-numbered file descriptor not currently open for the process${N}», et \`close\` le ferme${N}; la page [File descriptors et write](/comprendre/libft/file-descriptors-et-write) de libft présente les fd. \`socket(AF_INET, SOCK_STREAM, 0)\` demande un socket IPv4 (\`AF_INET\`) en flux (\`SOCK_STREAM\`, c'est-à-dire TCP).`,
    },
    {
      type: 'texte',
      texte: `Un socket neuf n'a ni adresse ni port, et n'est relié à rien. Quatre autres appels lui donnent un rôle${N}: \`bind\`, \`listen\` et \`accept\` côté serveur, \`connect\` côté client. Cette page les observe **un par un**, sur un jouet C++98 qui ne fait qu'une chose, ou sur un serveur qui existe déjà (\`nc -l\`, ngircd). Pour voir les sockets d'un process, deux outils suffisent${N}: \`ls -l /proc/<pid>/fd\`, où un socket apparaît comme \`socket:[numéro]\`, et \`ss -tan\`, qui liste les sockets TCP de la machine avec leur état.`,
    },

    { type: 'titre', id: 'octets', texte: 'Le port en ordre réseau' },
    {
      type: 'texte',
      texte: `Le port et l'adresse se rangent dans une \`sockaddr_in\` (\`man 7 ip\`${N}: «${N}sin_port contains the port in network byte order${N}»). L'ordre réseau est gros-boutiste, l'octet de poids fort d'abord, alors que les processeurs x86 rangent l'octet de poids faible d'abord (\`man 3 byteorder\`${N}: «${N}On the i386 the host byte order is Least Significant Byte first, whereas the network byte order, as used on the Internet, is Most Significant Byte first.${N}»). \`htons\` («${N}host to network short${N}») fait la conversion sur 16 bits, \`ntohs\` le chemin inverse. Ce jouet affiche les octets de 6667 en mémoire, avant et après \`htons\`, puis ceux de \`inet_addr("127.0.0.1")\`. Il est lancé avec 6667, puis avec 70000.`,
    },
    {
      type: 'prediction',
      id: 'ordre-octets',
      terminal: 'bash',
      commande: OCTETS,
      placeholder: 'Les octets de 6667, puis ce que devient 70000',
      sortie: 'port tel quel -> b 1a\nhtons(port) -> 1a b\ninet_addr("127.0.0.1") -> 7f 0 0 1\nntohs(htons(port)) = 6667\nport tel quel -> 70 11\nhtons(port) -> 11 70\ninet_addr("127.0.0.1") -> 7f 0 0 1\nntohs(htons(port)) = 4464',
      surligner: ['htons(port) -> 1a b', 'ntohs(htons(port)) = 4464'],
      explication: `6667 vaut \`0x1A0B\`${N}: en mémoire, x86 range \`0b\` puis \`1a\`, et \`htons\` inverse les deux octets pour mettre \`1a\` en tête. \`inet_addr\` rend l'adresse déjà en ordre réseau${N}: \`7f 0 0 1\`, soit 127, 0, 0, 1 dans l'ordre où on l'écrit. Avec 70000, rien ne proteste${N}: un port tient sur 16 bits, 70000 est tronqué en 70000 − 65536 = **4464**, et un \`./ircserv 70000 secret\` écouterait sans un mot sur le port 4464. Le sujet ne dit rien d'un port invalide${N}: que doit faire ton serveur de \`70000\`, de \`0\`, de \`abc\` ou de \`6667abc\`${N}? C'est à toi de le décider avant d'appeler \`htons\`.`,
      verif: { commande: OCTETS, attendu: '(?<![\\s\\S])port tel quel -> b 1a\\nhtons\\(port\\) -> 1a b\\ninet_addr\\("127\\.0\\.0\\.1"\\) -> 7f 0 0 1\\nntohs\\(htons\\(port\\)\\) = 6667\\nport tel quel -> 70 11\\nhtons\\(port\\) -> 11 70\\ninet_addr\\("127\\.0\\.0\\.1"\\) -> 7f 0 0 1\\nntohs\\(htons\\(port\\)\\) = 4464\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'bind', texte: `bind${N}: une adresse et un port` },
    {
      type: 'texte',
      texte: `\`bind\` «${N}assigns the address specified by addr to the socket referred to by the file descriptor sockfd${N}»${N}: il attache au socket une adresse et un port, rien de plus. Le jouet \`lier\` crée un socket, l'attache à \`127.0.0.1:6667\` et affiche ce que rend \`bind\`${N}; avec l'argument \`reuse\`, il pose d'abord l'option \`SO_REUSEADDR\` par \`setsockopt\` (autorisée par le sujet). Il est lancé une fois sur un port libre, puis deux fois pendant qu'un \`nc -l\` écoute déjà sur ce port.`,
    },
    {
      type: 'prediction',
      id: 'lier',
      terminal: 'bash',
      commande: BIND,
      placeholder: 'Ce que rend bind dans chacun des trois cas',
      sortie: '-- port libre\nbind -> 0\n-- nc -l ecoute deja\nbind -> -1 (Address already in use)\nbind -> -1 (Address already in use)',
      surligner: ['Address already in use'],
      explication: `Sur un port libre, \`bind\` rend 0. Pendant que \`nc -l\` écoute, il rend -1 avec \`EADDRINUSE\` («${N}The given address is already in use.${N}»), **avec ou sans** \`SO_REUSEADDR\`${N}: l'option ne permet pas d'écouter à deux sur le même port. \`man 7 socket\` le dit${N}: «${N}a socket may bind, except when there is an active listening socket bound to the address.${N}» À quoi sert-elle, alors${N}? À la relance d'un serveur, plus bas. Le jouet lit \`errno\` après \`bind\` pour l'afficher${N}; la règle du sujet sur \`errno\` vise ce qui suit un \`read/recv\` ou un \`write/send\`.`,
      verif: { commande: BIND, attendu: '(?<![\\s\\S])-- port libre\\nbind -> 0\\n-- nc -l ecoute deja\\nbind -> -1 \\(Address already in use\\)\\nbind -> -1 \\(Address already in use\\)\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'listen', texte: `listen${N}: une file d'attente` },
    {
      type: 'texte',
      texte: `\`listen\` «${N}marks the socket referred to by sockfd as a passive socket, that is, as a socket that will be used to accept incoming connection requests using accept(2).${N}» Son second argument, \`backlog\`, «${N}defines the maximum length to which the queue of pending connections for sockfd may grow.${N}» Une **file**, donc${N}: le noyau répond lui-même aux clients qui arrivent et range les connexions établies dans cette file, en attendant que le programme vienne les prendre. Pour le voir, aucun programme à écrire${N}: \`nc -l\` écoute et ne sert qu'**un** client. Un premier \`nc\` l'occupe${N}; un second client, \`nc -z\`, ne fait que se connecter puis repart. \`ss -ltn\` montre ensuite la ligne du socket d'écoute.`,
    },
    {
      type: 'prediction',
      id: 'file-attente',
      terminal: 'bash',
      commande: LISTEN,
      placeholder: `Le second client est-il refusé${N}? Que montre la ligne LISTEN${N}?`,
      sortie: 'Connection to 127.0.0.1 6667 port [tcp/*] succeeded!\nLISTEN 1 1 127.0.0.1:6667',
      surligner: ['succeeded!', 'LISTEN 1 1'],
      explication: `Le second client est **connecté**, alors que \`nc\` ne s'occupe que du premier et ne l'acceptera jamais. Son \`connect\` a réussi parce que le noyau a établi la connexion seul et l'a rangée dans la file${N}: pour une ligne \`LISTEN\`, \`ss\` affiche dans la colonne Recv-Q les connexions qui attendent (ici 1) et dans Send-Q la taille de file en vigueur (ici 1), c'est-à-dire la valeur passée à \`listen\`, plafonnée par \`somaxconn\` (\`man 2 listen\`, NOTES). Cette lecture des deux colonnes est **déduite**${N}: \`man 8 ss\` ne la décrit pas. Un client connecté n'est donc pas un client accepté. Que voit ton serveur d'un client resté dans la file${N}? Rien, tant qu'il ne l'a pas pris. Le \`[tcp/*]\` est le nom que \`nc\` trouve pour le port 6667 dans \`/etc/services\`${N}: le banc n'a pas ce fichier, ailleurs tu liras peut-être \`[tcp/ircd]\`.`,
      verif: { commande: LISTEN, attendu: '(?<![\\s\\S])Connection to 127\\.0\\.0\\.1 6667 port \\[tcp/[^\\]\\n]*\\] succeeded!\\nLISTEN 1 1 127\\.0\\.0\\.1:6667\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'accept', texte: `accept${N}: un fd par client` },
    {
      type: 'texte',
      texte: `\`accept\` prend la première connexion de la file${N}: il «${N}creates a new connected socket, and returns a new file descriptor referring to that socket. The newly created socket is not in the listening state. The original socket sockfd is unaffected by this call.${N}» Ici, on regarde les sockets de \`nc -l\` dans \`/proc\`, avant puis après l'arrivée d'un client, et les lignes de \`ss\` dont l'adresse locale est \`127.0.0.1:6667\`.`,
    },
    {
      type: 'prediction',
      id: 'nouveau-fd',
      terminal: 'bash',
      commande: ACCEPT,
      placeholder: `Combien de sockets a nc après le client, et le premier existe-t-il encore${N}?`,
      sortie: 'socket:[1093080]\n-- un client se connecte\nsocket:[1093080]\nsocket:[1093081]\nLISTEN 127.0.0.1:6667 0.0.0.0:*\nESTAB 127.0.0.1:6667 127.0.0.1:33948',
      surligner: ['socket:[1093081]', 'ESTAB 127.0.0.1:6667 127.0.0.1:33948'],
      explication: `Avant le client, \`nc\` a un socket. Après, il en a **deux**${N}: le premier, au même numéro, est toujours le socket d'écoute (\`LISTEN\`), et le second est celui qu'\`accept\` a créé pour le client (\`ESTAB\`). Les numéros entre crochets changent à chaque lancement${N}; leur égalité, non. Les deux sockets ont la même adresse locale, \`127.0.0.1:6667\`${N}: c'est l'adresse d'en face, \`127.0.0.1\` et un port choisi pour le client, qui les distingue (le port change à chaque lancement). Un serveur garde donc un fd d'écoute **plus** un fd par client connecté. Combien de fd ton serveur aura-t-il ouverts avec trois clients, sans compter 0, 1 et 2${N}?`,
      verif: { commande: ACCEPT, attendu: '(?<![\\s\\S])socket:\\[(\\d+)\\]\\n-- un client se connecte\\nsocket:\\[\\1\\]\\nsocket:\\[(?!\\1\\])\\d+\\]\\nLISTEN 127\\.0\\.0\\.1:6667 0\\.0\\.0\\.0:\\*\\nESTAB 127\\.0\\.0\\.1:6667 127\\.0\\.0\\.1:\\d+\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Sous Linux, le socket rendu par \`accept\` n'hérite pas du mode non bloquant du socket d'écoute, alors que sous macOS il en hérite. Ce détail a des conséquences pour ft_irc${N}: la page [Non bloquant et poll](/comprendre/ft_irc/non-bloquant-et-poll) le montre.`,
    },

    { type: 'titre', id: 'connect', texte: `connect${N}: le côté client` },
    {
      type: 'texte',
      texte: `Ton serveur n'appelle pas \`connect\`${N}: c'est le client qui le fait, \`nc\`, irssi ou un programme de test. Le comprendre aide pourtant à lire les erreurs que verront tes clients. Le jouet \`joindre\` ne fait qu'un \`connect\` vers \`127.0.0.1:6667\` (ou vers l'adresse donnée en argument), puis ferme. Quand personne n'écoute, \`connect\` échoue tout de suite avec \`ECONNREFUSED\`${N}: «${N}A connect() on a stream socket found no one listening on the remote address.${N}» C'est ce que verra ton client de référence si ton serveur n'écoute pas encore, ou s'il est mort. Le jouet n'appelle pas \`bind\`${N}: un client reçoit du noyau un port libre, celui que tu as vu dans la colonne de droite de \`ss\`. La section suivante le lance, d'abord quand personne n'écoute.`,
    },

    { type: 'titre', id: 'adresses', texte: '0.0.0.0 ou 127.0.0.1' },
    {
      type: 'texte',
      texte: `Le sujet dit seulement que le port est celui «${N}on which your IRC server will be listening for incoming IRC connections${N}». **Fiche seule**${N}: «${N}The server starts, and listens on all network interfaces on the port given from the command line.${N}» L'adresse passée à \`bind\` décide de qui peut se connecter. \`127.0.0.1\` est l'adresse de la machine pour elle-même${N}: un serveur lié à cette adresse ne répond qu'à elle. \`INADDR_ANY\`, c'est-à-dire \`0.0.0.0\`, veut dire «${N}toutes${N}» (\`man 7 ip\`${N}: «${N}When INADDR_ANY is specified in the bind call, the socket will be bound to all local interfaces.${N}»). Le banc n'a pas de réseau, seulement l'interface locale${N}; mais \`127.0.0.2\` est aussi une adresse de cette machine, et suffit à voir la différence. \`nc -l 127.0.0.1 6667\` écoute d'abord, puis \`nc -l 6667\`, sans adresse.`,
    },
    {
      type: 'prediction',
      id: 'joindre',
      terminal: 'bash',
      commande: ADRESSES,
      placeholder: `Personne, puis 127.0.0.1, puis toutes les adresses${N}: qui peut se connecter`,
      sortie: 'connect 127.0.0.1 -> -1 (Connection refused)\n127.0.0.1:6667\nconnect 127.0.0.2 -> -1 (Connection refused)\nconnect 127.0.0.1 -> 0\n0.0.0.0:6667\nconnect 127.0.0.2 -> 0',
      surligner: ['0.0.0.0:6667', 'connect 127.0.0.2 -> -1 (Connection refused)'],
      explication: `Personne n'écoute${N}: refus. Lié à \`127.0.0.1\`, le serveur refuse une autre adresse de la même machine${N}; depuis une autre machine, qui arrive par l'adresse réseau du poste, ce serait pareil. Sans adresse, \`nc\` se lie à \`0.0.0.0\` et accepte les deux. C'est ce que la feuille de correction vérifie, et \`ss -ltn\` le montre sur ton serveur en une ligne. Avec \`getaddrinfo\`, la même adresse s'obtient par \`AI_PASSIVE\` et un \`node\` à \`NULL\`${N}: «${N}The returned socket address will contain the "wildcard address" (INADDR_ANY for IPv4 addresses, IN6ADDR_ANY_INIT for IPv6 address).${N}»`,
      verif: { commande: ADRESSES, attendu: '(?<![\\s\\S])connect 127\\.0\\.0\\.1 -> -1 \\(Connection refused\\)\\n127\\.0\\.0\\.1:6667\\nconnect 127\\.0\\.0\\.2 -> -1 \\(Connection refused\\)\\nconnect 127\\.0\\.0\\.1 -> 0\\n0\\.0\\.0\\.0:6667\\nconnect 127\\.0\\.0\\.2 -> 0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'relancer', texte: `Relancer le serveur${N}: TIME_WAIT et SO_REUSEADDR` },
    {
      type: 'texte',
      texte: `Une connexion TCP fermée ne disparaît pas tout de suite. Le côté qui ferme **le premier** la garde un moment dans l'état \`TIME_WAIT\`, pour absorber les derniers paquets en route (\`man 7 ip\`${N}: «${N}A TCP local socket address that has been bound is unavailable for some time after closing, unless the SO_REUSEADDR flag has been set.${N}»). Quand ton serveur s'arrête, c'est souvent lui qui ferme le premier${N}: ses connexions restent en \`TIME_WAIT\` sur son port. Ici, \`nc -N -l\` sert un client puis ferme aussitôt (son entrée est vide)${N}; ensuite, \`lier\` essaie de prendre le port, sans puis avec \`SO_REUSEADDR\`.`,
    },
    {
      type: 'prediction',
      id: 'timewait',
      terminal: 'bash',
      commande: TIMEWAIT,
      placeholder: 'Ce qui reste sur le port, puis ce que rend chaque bind',
      sortie: '127.0.0.1:6667 timer:(timewait,59sec,0)\n-- sans SO_REUSEADDR\nbind -> -1 (Address already in use)\n-- avec SO_REUSEADDR\nbind -> 0',
      surligner: ['timewait', 'bind -> -1 (Address already in use)', 'bind -> 0'],
      explication: `Plus personne n'écoute, mais une connexion reste en \`TIME_WAIT\` sur \`127.0.0.1:6667\`, avec un minuteur d'une soixantaine de secondes sur ce noyau (un ordre de grandeur, il peut varier ailleurs). Sans \`SO_REUSEADDR\`, \`bind\` échoue${N}: c'est le «${N}Address already in use${N}» d'un serveur relancé juste après un arrêt, en soutenance par exemple. Avec l'option, il réussit. Mais pas toujours${N}: \`man 7 socket\` précise, dans NOTES, «${N}Linux will allow port reuse only with the SO_REUSEADDR option when this option was set both in the previous program that performed a bind(2) to the port and in the program that wants to reuse the port.${N}» Ici, la relance réussit parce que \`nc\` pose lui aussi l'option sur son socket d'écoute (déduit du résultat)${N}; au banc, après un ancien serveur qui ne l'avait pas posée, \`lier reuse\` échoue aussi. Le sujet n'en parle pas, mais le correcteur relance souvent le serveur. Si ton serveur ne la pose qu'une fois sur deux, que se passe-t-il à la relance suivante${N}?`,
      verif: { commande: TIMEWAIT, attendu: '(?<![\\s\\S])127\\.0\\.0\\.1:6667 timer:\\(timewait,[^)\\n]*\\)\\n-- sans SO_REUSEADDR\\nbind -> -1 \\(Address already in use\\)\\n-- avec SO_REUSEADDR\\nbind -> 0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'flux', texte: "Un flux d'octets, sans messages" },
    {
      type: 'texte',
      texte: `\`SOCK_STREAM\` veut dire **flux**${N}: TCP livre les octets dans l'ordre, sans perte, mais ne garde aucune frontière entre deux envois. Un \`send\` de 30 octets chez le client peut arriver en un \`recv\`, en trois, ou collé au \`send\` suivant. IRC le prévoit (RFC 2812, §2.3.1)${N}: «${N}The protocol messages must be extracted from the contiguous stream of octets.${N}» Où gardes-tu les octets d'un client tant que la fin de sa ligne n'est pas arrivée${N}? La page [Messages en morceaux et tampons](/comprendre/ft_irc/messages-partiels-et-tampons) le fait observer, et te laisse la réponse.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'vrai-serveur', texte: `Un vrai serveur${N}: trois clients, un arrêt, une relance` },
    {
      type: 'texte',
      texte: `ngircd 26.1, un vrai serveur IRC, écoute sur \`127.0.0.1:6667\` (sa configuration du banc le lie à cette seule adresse). Trois \`nc\` s'y connectent sans rien envoyer. La commande compte les sockets TCP dont l'adresse locale est \`:6667\`, arrête ngircd pendant que les trois clients sont là, compte ce qui reste, puis le relance aussitôt.`,
    },
    {
      type: 'prediction',
      id: 'ngircd-relance',
      terminal: 'bash',
      commande: VRAI_SERVEUR,
      placeholder: `Combien de sockets avec trois clients, combien en TIME_WAIT, et la relance passe-t-elle${N}?`,
      sortie: 'LISTEN = 1, ESTAB = 3\n-- ngircd arrete, TIME-WAIT = 3\n-- ngircd relance\nLISTEN 10 127.0.0.1:6667',
      surligner: ['LISTEN = 1, ESTAB = 3', 'TIME-WAIT = 3'],
      explication: `Avec trois clients, ngircd a **quatre** sockets sur son port${N}: un d'écoute et un par client, comme \`nc\` plus haut. Arrêté, il ferme le premier les trois connexions${N}: elles restent en \`TIME_WAIT\`. Et pourtant il écoute de nouveau tout de suite${N}; le 10 de la dernière ligne est sa colonne Send-Q, la taille de file en vigueur sur son socket d'écoute. 10 est sous le plafond de \`somaxconn\`${N}: ngircd passe donc 10 à \`listen\` (déduit, comme la lecture des colonnes). D'après la règle de \`man 7 socket\`, ngircd pose donc \`SO_REUSEADDR\` à chaque lancement (déduit, sans lire son code). Fais la même chose avec ton serveur et un client de référence connecté${N}: la relance passe-t-elle${N}?`,
      verif: { commande: VRAI_SERVEUR, attendu: '(?<![\\s\\S])LISTEN = 1, ESTAB = 3\\n-- ngircd arrete, TIME-WAIT = 3\\n-- ngircd relance\\nLISTEN 10 127\\.0\\.0\\.1:6667\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ton-serveur', texte: 'Sur ton serveur' },
    {
      type: 'texte',
      texte: `Quand ton serveur écoute, les mêmes outils le regardent de l'extérieur, sans toucher à ton code. Pour chaque point, prédis d'abord, puis vérifie${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Toutes les interfaces', texte: `\`ss -ltn\` pendant que ton serveur tourne${N}: quelle adresse locale vois-tu devant ton port, \`0.0.0.0\` ou \`127.0.0.1\`${N}? Et que donne \`nc -C 127.0.0.2 <port>\` sous Linux${N}?` },
        { titre: 'Un fd par client', texte: `Connecte trois \`nc\`, puis \`ls -l /proc/<pid>/fd\` (le pid se lit avec \`pgrep ircserv\`). Combien de \`socket:\` vois-tu${N}? Déconnecte un \`nc\`${N}: le compte baisse-t-il${N}?` },
        { titre: 'La relance', texte: `Arrête ton serveur pendant qu'un client est connecté, puis relance-le dans la seconde. Puis recommence en arrêtant d'abord le client. Les deux relances passent-elles${N}?` },
        { titre: 'Les ports bizarres', texte: `\`./ircserv 70000 secret\`, \`./ircserv 0 secret\`, \`./ircserv abc secret\`, \`./ircserv 80 secret\`${N}: que fait ton serveur, et sur quel port écoute-t-il vraiment${N}?` },
      ],
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Les ports sous 1024 sont réservés${N}: «${N}Only a privileged process (on Linux: a process that has the CAP_NET_BIND_SERVICE capability in the user namespace governing its network namespace) may bind(2) to these sockets.${N}» (\`man 7 ip\`). Sur un poste du cluster, \`bind\` sur le port 80 devrait donc échouer, avec \`EACCES\` d'après \`man 2 bind\`${N}; ce n'est pas vérifié ici. Le banc ne peut pas le montrer${N}: Docker y abaisse cette limite à 0.`,
    },
  ],
  verifie: [
    {
      question: `\`nc -l\` écoute déjà sur le port 6667. Ton serveur pose \`SO_REUSEADDR\` puis appelle \`bind\` sur ce port. Que rend \`bind\`${N}?`,
      options: [`0${N}: c'est le rôle de \`SO_REUSEADDR\``, `0, et les deux programmes se partagent les clients`, `-1, \`EADDRINUSE\``],
      bonne: 2,
      explication: `\`SO_REUSEADDR\` ne permet pas d'écouter à deux${N}: «${N}a socket may bind, except when there is an active listening socket bound to the address.${N}» Il sert à reprendre un port dont les connexions sont en \`TIME_WAIT\`.`,
      revoir: 'bind',
    },
    {
      question: `Ton serveur a trois clients connectés. Combien de sockets a-t-il ouverts${N}?`,
      options: [`Quatre${N}: le socket d'écoute et un par client`, `Trois, un par client`, `Un seul, le socket d'écoute, qui sert tous les clients`],
      bonne: 0,
      explication: `\`accept\` crée un nouveau socket par client, et «${N}The original socket sockfd is unaffected by this call.${N}» ngircd avec trois clients${N}: un \`LISTEN\` et trois \`ESTAB\`.`,
      revoir: 'accept',
    },
    {
      question: `\`./ircserv 70000 secret\`. Le serveur lit le port avec \`atoi\` et le passe à \`htons\`, sans vérification. Sur quel port écoute-t-il${N}?`,
      options: [`Aucun${N}: \`htons\` renvoie une erreur`, `4464`, `65535, la valeur maximale`],
      bonne: 1,
      explication: `Un port tient sur 16 bits${N}: 70000 est tronqué en 70000 − 65536 = 4464, sans erreur. Valider le port est à ta charge, avant \`htons\`.`,
      revoir: 'octets',
    },
    {
      question: `Le \`connect\` d'un client vient de rendre 0. Ton serveur a-t-il forcément appelé \`accept\` pour lui${N}?`,
      options: [`Oui${N}: sans \`accept\`, \`connect\` attend`, `Oui${N}: sinon \`connect\` rend \`ECONNREFUSED\``, `Non${N}: le noyau a établi la connexion et l'a rangée dans la file de \`listen\``],
      bonne: 2,
      explication: `Le second client de \`nc -l\` était connecté sans jamais être accepté${N}: \`ss\` le comptait dans la colonne Recv-Q du socket d'écoute. \`ECONNREFUSED\` veut dire que personne n'écoute.`,
      revoir: 'listen',
    },
    {
      question: `Ton serveur est lié à \`127.0.0.1\`. Passe-t-il le point «${N}listens on all network interfaces${N}» de la feuille de correction${N}?`,
      options: [`Non${N}: il faut \`INADDR_ANY\`, soit \`0.0.0.0\``, `Oui${N}: \`127.0.0.1\` est l'adresse de la machine`, `Oui, si le port est le bon`],
      bonne: 0,
      explication: `Lié à \`127.0.0.1\`, il refuse même \`127.0.0.2\`, et toute autre machine. \`ss -ltn\` doit montrer \`0.0.0.0:<port>\`.`,
      revoir: 'adresses',
    },
  ],
  defi: `Ton correcteur te demande de faire refuser au démarrage tout port hors de 1 à 65535, ou qui n'est pas un nombre, avec un message clair${N}; ou de faire écouter ton serveur seulement sur \`127.0.0.1\`, de le montrer avec \`ss -ltn\`, puis de revenir en arrière. Fais l'un des deux dans ton ircserv, sans IA, et chronomètre-toi${N}: as-tu trouvé tout de suite la ligne à changer${N}?`,
  precedent: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  suivant: { slug: 'non-bloquant-et-poll', titre: 'Non bloquant et poll' },
}
