// Page « Ne jamais planter » : matiere dans docs/ressources/webserv-carte.md, concept 9, section 2.3 (sigpipe, requetes absurdes, 408) et annexe A (sigpipe.cpp, 12-408.sh).
// Les sorties sont celles de l'image amd64 du banc (nginx 1.18.0, curl 7.81.0, Python 3.10.12, g++ 11.4, netcat-openbsd 1.218), --network none : tout passe par le loopback.
// Anti-corrige (5.B.1) : aucune liste de controles pour la boucle, aucun timeout ecrit, aucun nettoyage de client ecrit. Les comportements se montrent sur des originaux (nginx 1.18, python3 -m http.server) face a des clients hostiles (nc, curl, bash /dev/tcp, un client python3 d'une ligne), et sur deux jouets d'un appel (un send, un new).
// Restent des questions : quand fermer un client inactif, comment ne pas fuir de fd, comment tenir sous charge, ou ignorer SIGPIPE, que faire d'un -1.
// Deja montre ailleurs, renvoye : POLLIN et read 0 a la fermeture, POLLHUP apres une ecriture (non-bloquant-et-poll) ; 400 d'un client parti avant la fin de l'en-tete (requetes-et-reponses-http) ; 413 (uploads) ; CGI en boucle (cgi).
// Sondes (modele : requetes-et-reponses-http) : un port (8141 a 8148) et un dossier (/tmp/rb<port>, vide au debut) par commande ; chaque serveur attendu par son pid, arrete en fin de commande. Delais voulus (5.B.13) : client_header_timeout 1s et curl --max-time 1 ; la regex porte sur ce qui est recu, jamais sur la duree.
import type { DocsPage } from '../../../partage/docs.js'

const N = '\u00a0' // espace insecable avant : ; ? ! » et apres «
const exacte = (s: string) => '(?<![\\s\\S])' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*(?![\\s\\S])' // sortie exacte, ancree aux deux bouts

// Un dossier par port, avec index.html (bonjour) ; nginx au premier plan lance en fond ($g), un `server` d'une ligne et au plus une directive etudiee.
const dossier = (port: number) => `rm -rf /tmp/rb${port} && mkdir -p /tmp/rb${port} && echo bonjour > /tmp/rb${port}/index.html`
const nginx = (port: number, directive = '') => `${dossier(port)}
printf 'pid /tmp/rb${port}/n.pid; error_log /tmp/rb${port}/e.log; events {}\\nhttp { access_log /tmp/rb${port}/a.log; server { listen 127.0.0.1:${port}; root /tmp/rb${port};${directive} } }\\n' > /tmp/rb${port}/n.conf
nginx -c /tmp/rb${port}/n.conf -g 'daemon off;' & g=$!
until ss -ltnp | grep -q "pid=$g,"; do kill -0 $g || break; done`
const FIN_NGINX = 'kill $g; wait $g'
const python = (port: number) => `${dossier(port)}
python3 -m http.server -d /tmp/rb${port} --bind 127.0.0.1 ${port} > /dev/null 2> /tmp/rb${port}/log & p=$!
until ss -ltnp | grep -q "pid=$p,"; do kill -0 $p || break; done`
const FIN_PYTHON = 'kill $p; wait $p 2>/dev/null'

// curl lit 1000 octets d'un fichier de 10 Mo (bien au-dessus des tampons loopback) puis part ; la sonde attend que Python ait note son erreur.
const PART_PYTHON = `${python(8141)}
head -c 10000000 /dev/zero > /tmp/rb8141/gros
curl -s http://127.0.0.1:8141/gros | head -c 1000 | wc -c
until grep -q 'Error:' /tmp/rb8141/log; do kill -0 $p || break; done
grep -oE '"GET [^"]*" [0-9]+|^[A-Za-z]+Error: .*' /tmp/rb8141/log
curl -s http://127.0.0.1:8141/
${FIN_PYTHON}`

// Motif de non-bloquant-et-poll : nc envoie abc et quitte ; bash tient la connexion sur son fd 3. Deux ecritures par un programme externe.
// Port deja pris : nc quitte et la commande sort en echec ; les sondes CLOSE-WAIT abandonnent apres 5 s.
const DEUX_ECRITURES = `SECONDS=0; printf abc | nc -q 0 -l 127.0.0.1 8142 > /dev/null & n=$!
until ss -ltnp | grep -q "pid=$n,"; do kill -0 $n || exit 1; done
exec 3<>/dev/tcp/127.0.0.1/8142; wait $n; until ss -tnp state close-wait | grep -q "pid=$$,fd=3)"; do [ $SECONDS -lt 5 ] || exit 1; done
/bin/echo x >&3; echo "exit $?"
while ss -tnp state close-wait | grep -q "pid=$$,fd=3)"; do [ $SECONDS -lt 5 ] || exit 1; done
/bin/echo y >&3; echo "exit $?"; exec 3>&-`

