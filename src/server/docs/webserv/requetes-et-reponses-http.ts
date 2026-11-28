// Page « Requêtes et réponses HTTP » : matiere dans docs/ressources/webserv-carte.md, concept 4 et section 2.3 (ce que les clients envoient, ce que repond nginx, longueur de la reponse).
// Les sorties sont celles de l'image amd64 du banc (nginx 1.18.0, curl 7.81.0, Python 3.10.12, netcat-openbsd 1.218), --network none : tout passe par le loopback.
// Anti-corrige (5.B.1, relecture stricte) : aucun parser, ni en code ni en prose ; le format se lit sur des originaux (curl capture par nc -l, nginx et Python interroges a la main, nc qui joue le serveur) et sur la RFC 9112 citee. nginx : une directive etudiee par experience (add_header, dav_methods).
// Restent des questions : quand une requete est complete, comment lire un corps chunked, que faire d'une requete partielle, comment garder une connexion.
// Pas de sleep pour synchroniser : chaque serveur est attendu par ss (par son pid), nc par wait, le journal de nginx par une sonde. Le seul sleep coupe une requete en deux, et la sortie n'en depend pas.
import type { DocsPage } from '../../../partage/docs.js'

const N = '\u00a0' // espace insecable avant : ; ? ! » et apres «

// Chaque commande a son port (8081 a 8092 ; 8080 reste au serveur de l'etudiant). Chaque programme lance est attendu par son pid, pas par son port, et arrete en fin de commande. nc -l capture ce que curl envoie ; curl abandonne au bout d'une seconde.
const capture = (port: number) => `cd "$(mktemp -d)"
nc -l 127.0.0.1 ${port} > req & n=$!
until ss -ltnp | grep -q "pid=$n,"; do kill -0 $n || break; done`

const GET = `${capture(8081)}
curl -s --max-time 1 'http://127.0.0.1:8081/dossier/page.html?x=1'; wait $n; cat -A req`

const POST = `${capture(8082)}
curl -s --max-time 1 -d 'nom=Ada&age=36' http://127.0.0.1:8082/form; wait $n; cat -A req`

const CHUNKED = `${capture(8083)}
printf 'ligne1\\nligne2\\n' > f
curl -s --max-time 1 -H 'Transfer-Encoding: chunked' --data-binary @f http://127.0.0.1:8083/up; wait $n; cat -A req`

// nginx au premier plan (daemon off) lance en fond : $g est son pid ; un `server` d'une ligne, plus au plus une directive etudiee.
const nginx = (port: number, directive = '') => `rm -rf /tmp/ng${port}; mkdir -p /tmp/ng${port} && echo bonjour > /tmp/ng${port}/index.html
printf 'pid /tmp/ng${port}/n.pid; error_log /tmp/ng${port}/e.log; events {}\\nhttp { access_log /tmp/ng${port}/a.log; server { listen 127.0.0.1:${port}; root /tmp/ng${port};${directive} } }\\n' > /tmp/ng${port}/n.conf
nginx -c /tmp/ng${port}/n.conf -g 'daemon off;' & g=$!
until ss -ltnp | grep -q "pid=$g,"; do kill -0 $g || break; done`
const FIN_NGINX = 'kill $g; wait $g'
const python = (port: number) => `mkdir -p /tmp/py${port} && echo bonjour > /tmp/py${port}/index.html
python3 -m http.server -d /tmp/py${port} --bind 127.0.0.1 ${port} > /dev/null 2>&1 & p=$!
until ss -ltnp | grep -q "pid=$p,"; do kill -0 $p || break; done`
const FIN_PYTHON = 'kill $p; wait $p 2>/dev/null'

const A_LA_MAIN = `${nginx(8084)}
printf 'GET / HTTP/1.1\\nHost: x\\n\\n' | nc -N 127.0.0.1 8084 | head -1 | tr -d '\\r'
printf 'GET / HTTP/1.1\\r\\nHost: x\\r\\nHost: y\\r\\n\\r\\n' | nc -N 127.0.0.1 8084 | head -1 | tr -d '\\r'
${FIN_NGINX}`

const STATUT = `${python(8085)}
printf 'GET / HTTP/1.1\\r\\nHost: x\\r\\n\\r\\n' | nc -N 127.0.0.1 8085 | cat -A
${FIN_PYTHON}`

// nc -l joue le serveur : il envoie une reponse ecrite a la main des que curl se connecte. Avec -N, il ferme son cote apres l'envoi.
const SANS_LONGUEUR = `repond() {
  printf "$1" | nc $2 -l 127.0.0.1 8086 > /dev/null & n=$!
  until ss -ltnp | grep -q "pid=$n,"; do kill -0 $n || break; done
  curl -s --max-time 1 http://127.0.0.1:8086/; echo "curl exit $?"; wait $n
}
repond 'HTTP/1.1 200 OK\\r\\n\\r\\nbonjour\\n'
repond 'HTTP/1.1 200 OK\\r\\nContent-Length: 8\\r\\n\\r\\nbonjour\\n'
repond 'HTTP/1.1 200 OK\\r\\nContent-Length: 20\\r\\n\\r\\nbonjour\\n'
repond 'HTTP/1.1 200 OK\\r\\n\\r\\nbonjour\\n' -N`

const REUTILISATION = `${nginx(8087)}
${python(8088)}
for q in 8087 8088; do curl -sv http://127.0.0.1:$q/ http://127.0.0.1:$q/ 2>&1 | grep -E '^\\* +Trying|Re-using|Closing|^< (HTTP|Connection)' | tr -d '\\r'; done
${FIN_NGINX}; ${FIN_PYTHON}`

