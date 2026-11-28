// Page « Messages en morceaux et tampons » : carte ft_irc, concept 6, §2.1 (Networking specials), §2.3, §5.B.5, annexe A (morceaux.py, plein, ref-ctrld,
// ref-inonde). Sorties de l'image amd64 du banc (noyau 6.12 de Docker Desktop, ngircd 26.1, netcat-openbsd 1.218, --network none). morceaux.py est attendu sur
// son mot « ecoute » ; ngircd tourne sous nobody (ss -p ne le voit pas) : attendu sur la ligne « ready » de son journal, kill -0 a chaque tour, arrete puis
// attendu (wait) en fin de commande ; ce que ngircd a lu se voit au compteur bytes_received de son socket (ss -i) avec Recv-Q a 0. Les fins variables
// (d et \r\n en un ou deux recv, octets pris par send) sont des alternatives ou des \d dans les regex ; l'inondation n'affiche que ce qui ne varie pas. partiel.cpp est une variante de plein.cpp (annexe A) :
// un poll, un seul send, un poll. Anti-corrige (§5.C.4) : aucun decoupage ni file d'envoi ecrits, ni en code ni en prose ; la RFC 1459 n'est citee
// qu'au §8.2 (le tampon prive, le client « removed »), jamais pour la file d'envoi.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const DEBUT = '(?<![\\s\\S])'
const FIN = '\\s*(?![\\s\\S])'
const exacte = (s: string) => DEBUT + esc(s) + FIN // sortie exacte, ancree aux deux bouts
const ou = (a: string, b: string) => '(?:' + esc(a) + '|' + esc(b) + ')'

// Tue (-9 : un nc stoppe ignore TERM) et attend les process de fond.
const NETTOIE = `trap 'kill -9 $(jobs -p) 2>/dev/null; wait' EXIT`

// Faux serveur de la carte (annexe A, morceaux.py) : une connexion, aucune interpretation, aucune reponse.
const MORCEAUX = `${NETTOIE}
cd "$(mktemp -d)" && cat > morceaux.py <<'EOF'
# Faux serveur : accepte UNE connexion sur 127.0.0.1:6667, affiche chaque recv() a part
# (taille et octets) jusqu'a un bloc qui finit par \\n, ou la fermeture. Ne repond rien.
import socket, sys
s = socket.socket()
s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
s.bind(("127.0.0.1", 6667))
s.listen(1)
print("ecoute", flush=True)
c, _ = s.accept()
while True:
    d = c.recv(int(sys.argv[1]) if len(sys.argv) > 1 else 512)
    print("recv -> %d %r" % (len(d), d), flush=True)
    if not d or d.endswith(b"\\n"):
        break
EOF
ecoute() { : > recu; python3 morceaux.py $1 > recu & P=$!; until grep -q ecoute recu 2>/dev/null; do kill -0 $P || exit 1; sleep 0.05; done; }`

const CLAVIER = `${MORCEAUX}
recus() { until [ "$(grep -c recv recu)" -ge $1 ]; do kill -0 $P || exit 1; sleep 0.05; done; }
echo "-- au clavier : com, Ctrl-D, man, Ctrl-D, d, Entree"
ecoute; mkfifo clavier
script -qc 'nc -C 127.0.0.1 6667' /dev/null < clavier > /dev/null 2>&1 & exec 3> clavier
printf 'com\\004' >&3; recus 1
printf 'man\\004' >&3; recus 2
printf 'd\\n' >&3; wait $P; exec 3>&-; grep recv recu
echo "-- sans terminal, les memes octets d'un coup"
ecoute; printf 'com\\004man\\004d\\r\\n' | nc -N 127.0.0.1 6667; wait $P; grep recv recu`

const UN_RECV = `${MORCEAUX}
echo "-- deux commandes, un seul printf"
ecoute; printf 'NICK alice\\r\\nUSER alice 0 * :Alice\\r\\n' | nc -N 127.0.0.1 6667; wait $P; grep recv recu
echo "-- le meme faux serveur, avec recv(8)"
ecoute 8; printf 'PRIVMSG #banc :bonjour\\r\\n' | nc -N 127.0.0.1 6667; wait $P; grep recv recu`