// Un seul send, vers une socketpair dont l'autre bout est ferme. errno n'est lu que pour l'afficher.
const SIGPIPE = `cd "$(mktemp -d)" && cat > sigpipe.cpp <<'F'
// Un seul send, vers une socket dont l'autre bout est ferme : ./sigpipe [ignore|nosignal]
#include <cstdio>
#include <cstring>
#include <cerrno>
#include <csignal>
#include <sys/socket.h>
#include <unistd.h>
int main(int argc, char **argv)
{
	int sv[2];
	int flags = 0;
	socketpair(AF_UNIX, SOCK_STREAM, 0, sv);
	close(sv[1]);
	if (argc > 1 && argv[1][0] == 'i')
		signal(SIGPIPE, SIG_IGN);
	if (argc > 1 && argv[1][0] == 'n')
		flags = MSG_NOSIGNAL;
	ssize_t r = send(sv[0], "abc", 3, flags);
	std::printf("send -> %zd (%s)\\n", r, std::strerror(errno));
	return 0;
}
F
c++ -Wall -Wextra -Werror -std=c++98 sigpipe.cpp -o sigpipe
for m in "" ignore nosignal; do ./sigpipe $m; echo "exit $?"; done`

// nginx sans directive ajoutee, puis Python ; st donne le code de la premiere ligne de reponse.
const ABSURDE = `${nginx(8143)}
${python(8144)}
L=$(head -c 10000 /dev/zero | tr '\\0' a)
st() { nc -N 127.0.0.1 8143 | head -1 | cut -d' ' -f2; }
echo "$(printf 'n importe quoi\\r\\n\\r\\n' | st) n importe quoi"
curl -s -o /dev/null -w '%{http_code} en-tete de 10000 octets\\n' -H "X-Long: $L" http://127.0.0.1:8143/
curl -s -o /dev/null -w '%{http_code} URI de 10000 octets\\n' "http://127.0.0.1:8143/$L"
echo "$(printf 'POST / HTTP/1.1\\r\\nHost: x\\r\\nContent-Length: 99999999999999999999\\r\\n\\r\\n' | st) Content-Length de 20 chiffres"
echo "$(printf 'POST / HTTP/1.1\\r\\nHost: x\\r\\nContent-Length: 10000000000\\r\\n\\r\\n' | st) Content-Length de 10 Go"
echo "$(printf 'GET / HTTP/1.1\\r\\nHost: x\\r\\n\\r\\n' | st) requete suivante"
curl -s -o /dev/null -w 'python : %{http_code} en-tete de 10000 octets\\n' -H "X-Long: $L" http://127.0.0.1:8144/
curl -s -o /dev/null -w 'python : %{http_code} URI de 10000 octets\\n' "http://127.0.0.1:8144/$L"
${FIN_NGINX}; ${FIN_PYTHON}`

// Trois clients par serveur (fd 3 a 5 vers nginx, 6 a 8 vers Python), chacun envoie un en-tete sans ligne vide et se tait.
// La sonde attend que nginx ait ferme les trois siens (cote bash : CLOSE-WAIT) ; ceux de Python n'y passent jamais.
const INACTIFS = `${nginx(8145, ' client_header_timeout 1s;')}
${python(8146)}
for f in 3 4 5; do eval "exec $f<>/dev/tcp/127.0.0.1/8145"; printf 'GET / HTTP/1.1\\r\\nHost: x\\r\\n' >&$f; done
for f in 6 7 8; do eval "exec $f<>/dev/tcp/127.0.0.1/8146"; printf 'GET / HTTP/1.1\\r\\nHost: x\\r\\n' >&$f; done
until [ "$(ss -tnp state close-wait | grep -c "pid=$$,")" = 3 ]; do kill -0 $g || break; done
for q in 8145 8146; do echo "$q : $(ss -tn state established "( sport = :$q )" | grep -c ":$q") connexions ouvertes"; done
echo "octets venus de nginx : $(cat <&3 | wc -c)"
awk '{print $6, $7, $8, $9, $10}' /tmp/rb8145/a.log
echo "sockets de python : $(ls -l /proc/$p/fd | grep -c socket)"
exec 3<&- 4<&- 5<&- 6<&- 7<&- 8<&-
${FIN_NGINX}; ${FIN_PYTHON}`

// nginx limite a 32 fd (ulimit -n dans le sous-shell qui le lance) ; bash ouvre 41 connexions muettes (fd 10 a 50), puis curl.
const PLUS_DE_FD = `${dossier(8147)}
printf 'pid /tmp/rb8147/n.pid; error_log /tmp/rb8147/e.log; events {}\\nhttp { access_log off; server { listen 127.0.0.1:8147; root /tmp/rb8147; } }\\n' > /tmp/rb8147/n.conf
(ulimit -n 32; exec nginx -c /tmp/rb8147/n.conf -g 'daemon off;') & g=$!
until ss -ltnp | grep -q "pid=$g,"; do kill -0 $g || break; done
for f in $(seq 10 50); do eval "exec $f<>/dev/tcp/127.0.0.1/8147"; done
curl -s --max-time 1 http://127.0.0.1:8147/; echo "curl exit $?"
until grep -q accept4 /tmp/rb8147/e.log; do kill -0 $g || break; done
grep -o 'accept4() failed.*' /tmp/rb8147/e.log | sort -u
for f in $(seq 10 50); do eval "exec $f<&-"; done
curl -s --max-time 3 http://127.0.0.1:8147/; echo "curl exit $?"
${FIN_NGINX}`

