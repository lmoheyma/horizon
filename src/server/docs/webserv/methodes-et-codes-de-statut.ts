// Page « Méthodes et codes de statut » : matiere dans docs/ressources/webserv-carte.md, concept 5, section 2.3 (ce que repond nginx, corps de requete, une directive a la fois) et 5.A.10 (ecarts de nginx 1.18).
// Les sorties sont celles de l'image amd64 du banc (nginx 1.18.0, Python 3.10.12, curl 7.81.0, netcat-openbsd 1.218), --network none : tout passe par le loopback.
// Anti-corrige (5.B.1, consigne de la tache) : aucune table situation -> code ; les codes se lisent sur des originaux (nginx 1.18, python3 -m http.server) et dans la RFC 9110 citee ; le code de chaque cas du projet reste une question.
// nginx : un `server` d'une ligne, une directive etudiee par experience (limit_except, dav_methods, error_page), jamais reunies.
// Sondes par pid (modele : non-bloquant-et-poll, 0799410) : nginx tourne au premier plan (daemon off) en arriere-plan du shell, et chaque commande arrete ce qu'elle a lance.
import type { DocsPage } from '../../../partage/docs.js'

const N = '\u00a0' // espace insecable avant : ; ? ! » et apres «

// nginx au premier plan (daemon off), lance en arriere-plan du shell : $! est son pid, que la sonde attend dans ss.
const nginx = (directive: string) => `mkdir -p /tmp/www && echo bonjour > /tmp/www/index.html
printf 'pid /tmp/n.pid; error_log /tmp/e.log; daemon off; events {}\\nhttp { access_log off; server { listen 127.0.0.1:8080; root /tmp/www;${directive} } }\\n' > /tmp/n.conf
nginx -c /tmp/n.conf & n=$!
until ss -ltnp | grep -q "pid=$n,"; do kill -0 $n || break; done`

// Le serveur de fichiers de Python, sur le meme dossier, port 8081 ; -d evite un cd qui fausserait $!.
const PYTHON = `python3 -m http.server -d /tmp/www --bind 127.0.0.1 8081 > /dev/null 2>&1 & p=$!
until ss -ltnp | grep -q "pid=$p,"; do kill -0 $p || break; done`

const HEAD = `${nginx('')}
for m in GET HEAD; do printf '%s / HTTP/1.1\\r\\nHost: x\\r\\n\\r\\n' $m | nc -N 127.0.0.1 8080 | grep -a -v -E '^(Server|Date|Last-Modified|ETag|Accept-Ranges):' | cat -A; done
kill $n; wait $n`

const INCONNUE = `${nginx('')}
${PYTHON}
for port in 8080 8081; do for m in FOO POST DELETE; do printf '%s / HTTP/1.1\\r\\nHost: x\\r\\n\\r\\n' $m | nc -N 127.0.0.1 $port | tr -d '\\r' | grep -E '^(HTTP|Allow)'; done; done
kill $n $p; wait $n $p`

const LIMIT = `${nginx(' location / { limit_except GET { deny all; } }')}
for m in GET DELETE FOO; do printf '%s / HTTP/1.1\\r\\nHost: x\\r\\n\\r\\n' $m | nc -N 127.0.0.1 8080 | tr -d '\\r' | grep -E '^(HTTP|Allow)'; done
kill $n; wait $n`

// Le dossier ferme est en 555 : le worker de nginx (nobody) ne peut pas y effacer ; root, qui le remplit, le peut.
const DELETE = `mkdir -p /tmp/www/ferme && chmod 777 /tmp/www && echo a > /tmp/www/a.txt
chmod 755 /tmp/www/ferme && echo x > /tmp/www/ferme/f.txt && chmod 555 /tmp/www/ferme
${nginx(' dav_methods DELETE;')}
for f in a.txt a.txt ferme/f.txt; do printf 'DELETE /%s HTTP/1.1\\r\\nHost: x\\r\\n\\r\\n' $f | nc -N 127.0.0.1 8080 | tr -d '\\r' | grep -E '^(HTTP|Content-Length)' | paste -sd ' '; done
ls /tmp/www/ferme
kill $n; wait $n`

const PAGE_DEFAUT = `${nginx('')}
${PYTHON}
curl -s http://127.0.0.1:8080/absent | tr -d '\\r'
curl -s http://127.0.0.1:8081/absent | grep -E '<title>|<p>' | sed 's/^ *//'
kill $n $p; wait $n $p`