// ngircd sur 127.0.0.1:6667, mot de passe secret ; MaxPenaltyTime = 0 coupe son anti-flood (le rythme, pas les reponses), comme ngircd.sh de la carte.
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
until grep -q ' ready' journal 2>/dev/null; do kill -0 $G || exit 1; [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done`
const ARRETE = 'kill $G; wait $G'

const NG_MORCEAUX = `${NGIRCD}
lu() {
	until ss -Htni state established '( sport = :6667 )' | tr '\\n' ' ' | grep -q "^0 .* bytes_received:$1 "; do kill -0 $G || exit 1; sleep 0.05; done
	echo "ngircd a lu $1 octets d'alice"
}
mkfifo clavier
script -qc 'nc -C 127.0.0.1 6667' /dev/null < clavier > alice 2>&1 & exec 3> clavier
printf 'PASS secret\\nNICK alice\\nUSER alice 0 * :Alice\\n' >&3; lu 48
printf 'com\\004' >&3; lu 51
printf 'PASS secret\\r\\nNICK bob\\r\\nUSER bob 0 * :Bob\\r\\nPING :toujours la\\r\\nQUIT\\r\\n' | timeout 5 nc 127.0.0.1 6667 > bob
echo "nc de bob -> $?"; grep -a PONG bob | tr -d '\\r'
printf 'man\\004' >&3; lu 54
printf 'd\\n' >&3; lu 57
until grep -q ' 421 ' alice; do kill -0 $G || exit 1; sleep 0.05; done
sed -n '/ 376 /,$p' alice | grep -a '^:' | tail -n +2 | tr -d '\\r'
${ARRETE}`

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

// Variante de plein.cpp (annexe A, partiel.cpp) : un poll, UN send, un poll ; aucun errno lu. Le pair est un nc -l stoppe (kill -STOP), attendu sur son pid.
const PARTIEL = `${NETTOIE}
${CONNECTE}
cat > partiel.cpp <<'EOF'
// Un poll() qui demande POLLOUT, puis UN send() de 4 Mo, puis un poll() qui n'attend pas.
#include "connecte.hpp"
#include <fcntl.h>
#include <iostream>
#include <poll.h>
#include <vector>

int	main()
{
	pollfd				p;
	std::vector<char>	gros(4000000, 'x');

	p.fd = connecte();
	if (p.fd < 0)
		return (1);
	fcntl(p.fd, F_SETFL, O_NONBLOCK);
	p.events = POLLOUT;
	std::cout << "poll -> " << poll(&p, 1, 10000) << (p.revents & POLLOUT ? ", POLLOUT" : "") << std::endl;
	std::cout << "send de " << gros.size() << " octets -> " << send(p.fd, &gros[0], gros.size(), 0) << std::endl;
	p.revents = 0;
	std::cout << "poll -> " << poll(&p, 1, 0) << (p.revents & POLLOUT ? ", POLLOUT" : "") << std::endl;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 partiel.cpp -o partiel
nc -l 127.0.0.1 6667 > /dev/null & P=$!
until ss -ltnp | grep -q "pid=$P,"; do sleep 0.05; done
kill -STOP $P
./partiel`

// alice (nc, entree sur une fifo gardee ouverte) entre dans #banc puis est stoppee ; bob envoie 10 000 messages au canal, puis PING et QUIT.
const INONDE = `${NGIRCD}
mkfifo entree; exec 3<> entree
nc -C 127.0.0.1 6667 < entree > alice & A=$!
printf 'PASS secret\\nNICK alice\\nUSER alice 0 * :Alice\\nJOIN #banc\\n' >&3
until grep -q ' 366 ' alice; do kill -0 $G || exit 1; sleep 0.05; done
kill -STOP $A
{ printf 'PASS secret\\r\\nNICK bob\\r\\nUSER bob 0 * :Bob\\r\\nJOIN #banc\\r\\n'
  yes "PRIVMSG #banc :$(head -c 385 /dev/zero | tr '\\0' x)" | head -n 10000 | sed 's/$/\\r/'
  printf 'PING :toujours la\\r\\nQUIT\\r\\n'; } > flot
timeout 10 nc 127.0.0.1 6667 < flot > bob; echo "nc de bob -> $?"
grep -a -E ' (QUIT|PONG) ' bob | sed 's/ QUIT .*/ QUIT/' | tr -d '\\r'
grep -a -o 'Write buffer space exhausted (connection [0-9]*, limit is [0-9]* bytes' journal | sed 's/(connection [0-9]*, /(/; s/$/, ...)/'
grep -q 'Write buffer space exhausted' journal || exit 1
kill -CONT $A; t=0
until ss -Htnp state close-wait | grep "pid=$A," | grep -q '^0 '; do t=$((t + 1)); [ $t -lt 100 ] || exit 1; sleep 0.05; done
n=$(grep -a -c PRIVMSG alice); [ $n -lt 10000 ] && echo "alice reprend : moins de 10000 PRIVMSG, puis la fin de la connexion"
${ARRETE}`

const SORTIE_CLAVIER = `-- au clavier : com, Ctrl-D, man, Ctrl-D, d, Entree
recv -> 3 b'com'
recv -> 3 b'man'
recv -> 1 b'd'
recv -> 2 b'\\r\\n'
-- sans terminal, les memes octets d'un coup
recv -> 11 b'com\\x04man\\x04d\\r\\n'`
const ATTENDU_CLAVIER = DEBUT + esc(`-- au clavier : com, Ctrl-D, man, Ctrl-D, d, Entree\nrecv -> 3 b'com'\nrecv -> 3 b'man'\n`)
  + ou(`recv -> 1 b'd'\nrecv -> 2 b'\\r\\n'`, `recv -> 3 b'd\\r\\n'`) + '\\n' + esc(`-- sans terminal, les memes octets d'un coup\n`)
  + esc(`recv -> 11 b'com\\x04man\\x04d\\r\\n'`) + FIN
const SORTIE_UN_RECV = `-- deux commandes, un seul printf
recv -> 35 b'NICK alice\\r\\nUSER alice 0 * :Alice\\r\\n'
-- le meme faux serveur, avec recv(8)
recv -> 8 b'PRIVMSG '
recv -> 8 b'#banc :b'
recv -> 8 b'onjour\\r\\n'`
const SORTIE_NG = `ngircd a lu 48 octets d'alice
ngircd a lu 51 octets d'alice
nc de bob -> 0
:irc.banc.test PONG irc.banc.test :toujours la
ngircd a lu 54 octets d'alice
ngircd a lu 57 octets d'alice
:irc.banc.test 421 alice command :Unknown command`
const SORTIE_PARTIEL = 'poll -> 1, POLLOUT\nsend de 4000000 octets -> 2625195\npoll -> 0'
const ATTENDU_PARTIEL = DEBUT + esc('poll -> 1, POLLOUT\nsend de 4000000 octets -> ') + '\\d{7}\\n' + esc('poll -> 0') + FIN
const SORTIE_INONDE = `nc de bob -> 0
:alice!~alice@127.0.0.1 QUIT
:irc.banc.test PONG irc.banc.test :toujours la
Write buffer space exhausted (limit is 32768 bytes, ...)
alice reprend : moins de 10000 PRIVMSG, puis la fin de la connexion`
const ATTENDU_INONDE = exacte(SORTIE_INONDE)

export const messagesPartielsEtTampons: DocsPage = {
  projet: 'ft_irc',
  slug: 'messages-partiels-et-tampons',
  titre: 'Messages en morceaux et tampons',
  intro: `Après cette page, tu sauras ce que reçoit un serveur quand le correcteur tape \`com\`, Ctrl-D, \`man\`, Ctrl-D, \`d\`, pourquoi un \`recv\` peut rendre deux commandes ou le tiers d'une, ce que fait ngircd 26.1, un vrai serveur, d'une commande en morceaux, pourquoi \`send\` peut écrire moins que demandé, et ce que devient un client qui ne lit plus. Comment ton serveur range ces octets, la page le laisse en questions.`,
  duree: '25 min avec les tests',
  prerequis: { slug: 'protocole-irc', titre: 'Le protocole IRC' },
  mans: ['man 2 recv', 'man 2 send', 'man 2 poll', 'man 3 termios', 'man 8 ss'],
  comprendre: [
    { type: 'titre', id: 'flux', texte: 'Un flux, pas des messages' },
    {
      type: 'texte',
      texte: `Le sujet (chapitre IV.3)${N}: «${N}Verify every possible error and issue, such as receiving partial data, low bandwidth, etc.${N}» Puis son test${N}: \`nc -C 127.0.0.1 6667\`, taper \`com^Dman^Dd\`, et «${N}Use ctrl+D to send the command in several parts: 'com', then 'man', then 'd\\n'. In order to process a command, you have to first aggregate the received packets in order to rebuild it.${N}» La fiche le reprend dans ses Networking specials${N}: «${N}Just like in the subject, using nc, try to send partial commands. Check that the server answers correctly. With a partial command sent, ensure that other connections still run fine.${N}» La raison tient en une ligne de \`man 2 recv\`${N}: «${N}The receive calls normally return any data available, up to the requested amount, rather than waiting for receipt of the full amount requested.${N}» TCP livre un flux d'octets, sans frontières, et la RFC 2812 (§2.3.1) en tire la conséquence${N}: «${N}The protocol messages must be extracted from the contiguous stream of octets.${N}»`,
    },
    {
      type: 'texte',
      texte: `Pour voir ce qui arrive, un faux serveur de quinze lignes, en Python, \`morceaux.py\`${N}: il accepte **une** connexion sur \`127.0.0.1:6667\`, affiche chaque \`recv\` à part (sa taille, puis ses octets à la manière de Python, \`\\r\` et \`\\n\` compris), et s'arrête au premier bloc qui finit par \`\\n\`. Il n'interprète rien et ne répond rien. Il appelle \`recv\` sans \`poll\`, sur un socket bloquant${N}: dans ircserv, c'est 0. Ici, il n'a qu'un client et ne sert qu'à voir les morceaux. Un vrai \`nc -C\` tourne dans un pseudo-terminal (\`script\`), et la commande y tape \`com\`, Ctrl-D (l'octet \`\\004\`), \`man\`, Ctrl-D, \`d\`, Entrée, chaque morceau après que le précédent est arrivé. Ensuite, les mêmes octets partent d'un coup, \`\\r\\n\` compris, par \`printf\` et \`nc\` sans \`-C\`, sans terminal.`,
    },
    {
      type: 'prediction',
      id: 'com-man-d',
      terminal: 'bash',
      commande: CLAVIER,
      placeholder: `Combien de recv au clavier${N}? Et sans terminal${N}?`,
      sortie: SORTIE_CLAVIER,
      surligner: ["recv -> 3 b'com'", "recv -> 3 b'man'", "recv -> 11 b'com\\x04man\\x04d\\r\\n'"],
      explication: `Au clavier, \`com\` et \`man\` arrivent chacun dans leur \`recv\`, sans \`\\r\\n\`. Ctrl-D n'est pas envoyé${N}: c'est le terminal qui le traite. \`man 3 termios\`, à \`VEOF\`${N}: «${N}this character causes the pending tty buffer to be sent to the waiting user program without waiting for end-of-line. If it is the first character of the line, the read(2) in the user program returns 0, which signifies end-of-file. Recognized when ICANON is set, and then not passed as input.${N}» \`nc\` reçoit donc \`com\` et l'envoie aussitôt. La fin varie selon les passages${N}: \`d\` puis \`\\r\\n\` en deux \`recv\`, comme ici, ou \`d\\r\\n\` en un seul. Le \`\\r\` est ajouté par \`-C\`, et le sujet écrit \`'d\\n'\` parce qu'il pense à ce qui est tapé. Sans terminal, personne ne traite \`\\004\`${N}: c'est un octet comme un autre, qui voyage dans la commande, et tout arrive en un \`recv\` de 11 octets. Le test du sujet n'a de sens qu'**au clavier**. Quand \`com\` est arrivé seul, qu'est-ce que ton serveur en a fait, et où est-il pendant que le correcteur tape \`man\`${N}?`,
      verif: { commande: CLAVIER, attendu: ATTENDU_CLAVIER },
    },
    { type: 'titre', id: 'plusieurs', texte: 'Plusieurs commandes dans un recv' },
    {
      type: 'texte',
      texte: `L'inverse arrive aussi. Un client envoie \`NICK\` et \`USER\` d'un seul \`printf\`, comme le font les vrais clients à la connexion. Puis le même faux serveur, lancé avec \`recv(8)\` au lieu de 512, reçoit une ligne de 24 octets.`,
    },
    {
      type: 'prediction',
      id: 'deux-et-huit',
      terminal: 'bash',
      commande: UN_RECV,
      placeholder: `Où passent les frontières des recv${N}?`,
      sortie: SORTIE_UN_RECV,
      surligner: ["recv -> 35 b'NICK alice\\r\\nUSER alice 0 * :Alice\\r\\n'", "recv -> 8 b'#banc :b'"],
      explication: `Un seul \`recv\` de 35 octets contient **deux** commandes entières. Avec \`recv(8)\`, une seule commande arrive en trois morceaux, coupés au milieu d'un mot. Ni la taille de ton tampon ni le nombre de \`send\` du client ne fixent la frontière d'un message${N}: seule la fin de ligne la fixe. Les deux cas peuvent se mêler${N}: un \`recv\` qui rend la fin d'une commande, une commande entière et le début d'une troisième. Tes tests doivent le provoquer${N}: avec un seul \`printf\` de plusieurs lignes, ou avec un vrai client.`,
      verif: { commande: UN_RECV, attendu: exacte(SORTIE_UN_RECV) },
    },
    { type: 'titre', id: 'ngircd', texte: `Un vrai serveur${N}: ngircd reconstitue la commande` },
    {
      type: 'texte',
      texte: `Même test sur ngircd 26.1, un vrai serveur IRC. alice s'enregistre avec \`nc -C\` dans un pseudo-terminal, puis tape \`com\`, Ctrl-D. Pendant que sa commande est en morceaux, bob se connecte, s'enregistre et envoie \`PING\`. Puis alice finit${N}: \`man\`, Ctrl-D, \`d\`, Entrée. Pour savoir que ngircd a bien lu chaque morceau avant le suivant, la commande regarde son socket avec \`ss -i\`${N}: le compteur \`bytes_received\` dit combien d'octets le noyau a reçus d'alice, et \`Recv-Q\` à 0 que ngircd les a tous lus. 48 octets pour l'enregistrement (\`PASS\`, \`NICK\`, \`USER\`, avec les \`\\r\\n\` ajoutés par \`-C\`), puis 3 de plus par morceau. La dernière ligne est tout ce qu'alice a reçu après la fin de son accueil.`,
    },
    {
      type: 'prediction',
      id: 'ngircd-morceaux',
      terminal: 'bash',
      commande: NG_MORCEAUX,
      placeholder: `bob est-il servi${N}? Que reçoit alice, et quand${N}?`,
      sortie: SORTIE_NG,
      surligner: ['ngircd a lu 51', 'PONG irc.banc.test :toujours la', '421 alice command :Unknown command'],
      explication: `ngircd a lu \`com\` seul (51 octets), puis a servi bob comme si de rien n'était${N}: c'est la deuxième moitié du test de la fiche. Il ne répond rien à \`com\`, ni à \`man\`${N}; il ne répond qu'une fois la ligne finie, et à la commande entière${N}: \`command\`. Ce n'est pas une commande IRC, d'où \`421\`, \`ERR_UNKNOWNCOMMAND\`, au format de la RFC 2812 (\`"<command> :Unknown command"\`). C'est la réponse de ngircd 26.1 à un client enregistré${N}; avant l'enregistrement, il répond \`451\`. Le sujet demande de reconstituer la commande avant de la traiter («${N}rebuild it${N}»), et la fiche que le serveur «${N}answers correctly${N}»${N}: ton serveur doit donc voir \`command\`, une fois, quel que soit le découpage de la ligne.`,
      verif: { commande: NG_MORCEAUX, attendu: exacte(SORTIE_NG) },
    },
    { type: 'titre', id: 'tampon', texte: `Où attend com${N}?` },
    {
      type: 'texte',
      texte: `Entre le premier \`recv\` et le dernier, \`com\` et \`man\` ont quitté le noyau${N}: \`Recv-Q\` est à 0, ngircd les a lus. Ils sont donc quelque part dans sa mémoire, à lui, et rattachés à alice${N}: ils ne doivent ni se mêler aux octets de bob, ni l'empêcher d'être servi. La RFC 1459 (§8.2) le dit d'une phrase${N}: «${N}each connection is given its own private 'input buffer'${N}». Le sujet ne nomme rien de tel et la RFC 2812 ne le décrit pas.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Le reste est ton travail, et cette page ne le fait pas. À trancher sur papier, avant d'écrire. Où vivent les octets reçus d'un client tant qu'ils ne forment pas une ligne complète, et qu'en reste-t-il quand ce client part${N}? Que fait ton serveur d'un client qui envoie 1 Mo sans \`\\r\\n\`${N}? Accepte-t-il \`\\n\` seul (voir [Le protocole IRC](/comprendre/ft_irc/protocole-irc))${N}? Un \`recv\` contient trois commandes, et la deuxième déconnecte le client${N}: que devient la troisième${N}? La RFC 1459 (§8.2) le signale${N}: «${N}care should be taken in case one happens to cause the client to be 'removed'${N}». Et si un client tué par \`kill -9\` laisse une moitié de commande, que reste-t-il chez toi${N}?`,
    },
    { type: 'titre', id: 'send-partiel', texte: `Dans l'autre sens${N}: un send partiel` },
    {
      type: 'texte',
      texte: `Ce que ton serveur envoie n'arrive pas non plus d'un bloc. Le jouet \`partiel\`, variante du jouet \`plein\` de la page [Non bloquant et poll](/comprendre/ft_irc/non-bloquant-et-poll), se connecte à un \`nc -l\` stoppé par \`kill -STOP\` (l'effet d'un Ctrl-Z), rend son socket non bloquant, puis fait trois appels${N}: un \`poll\` qui demande \`POLLOUT\`, **un seul** \`send\` de 4 Mo, et un second \`poll\` qui n'attend pas (délai 0). Il respecte la règle du sujet${N}: \`send\` vient après un \`poll\` qui l'autorise, et \`errno\` n'est jamais lu.`,
    },
    {
      type: 'prediction',
      id: 'partiel',
      terminal: 'bash',
      commande: PARTIEL,
      placeholder: `send prend-il les 4 Mo${N}? Que dit le second poll${N}?`,
      sortie: SORTIE_PARTIEL,
      surligner: ['poll -> 1, POLLOUT', '-> 2625195', 'poll -> 0'],
      explication: `\`POLLOUT\` disait vrai${N}: il y avait de la place. Mais pas pour 4 Mo. \`man 2 poll\`${N}: «${N}Writing is now possible, though a write larger than the available space in a socket or pipe will still block (unless O_NONBLOCK is set).${N}» Le socket étant non bloquant, \`send\` ne bloque pas${N}: il prend ce qui tient, environ 2,6 Mo au banc (le nombre change d'une machine à l'autre), et rend ce nombre. Ce n'est pas une erreur. Le second \`poll\` rend 0${N}: plus de place, et rien ne dit quand il y en aura, puisque le client ne lit plus. Il reste environ 1,4 Mo que le noyau n'a pas pris. Sur le loopback, ton serveur ne verra ce cas qu'après plusieurs mégaoctets${N}; sur un vrai réseau ou avec un client lent, bien avant.`,
      verif: { commande: PARTIEL, attendu: ATTENDU_PARTIEL },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Questions pour ton serveur, sans réponse ici. Les octets qu'un \`send\` n'a pas pris, où les gardes-tu, et pour quel client${N}? Quand demandes-tu \`POLLOUT\` pour ce client, et quand arrêtes-tu de le demander${N}? Si d'autres messages arrivent pour lui entre-temps, dans quel ordre partent-ils${N}?`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'client-stoppe', texte: 'Un client qui ne lit plus' },
    {
      type: 'texte',
      texte: `**Fiche seule**${N}: «${N}Stop a client (^-Z) connected on a channel. Then flood the channel using another client. The server should not hang. When the client is live again, all stored commands should be processed normally. Also, check for memory leaks during this operation.${N}» Sur ngircd 26.1, alice entre dans \`#banc\` avec \`nc\`, puis son \`nc\` est stoppé par \`kill -STOP\`. bob entre dans le canal et y envoie 10${N}000 messages de 400 octets, soit 4 Mo, puis \`PING\` et \`QUIT\`. La commande montre ce que bob reçoit d'utile, la ligne du journal de ngircd sur alice, puis relance alice (\`kill -CONT\`) et compte les messages qu'elle lit avant la fin de sa connexion.`,
    },
    {
      type: 'prediction',
      id: 'ngircd-inonde',
      terminal: 'bash',
      commande: INONDE,
      placeholder: `bob est-il bloqué${N}? alice reçoit-elle les 10${N}000 messages${N}?`,
      sortie: SORTIE_INONDE,
      surligner: ['PONG irc.banc.test :toujours la', 'limit is 32768 bytes', 'moins de 10000 PRIVMSG'],
      explication: `ngircd 26.1 n'est pas bloqué${N}: bob reçoit son \`PONG\`. Pour alice, le noyau a d'abord absorbé environ 2,7 Mo, puis ngircd a gardé de son côté ce qui ne partait plus, jusqu'à 32${N}768 octets${N}; au message suivant (422 octets avec le préfixe), il a coupé alice, et bob a vu son \`QUIT\`. La ligne complète du journal donne aussi le numéro de la connexion et les octets en attente, qui changent d'un passage à l'autre${N}: la commande les retire. À la reprise, alice lit ce que les tampons du noyau contenaient, un peu plus de 6${N}000 messages au banc, puis la fin de la connexion${N}: le reste est perdu. C'est **un** choix, celui de ngircd. La fiche semble en attendre un autre (\`all stored commands should be processed normally\`), et sa phrase se lit de deux façons${N}: les commandes tapées par le client stoppé, qui partent à sa reprise, ou les messages reçus pendant l'arrêt. Le sujet, lui, rappelle que le serveur ne doit pas planter, «${N}even when it runs out of memory${N}». Tout garder, ou garder jusqu'à une limite puis couper${N}: les deux se défendent devant la fiche${N}; ne pas savoir ce que fait ton serveur ne se défend pas.`,
      verif: { commande: INONDE, attendu: ATTENDU_INONDE },
    },
    { type: 'titre', id: 'ton-serveur', texte: 'Sur ton serveur' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Le test du sujet, à deux', texte: `Ouvre deux \`nc -C 127.0.0.1 <port>\` enregistrés. Dans le premier, tape \`PRIV\`, Ctrl-D. Dans le second, envoie un \`PRIVMSG\` au premier${N}: arrive-t-il${N}? Finis la commande du premier (\`MSG <pseudo> :salut\`, Entrée)${N}: part-elle entière${N}?` },
        { titre: 'Ctrl-D au début de la ligne', texte: `Dans \`nc -C\`, appuie sur Ctrl-D sans rien taper. \`man 3 termios\` dit que \`read\` rend alors 0 à \`nc\`. Que fait \`nc\`, et que voit ton serveur${N}?` },
        { titre: 'Un nc tué au milieu', texte: `**Fiche seule**${N}: «${N}Unexpectedly kill a nc with just half of a command sent.${N}» Tape \`JOIN #a\`, Ctrl-D, puis \`kill -9\` sur ce \`nc\`. Un nouveau client peut-il s'enregistrer et entrer dans \`#a\`${N}? Les fuites de ton serveur sont-elles toujours à zéro${N}?` },
        { titre: 'Sans fin de ligne', texte: `\`head -c 1000000 /dev/zero | tr '\\0' x | nc 127.0.0.1 <port>\`${N}: que devient la mémoire de ton serveur (\`top\`, ou \`ps -o rss\`)${N}? Et la connexion${N}?` },
        { titre: 'Le Ctrl-Z de la fiche', texte: `Stoppe ton client de référence dans un canal, puis inonde le canal de plus de 3 Mo depuis un autre client. Pendant ce temps, \`ss -tn\` montre la colonne \`Send-Q\` des sockets de ton serveur${N}: que vaut-elle pour le client stoppé${N}? Reprends le client (\`fg\`)${N}: que reçoit-il, et la réponse correspond-elle au choix que tu sais défendre${N}?` },
      ],
    },
  ],
  verifie: [
    {
      question: `Un \`recv\` peut-il rendre deux commandes IRC entières${N}?`,
      options: ['Non, une par appel', 'Oui', 'Seulement si le tampon fait plus de 512 octets'],
      bonne: 1,
      explication: `\`printf 'NICK alice\\r\\nUSER alice 0 * :Alice\\r\\n' | nc\` arrive en un seul \`recv\` de 35 octets. TCP ne garde pas les frontières des envois.`,
      revoir: 'plusieurs',
    },
    {
      question: `Le correcteur tape \`com\` puis Ctrl-D dans \`nc -C\`. Que reçoit le serveur à ce moment${N}?`,
      options: [`\`com\`, sans fin de ligne`, `\`com\\x04\``, 'Rien, tant que la ligne n\'est pas finie'],
      bonne: 0,
      explication: `Ctrl-D fait rendre au terminal ce qui est tapé, «${N}without waiting for end-of-line${N}», et n'est pas transmis${N}: \`recv -> 3 b'com'\`.`,
      revoir: 'flux',
    },
    {
      question: `Sans terminal, \`printf 'com\\004man\\004d\\r\\n' | nc\` envoie-t-il la commande en trois morceaux${N}?`,
      options: [`Oui, \`\\004\` est Ctrl-D`, `Non${N}: \`\\004\` n'est qu'un octet, qui arrive dans les données`, 'Non, nc refuse cet octet'],
      bonne: 1,
      explication: `Seul un terminal traite Ctrl-D. Par un tube, \`nc\` reçoit \`\\004\` comme un octet ordinaire${N}: au banc, \`recv -> 11 b'com\\x04man\\x04d\\r\\n'\`.`,
      revoir: 'flux',
    },
    {
      question: `Sur un socket non bloquant, après un \`POLLOUT\`, \`send(fd, buf, 4000000, 0)\` rend 2625195. Est-ce une erreur${N}?`,
      options: [`Oui, il fallait rendre 4000000 ou -1`, `Oui, \`POLLOUT\` promettait la place`, `Non${N}: 2625195 octets ont été pris par le noyau, le reste non`],
      bonne: 2,
      explication: `\`send\` rend le nombre d'octets pris. \`POLLOUT\` dit qu'il y a de la place, pas combien${N}: «${N}a write larger than the available space … will still block (unless O_NONBLOCK is set)${N}».`,
      revoir: 'send-partiel',
    },
    {
      question: `Dans le test au banc, que fait ngircd 26.1 d'un client stoppé quand il a 32${N}768 octets en attente pour lui${N}?`,
      options: ['Il attend sans limite que le client lise', 'Il coupe la connexion de ce client, et sert les autres', 'Il cesse de lire les messages du canal'],
      bonne: 1,
      explication: `«${N}Write buffer space exhausted${N}», puis fermeture${N}: bob reçoit le \`QUIT\` d'alice, puis son \`PONG\`. C'est le choix de ngircd, pas une règle du sujet.`,
      revoir: null,
    },
  ],
  defi: `Ton correcteur te demande qu'à chaque déconnexion d'un client, ton serveur affiche sur sa sortie combien d'octets reçus de ce client attendaient encore leur fin de ligne, et combien d'octets destinés à ce client n'avaient pas encore été envoyés. Fais-le dans ton ircserv, sans IA, et chronomètre-toi, puis vérifie-le avec \`com\`, Ctrl-D et un \`kill -9\` sur \`nc\`.`,
  precedent: { slug: 'protocole-irc', titre: 'Le protocole IRC' },
  suivant: { slug: 'enregistrement', titre: "Enregistrement d'un client" },
}
