// Page « CGI » : matiere dans docs/ressources/webserv-carte.md, concept 8, section 2.3 (CGI) et decision 5.B.4 ; sorties de l'image amd64 du banc (Python 3.10.12, php-cgi 8.1.2, curl 7.81.0), --network none.
// Anti-corrige (5.B.1, relecture stricte) : aucun lancement de CGI assemble, ni en code, ni en pseudo-code, ni en prose ; les appels systeme ne sont que cites (renvoi a minishell). Aucun script ne liste l'environnement.
// Originaux : un script jouet appele a la main avec env -i ; php-cgi lance a la main, sur la base SCRIPT_FILENAME seule, une variable etudiee a la fois ; python3 -m http.server --cgi (au banc, Python 3.10).
// Restent des questions : construire l'environnement, ou mettre le corps, savoir que le CGI a fini, que faire d'un CGI qui ne finit pas, ou executer le script.
// Sondes (modele : requetes-et-reponses-http) : un port (8131 a 8137) et un dossier (/tmp/cgi<port>, vide au debut) par commande ; Python attendu par son pid, arrete en fin de commande ; ses CGI tournent sous nobody, d'ou pkill -u nobody.
import type { DocsPage } from '../../../partage/docs.js'

const N = '\u00a0' // espace insecable avant : ; ? ! » et apres «
const exacte = (s: string) => '(?<![\\s\\S])' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*(?![\\s\\S])' // sortie exacte, ancree aux deux bouts

// Un dossier par port, lisible par nobody (mkdir -p le cree en 755) ; chaque script est un heredoc ; Python sert ./cgi-bin.
const dossier = (port: number) => `rm -rf /tmp/cgi${port} && mkdir -p /tmp/cgi${port}/cgi-bin && cd /tmp/cgi${port}`
const script = (chemin: string, lignes: string) => `cat > ${chemin} <<'F'\n#!/bin/sh\n${lignes}\nF\nchmod 755 ${chemin}`
const python = (port: number) => `python3 -m http.server --cgi --bind 127.0.0.1 ${port} > /dev/null 2>&1 & p=$!
until ss -ltnp | grep -q "pid=$p,"; do kill -0 $p || break; done`
const FIN = 'pkill -u nobody; kill $p; wait $p 2>/dev/null'
const ENTETE = `printf 'Content-Type: text/plain\\n\\n'`