// Un seul new, de la taille donnee en octets ; 10^19 depasse PTRDIFF_MAX : glibc refuse sans rien demander au noyau.
const ALLOC = `cd "$(mktemp -d)" && cat > alloc.cpp <<'F'
// Un seul new, de la taille donnee en octets : ./alloc OCTETS [rattrape]
#include <cstdio>
#include <cstdlib>
#include <new>
int main(int argc, char **argv)
{
	std::size_t n = std::strtoul(argv[1], 0, 10);
	if (argc > 2)
	{
		try { delete[] new char[n]; std::printf("new -> ok\\n"); }
		catch (std::bad_alloc const &e) { std::printf("new -> %s\\n", e.what()); }
		return 0;
	}
	delete[] new char[n];
	std::printf("new -> ok\\n");
	return 0;
}
F
c++ -Wall -Wextra -Werror -std=c++98 alloc.cpp -o alloc
for a in 1000 10000000000000000000 "10000000000000000000 rattrape"; do ./alloc $a 2>&1; echo "exit $?"; done`

// Un client python3 d'une ligne : il demande 50 Mo, lit 1000 octets, affiche la ligne de statut et ferme.
const PART_NGINX = `${nginx(8148)}
head -c 50000000 /dev/zero > /tmp/rb8148/gros
python3 -c 'import socket; s = socket.create_connection(("127.0.0.1", 8148)); s.sendall(b"GET /gros HTTP/1.1\\r\\nHost: x\\r\\n\\r\\n"); print(s.recv(1000).split(b"\\r\\n")[0].decode()); s.close()'
until [ -s /tmp/rb8148/a.log ]; do kill -0 $g || break; done
awk '{print $6, $7, $8, $9, ($10 < 50000000 ? "moins de 50000000" : $10)}' /tmp/rb8148/a.log
curl -s http://127.0.0.1:8148/
m=$(awk '/SigIgn/ {print $2}' /proc/$g/status); echo "SIGPIPE ignore par nginx : $(( 0x$m >> 12 & 1 ))"
${FIN_NGINX}`


const MAN = 'https://manpages.ubuntu.com/manpages/jammy'
const RFC = 'https://www.rfc-editor.org/rfc'