const MINUSCULES = `${nginx('')}
${PYTHON}
for port in 8080 8081; do printf 'get / HTTP/1.1\\r\\nHost: x\\r\\n\\r\\n' | nc -N 127.0.0.1 $port | head -1 | tr -d '\\r'; done
kill $n $p; wait $n $p`

const ERROR_PAGE = `mkdir -p /tmp/www && echo perso > /tmp/www/perdu.html
${nginx(' error_page 404 /perdu.html;')}
curl -s -w '%{http_code}\\n' http://127.0.0.1:8080/nulle-part
kill $n; wait $n`

const RFC = 'https://www.rfc-editor.org/rfc'

export const methodesEtCodesDeStatut: DocsPage = {
  projet: 'webserv',
  slug: 'methodes-et-codes-de-statut',
  titre: 'Méthodes et codes de statut',
  intro: `Après cette page, tu sauras ce que veulent dire GET, POST, DELETE et HEAD selon la RFC 9110, ce que dit un code de statut par son premier chiffre, ce que répondent nginx 1.18 et le serveur de Python à une méthode qu'ils ne servent pas, pourquoi un 405 doit porter un en-tête \`Allow\`, ce que rend un \`DELETE\`, et à quoi ressemble une page d'erreur par défaut.`,
  duree: '25 min avec les tests',
  prerequis: { slug: 'requetes-et-reponses-http', titre: 'Requêtes et réponses HTTP' },
  mans: [],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que dit le sujet' },
    {
      type: 'texte',
      texte: `Trois phrases du chapitre IV.1${N}: «${N}You need at least the GET, POST, and DELETE methods.${N}» «${N}Your HTTP response status codes must be accurate.${N}» «${N}Your server must have default error pages if none are provided.${N}» Et, parmi ce que doit permettre le fichier de configuration (IV.3), «${N}Set up default error pages.${N}» et, pour une route, «${N}List of accepted HTTP methods for the route.${N}»`,
    },
    {
      type: 'texte',
      texte: `Le sujet ne donne **aucune liste** de codes. La feuille de correction de juin 2023 [fiche] envoie chercher la liste et ne pardonne pas${N}: «${N}Search for the HTTP response status codes list on the internet. During this evaluation, if any status codes is wrong, don't give any related points.${N}» Elle fait aussi vérifier que «${N}UNKNOWN requests should not result in a crash.${N}» et que «${N}For every test you should receive the appropriate status code.${N}» Vérifie que ces lignes figurent encore sur la fiche de ton intra.`,
    },
    {
      type: 'texte',
      texte: `La liste qui fait foi est la [RFC 9110](${RFC}/rfc9110), «${N}HTTP Semantics${N}» (juin 2022)${N}: §9 pour les méthodes, §15 pour les codes. Cette page montre des codes sur deux originaux, nginx 1.18 et \`python3 -m http.server\`, et les compare à la RFC. Elle ne dit pas quel code rendre dans chaque cas de ton projet${N}: ce choix, tu devras le justifier en citant la RFC.`,
    },

    { type: 'titre', id: 'methodes', texte: 'Une méthode, un sens' },
    {
      type: 'texte',
      texte: `RFC 9110, §9.3.1${N}: «${N}The GET method requests transfer of a current selected representation for the target resource.${N}» §9.3.3${N}: «${N}The POST method requests that the target resource process the representation enclosed in the request according to the resource's own specific semantics.${N}» §9.3.5${N}: «${N}The DELETE method requests that the origin server remove the association between the target resource and its current functionality.${N}» POST ne dit donc pas **quoi** faire du corps${N}: c'est la ressource qui en décide. Ranger un fichier, lancer un CGI, refuser${N}: à toi de dire ce que fait chacune de tes routes.`,
    },
    {
      type: 'texte',
      texte: `§9.2 range les méthodes selon deux propriétés. Sûres${N}: «${N}Request methods are considered "safe" if their defined semantics are essentially read-only${N}», et «${N}the GET, HEAD, OPTIONS, and TRACE methods are defined to be safe${N}». Idempotentes${N}: «${N}A request method is considered "idempotent" if the intended effect on the server of multiple identical requests with that method is the same as the effect for a single such request.${N}» \`DELETE\` l'est, \`POST\` non. Le sujet ne demande ni \`HEAD\` ni \`PUT\`${N}; le tester joint à la fiche, lu dans des copies publiques et non sur l'intra, exige \`PUT\` dans sa mise en place, et ses chaînes mentionnent \`HEAD\`. «${N}Using it is not mandatory${N}», dit le sujet.`,
    },

    { type: 'titre', id: 'classes', texte: 'Un code, une classe' },
    {
      type: 'texte',
      texte: `RFC 9110, §15${N}: «${N}The first digit of the status code defines the class of response. The last two digits do not have any categorization role.${N}» Cinq classes${N}: 1xx «${N}Informational${N}», 2xx «${N}Successful${N}», 3xx «${N}Redirection${N}», 4xx «${N}Client Error${N}» («${N}The request contains bad syntax or cannot be fulfilled${N}»), 5xx «${N}Server Error${N}» («${N}The server failed to fulfill an apparently valid request${N}»). Un client qui ne connaît pas un code se rabat sur sa classe${N}: «${N}a client MUST understand the class of any status code, as indicated by the first digit, and treat an unrecognized status code as being equivalent to the x00 status code of that class.${N}» Un 4xx accuse la requête, un 5xx le serveur${N}: se tromper de classe, c'est se tromper de coupable.`,
    },
    {
      type: 'texte',
      texte: `La phrase qui suit le code n'est qu'un libellé. RFC 9112, §4${N}: «${N}A client SHOULD ignore the reason-phrase content because it is not a reliable channel for information${N}». Le code, lui, est ce que lisent curl et ton correcteur.`,
    },

    { type: 'titre', id: 'head', texte: `HEAD${N}: GET sans le corps` },
    {
      type: 'texte',
      texte: `§9.3.2${N}: «${N}The HEAD method is identical to GET except that the server MUST NOT send content in the response.${N}» nginx 1.18 au premier plan (\`daemon off\`, pour que \`$!\` soit son pid et que la sonde l'attende), sur un dossier qui contient \`index.html\` (\`bonjour\`). Deux requêtes écrites à la main, \`GET /\` puis \`HEAD /\`${N}; \`grep\` retire \`Date\`, \`Last-Modified\` et \`ETag\`, qui changent d'un essai à l'autre, ainsi que \`Server\` et \`Accept-Ranges\`, et \`cat -A\` montre \`^M$\` pour CRLF. La commande arrête nginx en finissant.`,
    },
    {
      type: 'prediction',
      id: 'head-get',
      terminal: 'bash',
      commande: HEAD,
      placeholder: `Que change HEAD dans la réponse${N}? Et Content-Length${N}?`,
      sortie: 'HTTP/1.1 200 OK^M$\nContent-Type: text/html^M$\nContent-Length: 8^M$\nConnection: keep-alive^M$\n^M$\nbonjour$\nHTTP/1.1 200 OK^M$\nContent-Type: text/html^M$\nContent-Length: 8^M$\nConnection: keep-alive^M$\n^M$',
      surligner: ['Content-Length: 8', 'bonjour$'],
      explication: `Mêmes en-têtes, même \`Content-Length: 8\`, mais rien après la ligne vide${N}: la réponse à \`HEAD\` annonce un corps qu'elle n'envoie pas. La RFC le veut ainsi${N}: «${N}The server SHOULD send the same header fields in response to a HEAD request as it would have sent if the request method had been GET.${N}» Le client sait qu'aucun corps ne suit, RFC 9112, §6.3${N}: «${N}Any response to a HEAD request and any response with a 1xx (Informational), 204 (No Content), or 304 (Not Modified) status code is always terminated by the first empty line after the header fields${N}». D'où un raisonnement, tiré de ce passage et non montré au banc${N}: si un serveur envoyait quand même les 8 octets, sur une connexion gardée ouverte, le client les lirait comme le début de la réponse suivante. Le sujet dit «${N}at least${N}» trois méthodes, sans \`HEAD\`${N}; la RFC, §9.1, dit${N}: «${N}All general-purpose servers MUST support the methods GET and HEAD. All other methods are OPTIONAL.${N}» Ton serveur répond-il à \`HEAD\`, et sinon, avec quel code${N}?`,
      verif: { commande: HEAD, attendu: '(?<![\\s\\S])HTTP/1\\.1 200 OK\\^M\\$\\nContent-Type: text/html\\^M\\$\\nContent-Length: 8\\^M\\$\\nConnection: keep-alive\\^M\\$\\n\\^M\\$\\nbonjour\\$\\nHTTP/1\\.1 200 OK\\^M\\$\\nContent-Type: text/html\\^M\\$\\nContent-Length: 8\\^M\\$\\nConnection: keep-alive\\^M\\$\\n\\^M\\$\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'inconnue', texte: 'Une méthode que le serveur ne sert pas' },
    {
      type: 'texte',
      texte: `RFC 9110, §9.1, distingue deux cas${N}: «${N}An origin server that receives a request method that is unrecognized or not implemented SHOULD respond with the 501 (Not Implemented) status code. An origin server that receives a request method that is recognized and implemented, but not allowed for the target resource, SHOULD respond with the 405 (Method Not Allowed) status code.${N}» Et pour le second, §15.5.6${N}: «${N}The origin server MUST generate an Allow header field in a 405 response containing a list of the target resource's currently supported methods.${N}»`,
    },
    {
      type: 'texte',
      texte: `La page [Vue d'ensemble](/comprendre/webserv/vue-ensemble) a envoyé \`POST\` et \`FOO\` à nginx. Cette fois, trois méthodes (\`FOO\`, \`POST\`, \`DELETE\`) vont à nginx 1.18 (port 8080) puis au serveur de Python 3.10 (port 8081), qui servent le même dossier. On garde la ligne de statut et, s'il y en a un, l'en-tête \`Allow\`.`,
    },
    {
      type: 'prediction',
      id: 'methode-inconnue',
      terminal: 'bash',
      commande: INCONNUE,
      placeholder: `Le code de chaque réponse, et un Allow${N}?`,
      sortie: "HTTP/1.1 405 Not Allowed\nHTTP/1.1 405 Not Allowed\nHTTP/1.1 405 Not Allowed\nHTTP/1.0 501 Unsupported method ('FOO')\nHTTP/1.0 501 Unsupported method ('POST')\nHTTP/1.0 501 Unsupported method ('DELETE')",
      surligner: ['405 Not Allowed', "501 Unsupported method ('FOO')"],
      explication: `Deux originaux, deux réponses. nginx 1.18 rend 405 aux trois, sans \`Allow\`. Python rend 501 aux trois${N}: son serveur de fichiers ne sert que \`GET\` et \`HEAD\`, et traite tout le reste comme «${N}not implemented${N}». Aucun des deux ne distingue \`FOO\`, que personne ne connaît, de \`DELETE\`, une méthode de la RFC. Les deux écarts de nginx n'ont pas le même poids${N}: 405 pour \`FOO\` s'écarte d'un **SHOULD** (§9.1)${N}; l'absence d'\`Allow\` dans un 405 s'écarte d'un **MUST** (§15.5.6). Ces constats valent pour nginx 1.18 (2020)${N}: une version récente peut répondre autrement. Le libellé de Python, «${N}Unsupported method ('FOO')${N}», est le sien${N}: seul le code compte.`,
      verif: { commande: INCONNUE, attendu: '(?<![\\s\\S])HTTP/1\\.1 405 Not Allowed\\nHTTP/1\\.1 405 Not Allowed\\nHTTP/1\\.1 405 Not Allowed\\nHTTP/1\\.0 501 Unsupported method \\(\'FOO\'\\)\\nHTTP/1\\.0 501 Unsupported method \\(\'POST\'\\)\\nHTTP/1\\.0 501 Unsupported method \\(\'DELETE\'\\)\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Une question pour ton serveur. Il reçoit \`FOO\`${N}; puis \`PUT\`, que la RFC définit mais que tu n'as peut-être pas écrit${N}; puis \`DELETE\` sur une route qui ne l'accepte pas. Quel code pour chacun, et que mets-tu dans \`Allow\` quand il le faut${N}? La RFC donne des SHOULD et un MUST${N}: lesquels suis-tu, et pourquoi${N}? Et, rappelle la fiche [fiche], «${N}UNKNOWN requests should not result in a crash.${N}»`,
    },

    { type: 'titre', id: 'route', texte: 'Refuser une méthode sur une route' },
    {
      type: 'texte',
      texte: `Le fichier de configuration du sujet doit pouvoir donner, pour une route, la «${N}List of accepted HTTP methods for the route.${N}» nginx a pour cela la directive \`limit_except\`${N}: un \`location /\` qui n'accepte que \`GET\` et refuse le reste (\`deny all\`). C'est la seule directive ajoutée au \`server\` d'une ligne. Trois requêtes${N}: \`GET\`, \`DELETE\`, \`FOO\`.`,
    },
    {
      type: 'prediction',
      id: 'limit-except',
      terminal: 'bash',
      commande: LIMIT,
      placeholder: `405, 403 ou 501${N}?`,
      sortie: 'HTTP/1.1 200 OK\nHTTP/1.1 403 Forbidden\nHTTP/1.1 403 Forbidden',
      surligner: ['403 Forbidden'],
      explication: `\`GET\` passe. \`DELETE\` et même \`FOO\` reçoivent **403**, et non le 405 de l'expérience précédente${N}: \`deny all\` refuse l'accès, et nginx le dit par un 403, quelle que soit la méthode refusée. La RFC définit 403 ainsi (§15.5.4)${N}: «${N}The 403 (Forbidden) status code indicates that the server understood the request but refuses to fulfill it.${N}» Et 405, on l'a vu, pour une méthode «${N}known by the origin server but not supported by the target resource${N}» (§15.5.6). Une route qui n'accepte pas \`DELETE\`${N}: 403 comme nginx 1.18, ou 405 avec \`Allow\` comme la RFC le décrit${N}? La fiche [fiche] demande d'essayer «${N}to delete something with and without permission${N}», sans dire quel code. Ton choix, ton correcteur te demandera de le justifier. La page [Le fichier de configuration](/comprendre/webserv/fichier-de-configuration) étudie les autres directives d'une route.`,
      verif: { commande: LIMIT, attendu: '(?<![\\s\\S])HTTP/1\\.1 200 OK\\nHTTP/1\\.1 403 Forbidden\\nHTTP/1\\.1 403 Forbidden\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'delete', texte: 'DELETE, et ce qu\'il rend' },
    {
      type: 'texte',
      texte: `nginx sert les fichiers en lecture seule${N}; la directive \`dav_methods DELETE\` (module WebDAV) lui fait accepter \`DELETE\`, et c'est la seule ajoutée. Le dossier servi contient \`a.txt\`, et un sous-dossier \`ferme\` en \`chmod 555\` (pas de droit d'écriture), qui contient \`f.txt\`. Trois requêtes${N}: \`DELETE /a.txt\` deux fois, puis \`DELETE /ferme/f.txt\`${N}; pour chaque réponse, la ligne de statut et \`Content-Length\` s'il y en a un. Puis le contenu de \`ferme\`.`,
    },
    {
      type: 'prediction',
      id: 'delete-trois-fois',
      terminal: 'bash',
      commande: DELETE,
      placeholder: `Le premier DELETE, le second, et celui dans le dossier protégé`,
      sortie: 'HTTP/1.1 204 No Content\nHTTP/1.1 404 Not Found Content-Length: 162\nHTTP/1.1 403 Forbidden Content-Length: 162\nf.txt',
      surligner: ['204 No Content', '404 Not Found', '403 Forbidden'],
      explication: `204, puis 404 pour le même fichier, déjà effacé, puis 403${N}: \`f.txt\` est toujours là. Une explication **déduite**, que cette commande ne montre pas${N}: effacer un fichier, c'est modifier le **dossier** qui le contient, et le processus de nginx qui traite les requêtes tourne sous l'utilisateur \`nobody\` (vu avec \`ps\` au banc), qui n'a pas le droit d'écrire dans \`ferme\`. §9.3.5 laisse trois réponses de succès${N}: «${N}If a DELETE method is successfully applied, the origin server SHOULD send${N}» 202 si l'action est seulement acceptée, 204 «${N}if the action has been enacted and no further information is to be supplied${N}», ou 200 avec un corps qui décrit le résultat. Et le 204 n'a pas de \`Content-Length\`, comme l'exige §8.6${N}: «${N}A server MUST NOT send a Content-Length header field in any response with a status code of 1xx (Informational) or 204 (No Content).${N}» Le sujet ne dit pas ce que fait \`DELETE\` sur un dossier, sur un fichier hors de la racine, sur un fichier que ton serveur n'a pas le droit d'effacer${N}: que fait le tien, et quel code rend-il${N}?`,
      verif: { commande: DELETE, attendu: '(?<![\\s\\S])HTTP/1\\.1 204 No Content\\nHTTP/1\\.1 404 Not Found Content-Length: 162\\nHTTP/1\\.1 403 Forbidden Content-Length: 162\\nf\\.txt\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'pages-erreur', texte: 'Les pages d\'erreur par défaut' },
    {
      type: 'texte',
      texte: `Une réponse d'erreur a un corps, pour qu'un humain la lise. RFC 9110, §15.5, pour les 4xx (et la même phrase en §15.6 pour les 5xx)${N}: «${N}Except when responding to a HEAD request, the server SHOULD send a representation containing an explanation of the error situation, and whether it is a temporary or permanent condition.${N}» Le sujet en fait une exigence${N}: des pages d'erreur par défaut, «${N}if none are provided${N}». Ce que rendent nginx 1.18 et Python 3.10, sans aucune configuration d'erreur, pour un fichier absent${N}: le corps entier pour nginx (\`tr -d '\\r'\` retire les CR de ses fins de ligne), les lignes de titre et de texte pour Python.`,
    },
    {
      type: 'prediction',
      id: 'page-defaut',
      terminal: 'bash',
      commande: PAGE_DEFAUT,
      placeholder: `Que contient le corps d'un 404 sans configuration${N}?`,
      sortie: '<html>\n<head><title>404 Not Found</title></head>\n<body>\n<center><h1>404 Not Found</h1></center>\n<hr><center>nginx/1.18.0 (Ubuntu)</center>\n</body>\n</html>\n<title>Error response</title>\n<p>Error code: 404</p>\n<p>Message: File not found.</p>\n<p>Error code explanation: HTTPStatus.NOT_FOUND - Nothing matches the given URI.</p>',
      surligner: ['<title>404 Not Found</title>', '<p>Error code: 404</p>'],
      explication: `Deux pages HTML, écrites par chaque serveur sans qu'on lui ait rien fourni${N}: c'est cela, une page d'erreur par défaut. Chacune répète le code dans son corps${N}; curl, lui, lit celui de la ligne de statut. La page de nginx porte son nom et sa version, celle de Python le message et une explication. La configuration peut en fournir d'autres (\`error_page\` chez nginx, l'onglet Essaie)${N}; sans elle, ton serveur doit en avoir une. D'où vient la tienne, pour chaque code que ton serveur peut rendre${N}? Et si la page prévue par la configuration n'existe pas, ou ne peut pas être lue${N}?`,
      verif: { commande: PAGE_DEFAUT, attendu: '(?<![\\s\\S])<html>\\n<head><title>404 Not Found</title></head>\\n<body>\\n<center><h1>404 Not Found</h1></center>\\n<hr><center>nginx/1\\.18\\.0 \\(Ubuntu\\)</center>\\n</body>\\n</html>\\n<title>Error response</title>\\n<p>Error code: 404</p>\\n<p>Message: File not found\\.</p>\\n<p>Error code explanation: HTTPStatus\\.NOT_FOUND - Nothing matches the given URI\\.</p>\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Les textes.** [RFC 9110](${RFC}/rfc9110)${N}: §9.1 (méthodes, 501 et 405), §9.2 (méthodes sûres et idempotentes), §9.3 (GET, HEAD, POST, DELETE), §8.6 (\`Content-Length\`), §10.2.1 (\`Allow\`), §15 (les codes, classe par classe). [RFC 9112](${RFC}/rfc9112), §4, pour la ligne de statut. MDN tient une [liste commentée des codes](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status), pratique pour s'y retrouver${N}; la RFC fait foi. Pour nginx, la [documentation du module core](https://nginx.org/en/docs/http/ngx_http_core_module.html) décrit \`limit_except\` et \`error_page\`.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'minuscules', texte: 'Une méthode en minuscules' },
    {
      type: 'texte',
      texte: `RFC 9110, §9.1${N}: «${N}The method token is case-sensitive${N}». \`get\` n'est donc pas \`GET\`. La même requête, \`get / HTTP/1.1\`, à nginx 1.18 puis à Python 3.10.`,
    },
    {
      type: 'prediction',
      id: 'get-minuscules',
      terminal: 'bash',
      commande: MINUSCULES,
      placeholder: `Les deux serveurs rendent-ils le même code${N}?`,
      sortie: "HTTP/1.1 400 Bad Request\nHTTP/1.0 501 Unsupported method ('get')",
      surligner: ['400 Bad Request', "501 Unsupported method ('get')"],
      explication: `nginx 1.18 rend 400${N}: il refuse la ligne de requête elle-même. Python la lit, ne trouve pas de méthode \`get\` parmi celles qu'il sert, et rend 501. L'un accuse la syntaxe, l'autre une méthode non implémentée${N}: la RFC définit une méthode comme un «${N}token${N}», et \`get\` en est un. Lequel des deux suis-tu, et sauras-tu dire pourquoi${N}?`,
      verif: { commande: MINUSCULES, attendu: '(?<![\\s\\S])HTTP/1\\.1 400 Bad Request\\nHTTP/1\\.0 501 Unsupported method \\(\'get\'\\)\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'page-perso', texte: 'Une page d\'erreur personnalisée' },
    {
      type: 'texte',
      texte: `nginx avec une seule directive en plus, \`error_page 404 /perdu.html\`${N}: pour un 404, il sert le fichier \`perdu.html\` (qui contient \`perso\`). curl affiche le corps, puis le code reçu.`,
    },
    {
      type: 'prediction',
      id: 'error-page',
      terminal: 'bash',
      commande: ERROR_PAGE,
      placeholder: `Le corps est un vrai fichier, servi avec succès${N}: quel code${N}?`,
      sortie: 'perso\n404',
      surligner: ['404'],
      explication: `Le corps vient d'un fichier qui existe, mais le code reste **404**${N}: la page personnalisée change ce que l'humain lit, pas ce que la réponse dit. Un serveur qui servirait \`perdu.html\` avec \`200 OK\` dirait à curl, et à tout client, que l'adresse existe. Le correcteur [fiche] fait justement «${N}Setup default error page (try to change the error 404).${N}» La directive \`error_page\` et les autres réglages d'une route sont dans la page [Le fichier de configuration](/comprendre/webserv/fichier-de-configuration).`,
      verif: { commande: ERROR_PAGE, attendu: '(?<![\\s\\S])perso\\n404\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'papier', texte: `Sur papier, quel code${N}?` },
    {
      type: 'texte',
      texte: `Pour chaque situation, écris le code que rendrait **ton** serveur, la section de la RFC 9110 qui le justifie, et, si cette page l'a montré, ce que rend nginx 1.18. Quand tu hésites entre deux codes, écris les deux et ce qui te ferait choisir. Fais-le avant de coder.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'A', texte: `\`PATCH /index.html\`${N}: ton serveur n'implémente pas \`PATCH\`.` },
        { titre: 'B', texte: `\`POST /images/\` sur une route que ta configuration limite à \`GET\`. Si ton code est 405, que mets-tu dans \`Allow\`${N}?` },
        { titre: 'C', texte: `\`DELETE /uploads/photo.png\`, effacée avec succès. Et la même requête, juste après${N}?` },
        { titre: 'D', texte: `\`DELETE /uploads/\`${N}: la cible est un dossier.` },
        { titre: 'E', texte: `\`HEAD /absent\`${N}: le fichier n'existe pas. Envoies-tu ta page d'erreur${N}?` },
        { titre: 'F', texte: `\`GET /absent\`, et la page d'erreur que donne ta configuration n'existe pas non plus.` },
      ],
    },

    { type: 'titre', id: 'ton-serveur', texte: 'Sur ton propre serveur' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Une méthode inconnue', texte: `\`printf 'FOO / HTTP/1.1\\r\\nHost: x\\r\\n\\r\\n' | nc -N 127.0.0.1 8080\`${N}: quel code, et ton serveur répond-il encore à la requête suivante${N}?` },
        { titre: 'Une méthode refusée', texte: `Une route limitée à \`GET\`, puis \`curl -i -X DELETE\` dessus${N}: le code est-il celui que tu as écrit sur papier${N}? Si c'est 405, l'en-tête \`Allow\` est-il là, avec les bonnes méthodes${N}?` },
        { titre: 'HEAD contre GET', texte: `\`curl -sI\` puis \`curl -si\` sur la même page${N}: mêmes en-têtes, même \`Content-Length\`${N}? Avec \`nc\`, vérifie qu'aucun octet ne suit la ligne vide de la réponse à \`HEAD\`.` },
        { titre: 'DELETE deux fois', texte: `\`curl -i -X DELETE\` sur un fichier, deux fois. Puis dans un dossier en \`chmod 555\`. Les trois codes sont-ils ceux que tu avais prévus${N}?` },
        { titre: 'Sans page d\'erreur', texte: `Retire toute page d'erreur de ta configuration et demande une adresse absente${N}: un corps HTML arrive-t-il, avec un \`Content-Length\` juste${N}?` },
      ],
    },
  ],
  verifie: [
    {
      question: `Une réponse 405 (Method Not Allowed). Que doit-elle contenir selon la RFC 9110${N}?`,
      options: [
        `Un en-tête \`Allow\` qui liste les méthodes de la ressource`,
        `Un en-tête \`Location\` vers une autre route`,
        `Rien de particulier${N}: le code suffit`,
      ],
      bonne: 0,
      explication: `§15.5.6${N}: «${N}The origin server MUST generate an Allow header field in a 405 response containing a list of the target resource's currently supported methods.${N}» nginx 1.18 ne le fait pas${N}: c'est un écart à un MUST.`,
      revoir: 'inconnue',
    },
    {
      question: `Que conseille la RFC 9110 pour une méthode que le serveur ne connaît pas, comme \`FOO\`${N}?`,
      options: [
        `400 (Bad Request)`,
        `405 (Method Not Allowed)`,
        `501 (Not Implemented)`,
      ],
      bonne: 2,
      explication: `§9.1${N}: «${N}unrecognized or not implemented SHOULD respond with the 501 (Not Implemented) status code${N}». Python 3.10 rend 501${N}; nginx 1.18 rend 405, un écart à ce SHOULD.`,
      revoir: 'inconnue',
    },
    {
      question: `nginx répond à \`HEAD /\` pour un fichier de 8 octets. Que contient sa réponse${N}?`,
      options: [
        `\`Content-Length: 0\` et aucun corps`,
        `\`Content-Length: 8\` et aucun corps`,
        `\`Content-Length: 8\` et les 8 octets`,
      ],
      bonne: 1,
      explication: `Les mêmes en-têtes qu'un \`GET\`, sans le corps${N}: «${N}the server MUST NOT send content in the response${N}» (§9.3.2), et il «${N}SHOULD send the same header fields${N}».`,
      revoir: 'head',
    },
    {
      question: `Une réponse 204 (No Content) peut-elle porter un \`Content-Length\`${N}?`,
      options: [
        `Oui, \`Content-Length: 0\``,
        `Oui, si le serveur le souhaite`,
        `Non, la RFC l'interdit`,
      ],
      bonne: 2,
      explication: `§8.6${N}: «${N}A server MUST NOT send a Content-Length header field in any response with a status code of 1xx (Informational) or 204 (No Content).${N}» Le 204 du \`DELETE\` de nginx n'en a pas.`,
      revoir: 'delete',
    },
    {
      question: `Un client reçoit un code qu'il ne connaît pas, 471. Comment doit-il le traiter${N}?`,
      options: [
        `Comme un 400, le x00 de sa classe`,
        `Comme une réponse invalide, à rejeter`,
        `Comme un 200, puisque la réponse est arrivée`,
      ],
      bonne: 0,
      explication: `§15${N}: un client «${N}MUST understand the class of any status code${N}» et traite un code inconnu comme le x00 de sa classe. 4xx${N}: une erreur du client.`,
      revoir: 'classes',
    },
  ],
  defi: `Ton correcteur te demande d'ajouter à chaque réponse 405 de ton serveur un en-tête \`Allow\` qui liste les méthodes de la route demandée. Fais-le sans IA, et chronomètre-toi. Puis vérifie avec \`curl -i -X DELETE\` sur une route limitée à \`GET\`${N}: la liste est-elle juste, et sur une route qui accepte tout${N}?`,
  precedent: { slug: 'requetes-et-reponses-http', titre: 'Requêtes et réponses HTTP' },
  suivant: { slug: 'fichier-de-configuration', titre: 'Le fichier de configuration' },
}