const JOUET = `cd "$(mktemp -d)"
${script('bonjour.sh', `${ENTETE}\necho "methode=$REQUEST_METHOD"`)}
env -i REQUEST_METHOD=GET ./bonjour.sh | cat -A`
const S_JOUET = 'Content-Type: text/plain$\n$\nmethode=GET$'
const URL = `${dossier(8131)}
${script('cgi-bin/url.sh', `${ENTETE}\necho "SCRIPT_NAME=$SCRIPT_NAME PATH_INFO=$PATH_INFO QUERY_STRING=$QUERY_STRING"`)}
${python(8131)}
for u in /cgi-bin/url.sh '/cgi-bin/url.sh/a/b?x=1' '/cgi-bin/url.sh/a%20b?x=%20'; do curl -s "http://127.0.0.1:8131$u"; done
${FIN}`
const S_URL = 'SCRIPT_NAME=/cgi-bin/url.sh PATH_INFO= QUERY_STRING=\nSCRIPT_NAME=/cgi-bin/url.sh PATH_INFO=/a/b QUERY_STRING=x=1\nSCRIPT_NAME=/cgi-bin/url.sh PATH_INFO=/a b QUERY_STRING=x=%20'
const EN_TETES = `${dossier(8132)}
${script('cgi-bin/http.sh', `${ENTETE}\nenv | grep '^HTTP_' | sort`)}
${python(8132)}
curl -s -H 'X-Essai: oui' -H 'Accept-Language: fr' http://127.0.0.1:8132/cgi-bin/http.sh
${FIN}`
const S_EN_TETES = 'HTTP_ACCEPT=*/*\nHTTP_COOKIE=\nHTTP_REFERER=\nHTTP_USER_AGENT=curl/7.81.0'
// php-cgi : la base est SCRIPT_FILENAME seul ; chaque essai suivant ajoute une variable, celle qu'on etudie. Pas d'essai QUERY_STRING : avec les autres, il redonnerait l'invocation minimale.
const PHP = `mkdir -p /tmp/php1 && printf '%s\\n' '<?php echo "bonjour\\n";' > /tmp/php1/b.php
env -i SCRIPT_FILENAME=/tmp/php1/b.php php-cgi | cat -A`
const S_PHP = 'Content-type: text/html; charset=UTF-8^M$\n^M$\nbonjour$'
const REDIRECT = `mkdir -p /tmp/php2 && printf '%s\\n' '<?php echo "bonjour\\n";' > /tmp/php2/b.php
env -i SCRIPT_FILENAME=/tmp/php2/b.php REQUEST_METHOD=GET php-cgi | head -1`
const S_REDIRECT = '<b>Security Alert!</b> The PHP CGI cannot be accessed directly.'
const CORPS = `mkdir -p /tmp/php3 && printf '%s\\n' '<?php echo "corps=[", file_get_contents("php://input"), "]\\n";' > /tmp/php3/c.php
printf 'a=42' | env -i SCRIPT_FILENAME=/tmp/php3/c.php php-cgi | tail -1
printf 'a=42' | env -i SCRIPT_FILENAME=/tmp/php3/c.php CONTENT_LENGTH=4 php-cgi | tail -1
printf 'a=42' | env -i SCRIPT_FILENAME=/tmp/php3/c.php CONTENT_LENGTH=2 php-cgi | tail -1`
const S_CORPS = 'corps=[]\ncorps=[a=42]\ncorps=[a=]'
// eof.sh lit jusqu'a EOF, qui ne vient pas : curl coupe a 2 s ; on verifie ce qu'il a recu (rien) et son code, jamais la duree.
const EOF_ENTREE = `${dossier(8133)}
${script('cgi-bin/longueur.sh', `${ENTETE}\nhead -c "$CONTENT_LENGTH"; echo`)}
${script('cgi-bin/eof.sh', `${ENTETE}\nwc -c`)}
${python(8133)}
for s in longueur eof; do curl -s --max-time 2 -d abc http://127.0.0.1:8133/cgi-bin/$s.sh; echo "curl exit $?"; done
${FIN}`
const S_EOF_ENTREE = 'abc\ncurl exit 0\ncurl exit 28'
const STATUS = `env -i SCRIPT_FILENAME=/tmp/absent.php php-cgi | cat -A
${dossier(8134)}
${script('cgi-bin/st.sh', `printf 'Status: 404 Not Found\\nContent-Type: text/plain\\n\\nabsent\\n'`)}
${python(8134)}
curl -si http://127.0.0.1:8134/cgi-bin/st.sh | tr -d '\\r' | grep -v '^Date:'
${FIN}`
const S_STATUS = 'Status: 404 Not Found^M$\nContent-type: text/html; charset=UTF-8^M$\n^M$\nHTTP/1.0 200 Script output follows\nServer: SimpleHTTP/0.6 Python/3.10.12\nStatus: 404 Not Found\nContent-Type: text/plain\n\nabsent'
// Le sleep en fond garde la sortie du script ouverte. La sonde attend la fin du script (fichier statut) ; cat ne peut pas avoir fini avant le pkill.
const FIN_SORTIE = `cd "$(mktemp -d)"
${script('fils.sh', `${ENTETE}\necho fini\nsleep 60 &`)}
(./fils.sh; echo "fils.sh: exit $?" > statut) | cat > recu & c=$!
until [ -s statut ]; do :; done
cat statut; kill -0 $c && echo "cat attend encore"
pkill -x sleep; wait $c; echo "cat: exit $?"; cat -A recu`
const S_FIN_SORTIE = 'fils.sh: exit 0\ncat attend encore\ncat: exit 0\nContent-Type: text/plain$\n$\nfini$'
// La ligne de statut de Python part avant que le script ne tourne : c'est la seule chose recue. Le script tourne encore apres curl (un process de nobody).
const BOUCLE = `${dossier(8135)}
${script('cgi-bin/boucle.sh', 'while :; do :; done')}
${python(8135)}
curl -s -o /dev/null -w '%{http_code}, %{size_download} octets de corps' --max-time 2 http://127.0.0.1:8135/cgi-bin/boucle.sh; echo ", curl exit $?"
pgrep -c -u nobody
${FIN}`
const S_BOUCLE = '200, 0 octets de corps, curl exit 28\n1'
const REPERTOIRE = `${dossier(8136)}
${script('cgi-bin/pwd.sh', `${ENTETE}\npwd`)}
printf '%s\\n' '<?php echo getcwd(), "\\n";' > cgi-bin/pwd.php
${python(8136)}
curl -s http://127.0.0.1:8136/cgi-bin/pwd.sh
cd / && env -i SCRIPT_FILENAME=/tmp/cgi8136/cgi-bin/pwd.php php-cgi | tail -1
${FIN}`
const S_REPERTOIRE = '/tmp/cgi8136\n/tmp/cgi8136/cgi-bin'
const ECHEC = `${dossier(8137)}
${script('cgi-bin/echec.sh', 'exit 1')}
${python(8137)}
curl -s -o /dev/null -w '%{http_code}, %{size_download} octets de corps\\n' http://127.0.0.1:8137/cgi-bin/echec.sh
${FIN}`
const S_ECHEC = '200, 0 octets de corps'

const RFC = 'https://www.rfc-editor.org/rfc/rfc3875'