export const robustesse: DocsPage = {
  projet: 'webserv',
  slug: 'robustesse',
  titre: 'Ne jamais planter',
  intro: `Après cette page, tu sauras ce que voit un serveur quand un client part au milieu d'une réponse, pourquoi une écriture vers ce client peut tuer le processus (\`SIGPIPE\`, exit 141) et ce qui l'évite, ce que nginx 1.18 répond à des requêtes absurdes ou trop longues, ce qu'il fait d'un client trop lent quand Python le garde, ce qui arrive quand les fd manquent, et ce qu'un \`bad_alloc\` non rattrapé fait d'un programme.`,
  duree: '30 min avec les tests',
  prerequis: { slug: 'requetes-et-reponses-http', titre: 'Requêtes et réponses HTTP' },
  mans: ['man 2 send', 'man 2 recv', 'man 2 accept', 'man 2 signal', 'man 7 signal'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que dit le sujet' },
    {
      type: 'texte',
      texte: `Deux exigences distinctes. Ne pas planter, c'est la règle générale, éliminatoire${N}: «${N}Your program must not crash under any circumstances (even if it runs out of memory) or terminate unexpectedly.${N}» Ne pas pendre, c'est une exigence du serveur${N}: «${N}A request to your server should never hang indefinitely.${N}» Et deux autres phrases du sujet${N}: «${N}Stress test your server to ensure it remains available at all times.${N}» «${N}Resilience is key. Your server must remain operational at all times.${N}»`,
    },
    {
      type: 'texte',
      texte: `La feuille de correction de **juin 2023** [fiche] précise ce qu'on regardera${N}: «${N}Search for all read/recv/write/send on a socket and check that, if an error is returned, the client is removed.${N}» Puis, sous siege${N}: «${N}Verify there is no memory leak (Monitor the process memory usage. It should not go up indefinitely).${N}» «${N}Check if there is no hanging connection.${N}» Vérifie qu'elles figurent encore sur la fiche de ton intra. Cette page ne dit pas comment ton serveur doit s'y prendre${N}: elle met des originaux, nginx 1.18 et le serveur de Python, face à des clients qui se conduisent mal.`,
    },

    { type: 'titre', id: 'depart', texte: 'Un client qui part au milieu' },
    {
      type: 'texte',
      texte: `Un client peut fermer à tout moment. En lecture, la page [Non bloquant et poll](/comprendre/webserv/non-bloquant-et-poll) l'a montré${N}: \`poll\` annonce \`POLLIN\` et \`read\` rend 0, pas \`POLLHUP\`${N}; \`POLLHUP\` ne vient qu'après une écriture vers le client parti. Ici, le client part pendant la réponse. \`python3 -m http.server\` sert un fichier de 10 Mo${N}; curl le demande, \`head -c 1000\` n'en garde que 1000 octets et s'arrête, et curl part avec lui. Ensuite, ce que Python a noté dans son journal, puis une requête ordinaire.`,
    },
    {
      type: 'prediction',
      id: 'part-python',
      terminal: 'bash',
      commande: PART_PYTHON,
      placeholder: `Python survit-il, et que note-t-il${N}?`,
      sortie: '1000\n"GET /gros HTTP/1.1" 200\nConnectionResetError: [Errno 104] Connection reset by peer\nbonjour',
      surligner: ['200', 'ConnectionResetError', 'bonjour'],
      explication: `Python a noté \`200\`${N}: le code de la réponse commencée, pas d'une réponse livrée. Puis son écriture a échoué. Au banc, c'est \`ConnectionResetError\`${N}; selon le moment, ce peut être \`BrokenPipeError\` (\`EPIPE\`), et la vérification accepte les deux. Son journal entoure l'erreur d'un «${N}Exception occurred during processing of request${N}»${N}: l'erreur d'une requête est rattrapée, le serveur continue, et le client suivant reçoit \`bonjour\`. Pourquoi une erreur, et pas la mort du processus${N}? La documentation du module \`signal\` de Python 3.10${N}: «${N}SIGPIPE is ignored (so write errors on pipes and sockets can be reported as ordinary Python exceptions)${N}».`,
      verif: { commande: PART_PYTHON, attendu: '(?<![\\s\\S])1000\\n"GET /gros HTTP/1\\.1" 200\\n(?:ConnectionResetError: \\[Errno 104\\] Connection reset by peer|BrokenPipeError: \\[Errno 32\\] Broken pipe)\\nbonjour\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'sigpipe', texte: `SIGPIPE${N}: l'écriture qui tue` },
    {
      type: 'texte',
      texte: `Sans rien de prévu, que devient un programme qui écrit à un client parti${N}? Même départ que dans la page Non bloquant et poll${N}: \`nc -l\` envoie \`abc\` et quitte, bash tient la connexion sur son fd 3. Deux écritures, chacune par un programme à part, \`/bin/echo\`${N}: c'est lui qui écrit, lui qui en subit les suites, pas le bash qui mène l'expérience. Entre les deux, la sonde attend que la socket de bash quitte \`CLOSE-WAIT\`.`,
    },
    {
      type: 'prediction',
      id: 'deux-ecritures',
      terminal: 'bash',
      commande: DEUX_ECRITURES,
      placeholder: `Le code de sortie de chaque écriture`,
      sortie: 'exit 0\nexit 141',
      surligner: ['exit 141'],
      explication: `La première écriture passe sans erreur, comme dans la page Non bloquant et poll${N}: les octets partent, et c'est l'autre bout, déjà fermé, qui les refuse. La seconde **tue** \`/bin/echo\`${N}: 141, c'est 128 + 13, et le signal 13 est \`SIGPIPE\` (le même que dans la page [File descriptors et pipes](/comprendre/minishell/pipes) de minishell, et la règle 128 + n de [Exit status](/comprendre/minishell/exit-status)). Si \`/bin/echo\` était ton serveur, c'est ton serveur qui mourrait, avec tous ses clients${N}: un navigateur fermé pendant un téléchargement suffit.`,
      verif: { commande: DEUX_ECRITURES, attendu: exacte('exit 0\nexit 141') },
    },
    {
      type: 'texte',
      texte: `Ce jouet fait un seul \`send\`, vers une socket dont l'autre bout est déjà fermé (\`socketpair\`, sans réseau). Trois façons de le lancer${N}: sans rien, après \`signal(SIGPIPE, SIG_IGN)\`, et avec le drapeau \`MSG_NOSIGNAL\` dans ce seul \`send\`. Il lit \`errno\` pour l'afficher, rien de plus.`,
    },
    {
      type: 'prediction',
      id: 'sigpipe-jouet',
      terminal: 'bash',
      commande: SIGPIPE,
      placeholder: `Que rend send, et comment finit le programme, dans chaque cas${N}?`,
      sortie: 'exit 141\nsend -> -1 (Broken pipe)\nexit 0\nsend -> -1 (Broken pipe)\nexit 0',
      surligner: ['exit 141', 'send -> -1 (Broken pipe)'],
      explication: `Sans rien, le programme meurt **dans** \`send\`${N}: le \`printf\` qui suit ne s'exécute jamais, d'où le 141 seul. Avec \`SIG_IGN\` ou \`MSG_NOSIGNAL\`, \`send\` rend -1 et le programme continue. send(2)${N}: «${N}EPIPE The local end has been shut down on a connection oriented socket. In this case, the process will also receive a SIGPIPE unless MSG_NOSIGNAL is set.${N}» Et pour \`MSG_NOSIGNAL\`${N}: «${N}Don't generate a SIGPIPE signal if the peer on a stream-oriented socket has closed the connection. The EPIPE error is still returned. This provides similar behavior to using sigaction(2) to ignore SIGPIPE, but, whereas MSG_NOSIGNAL is a per-call feature, ignoring SIGPIPE sets a process attribute that affects all threads in the process.${N}» \`signal\` est dans la liste des fonctions du sujet${N}; \`sigaction\` n'y est pas.`,
      verif: { commande: SIGPIPE, attendu: exacte('exit 141\nsend -> -1 (Broken pipe)\nexit 0\nsend -> -1 (Broken pipe)\nexit 0') },
    },
    {
      type: 'texte',
      texte: `Deux questions pour ton serveur. Laquelle des deux façons choisis-tu, et pourquoi${N}? Toutes les écritures de ton serveur passent-elles par \`send\`${N}? Et que fait-il d'un \`send\` qui rend -1${N}? Le sujet (page Non bloquant et poll)${N}: «${N}Checking the value of errno to adjust the server behaviour is strictly forbidden after performing a read or write operation.${N}»`,
    },

    { type: 'titre', id: 'absurdes', texte: 'Des requêtes absurdes ou trop longues' },
    {
      type: 'texte',
      texte: `La RFC n'impose aucune limite, mais impose de répondre au-delà de la sienne. [RFC 9110](${RFC}/rfc9110), §5.4${N}: «${N}A server that receives a request header field line, field value, or set of fields larger than it wishes to process MUST respond with an appropriate 4xx (Client Error) status code.${N}» [RFC 9112](${RFC}/rfc9112), §3${N}: «${N}A server that receives a request-target longer than any URI it wishes to parse MUST respond with a 414 (URI Too Long) status code${N}». Et pour la longueur d'un corps, §8.6 de la 9110${N}: «${N}a recipient MUST anticipate potentially large decimal numerals and prevent parsing errors due to integer conversion overflows or precision loss due to integer conversion${N}». Six envois à nginx 1.18, sans directive ajoutée, puis deux au serveur de Python${N}; pour chacun, le code de la réponse.`,
    },
    {
      type: 'prediction',
      id: 'requetes-absurdes',
      terminal: 'bash',
      commande: ABSURDE,
      placeholder: `Le code de chaque réponse, et nginx répond-il encore à la fin${N}?`,
      sortie: '400 n importe quoi\n400 en-tete de 10000 octets\n414 URI de 10000 octets\n400 Content-Length de 20 chiffres\n413 Content-Length de 10 Go\n200 requete suivante\npython : 200 en-tete de 10000 octets\npython : 404 URI de 10000 octets',
      surligner: ['414 URI de 10000 octets', '400 Content-Length de 20 chiffres', '200 requete suivante', 'python : 200'],
      explication: `nginx refuse chacun avec un code, et sert la requête suivante. Le nombre de 20 chiffres ne tient dans aucun entier de 64 bits${N}: 400. Les 10 Go tiennent, mais dépassent la taille de corps qu'accepte nginx par défaut${N}: 413, sur la foi de l'en-tête, sans attendre le corps (page [Uploads](/comprendre/webserv/uploads)). Python, lui, accepte l'en-tête de 10${N}000 octets et cherche le fichier de 10${N}000 caractères (404)${N}: les limites sont des choix, que la RFC laisse au serveur. Elle en recommande seulement un minimum, §3 de la 9112${N}: «${N}It is RECOMMENDED that all HTTP senders and recipients support, at a minimum, request-line lengths of 8000 octets.${N}»`,
      verif: { commande: ABSURDE, attendu: exacte('400 n importe quoi\n400 en-tete de 10000 octets\n414 URI de 10000 octets\n400 Content-Length de 20 chiffres\n413 Content-Length de 10 Go\n200 requete suivante\npython : 200 en-tete de 10000 octets\npython : 404 URI de 10000 octets') },
    },
    {
      type: 'texte',
      texte: `Quelles limites ton serveur se donne-t-il, pour une ligne de requête, un en-tête, un corps${N}? Que répond-il au-delà, et combien d'octets a-t-il gardés en mémoire avant de décider${N}? Que fait-il d'un nombre qui ne tient dans aucun entier${N}?`,
    },

    { type: 'titre', id: 'inactifs', texte: 'Un client qui se tait' },
    {
      type: 'texte',
      texte: `Un client qui envoie le début d'un en-tête puis se tait occupe une connexion. La page [Requêtes et réponses HTTP](/comprendre/webserv/requetes-et-reponses-http) a montré ce que nginx note quand ce client finit par partir${N}: 400. Ici, le client reste, et c'est le délai de nginx qui expire. Sa documentation, pour \`client_header_timeout\`${N}: «${N}If a client does not transmit the entire header within this time, the request is terminated with the 408 (Request Time-out) error.${N}» RFC 9110, §15.5.9${N}: «${N}The 408 (Request Timeout) status code indicates that the server did not receive a complete request message within the time that it was prepared to wait.${N}»`,
    },
    {
      type: 'texte',
      texte: `nginx sur le port 8145, avec une seule directive en plus, \`client_header_timeout 1s\`, et le serveur de Python sur le port 8146, sans réglage. bash ouvre trois connexions vers chacun (\`exec 3<>/dev/tcp/…\`, fd 3 à 8) et y envoie une ligne de requête et \`Host\`, sans ligne vide. Une sonde attend que nginx ait fermé les trois siennes. Puis, pour chaque serveur, ses connexions encore ouvertes selon \`ss\`${N}; les octets que nginx a envoyés sur la première${N}; son journal d'accès${N}; et le nombre de sockets que tient Python, lu dans \`/proc/<pid>/fd\`.`,
    },
    {
      type: 'prediction',
      id: 'clients-muets',
      terminal: 'bash',
      commande: INACTIFS,
      placeholder: `Qui ferme, qui garde, et nginx envoie-t-il son 408${N}?`,
      sortie: '8145 : 0 connexions ouvertes\n8146 : 3 connexions ouvertes\noctets venus de nginx : 0\n"GET / HTTP/1.1" 408 0\n"GET / HTTP/1.1" 408 0\n"GET / HTTP/1.1" 408 0\nsockets de python : 4',
      surligner: ['8146 : 3 connexions ouvertes', 'octets venus de nginx : 0', '408 0'],
      explication: `nginx a fermé les trois, noté **408** dans son journal, et envoyé **0 octet**${N}: comme le 400 du client parti, ce 408 n'existe que dans le journal de nginx 1.18. La RFC permet ce silence (§8 de la 9112${N}: «${N}A server that receives an incomplete request message, usually due to a canceled request or a triggered timeout exception, MAY send an error response prior to closing the connection.${N}»). Au même moment, Python garde les siennes${N}: trois connexions, quatre sockets avec celle d'écoute, un fd par client muet. Rien dans ce test ne dit quand il les lâcherait. Le banc vérifie ce qui est reçu, pas la durée.`,
      verif: { commande: INACTIFS, attendu: exacte('8145 : 0 connexions ouvertes\n8146 : 3 connexions ouvertes\noctets venus de nginx : 0\n"GET / HTTP/1.1" 408 0\n"GET / HTTP/1.1" 408 0\n"GET / HTTP/1.1" 408 0\nsockets de python : 4') },
    },
    {
      type: 'texte',
      texte: `**Quand fermer un client inactif${N}?** Le sujet ne fixe aucune durée, et la RFC non plus (§9.5${N}: «${N}The use of persistent connections places no requirements on the length (or existence) of this timeout for either the client or the server.${N}»). Inactif depuis quand${N}: le dernier octet reçu, le début de la requête, la dernière réponse${N}? Un en-tête jamais fini, un corps annoncé à 8 octets dont 3 arrivent, une connexion gardée après une réponse${N}: même délai, ou pas${N}? Envoies-tu quelque chose avant de fermer${N}?`,
    },

    { type: 'titre', id: 'fd', texte: 'Quand les fd manquent' },
    {
      type: 'texte',
      texte: `Chaque client tient un fd, et un processus n'en a qu'un nombre limité. accept(2)${N}: «${N}EMFILE The per-process limit on the number of open file descriptors has been reached.${N}» Pour l'atteindre vite, nginx est lancé avec \`ulimit -n 32\`${N}; bash ouvre 41 connexions muettes, puis curl demande la page (une seconde de patience). On lit le journal d'erreurs de nginx, bash ferme ses 41 connexions, et curl redemande.`,
    },
    {
      type: 'prediction',
      id: 'plus-de-fd',
      terminal: 'bash',
      commande: PLUS_DE_FD,
      placeholder: `curl est-il servi, et nginx survit-il${N}?`,
      sortie: 'curl exit 28\naccept4() failed (24: Too many open files)\nbonjour\ncurl exit 0',
      surligner: ['curl exit 28', 'Too many open files'],
      explication: `Le noyau a accepté les connexions dans la file d'attente (page [Sockets TCP](/comprendre/webserv/sockets-tcp)), mais nginx ne peut plus les retirer${N}: \`accept4\` (la variante Linux d'\`accept\` qu'emploie nginx, absente de la liste du sujet) échoue avec EMFILE, et curl attend jusqu'à son délai (28). nginx ne plante pas${N}: il note l'erreur et continue${N}; une fois les muets partis, curl reçoit \`bonjour\`. Un serveur qui oublie de fermer un fd par client arrive au même point sans aucun client muet, plus lentement. Au banc, la limite par défaut est bien plus haute (\`ulimit -n\`)${N}; sur ta machine, regarde la tienne.`,
      verif: { commande: PLUS_DE_FD, attendu: exacte('curl exit 28\naccept4() failed (24: Too many open files)\nbonjour\ncurl exit 0') },
    },
    {
      type: 'texte',
      texte: `**Comment ne pas fuir de fd${N}?** Combien de chemins, dans ton serveur, mènent à la fin d'un client${N}? Sur chacun, qu'est-ce qui libère ce que ce client tenait${N}? Et si le client part pendant qu'un fichier ou un CGI travaille pour lui${N}? La RFC en donne la raison, §9.5 de la 9112${N}: «${N}prompt closure of both sides of a connection enables allocated system resources to be reclaimed${N}». Comment le vérifies-tu de l'extérieur, comme plus haut avec \`/proc/<pid>/fd\`${N}? Un CGI qui boucle ou plante est une autre ressource qui pend${N}: page [CGI](/comprendre/webserv/cgi).`,
    },

    { type: 'titre', id: 'memoire', texte: `Même à court de mémoire` },
    {
      type: 'texte',
      texte: `«${N}even if it runs out of memory${N}», dit le sujet. En C++, un \`new\` qui ne trouve pas la place lance \`std::bad_alloc\`. Ce jouet fait un seul \`new\`, de la taille qu'on lui donne en octets${N}: 1000, puis 10${N}000${N}000${N}000${N}000${N}000${N}000 (10 puissance 19, plus que ce qu'un programme 64 bits peut adresser d'un bloc), d'abord sans \`try\`, puis dans un \`try\` qui rattrape \`bad_alloc\`. Ce n'est pas une mémoire épuisée, c'est une taille impossible${N}: le même chemin, en un appel.`,
    },
    {
      type: 'prediction',
      id: 'bad-alloc',
      terminal: 'bash',
      commande: ALLOC,
      placeholder: `Que devient le programme quand new échoue${N}?`,
      sortie: "new -> ok\nexit 0\nterminate called after throwing an instance of 'std::bad_alloc'\n  what():  std::bad_alloc\nexit 134\nnew -> std::bad_alloc\nexit 0",
      surligner: ['exit 134', 'new -> std::bad_alloc'],
      explication: `Non rattrapée, l'exception termine le programme${N}: \`terminate\`, puis \`abort\`, 134 = 128 + 6 (\`SIGABRT\`). Pour le sujet, c'est un crash. Rattrapée, c'est une erreur comme une autre, et le programme continue. Une taille venue d'un client, comme le \`Content-Length\` de 20 chiffres plus haut, n'est pas plus raisonnable que celle-ci.`,
      verif: { commande: ALLOC, attendu: exacte("new -> ok\nexit 0\nterminate called after throwing an instance of 'std::bad_alloc'\n  what():  std::bad_alloc\nexit 134\nnew -> std::bad_alloc\nexit 0") },
    },
    {
      type: 'texte',
      texte: `**Comment tenir sous charge${N}?** Que garde ton serveur en mémoire pour chaque client, et qu'est-ce qui borne cette quantité${N}? Un client qui envoie 1 Go, cent clients qui envoient 10 Mo chacun${N}: où vont ces octets${N}? Si un \`new\` échoue au milieu d'une requête, que deviennent ce client et les autres${N}? Et comment vois-tu, de l'extérieur, que la mémoire et le nombre de fd ne montent pas sans fin quand siege tourne (page [Tester son serveur](/comprendre/webserv/tester-son-serveur))${N}?`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** Les versions du banc (man-pages 5.10, Ubuntu 22.04)${N}: [send(2)](${MAN}/man2/send.2.html) (\`MSG_NOSIGNAL\`, ERRORS), [recv(2)](${MAN}/man2/recv.2.html) (RETURN VALUE), [accept(2)](${MAN}/man2/accept.2.html) (ERRORS). Les textes${N}: [RFC 9110](${RFC}/rfc9110) §5.4, §8.6 et §15.5 (408, 413, 414), [RFC 9112](${RFC}/rfc9112) §3 et §9.5. Pour nginx, la documentation de [ngx_http_core_module](https://nginx.org/en/docs/http/ngx_http_core_module.html) (\`client_header_timeout\`, \`client_body_timeout\`), version en ligne, plus récente que le 1.18 du banc.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'depart-nginx', texte: 'Le même départ, chez nginx' },
    {
      type: 'texte',
      texte: `Cette fois, le client est une ligne de Python${N}: il demande un fichier de 50 Mo, lit 1000 octets, affiche la ligne de statut et ferme. Ensuite, la ligne du journal d'accès de nginx (requête, code, octets envoyés, comparés à la taille du fichier), une requête ordinaire, et le bit de \`SIGPIPE\` (signal 13) dans le masque \`SigIgn\` de nginx, lu dans \`/proc/<pid>/status\` (1 si \`SIGPIPE\` est ignoré).`,
    },
    {
      type: 'prediction',
      id: 'nginx-depart',
      terminal: 'bash',
      commande: PART_NGINX,
      placeholder: `Quel code nginx note-t-il, et combien d'octets${N}?`,
      sortie: 'HTTP/1.1 200 OK\n"GET /gros HTTP/1.1" 200 moins de 50000000\nbonjour\nSIGPIPE ignore par nginx : 1',
      surligner: ['200 moins de 50000000', 'SIGPIPE ignore par nginx : 1'],
      explication: `nginx note 200, comme Python, avec moins d'octets que le fichier${N}: le nombre exact change à chaque essai, il dépend de ce que les tampons ont pris avant le départ. Le code du journal dit ce que nginx a commencé, pas ce que le client a reçu. Et nginx ignore \`SIGPIPE\`, lui aussi${N}: les deux originaux ont fait le même choix, ton serveur fera le sien.`,
      verif: { commande: PART_NGINX, attendu: exacte('HTTP/1.1 200 OK\n"GET /gros HTTP/1.1" 200 moins de 50000000\nbonjour\nSIGPIPE ignore par nginx : 1') },
    },

    { type: 'titre', id: 'papier', texte: 'Sur papier, le client pénible' },
    {
      type: 'texte',
      texte: `Cinq clients se conduisent mal. Pour chacun${N}: que voit ton serveur (ce qu'annonce \`poll\`, ce que rendent \`recv\` ou \`send\`), que répond-il, et que libère-t-il${N}? Écris tes réponses avant de coder${N}; cette page et les précédentes suffisent pour les trouver.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'A', texte: `Il envoie \`GET / HTTP/1.1\\r\\nHost: x\\r\\n\` et se tait.` },
        { titre: 'B', texte: `Il demande un fichier de 10 Mo et ferme après en avoir lu 1000 octets.` },
        { titre: 'C', texte: `Il annonce \`Content-Length: 99999999999999999999\`.` },
        { titre: 'D', texte: `Il ouvre la connexion et n'envoie rien.` },
        { titre: 'E', texte: `Il envoie une requête entière, puis ferme sans attendre la réponse.` },
      ],
    },

    { type: 'titre', id: 'ton-serveur', texte: 'Sur ton propre serveur' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Un client qui part', texte: `\`curl -s http://127.0.0.1:8080/gros | head -c 1000\` sur un gros fichier, puis \`curl\` sur une page ordinaire${N}: ton serveur répond-il encore${N}? S'il s'est arrêté, que vaut \`$?\` dans le shell qui l'avait lancé${N}?` },
        { titre: 'Des requêtes absurdes', texte: `\`printf 'n importe quoi\\r\\n\\r\\n' | nc -N 127.0.0.1 8080\`, un en-tête et une URI de 10${N}000 octets, un \`Content-Length\` de 20 chiffres${N}: un code pour chacun, et la requête suivante servie${N}?` },
        { titre: 'Un client muet', texte: `\`exec 3<>/dev/tcp/127.0.0.1/8080\`, puis rien. Pendant ce temps, \`curl\` est-il servi${N}? Ton serveur ferme-t-il le fd 3, et au bout de combien de temps${N}? \`ss -tn\` te le dit.` },
        { titre: 'Compte tes fd', texte: `\`ls /proc/<pid>/fd | wc -l\` avant et après \`for i in $(seq 1000); do curl -s -o /dev/null http://127.0.0.1:8080/; done\`${N}: le même nombre${N}? Et après mille départs au milieu, comme le premier essai${N}?` },
        { titre: 'Regarde ta mémoire', texte: `\`ps -o rss= -p <pid>\` après chaque série de mille requêtes${N}: monte-t-elle à chaque série${N}? La fiche de 2023 cite aussi «${N}leaks, valgrind, or e_fence${N}»${N}; \`valgrind --track-fds=yes\` liste les fd encore ouverts quand le programme s'arrête.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Un client a fermé sa connexion. Ton serveur lui écrit une première fois sans erreur, puis une seconde fois, sans avoir rien prévu pour \`SIGPIPE\`. Que se passe-t-il${N}?`,
      options: [`\`send\` rend 0`, `Le processus est tué par \`SIGPIPE\` (exit 141)`, `\`send\` bloque jusqu'au retour du client`],
      bonne: 1,
      explication: `La seconde écriture a tué \`/bin/echo\` avec 141 = 128 + 13. Ton serveur mourrait de la même façon, avec tous ses clients.`,
      revoir: 'sigpipe',
    },
    {
      question: `Quel drapeau de \`send\` évite \`SIGPIPE\` pour ce seul appel${N}?`,
      options: [`\`MSG_DONTWAIT\``, `\`MSG_NOSIGNAL\``, `\`MSG_PEEK\``],
      bonne: 1,
      explication: `«${N}Don't generate a SIGPIPE signal if the peer on a stream-oriented socket has closed the connection. The EPIPE error is still returned.${N}» (send(2)). \`send\` rend alors -1.`,
      revoir: 'sigpipe',
    },
    {
      question: `nginx 1.18 avec \`client_header_timeout 1s\`${N}: un client envoie un en-tête sans ligne vide, puis se tait. Que reçoit-il${N}?`,
      options: [`Une réponse 408`, `Une réponse 400`, `Rien${N}: nginx ferme, et le 408 n'est que dans son journal`],
      bonne: 2,
      explication: `0 octet reçu, et \`"GET / HTTP/1.1" 408 0\` dans le journal d'accès. Python, au même moment, gardait ses connexions.`,
      revoir: 'inactifs',
    },
    {
      question: `nginx 1.18 reçoit une URI de 10${N}000 octets. Que répond-il${N}?`,
      options: [`200, s'il trouve le fichier`, `414`, `Il ferme sans répondre`],
      bonne: 1,
      explication: `414, comme le veut la RFC 9112 (§3) au-delà de ce que le serveur veut lire. Python, lui, l'a acceptée et a répondu 404${N}: la limite est un choix.`,
      revoir: 'absurdes',
    },
    {
      question: `Un \`new\` lance \`std::bad_alloc\`, et rien ne la rattrape. Que devient le programme${N}?`,
      options: [`Il continue, \`new\` a rendu un pointeur nul`, `Il s'arrête (\`terminate\`, puis \`abort\`)${N}: un crash pour le sujet`, `Il attend que de la mémoire se libère`],
      bonne: 1,
      explication: `\`terminate called after throwing an instance of 'std::bad_alloc'\`, exit 134 (128 + 6, \`SIGABRT\`). Rattrapée, la même erreur laisse le programme continuer.`,
      revoir: 'memoire',
    },
  ],
  defi: `Ton correcteur te demande de fermer toute connexion restée 10 secondes sans rien envoyer, et d'afficher dans le terminal chaque client retiré avec la raison. Fais-le sans IA, et chronomètre-toi. Puis \`exec 3<>/dev/tcp/127.0.0.1/8080\` sans rien envoyer${N}: ta ligne apparaît-elle, et \`curl\` est-il servi pendant l'attente${N}?`,
  precedent: { slug: 'cgi', titre: 'CGI' },
  suivant: { slug: 'tester-son-serveur', titre: 'Tester son serveur' },
}