const DEUX = `${nginx(8089)}
printf 'GET / HTTP/1.1\\r\\nHost: x\\r\\n\\r\\nGET /absent HTTP/1.1\\r\\nHost: x\\r\\n\\r\\n' | nc -N 127.0.0.1 8089 | grep -a '^HTTP/' | tr -d '\\r'
(printf 'GET / HT'; sleep 0.5; printf 'TP/1.1\\r\\nHost: x\\r\\n\\r\\n') | nc -N 127.0.0.1 8089 | head -1 | tr -d '\\r'
${FIN_NGINX}`

// nc envoie un en-tete sans ligne vide et garde la connexion ; timeout le coupe. La sonde attend que nginx ait ecrit son journal, vide au lancement.
const INACHEVE = `${nginx(8090)}
printf 'GET / HTTP/1.1\\r\\nHost: x\\r\\n' | timeout 2 nc 127.0.0.1 8090 | wc -c
until [ -s /tmp/ng8090/a.log ]; do :; done; awk '{print $6, $7, $8, $9, $10}' /tmp/ng8090/a.log
printf 'GET / HTTP/1.1\\r\\nHost: x\\r\\n\\r\\n' | nc -N 127.0.0.1 8090 | head -1 | tr -d '\\r'
${FIN_NGINX}`

const COOKIE = `${nginx(8091, ' add_header Set-Cookie "visite=1";')}
cd "$(mktemp -d)" && curl -sv -c jar -b jar http://127.0.0.1:8091/ http://127.0.0.1:8091/ 2>&1 | grep -E '^[<>] (GET|Cookie|Set-Cookie)' | tr -d '\\r'
${FIN_NGINX}`

const LES_DEUX = `${nginx(8092, ' dav_methods PUT;')}
chmod 777 /tmp/ng8092
printf 'PUT /e.txt HTTP/1.1\\r\\nHost: x\\r\\nContent-Length: 3\\r\\nTransfer-Encoding: chunked\\r\\n\\r\\n3\\r\\nabc\\r\\n0\\r\\n\\r\\n' | nc -N 127.0.0.1 8092 | grep -E '^(HTTP|Connection)' | tr -d '\\r'
cat /tmp/ng8092/e.txt; ${FIN_NGINX}`

const RFC = 'https://www.rfc-editor.org/rfc'