export const cgi: DocsPage = {
  projet: 'webserv',
  slug: 'cgi',
  titre: 'CGI',
  intro: `Après cette page, tu sauras ce que la RFC 3875 appelle un CGI${N}: un programme qui reçoit la requête par son environnement et son entrée standard, et rend sa réponse sur sa sortie standard. Tu auras vu \`PATH_INFO\`, \`QUERY_STRING\`, \`CONTENT_LENGTH\`, l'en-tête \`Status:\`, ce que demande php-cgi (\`REDIRECT_STATUS\`), où finit une sortie, et ce que fait la référence de Python d'un CGI qui ne finit pas. Comment ton serveur lance le sien reste à concevoir.`,
  duree: '30 min avec les tests',
  prerequis: { slug: 'requetes-et-reponses-http', titre: 'Requêtes et réponses HTTP' },
  mans: [],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que dit le sujet' },
    {
      type: 'texte',
      texte: `Chapitre IV.3, parmi les règles d'une route${N}: «${N}Execution of CGI, based on file extension (for example .php).${N}» Parmi les remarques qui suivent${N}: «${N}Have a careful look at the environment variables involved in the web server-CGI communication. The full request and arguments provided by the client must be available to the CGI.${N}» «${N}Just remember that, for chunked requests, your server needs to un-chunk them, the CGI will expect EOF as the end of the body.${N}» «${N}The same applies to the output of the CGI. If no content_length is returned from the CGI, EOF will mark the end of the returned data.${N}» «${N}The CGI should be run in the correct directory for relative path file access.${N}» «${N}Your server should support at least one CGI (php-CGI, Python, and so forth).${N}» Et au chapitre IV.1${N}: «${N}You can't use fork for anything other than CGI (like PHP, or Python, and so forth).${N}»`,
    },
    {
      type: 'texte',
      texte: `La feuille de correction de juin 2023 [fiche] fait tester le CGI «${N}with the "GET" and "POST" methods${N}», puis${N}: «${N}You need to test with files containing errors to see if the error handling works properly. You can use a script containing an infinite loop or an error${N}» et «${N}The server should never crash and an error should be visible in case of a problem.${N}» Vérifie ces lignes sur la fiche de ton intra.`,
    },
    {
      type: 'texte',
      texte: `Le texte de référence est la [RFC 3875](${RFC}) (CGI 1.1, 2004). La liste des fonctions du sujet contient \`execve\`, \`pipe\`, \`dup2\`, \`fork\`, \`chdir\`, \`waitpid\` et \`kill\`${N}; minishell en a déjà fait pratiquer la plupart ([Processes, fork et wait](/comprendre/minishell/processes), [execve](/comprendre/minishell/execve), [File descriptors et pipes](/comprendre/minishell/pipes), [Redirections et dup2](/comprendre/minishell/redirections)). Cette page ne les montre pas et ne les assemble pas. L'interface CGI se lit ici sur des originaux${N}: un script jouet lancé à la main avec \`env -i\` (qui vide l'environnement), \`php-cgi\` lancé à la main, et le serveur de Python, \`python3 -m http.server --cgi\`, **au banc (Python 3.10)**${N}: sa documentation 3.13 l'annonce «${N}Deprecated since version 3.13, will be removed in version 3.15${N}». Au banc, où il tourne en root, ce serveur lance ses scripts sous l'utilisateur \`nobody\` («${N}CGI scripts will be run with UID of user nobody${N}»)${N}: d'où les dossiers lisibles par tous, et \`pkill -u nobody\` en fin de commande.`,
    },

    { type: 'titre', id: 'canaux', texte: `Trois canaux${N}: environnement, entrée, sortie` },
    {
      type: 'texte',
      texte: `RFC 3875, §4${N}: «${N}Information about a request comes from two different sources; the request meta-variables and any associated message-body.${N}» Sous Unix, §7.2${N}: «${N}Meta-variables are passed to the script in identically named environment variables.${N}» Le corps, §4.2${N}: «${N}unless defined otherwise, this will be by reading the 'standard input' file descriptor or file handle.${N}» La réponse, §6.1${N}: «${N}Unless defined otherwise, this will be via the 'standard output' file descriptor.${N}» Un script de trois lignes, lancé à la main avec une seule variable, \`REQUEST_METHOD\`. \`cat -A\` montre les fins de ligne (\`$\` pour LF, \`^M\` pour CR).`,
    },
    {
      type: 'prediction',
      id: 'jouet',
      terminal: 'bash',
      commande: JOUET,
      placeholder: `Y a-t-il une ligne de statut, et comment finissent les lignes${N}?`,
      sortie: S_JOUET,
      surligner: ['Content-Type: text/plain$', 'methode=GET$'],
      explication: `Pas de \`HTTP/1.1 200 OK\`${N}: un CGI n'écrit pas de ligne de statut. §6.2${N}: «${N}The response comprises a message-header and a message-body, separated by a blank line.${N}» Des en-têtes CGI, une ligne vide, le corps. Et les lignes finissent par LF seul, §7.2${N}: «${N}The newline (NL) sequence is LF; servers should also accept CR LF as a newline.${N}» Côté client, HTTP veut CRLF${N}: §6.3.4, «${N}The server MUST translate the header data from the CGI header syntax to the HTTP header syntax if these differ.${N}» Le script ne voit que ce qu'on lui a donné${N}: avec \`env -i\`, une seule variable.`,
      verif: { commande: JOUET, attendu: exacte(S_JOUET) },
    },

    { type: 'titre', id: 'url', texte: `De l'URL aux variables` },
    {
      type: 'texte',
      texte: `§3.2${N}: «${N}For any particular request, the server will identify all or a leading part of this path with an individual script, thus placing the script at a particular point in the path hierarchy. The remainder of the path, if any, is a resource or sub-resource identifier to be interpreted by the script.${N}» Python reconnaît ses scripts à leur dossier, \`cgi-bin\`${N}; le sujet, lui, parle d'extension. Le script \`url.sh\` affiche trois variables, pour trois URL.`,
    },
    {
      type: 'prediction',
      id: 'url-variables',
      terminal: 'bash',
      commande: URL,
      placeholder: `Que vaut PATH_INFO pour /cgi-bin/url.sh/a/b${N}? Et %20${N}?`,
      sortie: S_URL,
      surligner: ['PATH_INFO=/a/b', 'PATH_INFO=/a b', 'QUERY_STRING=x=%20'],
      explication: `\`SCRIPT_NAME\` désigne le script, et rien d'autre (§4.1.13, «${N}No PATH_INFO segment (see section 4.1.5) is included in the SCRIPT_NAME value.${N}»). \`PATH_INFO\`, §4.1.5, «${N}is derived from the portion of the URI path hierarchy following the part that identifies the script itself.${N}» Il est décodé («${N}Unlike a URI path, the PATH_INFO is not URL-encoded${N}»)${N}: \`%20\` y devient une espace. \`QUERY_STRING\`, lui, reste encodé (§4.1.7, «${N}contains a URL-encoded search or parameter string${N}»), et il est défini même vide${N}: «${N}The server MUST set this variable; if the Script-URI does not include a query component, the QUERY_STRING MUST be defined as an empty string ("").${N}» Avec une règle par extension, où ton serveur coupe-t-il \`/app/a.py/b.py\`${N}?`,
      verif: { commande: URL, attendu: exacte(S_URL) },
    },

    { type: 'titre', id: 'en-tetes', texte: 'Les en-têtes de la requête' },
    {
      type: 'texte',
      texte: `«${N}The full request and arguments provided by the client must be available to the CGI${N}», dit le sujet. Pour les en-têtes, §4.1.18${N}: «${N}Meta-variables with names beginning with "HTTP_" contain values read from the client request header fields, if the protocol used is HTTP. The HTTP header field name is converted to upper case, has all occurrences of "-" replaced with "_" and has "HTTP_" prepended to give the meta-variable name.${N}» curl envoie à Python deux en-têtes de plus, \`X-Essai\` et \`Accept-Language\`${N}; le script n'affiche que les variables \`HTTP_\`.`,
    },
    {
      type: 'prediction',
      id: 'variables-http',
      terminal: 'bash',
      commande: EN_TETES,
      placeholder: `Trouves-tu HTTP_X_ESSAI${N}?`,
      sortie: S_EN_TETES,
      surligner: ['HTTP_USER_AGENT=curl/7.81.0', 'HTTP_COOKIE='],
      explication: `Ni \`HTTP_X_ESSAI\`, ni \`HTTP_ACCEPT_LANGUAGE\`, ni même \`HTTP_HOST\`${N}: Python 3.10 ne passe que quelques en-têtes, et deux d'entre eux vides alors que curl ne les a pas envoyés. La RFC le permet en partie («${N}The server is not required to create meta-variables for all the header fields that it receives.${N}»), mais elle demande aussi, dans la même section, «${N}The server SHOULD set meta-variables specific to the protocol and scheme for the request.${N}» La référence n'est pas complète${N}: le sujet, lui, veut toute la requête («${N}The full request${N}»).`,
      verif: { commande: EN_TETES, attendu: exacte(S_EN_TETES) },
    },
    {
      type: 'texte',
      texte: `Première question pour ton serveur${N}: comment construit-il l'environnement de son CGI${N}? Quelles variables, tirées de quelle partie de la requête ou de la configuration, et sous quelle forme \`execve\` les attend-il${N}? La RFC les définit une à une, de §4.1.1 à §4.1.18${N}; cette page n'en dresse pas la liste, et ton choix, tu le justifieras en soutenance.`,
    },

    { type: 'titre', id: 'php-cgi', texte: 'php-cgi lancé à la main' },
    {
      type: 'texte',
      texte: `\`php-cgi\` est le CGI de PHP, celui que le sujet cite («${N}php-CGI${N}»). Au banc, une variable lui suffit pour trouver son script${N}: \`SCRIPT_FILENAME\`, qui est à lui, pas à la RFC. Le script \`b.php\` affiche \`bonjour\`. Sur cette base, chaque essai suivant n'ajoute qu'une variable. D'abord \`REQUEST_METHOD\`, que la RFC exige (§4.1.12, «${N}The REQUEST_METHOD meta-variable MUST be set${N}»), seule en plus de la base.`,
    },
    {
      type: 'prediction',
      id: 'php-base',
      terminal: 'bash',
      commande: PHP,
      placeholder: `php-cgi finit-il ses lignes comme le script jouet${N}?`,
      sortie: S_PHP,
      surligner: ['^M$'],
      explication: `php-cgi répond comme le jouet, en-têtes CGI, ligne vide, corps, mais ses en-têtes finissent par CRLF (\`^M$\`)${N}: ton serveur reçoit l'une ou l'autre forme, et la RFC lui demande d'accepter les deux. \`Content-type\` a un t minuscule${N}: §6.3, «${N}The field-name is not case sensitive.${N}»`,
      verif: { commande: PHP, attendu: exacte(S_PHP) },
    },
    {
      type: 'prediction',
      id: 'redirect-status',
      terminal: 'bash',
      commande: REDIRECT,
      placeholder: `REQUEST_METHOD seul${N}: php-cgi exécute-t-il le script${N}?`,
      sortie: S_REDIRECT,
      surligner: ['Security Alert!'],
      explication: `Avec \`REQUEST_METHOD\`, php-cgi se croit lancé par un serveur, et refuse (\`Security Alert!\`). La suite du message, coupée ici par \`head -1\`, explique qu'il a été compilé avec «${N}force-cgi-redirect enabled${N}» et ne sert une page que si \`REDIRECT_STATUS\` est là (réglage \`cgi.force_redirect\`, à \`On\` au banc d'après \`php-cgi -i\`). \`REDIRECT_STATUS\` ne vient pas de la RFC 3875${N}: c'est une exigence de php-cgi. Si tu choisis php-cgi, c'est le premier piège${N}; un CGI en Python ou en shell ne le demande pas.`,
      verif: { commande: REDIRECT, attendu: exacte(S_REDIRECT) },
    },

    { type: 'titre', id: 'corps', texte: `Le corps, sur l'entrée standard` },
    {
      type: 'texte',
      texte: `§4.2${N}: «${N}A request-body is supplied with the request if the CONTENT_LENGTH is not NULL.${N}» Et${N}: «${N}the script MUST NOT attempt to read more than CONTENT_LENGTH bytes, even if more data is available.${N}» Trois fois le même corps, \`a=42\` (4 octets), sur l'entrée de php-cgi${N}: sans \`CONTENT_LENGTH\`, avec 4, avec 2. Le script \`c.php\` affiche ce que PHP a lu.`,
    },
    {
      type: 'prediction',
      id: 'content-length',
      terminal: 'bash',
      commande: CORPS,
      placeholder: `Sans CONTENT_LENGTH, php-cgi lit-il les 4 octets${N}?`,
      sortie: S_CORPS,
      surligner: ['corps=[]', 'corps=[a=42]', 'corps=[a=]'],
      explication: `Sans \`CONTENT_LENGTH\`, rien${N}: les 4 octets sont sur l'entrée, php-cgi ne les lit pas. Avec 2, il en lit 2. C'est \`CONTENT_LENGTH\` qui dit combien lire, pas l'entrée. Pour un corps \`chunked\`, la RFC ajoute (§4.2)${N}: «${N}As transfer-codings are not supported on the request-body, the server MUST remove any such codings from the message-body, and recalculate the CONTENT_LENGTH.${N}» Le sujet dit la même chose («${N}your server needs to un-chunk them${N}»), et ajoute l'EOF.`,
      verif: { commande: CORPS, attendu: exacte(S_CORPS) },
    },
    {
      type: 'texte',
      texte: `L'EOF, la RFC ne l'exige pas${N}: «${N}The server MAY signal an end-of-file condition after CONTENT_LENGTH bytes have been read or it MAY supply extension data.${N}» Le sujet, si («${N}the CGI will expect EOF as the end of the body${N}»). Deux scripts sous Python, le même \`POST\` de 3 octets${N}: \`longueur.sh\` lit \`CONTENT_LENGTH\` octets, \`eof.sh\` compte les octets jusqu'à la fin de son entrée (\`wc -c\`). curl a deux secondes de patience.`,
    },
    {
      type: 'prediction',
      id: 'eof-entree',
      terminal: 'bash',
      commande: EOF_ENTREE,
      placeholder: `eof.sh répond-il 3${N}?`,
      sortie: S_EOF_ENTREE,
      surligner: ['curl exit 0', 'curl exit 28'],
      explication: `\`longueur.sh\` rend \`abc\`. \`eof.sh\` ne rend rien${N}: au banc, Python 3.10 ne lui donne pas d'EOF après le corps, et curl abandonne (28, «${N}Operation timeout${N}»). Un CGI écrit comme \`eof.sh\` viole la RFC, mais c'est celui que décrit le sujet. Deuxième question${N}: où ton serveur met-il le corps pour que le CGI le lise, et quand${N}? Le sujet range les pipes avec les sockets, chapitre IV.1${N}: «${N}I/O that can wait for data (sockets, pipes/FIFOs, etc.) must be non-blocking and driven by a single poll() (or equivalent).${N}» et en exempte les fichiers ordinaires («${N}Regular disk files are exempt.${N}»). Si c'est un pipe, que fait ton serveur d'un corps plus gros que ce qu'il accepte d'un coup, ou d'un CGI qui ne lit pas son entrée${N}? Et dans tous les cas, comment le CGI reçoit-il son EOF${N}?`,
      verif: { commande: EOF_ENTREE, attendu: exacte(S_EOF_ENTREE) },
    },

    { type: 'titre', id: 'status', texte: `Le code de la réponse${N}: Status` },
    {
      type: 'texte',
      texte: `§6.2.1${N}: «${N}The script MUST return a Content-Type header field. A Status header field is optional, and status 200 'OK' is assumed if it is omitted.${N}» §6.3.3${N}: «${N}The Status header field contains a 3-digit integer result code that indicates the level of success of the script's attempt to handle the request.${N}» php-cgi sur un script qui n'existe pas, puis, sous Python, \`st.sh\`, qui répond lui-même \`Status: 404 Not Found\` (ligne \`Date\` retirée).`,
    },
    {
      type: 'prediction',
      id: 'status-404',
      terminal: 'bash',
      commande: STATUS,
      placeholder: `Quel code curl reçoit-il de Python${N}: 200 ou 404${N}?`,
      sortie: S_STATUS,
      surligner: ['Status: 404 Not Found^M$', 'HTTP/1.0 200 Script output follows', 'Status: 404 Not Found'],
      explication: `php-cgi choisit son code par \`Status:\`, sans ligne de statut. Python, lui, envoie 200 avant même de lancer le script, et passe la ligne \`Status:\` au client comme un en-tête quelconque${N}: le client reçoit 200 pour une page absente. Sa documentation le dit${N}: «${N}CGI scripts run by the CGIHTTPRequestHandler class cannot execute redirects (HTTP code 302), because code 200 (script output follows) is sent prior to execution of the CGI script. This pre-empts the status code.${N}» La RFC range \`Status\` parmi les champs que le serveur interprète, §6.3${N}: «${N}The response header fields are either CGI or extension header fields to be interpreted by the server, or protocol-specific header fields to be included in the response returned to the client.${N}» Que fait ton serveur de \`Status:\`, d'une sortie sans \`Content-Type\`, d'en-têtes finis par LF${N}?`,
      verif: { commande: STATUS, attendu: exacte(S_STATUS) },
    },

    { type: 'titre', id: 'fin', texte: `Quand le CGI a-t-il fini${N}?` },
    {
      type: 'texte',
      texte: `Le sujet${N}: «${N}If no content_length is returned from the CGI, EOF will mark the end of the returned data.${N}» La RFC, §6.4${N}: «${N}The server MUST read all the data provided by the script, until the script signals the end of the message-body by way of an end-of-file condition.${N}» Le jouet \`fils.sh\` écrit sa réponse, puis laisse en fond un \`sleep 60\`, qui hérite de sa sortie standard. Le shell branche cette sortie sur \`cat\`, qui lit jusqu'à EOF. Dès que \`fils.sh\` a fini, on regarde si \`cat\` attend encore${N}; puis on arrête le \`sleep\`.`,
    },
    {
      type: 'prediction',
      id: 'sleep-en-fond',
      terminal: 'bash',
      commande: FIN_SORTIE,
      placeholder: `Le script a fini${N}: cat a-t-il reçu son EOF${N}?`,
      sortie: S_FIN_SORTIE,
      surligner: ['fils.sh: exit 0', 'cat attend encore'],
      explication: `\`fils.sh\` a fini, avec 0, et \`cat\` attend toujours${N}: l'EOF n'arrive que quand **tous** ceux qui tiennent l'écriture l'ont fermée, et le \`sleep\` la tient. Une fois le \`sleep\` arrêté, \`cat\` sort, avec la réponse entière. La fin du process et la fin de sa sortie sont deux événements distincts. Troisième question${N}: comment ton serveur sait-il que son CGI a fini${N}? Et si l'un arrive sans l'autre, comme ici${N}? Et que devient un process fini que personne n'attend (page [Processes, fork et wait](/comprendre/minishell/processes))${N}?`,
      verif: { commande: FIN_SORTIE, attendu: exacte(S_FIN_SORTIE) },
    },

    { type: 'titre', id: 'boucle', texte: 'Un CGI qui ne finit pas' },
    {
      type: 'texte',
      texte: `La fiche fait tester «${N}a script containing an infinite loop${N}», et le sujet veut qu'une requête ne pende jamais («${N}A request to your server should never hang indefinitely.${N}»). La RFC le permet, §6.1${N}: «${N}The server MAY implement a timeout period within which data must be received from the script. If a server implementation defines such a timeout and receives no data from a script within the timeout period, the server MAY terminate the script process.${N}» Python et \`boucle.sh\`, une boucle vide sans fin${N}; curl a deux secondes de patience. Puis le nombre de process de \`nobody\` (au banc, l'utilisateur des scripts) encore vivants.`,
    },
    {
      type: 'prediction',
      id: 'boucle-infinie',
      terminal: 'bash',
      commande: BOUCLE,
      placeholder: `Que reçoit curl, et le script tourne-t-il encore${N}?`,
      sortie: S_BOUCLE,
      surligner: ['200, 0 octets de corps', 'curl exit 28', '1'],
      explication: `curl a reçu le 200 de Python, parti avant le script, et rien d'autre${N}; il abandonne de lui-même (28). Le script, lui, tourne encore${N}: la référence pend, et c'est \`pkill\`, à la fin de la commande, qui l'arrête. Quatrième question${N}: que fait ton serveur d'un CGI qui ne finit pas${N}? Au bout de combien de temps, et comment le remarque-t-il sans cesser de servir les autres clients${N}? Que répond-il au client, et que devient le process${N}? Le sujet ne fixe ni durée ni code${N}; \`kill\` est dans sa liste.`,
      verif: { commande: BOUCLE, attendu: exacte(S_BOUCLE) },
    },

    { type: 'titre', id: 'repertoire', texte: `Dans quel répertoire${N}?` },
    {
      type: 'texte',
      texte: `Le sujet (et la fiche)${N}: «${N}The CGI should be run in the correct directory for relative path file access.${N}» La RFC, §7.2${N}: «${N}The current working directory for the script SHOULD be set to the directory containing the script.${N}» Deux scripts rangés dans \`/tmp/cgi8136/cgi-bin\` affichent leur répertoire courant${N}: \`pwd.sh\`, lancé par Python depuis \`/tmp/cgi8136\`${N}; \`pwd.php\`, lancé à la main par php-cgi depuis \`/\`.`,
    },
    {
      type: 'prediction',
      id: 'pwd',
      terminal: 'bash',
      commande: REPERTOIRE,
      placeholder: `cgi-bin, ou ailleurs${N}?`,
      sortie: S_REPERTOIRE,
      surligner: ['/tmp/cgi8136/cgi-bin', '/tmp/cgi8136'],
      explication: `Python laisse le script dans le répertoire du serveur${N}: un \`pwd.sh\` qui ouvrirait \`donnees.txt\` le chercherait dans \`/tmp/cgi8136\`. php-cgi, lancé depuis \`/\`, s'est placé de lui-même dans le dossier de son script${N}; un script Python ou shell ne le fera pas. Cinquième question${N}: dans quel répertoire ton serveur exécute-t-il le script${N}? Que deviennent alors les chemins relatifs${N}?`,
      verif: { commande: REPERTOIRE, attendu: exacte(S_REPERTOIRE) },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Les textes.** La [RFC 3875](${RFC})${N}: §4.1 (méta-variables, une section par variable, dont §4.1.5 \`PATH_INFO\` et §4.1.18 \`HTTP_*\`), §4.2 (corps), §6 (réponse, \`Status\`, \`Location\`), §7.2 (Unix). La [documentation de http.server](https://docs.python.org/3.10/library/http.server.html), en version 3.10, celle du banc. Pour lancer un programme et brancher ses fd, les pages de minishell citées plus haut.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'echec', texte: 'Un script qui échoue' },
    {
      type: 'texte',
      texte: `\`echec.sh\` sort avec 1, sans rien écrire. La RFC, §6.1${N}: «${N}A script MUST always provide a non-empty response${N}». Et §3.1, pour le serveur${N}: «${N}the server retains its responsibility to the client to conform to the relevant network protocol even if the CGI script fails to conform to this specification.${N}» Que reçoit curl de Python${N}?`,
    },
    {
      type: 'prediction',
      id: 'exit-1',
      terminal: 'bash',
      commande: ECHEC,
      placeholder: `200, 500, ou rien${N}?`,
      sortie: S_ECHEC,
      surligner: ['200, 0 octets de corps'],
      explication: `200, et une réponse vide${N}: Python a envoyé son 200 avant que le script ne tourne. Le client ne voit pas l'erreur${N}; la fiche demande l'inverse («${N}an error should be visible in case of a problem${N}»). Que répond ton serveur à un script qui sort en erreur, à une sortie vide, à une sortie sans ligne vide${N}?`,
      verif: { commande: ECHEC, attendu: exacte(S_ECHEC) },
    },

    { type: 'titre', id: 'papier', texte: 'Sur papier, trois URL' },
    {
      type: 'texte',
      texte: `Ton serveur lance les fichiers \`.py\` comme CGI. Pour chaque URL, écris \`SCRIPT_NAME\`, \`PATH_INFO\` et \`QUERY_STRING\`, et justifie-les par §4.1.5, §4.1.7 et §4.1.13.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'A', texte: `\`/app/calc.py\`` },
        { titre: 'B', texte: `\`/app/calc.py/2/3?op=plus%2Bun\`` },
        { titre: 'C', texte: `\`/app/a.py/b.py?x=1\`${N}: quel est le script${N}? Relis §3.2.` },
      ],
    },

    { type: 'titre', id: 'ton-serveur', texte: 'Sur ton propre serveur' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Les variables', texte: `Le script \`url.sh\` de cette page, rangé là où ton serveur lance les CGI, avec les trois URL de l'expérience${N}: obtiens-tu les mêmes lignes que Python${N}?` },
        { titre: 'Un en-tête', texte: `\`curl -H 'X-Essai: oui'\`${N}: ton CGI voit-il \`HTTP_X_ESSAI\`${N}?` },
        { titre: 'Un POST, puis en chunked', texte: `\`curl -d abc\` vers \`longueur.sh\`, puis vers \`eof.sh\`${N}: que répond chacun, et répondent-ils comme sous Python${N}? Et avec \`-H 'Transfer-Encoding: chunked'\`${N}?` },
        { titre: 'Un code', texte: `\`st.sh\`${N}: \`curl -i\` montre-t-il \`404 Not Found\` sur la ligne de statut${N}?` },
        { titre: 'Une boucle', texte: `\`boucle.sh\`, puis, pendant qu'il tourne, \`curl\` vers une page statique de ton serveur${N}: réponse immédiate${N}? Et la première requête, que reçoit-elle, et quand${N}?` },
        { titre: 'Un fichier relatif', texte: `Un script qui lit \`donnees.txt\`, rangé à côté de lui${N}: le trouve-t-il${N}?` },
      ],
    },
  ],
  verifie: [
    {
      question: `Pour \`/cgi-bin/x.sh/a/b?c=1\`, que vaut \`PATH_INFO\`${N}?`,
      options: [`\`/a/b?c=1\``, `\`/cgi-bin/x.sh/a/b\``, `\`/a/b\``],
      bonne: 2,
      explication: `\`PATH_INFO\` est ce qui suit le script dans le chemin (RFC 3875, §4.1.5)${N}; la query va dans \`QUERY_STRING\`. Python 3.10 donne \`/a/b\`.`,
      revoir: 'url',
    },
    {
      question: `Un CGI peut-il commencer sa sortie par \`HTTP/1.1 200 OK\`${N}?`,
      options: [`Non${N}: il écrit des en-têtes CGI, et \`Status:\` pour le code (sauf les scripts NPH, §5)`, `Oui${N}: c'est la réponse que le serveur transmet`, `Oui, s'il ajoute \`Content-Length\``],
      bonne: 0,
      explication: `La réponse CGI, ce sont des en-têtes, une ligne vide et un corps (§6.2)${N}; le code passe par \`Status:\` (§6.3.3), et 200 si elle manque (§6.2.1).`,
      revoir: 'status',
    },
    {
      question: `php-cgi reçoit \`REQUEST_METHOD\`, mais pas \`REDIRECT_STATUS\`. Que fait-il au banc${N}?`,
      options: [`Il exécute le script`, `Il attend un corps sur son entrée`, `Il affiche «${N}Security Alert!${N}» et n'exécute rien`],
      bonne: 2,
      explication: `Au banc, \`cgi.force_redirect\` est à \`On\`${N}: dès qu'il se croit lancé par un serveur, php-cgi exige \`REDIRECT_STATUS\`, qui n'est pas dans la RFC.`,
      revoir: 'php-cgi',
    },
    {
      question: `Une requête arrive en \`chunked\`, trois morceaux, 10 octets de données en tout. Que doit recevoir le CGI${N}?`,
      options: [`Le corps tel quel, tailles en hexadécimal comprises`, `Les 10 octets décodés, \`CONTENT_LENGTH=10\`, puis EOF`, `Le premier morceau seulement`],
      bonne: 1,
      explication: `La RFC${N}: le serveur retire le \`chunked\` et recalcule \`CONTENT_LENGTH\` (§4.2). Le sujet${N}: «${N}the CGI will expect EOF as the end of the body${N}».`,
      revoir: 'corps',
    },
    {
      question: `Le script a fini, mais un process qu'il a lancé en fond tient encore sa sortie. Celui qui lit cette sortie a-t-il reçu EOF${N}?`,
      options: [`Non, pas tant que ce process la tient ouverte`, `Oui, dès la fin du script`, `Oui, mais seulement si le script a rendu 0`],
      bonne: 0,
      explication: `L'EOF n'arrive que quand plus personne ne tient l'écriture${N}: \`cat\` attendait encore après la fin de \`fils.sh\`.`,
      revoir: 'fin',
    },
    {
      question: `Que dit la RFC 3875 du répertoire courant du script${N}?`,
      options: [`Celui du serveur (MUST)`, `Le dossier qui contient le script (SHOULD)`, `Rien${N}: c'est au script de changer de répertoire`],
      bonne: 1,
      explication: `§7.2${N}: «${N}The current working directory for the script SHOULD be set to the directory containing the script.${N}» Au banc, Python ne le fait pas${N}; php-cgi le fait de lui-même.`,
      revoir: 'repertoire',
    },
  ],
  defi: `Ton correcteur te demande d'ajouter \`SERVER_SOFTWARE\` à l'environnement de tes CGI (RFC 3875, §4.1.17). Fais-le sans IA, et chronomètre-toi. Puis montre-le avec un script de deux lignes qui l'affiche, lancé par ton serveur.`,
  precedent: { slug: 'uploads', titre: 'Uploads' },
  suivant: { slug: 'robustesse', titre: 'Ne jamais planter' },
}