export const requetesEtReponsesHttp: DocsPage = {
  projet: 'webserv',
  slug: 'requetes-et-reponses-http',
  titre: 'Requêtes et réponses HTTP',
  intro: `Après cette page, tu sauras lire une requête et une réponse HTTP/1.1 octet par octet (CRLF, ligne vide, \`Host\`, ligne de statut), ce qui marque la fin d'un corps (\`Content-Length\` ou \`chunked\`), pourquoi une réponse sans longueur fait attendre curl, ce que changent keep-alive et pipelining, ce que fait nginx d'une requête arrivée à moitié, et à quoi ressemble un cookie.`,
  duree: '30 min avec les tests',
  prerequis: { slug: 'non-bloquant-et-poll', titre: 'Non bloquant et poll' },
  mans: [],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que dit le sujet' },
    {
      type: 'texte',
      texte: `Le sujet ne décrit pas HTTP${N}: il t'envoie aux textes. «${N}Please read the RFCs defining the HTTP protocol, and perform tests with telnet and NGINX before starting this project.${N}» Puis${N}: «${N}The HTTP 1.0 is suggested as a reference point, but not enforced.${N}» Et deux exigences qui décident du reste${N}: «${N}Your server must be compatible with standard web browsers of your choice.${N}» «${N}A request to your server should never hang indefinitely.${N}»`,
    },
    {
      type: 'texte',
      texte: `curl parle HTTP/1.1 (navigateurs${N}: non testé au banc). Le texte de référence est la [RFC 9112](${RFC}/rfc9112) (juin 2022), qui décrit le format des messages${N}; cette page la cite par section. Le sujet n'exige ni connexions gardées ouvertes (keep-alive), ni pipelining, ni réponses en \`chunked\`${N}; les cookies sont du bonus. Chaque notion se montre ici sur un original${N}: ce que curl envoie, ce que répondent nginx 1.18 et le serveur de Python, ce qu'en dit la RFC.`,
    },

    { type: 'titre', id: 'message', texte: 'Un message, des lignes, une ligne vide' },
    {
      type: 'texte',
      texte: `RFC 9112, §2.1${N}: «${N}An HTTP/1.1 message consists of a start-line followed by a CRLF and a sequence of octets in a format similar to the Internet Message Format [RFC5322]: zero or more header field lines (collectively referred to as the "headers" or the "header section"), an empty line indicating the end of the header section, and an optional message body.${N}» Pour voir ces octets, \`nc -l\` joue le serveur et écrit tout ce qu'il reçoit dans un fichier${N}; curl lui envoie une requête, attend une réponse qui ne vient pas, et abandonne au bout d'une seconde. \`cat -A\` rend visibles les caractères de contrôle${N}: \`^M\` pour CR, \`$\` pour LF.`,
    },
    {
      type: 'prediction',
      id: 'capture-get',
      terminal: 'bash',
      commande: GET,
      placeholder: `La première ligne, les fins de ligne, et ce qui termine l'en-tête`,
      sortie: 'GET /dossier/page.html?x=1 HTTP/1.1^M$\nHost: 127.0.0.1:8081^M$\nUser-Agent: curl/7.81.0^M$\nAccept: */*^M$\n^M$',
      surligner: ['GET /dossier/page.html?x=1 HTTP/1.1', '^M$'],
      explication: `Chaque ligne finit par \`^M$\`${N}: CR puis LF, le CRLF de la RFC. La dernière, \`^M$\` seul, est la ligne vide. La première est la ligne de requête, §3${N}: «${N}A request-line begins with a method token, followed by a single space (SP), the request-target, and another single space (SP), and ends with the protocol version.${N}» La méthode est sensible à la casse (§3.1, «${N}The request method is case-sensitive.${N}»). La cible garde \`?x=1\`${N}: la query fait partie de la cible, pas du nom du fichier. curl n'envoie ni \`Content-Length\` ni \`Transfer-Encoding\`${N}: cette requête n'a pas de corps.`,
      verif: { commande: GET, attendu: '(?<![\\s\\S])GET /dossier/page\\.html\\?x=1 HTTP/1\\.1\\^M\\$\\nHost: 127\\.0\\.0\\.1:8081\\^M\\$\\nUser-Agent: curl/7\\.81\\.0\\^M\\$\\nAccept: \\*/\\*\\^M\\$\\n\\^M\\$\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'host', texte: `Host, et ce que nginx tolère` },
    {
      type: 'texte',
      texte: `\`nc -N\` envoie les octets donnés par \`printf\`, tels quels, puis ferme son côté. Deux requêtes écrites à la main pour nginx 1.18${N}: la première a des lignes finies par LF seul, sans CR${N}; la seconde a deux en-têtes \`Host\`. Seule la ligne de statut de chaque réponse est gardée.`,
    },
    {
      type: 'prediction',
      id: 'a-la-main',
      terminal: 'bash',
      commande: A_LA_MAIN,
      placeholder: `Le code de chaque réponse`,
      sortie: 'HTTP/1.1 200 OK\nHTTP/1.1 400 Bad Request',
      surligner: ['HTTP/1.1 200 OK', '400 Bad Request'],
      explication: `Sans CR, nginx répond 200. La RFC le **permet** sans l'exiger, §2.2${N}: «${N}Although the line terminator for the start-line and fields is the sequence CRLF, a recipient MAY recognize a single LF as a line terminator and ignore any preceding CR.${N}» C'est un choix de nginx${N}; le tien, tu sauras le justifier. Deux \`Host\`${N}: 400, et là, la RFC ne laisse pas le choix (§3.2)${N}: «${N}A server MUST respond with a 400 (Bad Request) status code to any HTTP/1.1 request message that lacks a Host header field and to any request message that contains more than one Host header field line or a Host header field with an invalid field value.${N}» Le cas sans \`Host\` est dans la page [Vue d'ensemble](/comprendre/webserv/vue-ensemble). Les virtual hosts sont hors sujet, mais l'en-tête arrive dans chaque requête HTTP/1.1.`,
      verif: { commande: A_LA_MAIN, attendu: '(?<![\\s\\S])HTTP/1\\.1 200 OK\\nHTTP/1\\.1 400 Bad Request\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'statut', texte: 'La ligne de statut' },
    {
      type: 'texte',
      texte: `§4${N}: «${N}The first line of a response message is the status-line, consisting of the protocol version, a space (SP), the status code, and another space and ending with an OPTIONAL textual phrase describing the status code.${N}» Le serveur de fichiers de Python, \`python3 -m http.server\`, sert un dossier qui contient \`index.html\` (\`bonjour\`)${N}; on lui envoie une requête HTTP/1.1 à la main, et \`cat -A\` montre sa réponse entière.`,
    },
    {
      type: 'prediction',
      id: 'reponse-python',
      terminal: 'bash',
      commande: STATUT,
      placeholder: `La version de la réponse, et la fin de la dernière ligne`,
      sortie: 'HTTP/1.0 200 OK^M$\nServer: SimpleHTTP/0.6 Python/3.10.12^M$\nDate: Fri, 13 Nov 2026 00:39:59 GMT^M$\nContent-type: text/html^M$\nContent-Length: 8^M$\nLast-Modified: Fri, 13 Nov 2026 00:39:58 GMT^M$\n^M$\nbonjour$',
      surligner: ['HTTP/1.0 200 OK', 'Content-type', 'bonjour$'],
      explication: `Même forme que la requête${N}: une ligne de statut (version, code, phrase), des en-têtes, la ligne vide, le corps. Python 3.10 répond en **HTTP/1.0** à une requête HTTP/1.1${N}; nginx, lui, répondait \`HTTP/1.1\` à une requête HTTP/1.0 (Vue d'ensemble). Le corps finit par \`$\` sans \`^M\`${N}: ce \`\\n\` est un octet du fichier, compté dans \`Content-Length: 8\`, pas une fin de ligne du protocole. Et \`Content-type\` a un t minuscule${N}: §5, «${N}Each field line consists of a case-insensitive field name followed by a colon (":")${N}». \`Date\` et \`Last-Modified\` changent à chaque essai.`,
      verif: { commande: STATUT, attendu: '(?<![\\s\\S])HTTP/1\\.0 200 OK\\^M\\$\\nServer: SimpleHTTP/0\\.6 Python/3\\.10\\.12\\^M\\$\\nDate: [^\\n]+\\^M\\$\\nContent-type: text/html\\^M\\$\\nContent-Length: 8\\^M\\$\\nLast-Modified: [^\\n]+\\^M\\$\\n\\^M\\$\\nbonjour\\$\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'longueur', texte: 'Le corps d\'une requête et sa longueur' },
    {
      type: 'texte',
      texte: `§6${N}: «${N}The presence of a message body in a request is signaled by a Content-Length or Transfer-Encoding header field.${N}» Et §6.2, \`Content-Length\` donne «${N}the anticipated size, as a decimal number of octets, for potential content${N}». Même capture que plus haut, cette fois avec un formulaire (\`-d\`).`,
    },
    {
      type: 'prediction',
      id: 'capture-post',
      terminal: 'bash',
      commande: POST,
      placeholder: `Quels en-têtes apparaissent, et comment finit le corps${N}?`,
      sortie: 'POST /form HTTP/1.1^M$\nHost: 127.0.0.1:8082^M$\nUser-Agent: curl/7.81.0^M$\nAccept: */*^M$\nContent-Length: 14^M$\nContent-Type: application/x-www-form-urlencoded^M$\n^M$\nnom=Ada&age=36',
      surligner: ['Content-Length: 14', 'nom=Ada&age=36'],
      explication: `\`Content-Length: 14\`${N}: les 14 octets de \`nom=Ada&age=36\`. Le corps ne finit par rien, ni \`^M\` ni même \`$\`${N}: aucun caractère ne marque sa fin, seul le nombre la donne. Sans \`Content-Length\` ni \`Transfer-Encoding\`, comme le \`GET\` de plus haut, une requête n'a pas de corps. La RFC le dit dans une note de §6.3${N}: «${N}Request messages are never close-delimited because they are always explicitly framed by length or transfer coding, with the absence of both implying the request ends immediately after the header section.${N}»`,
      verif: { commande: POST, attendu: '(?<![\\s\\S])POST /form HTTP/1\\.1\\^M\\$\\nHost: 127\\.0\\.0\\.1:8082\\^M\\$\\nUser-Agent: curl/7\\.81\\.0\\^M\\$\\nAccept: \\*/\\*\\^M\\$\\nContent-Length: 14\\^M\\$\\nContent-Type: application/x-www-form-urlencoded\\^M\\$\\n\\^M\\$\\nnom=Ada&age=36\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Une question pour ton serveur, la première que pose cette page${N}: après un \`recv\`, comment sais-tu que tu as la requête entière, en-tête et corps${N}? Un \`recv\` rend ce qui est arrivé, ni plus ni moins (page [Non bloquant et poll](/comprendre/webserv/non-bloquant-et-poll)). Et si tu as reçu plus que la requête${N}?`,
    },

    { type: 'titre', id: 'chunked', texte: 'Un corps en chunked' },
    {
      type: 'texte',
      texte: `Un client qui ne connaît pas la taille à l'avance peut envoyer le corps en morceaux. §7.1${N}: «${N}The chunked transfer coding wraps content in order to transfer it as a series of chunks, each with its own size indicator, followed by an OPTIONAL trailer section containing trailer fields.${N}» curl le fait si on le lui demande. Le fichier \`f\` contient deux lignes, \`ligne1\` et \`ligne2\`${N}: 14 octets.`,
    },
    {
      type: 'prediction',
      id: 'capture-chunked',
      terminal: 'bash',
      commande: CHUNKED,
      placeholder: `Quel en-tête remplace Content-Length, et quel nombre précède ligne1${N}?`,
      sortie: 'POST /up HTTP/1.1^M$\nHost: 127.0.0.1:8083^M$\nUser-Agent: curl/7.81.0^M$\nAccept: */*^M$\nTransfer-Encoding: chunked^M$\nContent-Type: application/x-www-form-urlencoded^M$\n^M$\ne^M$\nligne1$\nligne2$\n^M$\n0^M$\n^M$',
      surligner: ['Transfer-Encoding: chunked', 'e^M$', 'ligne1$', '0^M$'],
      explication: `Plus de \`Content-Length\`. Le \`e\` est une taille en **hexadécimal**${N}: 14. §7.1${N}: «${N}The chunk-size field is a string of hex digits indicating the size of the chunk-data in octets. The chunked transfer coding is complete when a chunk with a chunk-size of zero is received, possibly followed by a trailer section, and finally terminated by an empty line.${N}» Les \`$\` sans \`^M\` après \`ligne1\` et \`ligne2\` sont des octets du fichier${N}: dans un morceau, un saut de ligne n'est qu'une donnée. Le \`0\` annonce le morceau de taille zéro.`,
      verif: { commande: CHUNKED, attendu: '(?<![\\s\\S])POST /up HTTP/1\\.1\\^M\\$\\nHost: 127\\.0\\.0\\.1:8083\\^M\\$\\nUser-Agent: curl/7\\.81\\.0\\^M\\$\\nAccept: \\*/\\*\\^M\\$\\nTransfer-Encoding: chunked\\^M\\$\\nContent-Type: application/x-www-form-urlencoded\\^M\\$\\n\\^M\\$\\ne\\^M\\$\\nligne1\\$\\nligne2\\$\\n\\^M\\$\\n0\\^M\\$\\n\\^M\\$\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `La RFC signale deux pièges. Des extensions peuvent suivre la taille (§7.1.1, «${N}A recipient MUST ignore unrecognized chunk extensions.${N}»). Et une taille peut être énorme${N}: «${N}recipients MUST anticipate potentially large hexadecimal numerals and prevent parsing errors due to integer conversion overflows or precision loss due to integer representation.${N}» Le sujet ne parle de \`chunked\` qu'une fois, pour le CGI${N}: «${N}Just remember that, for chunked requests, your server needs to un-chunk them, the CGI will expect EOF as the end of the body.${N}» (page [CGI](/comprendre/webserv/cgi)).`,
    },
    {
      type: 'texte',
      texte: `Deuxième question${N}: comment ton serveur lit-il ce corps${N}? Un \`recv\` peut s'arrêter n'importe où dans ce corps${N}: que gardes-tu d'un \`recv\` à l'autre${N}? Que fais-tu d'une taille qui n'est pas de l'hexadécimal${N}? Et comment appliques-tu une taille maximale de corps, quand aucun \`Content-Length\` ne l'annonce${N}? Ta lecture, c'est à toi de la concevoir et de l'expliquer en soutenance.`,
    },

    { type: 'titre', id: 'reponse', texte: 'Où finit une réponse' },
    {
      type: 'texte',
      texte: `Dans l'autre sens, c'est ton serveur qui écrit, et le navigateur qui doit savoir où s'arrêter. \`nc -l\` joue encore le serveur${N}: dès que curl se connecte, il envoie une réponse écrite à la main. Quatre réponses${N}: sans \`Content-Length\`${N}; avec \`Content-Length: 8\`, la vraie longueur${N}; avec \`Content-Length: 20\`${N}; sans longueur, mais nc ferme son côté après l'envoi (\`-N\`). Dans les trois premiers cas, nc garde la connexion ouverte. curl a une seconde de patience (\`--max-time 1\`), et affiche son code de sortie.`,
    },
    {
      type: 'prediction',
      id: 'sans-longueur',
      terminal: 'bash',
      commande: SANS_LONGUEUR,
      placeholder: `Pour chaque réponse${N}: curl sort-il tout de suite (0) ou attend-il (28)${N}?`,
      sortie: 'bonjour\ncurl exit 28\nbonjour\ncurl exit 0\nbonjour\ncurl exit 28\nbonjour\ncurl exit 0',
      surligner: ['curl exit 28', 'curl exit 0'],
      explication: `Sans longueur, curl affiche \`bonjour\` puis attend la suite${N}: rien ne lui dit que c'est fini. 28, c'est son délai dépassé («${N}Operation timeout.${N}», \`curl --manual\`). Avec la vraie longueur, il sait qu'il a tout et sort avec 0. Avec 20, il attend les 12 octets annoncés qui ne viendront pas. Sans longueur mais avec une fermeture, la fermeture marque la fin, §6.3, point 8${N}: «${N}this is a response message without a declared message body length, so the message body length is determined by the number of octets received prior to the server closing the connection.${N}» Le sujet veut qu'une requête ne pende jamais («${N}should never hang indefinitely${N}»)${N}: ici, c'est le client qui pend, à cause de la réponse.`,
      verif: { commande: SANS_LONGUEUR, attendu: '(?<![\\s\\S])bonjour\\ncurl exit 28\\nbonjour\\ncurl exit 0\\nbonjour\\ncurl exit 28\\nbonjour\\ncurl exit 0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'connexion', texte: 'Garder la connexion ouverte' },
    {
      type: 'texte',
      texte: `§9.3${N}: «${N}HTTP/1.1 defaults to the use of "persistent connections", allowing multiple requests and responses to be carried over a single connection.${N}» curl demande deux fois la même page, d'abord à nginx (port 8087), puis à Python (port 8088). \`curl -v\` dit quand il ouvre une connexion (\`Trying\`), quand il en réutilise une, quand il ferme${N}; on garde ces lignes, la ligne de statut et l'en-tête \`Connection\`.`,
    },
    {
      type: 'prediction',
      id: 'reutilisation',
      terminal: 'bash',
      commande: REUTILISATION,
      placeholder: `Combien de connexions curl ouvre-t-il avec chaque serveur${N}?`,
      sortie: '*   Trying 127.0.0.1:8087...\n< HTTP/1.1 200 OK\n< Connection: keep-alive\n* Re-using existing connection! (#0) with host 127.0.0.1\n< HTTP/1.1 200 OK\n< Connection: keep-alive\n*   Trying 127.0.0.1:8088...\n< HTTP/1.0 200 OK\n* Closing connection 0\n*   Trying 127.0.0.1:8088...\n< HTTP/1.0 200 OK\n* Closing connection 1',
      surligner: ['Re-using existing connection!', 'Connection: keep-alive', 'Closing connection 0'],
      explication: `Avec nginx, une seule connexion pour deux requêtes, et nginx l'annonce${N}: \`Connection: keep-alive\`. Avec Python, deux connexions${N}: sa réponse est en HTTP/1.0, et une réponse HTTP/1.0 sans option «${N}keep-alive${N}» ferme la connexion (§9.3). La RFC pose une condition${N}: «${N}In order to remain persistent, all messages on a connection need to have a self-defined message length (i.e., one not defined by closure of the connection), as described in Section 6. A server MUST read the entire request message body or close the connection after sending its response; otherwise, the remaining data on a persistent connection would be misinterpreted as the next request.${N}» Et, pour fermer, l'option \`close\` (§9.6)${N}: «${N}in a response, the same field indicates that the server is going to close this connection after the response message is complete.${N}»`,
      verif: { commande: REUTILISATION, attendu: '(?<![\\s\\S])\\* +Trying 127\\.0\\.0\\.1:8087\\.\\.\\.\\n< HTTP/1\\.1 200 OK\\n< Connection: keep-alive\\n\\* Re-using existing connection! \\(#0\\) with host 127\\.0\\.0\\.1\\n< HTTP/1\\.1 200 OK\\n< Connection: keep-alive\\n\\* +Trying 127\\.0\\.0\\.1:8088\\.\\.\\.\\n< HTTP/1\\.0 200 OK\\n\\* Closing connection 0\\n\\* +Trying 127\\.0\\.0\\.1:8088\\.\\.\\.\\n< HTTP/1\\.0 200 OK\\n\\* Closing connection 1\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Troisième question. Le sujet n'impose pas keep-alive, et curl comme les navigateurs savent rouvrir une connexion. Si ton serveur garde la connexion après une réponse${N}: que remets-tu à zéro entre deux requêtes, que fais-tu des octets déjà reçus, et quand fermes-tu une connexion qui ne dit plus rien${N}? La RFC ne fixe aucune durée (§9.5, «${N}The use of persistent connections places no requirements on the length (or existence) of this timeout for either the client or the server.${N}»). S'il ferme, comment le dit-il au client${N}?`,
    },

    { type: 'titre', id: 'pipelining', texte: 'Deux requêtes à la suite, une requête en deux fois' },
    {
      type: 'texte',
      texte: `§9.3.2${N}: «${N}A client that supports persistent connections MAY "pipeline" its requests (i.e., send multiple requests without waiting for each response). A server MAY process a sequence of pipelined requests in parallel if they all have safe methods (Section 9.2.1 of [HTTP]), but it MUST send the corresponding responses in the same order that the requests were received.${N}» Deux envois à nginx${N}: deux requêtes dans un seul \`printf\` (\`/\`, puis \`/absent\`)${N}; puis une seule requête, envoyée en deux morceaux à une demi-seconde d'écart (\`GET / HT\`, puis la suite).`,
    },
    {
      type: 'prediction',
      id: 'deux-requetes',
      terminal: 'bash',
      commande: DEUX,
      placeholder: `Combien de réponses, et dans quel ordre${N}?`,
      sortie: 'HTTP/1.1 200 OK\nHTTP/1.1 404 Not Found\nHTTP/1.1 200 OK',
      surligner: ['HTTP/1.1 404 Not Found'],
      explication: `Deux requêtes dans un envoi, deux réponses, dans l'ordre${N}: 200 pour \`/\`, 404 pour \`/absent\`. La requête en deux morceaux reçoit sa réponse comme si de rien n'était. TCP transporte un flux d'octets, sans frontières de requêtes${N}: côté serveur, un \`recv\` peut rendre une requête et le début de la suivante, ou une moitié de requête. Que fais-tu du début de la requête suivante${N}? Et de la moitié qui attend sa suite${N}?`,
      verif: { commande: DEUX, attendu: '(?<![\\s\\S])HTTP/1\\.1 200 OK\\nHTTP/1\\.1 404 Not Found\\nHTTP/1\\.1 200 OK\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'partielle', texte: 'Une requête qui ne finit jamais' },
    {
      type: 'texte',
      texte: `Et si la suite n'arrive pas${N}? nc envoie la ligne de requête et \`Host\`, sans la ligne vide, puis garde la connexion ouverte${N}; \`timeout 2\` l'arrête au bout de deux secondes, et \`wc -c\` compte les octets reçus de nginx. Ensuite, la ligne que nginx a écrite dans son journal d'accès (requête, code, octets envoyés). Enfin, la même requête avec sa ligne vide.`,
    },
    {
      type: 'prediction',
      id: 'en-tete-inacheve',
      terminal: 'bash',
      commande: INACHEVE,
      placeholder: `Combien d'octets nginx envoie-t-il pendant ces deux secondes${N}?`,
      sortie: '0\n"GET / HTTP/1.1" 400 0\nHTTP/1.1 200 OK',
      surligner: ['"GET / HTTP/1.1" 400 0'],
      explication: `Zéro octet${N}: sans ligne vide, l'en-tête n'est pas fini, et nginx n'a rien répondu. Quand nc est parti, nginx a noté la requête avec le code 400 et **0 octet** envoyé${N}: ce 400 n'existe que dans son journal, et il note un client parti avant la fin de l'en-tête${N}; quand c'est le délai de nginx qui expire, il note un autre code, que la page [Ne jamais planter](/comprendre/webserv/robustesse) montre. Ce silence, la RFC le permet, §8${N}: «${N}A server that receives an incomplete request message, usually due to a canceled request or a triggered timeout exception, MAY send an error response prior to closing the connection.${N}» Combien de temps nginx aurait-il attendu${N}? D'après sa documentation, 60 secondes par défaut (\`client_header_timeout\`)${N}; le banc ne l'a pas mesuré.`,
      verif: { commande: INACHEVE, attendu: '(?<![\\s\\S])0\\n"GET / HTTP/1\\.1" 400 0\\nHTTP/1\\.1 200 OK\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Quatrième question${N}: que fait ton serveur d'une requête partielle${N}? Combien de temps attend-il la fin d'un en-tête, ou les octets qu'annonce un \`Content-Length\`${N}? Envoie-t-il une réponse avant de fermer, et laquelle${N}? Pendant qu'il attend ce client, les autres sont-ils servis${N}? Le sujet ne fixe aucune durée${N}; la page [Ne jamais planter](/comprendre/webserv/robustesse) y revient.`,
    },

    { type: 'titre', id: 'cookies', texte: 'Les cookies (bonus)' },
    {
      type: 'texte',
      texte: `Le bonus du sujet${N}: «${N}Support cookies and session management (provide simple examples).${N}» [RFC 6265](${RFC}/rfc6265), §3${N}: «${N}To store state, the origin server includes a Set-Cookie header in an HTTP response. In subsequent requests, the user agent returns a Cookie request header to the origin server.${N}» nginx avec une seule directive en plus, \`add_header Set-Cookie "visite=1"\`${N}; curl range les cookies reçus dans un fichier (\`-c jar\`) et renvoie ceux qu'il y trouve (\`-b jar\`). Deux requêtes, sur la même ligne de commande.`,
    },
    {
      type: 'prediction',
      id: 'cookie-jar',
      terminal: 'bash',
      commande: COOKIE,
      placeholder: `Quelle requête porte un en-tête Cookie${N}?`,
      sortie: '> GET / HTTP/1.1\n< Set-Cookie: visite=1\n> GET / HTTP/1.1\n> Cookie: visite=1\n< Set-Cookie: visite=1',
      surligner: ['< Set-Cookie: visite=1', '> Cookie: visite=1'],
      explication: `La première requête n'a pas de \`Cookie\`${N}; la réponse porte \`Set-Cookie\`, la seconde requête renvoie \`Cookie: visite=1\`. Pour ton serveur, ce sont deux en-têtes comme les autres. Ce que tu mets dans le cookie, et ce que tu retiens côté serveur pour reconnaître un client, c'est la «${N}session management${N}» du bonus, à concevoir.`,
      verif: { commande: COOKIE, attendu: '(?<![\\s\\S])> GET / HTTP/1\\.1\\n< Set-Cookie: visite=1\\n> GET / HTTP/1\\.1\\n> Cookie: visite=1\\n< Set-Cookie: visite=1\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Les textes.** [RFC 9112](${RFC}/rfc9112), HTTP/1.1${N}: §2 (message), §3 (ligne de requête, \`Host\`), §4 (ligne de statut), §6 (corps et longueur), §8 (message incomplet), §9.3 (connexions persistantes, pipelining). [RFC 9110](${RFC}/rfc9110) pour le sens des méthodes et des codes, et [RFC 6265](${RFC}/rfc6265) pour les cookies. En français, la page [Messages HTTP](https://developer.mozilla.org/fr/docs/Web/HTTP/Guides/Messages) de MDN donne une première vue${N}; la RFC fait foi.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'les-deux', texte: 'Content-Length et chunked à la fois' },
    {
      type: 'texte',
      texte: `nginx 1.18 avec une seule directive en plus, \`dav_methods PUT\`, pour qu'il range le corps d'un \`PUT\` dans un fichier. La requête annonce **les deux**${N}: \`Content-Length: 3\` et \`Transfer-Encoding: chunked\`, avec le corps \`3\\r\\nabc\\r\\n0\\r\\n\\r\\n\`. Si nginx suivait \`Content-Length\`, il rangerait les 3 premiers octets du corps, \`3\\r\\n\`${N}; s'il suit \`chunked\`, \`abc\`. On garde la ligne de statut, l'en-tête \`Connection\`, puis le fichier rangé.`,
    },
    {
      type: 'prediction',
      id: 'deux-longueurs',
      terminal: 'bash',
      commande: LES_DEUX,
      placeholder: `Quel en-tête nginx suit-il, et garde-t-il la connexion${N}?`,
      sortie: 'HTTP/1.1 201 Created\nConnection: keep-alive\nabc',
      surligner: ['Connection: keep-alive', 'abc'],
      explication: `nginx a rangé \`abc\`${N}: il a suivi \`Transfer-Encoding\`, comme le veut §6.3, point 3 («${N}If a message is received with both a Transfer-Encoding and a Content-Length header field, the Transfer-Encoding overrides the Content-Length.${N}»). Mais il garde la connexion, alors que §6.1 dit${N}: «${N}A server MAY reject a request that contains both Content-Length and Transfer-Encoding or process such a request in accordance with the Transfer-Encoding alone. Regardless, the server MUST close the connection after responding to such a request to avoid the potential attacks.${N}» C'est un écart de nginx 1.18 (2020) à la RFC 9112 (2022), qui a ajouté cette exigence (annexe C.3)${N}; un nginx plus récent peut répondre autrement. Ces attaques, le «${N}request smuggling${N}» (§11.2), jouent sur deux programmes qui ne coupent pas le flux au même endroit.`,
      verif: { commande: LES_DEUX, attendu: '(?<![\\s\\S])HTTP/1\\.1 201 Created\\nConnection: keep-alive\\nabc\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'papier', texte: 'Sur papier, quatre recv' },
    {
      type: 'texte',
      texte: `Ton serveur vient de lire, sur quatre connexions, ces octets (écrits ici avec \`\\r\\n\`). Pour chacun${N}: la requête est-elle complète${N}? Sinon, qu'attends-tu encore, et que gardes-tu en mémoire${N}? Écris tes réponses avant de coder${N}; la page suffit pour les trouver.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'A', texte: `\`GET /index.html HTTP/1.1\\r\\nHost: x\\r\\n\`` },
        { titre: 'B', texte: `\`POST /up HTTP/1.1\\r\\nHost: x\\r\\nContent-Length: 10\\r\\n\\r\\nabcde\`` },
        { titre: 'C', texte: `\`POST /up HTTP/1.1\\r\\nHost: x\\r\\nTransfer-Encoding: chunked\\r\\n\\r\\n5\\r\\nabc\`` },
        { titre: 'D', texte: `\`GET / HTTP/1.1\\r\\nHost: x\\r\\n\\r\\nGET /a HT\`${N}: et que fais-tu de \`GET /a HT\`${N}?` },
      ],
    },

    { type: 'titre', id: 'ton-serveur', texte: 'Sur ton propre serveur' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Des lignes sans CR', texte: `\`printf 'GET / HTTP/1.1\\nHost: x\\n\\n' | nc -N 127.0.0.1 8080\`${N}: que répond ton serveur${N}? La RFC permet les deux choix${N}; lequel as-tu fait, et pourquoi${N}?` },
        { titre: 'Deux Host', texte: `La même requête avec \`Host: x\` puis \`Host: y\`${N}: obtiens-tu le 400 qu'exige la RFC${N}?` },
        { titre: 'Une requête en deux fois', texte: `\`(printf 'GET / HT'; sleep 2; printf 'TP/1.1\\r\\nHost: x\\r\\n\\r\\n') | nc -N 127.0.0.1 8080\`${N}: une réponse, et une seule${N}?` },
        { titre: 'Deux requêtes d\'un coup', texte: `Deux requêtes dans un seul \`printf\`, comme plus haut${N}: deux réponses, dans l'ordre${N}?` },
        { titre: 'Un corps chunked', texte: `\`curl -H 'Transfer-Encoding: chunked' --data-binary @fichier\` vers une route d'upload, puis \`cmp\` entre l'original et le fichier rangé${N}: sont-ils identiques${N}? Essaie un fichier de plusieurs mégaoctets.` },
        { titre: 'La même connexion', texte: `\`curl -v\` avec deux URL de ton serveur${N}: \`Re-using existing connection!\`, ou deux connexions${N}? Les deux sont permis${N}; sais-tu dire ce que fait ton serveur, et pourquoi${N}?` },
        { titre: 'Au clavier', texte: `\`telnet 127.0.0.1 8080\`, puis tape une requête ligne par ligne, comme le conseille le sujet. Que se passe-t-il si tu t'arrêtes avant la ligne vide${N}?` },
      ],
    },
  ],
  verifie: [
    {
      question: `Une requête HTTP/1.1 contient deux en-têtes \`Host\`. Que doit faire le serveur${N}?`,
      options: [`Répondre en gardant le premier`, `Répondre 400 (Bad Request)`, `Choisir l'un des deux selon sa configuration`],
      bonne: 1,
      explication: `RFC 9112, §3.2${N}: 400 pour «${N}any request message that contains more than one Host header field line${N}». nginx 1.18 le fait.`,
      revoir: 'host',
    },
    {
      question: `Dans un corps \`chunked\`, la taille d'un morceau est \`1a\`. Combien d'octets de données suivent${N}?`,
      options: [`1`, `10`, `26`],
      bonne: 2,
      explication: `La taille est en hexadécimal${N}: \`1a\` vaut 16 + 10 = 26. Dans la capture, \`e\` valait 14.`,
      revoir: 'chunked',
    },
    {
      question: `Une requête \`GET\` n'a ni \`Content-Length\` ni \`Transfer-Encoding\`. A-t-elle un corps${N}?`,
      options: [
        `Non${N}: sa longueur est zéro`,
        `Oui, jusqu'à la fermeture de la connexion`,
        `Oui, jusqu'à la prochaine ligne vide`,
      ],
      bonne: 0,
      explication: `«${N}Request messages are never close-delimited${N}» (RFC 9112, §6.3)${N}: sans l'un ni l'autre, la requête finit avec son en-tête. La fermeture ne délimite que certaines réponses.`,
      revoir: 'longueur',
    },
    {
      question: `Un \`recv\` a rendu \`GET / HTTP/1.1\\r\\nHost: x\\r\\n\`. La requête est-elle complète${N}?`,
      options: [
        `Oui${N}: la ligne de requête et \`Host\` suffisent en HTTP/1.1`,
        `Oui, puisqu'un \`GET\` n'a pas de corps`,
        `Non${N}: la ligne vide manque`,
      ],
      bonne: 2,
      explication: `La ligne vide manque${N}: l'en-tête n'est pas fini (RFC 9112, §2.1). nginx n'a rien répondu à cette requête.`,
      revoir: 'partielle',
    },
    {
      question: `Un serveur répond \`HTTP/1.1 200 OK\`, une ligne vide et \`bonjour\`, sans \`Content-Length\`, puis garde la connexion ouverte. Que fait curl${N}?`,
      options: [
        `Il affiche \`bonjour\` et sort aussitôt`,
        `Il affiche \`bonjour\` puis attend la suite`,
        `Il refuse la réponse sans rien afficher`,
      ],
      bonne: 1,
      explication: `Rien ne lui dit que la réponse est finie${N}: il attend la fermeture, et sort avec 28 quand \`--max-time\` expire. Avec \`Content-Length: 8\`, il sort tout de suite avec 0.`,
      revoir: 'reponse',
    },
  ],
  defi: `Ton correcteur te demande d'ajouter à chaque réponse un en-tête \`X-Requests\` qui compte les requêtes servies **sur cette connexion**. Fais-le sans IA, et chronomètre-toi. Puis \`curl -v\` avec trois URL de ton serveur${N}: lis-tu 1, 2, 3${N}? Et avec \`curl --http1.0\`${N}?`,
  precedent: { slug: 'non-bloquant-et-poll', titre: 'Non bloquant et poll' },
  suivant: { slug: 'methodes-et-codes-de-statut', titre: 'Méthodes et codes de statut' },
}
