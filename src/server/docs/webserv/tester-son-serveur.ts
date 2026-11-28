// Page « Tester son serveur » : matiere dans docs/ressources/webserv-carte.md, concept 10, sections 2.1 (fiche), 2.2 (testers de l'intra), 2.3 (ce que les clients envoient, charge) et annexe A (09-siege.sh).
// Les sorties sont celles de l'image amd64 du banc (nginx 1.18.0, curl 7.81.0, Python 3.10.12, netcat-openbsd 1.218, telnet 0.17, siege 4.0.7), --network none : tout passe par le loopback.
// Anti-corrige (5.B.1) : aucune suite de tests du projet ; une ou deux commandes par experience, sur des originaux (nginx 1.18, python3 -m http.server) et des clients (curl, nc, telnet, siege, http.client). La grille de cas reste vide, a remplir par l'etudiant.
// Tester de l'intra (5.B.7) : un outil, resume en prose ; ses binaires ne sont pas dans l'image, aucune de ses sorties n'est citee. Navigateur : non teste au banc (5.A.8), seulement ce que la fiche fait regarder.
// Sondes : un port (8151 a 8163) et un dossier (/tmp/ts<port>, ou mktemp -d) par commande ; chaque serveur attendu par son pid, arrete en fin de commande. siege : son premier lancement dans un conteneur ecrit un message de configuration sur stdout, ecarte par grep ; stderr jete ; -r au lieu de -t, aucune duree lue.
// Delai voulu (5.B.13) : timeout 5 sur nc face au keep-alive de nginx (75 s par defaut) ; la regex porte sur ce qui est recu, jamais sur la duree.
import type { DocsPage } from '../../../partage/docs.js'

const N = '\u00a0' // espace insecable avant : ; ? ! » et apres «
const exacte = (s: string) => '(?<![\\s\\S])' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*(?![\\s\\S])' // sortie exacte, ancree aux deux bouts

// Un dossier par port, avec index.html (bonjour) ; nginx au premier plan lance en fond ($g), un `server` d'une ligne et au plus une notion etudiee.
const dossier = (port: number) => `rm -rf /tmp/ts${port} && mkdir -p /tmp/ts${port} && echo bonjour > /tmp/ts${port}/index.html`
const nginx = (port: number, directive = '') => `${dossier(port)}
printf 'pid /tmp/ts${port}/n.pid; error_log /tmp/ts${port}/e.log; events {}\\nhttp { access_log /tmp/ts${port}/a.log; server { listen 127.0.0.1:${port}; root /tmp/ts${port};${directive} } }\\n' > /tmp/ts${port}/n.conf
nginx -c /tmp/ts${port}/n.conf -g 'daemon off;' & g=$!
until ss -ltnp | grep -q "pid=$g,"; do kill -0 $g || break; done`
const FIN_NGINX = 'kill $g; wait $g'
const python = (port: number) => `${dossier(port)}
python3 -m http.server -d /tmp/ts${port} --bind 127.0.0.1 ${port} > /dev/null 2>&1 & p=$!
until ss -ltnp | grep -q "pid=$p,"; do kill -0 $p || break; done`
const FIN_PYTHON = 'kill $p; wait $p 2>/dev/null'

// nc -l joue le serveur : il repond 204 des que curl se connecte et garde ce que curl envoie dans req.
const capte = (port: number) => `cd "$(mktemp -d)" && printf 'ligne1\\nligne2\\n' > f
capte() {
  printf 'HTTP/1.1 204 No Content\\r\\n\\r\\n' | nc -N -l 127.0.0.1 ${port} > req & n=$!
  until ss -ltnp | grep -q "pid=$n,"; do kill -0 $n || break; done
  curl -s "$@"; wait $n
}`

const CORPS = `${capte(8151)}
for o in -d --data-binary; do capte $o @f http://127.0.0.1:8151/up; echo "$o : $(grep -a Content-Length req | tr -d '\\r')"; sed '1,/^\\r$/d' req | od -c | sed '$d'; done`

const METHODE_HOTE = `${capte(8152)}
capte -i -X DELETE http://127.0.0.1:8152/f.txt | tr -d '\\r'; head -2 req | tr -d '\\r'
capte -T f http://127.0.0.1:8152/f.txt; head -1 req | tr -d '\\r'
capte --resolve exemple.com:8152:127.0.0.1 http://exemple.com:8152/; head -2 req | tr -d '\\r'`

const NORMALISE = `${nginx(8153)}
for o in "" --path-as-is; do curl -sv $o http://127.0.0.1:8153/x/../../etc/passwd 2>&1 | grep -E '^> GET|^< HTTP' | tr -d '\\r'; done
${FIN_NGINX}`

// nginx garde la connexion (keep-alive), Python la ferme ; timeout 5 coupe nc s'il attend encore.
const NC_N = `${nginx(8154)}
${python(8155)}
for s in nginx:8154 python:8155; do for o in "" -N; do
  printf 'GET / HTTP/1.1\\r\\nHost: x\\r\\n\\r\\n' | timeout 5 nc $o 127.0.0.1 \${s#*:} > /tmp/ts8154/r
  echo "\${s%:*}, nc\${o:+ $o} : exit $?, $(head -1 /tmp/ts8154/r | tr -d '\\r')"
done; done
${FIN_NGINX}; ${FIN_PYTHON}`

// nc -l capture ce que telnet envoie pour deux printf ; telnet lit son entree dans un tube, pas au clavier.
const TELNET_OCTETS = `cd "$(mktemp -d)"
for s in '\\r\\n' '\\n'; do
  nc -l 127.0.0.1 8156 > req & n=$!
  until ss -ltnp | grep -q "pid=$n,"; do kill -0 $n || break; done
  printf "GET / HTTP/1.0$s$s" | telnet 127.0.0.1 8156 > /dev/null 2>&1; wait $n; od -c req | sed '$d'
done`

// Les memes deux printf vers nginx ; telnet quitte avant d'afficher la reponse, la sonde attend la ligne du journal.
const TELNET_NGINX = `${nginx(8157)}
i=0; for s in '\\r\\n' '\\n'; do i=$((i+1))
  printf "GET / HTTP/1.0$s$s" | telnet 127.0.0.1 8157 > /dev/null 2>&1
  until [ "$(wc -l < /tmp/ts8157/a.log)" = $i ]; do kill -0 $g || break; done
done; awk '{print $6, $7, $8, $9}' /tmp/ts8157/a.log
${FIN_NGINX}`

const EN_TETES = `${nginx(8158)}
${python(8159)}
for q in 8158 8159; do curl -sI http://127.0.0.1:$q/ | tr -d '\\r' | sed -n '1p;2,$s/:.*//p' | paste -sd ' '; done
${FIN_NGINX}; ${FIN_PYTHON}`

// Une page vide, plus deux routes qui echouent : 500, et 444 (nginx ferme sans rien envoyer). Une seule notion : le code rendu par return.
const DISPO = `${nginx(8160, ' location = /panne { return 500; } location = /coupe { return 444; }')}
: > /tmp/ts8160/index.html
for u in / /absent /panne /coupe; do echo "$u $(siege -b -c 10 -r 50 http://127.0.0.1:8160$u 2>/dev/null | grep -E '"(transactions|availability|successful_transactions|failed_transactions)"' | tr -d ' \\t",{' | paste -sd ' ')"; done
${FIN_NGINX}`

// Une requete par serveur, avec la bibliotheque standard de Python ; getheader cherche le nom sans tenir compte de la casse.
const HTTP_CLIENT = `${nginx(8161)}
${python(8162)}
for q in 8161 8162; do python3 -c 'import sys, http.client; c = http.client.HTTPConnection("127.0.0.1", int(sys.argv[1])); c.request("GET", "/"); r = c.getresponse(); print(r.status, r.getheader("content-type"), r.read())' $q; done
${FIN_NGINX}; ${FIN_PYTHON}`

// Le worker de nginx (enfant de $g) est attendu par une sonde, puis sert une premiere requete ; on compare ses fd avant et apres deux siege, sans lire leur nombre.
const FUITES = `${nginx(8163)}
: > /tmp/ts8163/index.html
until w=$(pgrep -P $g); do kill -0 $g || break; done
curl -s -o /dev/null http://127.0.0.1:8163/
avant=$(ls /proc/$w/fd | wc -l)
for i in 1 2; do siege -b -c 10 -r 50 http://127.0.0.1:8163/ 2>/dev/null | grep -E '"(transactions|availability)"' | tr -d ' \\t",{' | paste -sd ' '; done
[ "$(ls /proc/$w/fd | wc -l)" = "$avant" ] && echo "fd du worker : autant qu'avant" || echo "fd du worker : changé"
echo "connexions encore établies : $(ss -tn state established '( sport = :8163 )' | grep -c 8163)"
${FIN_NGINX}`

const RFC = 'https://www.rfc-editor.org/rfc'

export const testerSonServeur: DocsPage = {
  projet: 'webserv',
  slug: 'tester-son-serveur',
  titre: 'Tester son serveur',
  intro: `Après cette page, tu sauras ce que curl envoie vraiment selon ses options, ce qu'il te cache, pourquoi \`nc\` attend parfois sans fin, ce que \`telnet\` fait de tes \`\\r\`, comment comparer ton serveur à nginx sans copier ses défauts, ce que mesure l'«${N}availability${N}» de siege, et ce que le tester de l'intra demande en plus du sujet.`,
  duree: '30 min avec les tests',
  prerequis: { slug: 'requetes-et-reponses-http', titre: 'Requêtes et réponses HTTP' },
  mans: ['man 1 curl', 'man 1 nc', 'man 1 telnet'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que dit le sujet' },
    {
      type: 'texte',
      texte: `Le sujet parle de tests dès le chapitre IV${N}: «${N}Please read the RFCs defining the HTTP protocol, and perform tests with telnet and NGINX before starting this project.${N}» Puis «${N}Your server must be compatible with standard web browsers of your choice.${N}» et «${N}Stress test your server to ensure it remains available at all times.${N}» Les encadrés de fin du chapitre IV.3 en font une méthode${N}: «${N}If you have a question about a specific behaviour, you can compare your program's behaviour with NGINX's. We have provided a small tester. Using it is not mandatory if everything works fine with your browser and tests, but it can help you find and fix bugs.${N}» Et${N}: «${N}Do not test with only one program. Write your tests in a more suitable language, such as Python or Golang, among others, even in C or C++ if you prefer.${N}»`,
    },
    {
      type: 'texte',
      texte: `La feuille de correction de **juin 2023** [fiche] dit avec quoi on testera ton serveur${N}: «${N}Using telnet, curl, prepared files, demonstrate that the following features work properly${N}», puis un navigateur, puis siege. Ses «${N}prepared files${N}» sont les tiens${N}: le sujet te demande des fichiers de configuration et des fichiers par défaut «${N}to test and demonstrate that every feature works during the evaluation${N}». Cette page te montre chaque outil sur nginx 1.18 et sur le serveur de Python, et ce qu'il peut te cacher. Elle ne te donne pas de suite de tests${N}: quels cas tester, c'est la question de la page.`,
    },

    { type: 'titre', id: 'curl', texte: 'Ce que curl envoie vraiment' },
    {
      type: 'texte',
      texte: `\`curl -v\` affiche la requête et la réponse (page [Vue d'ensemble](/comprendre/webserv/vue-ensemble))${N}; \`-i\` met les en-têtes de la réponse dans la sortie, avant le corps. Mais curl choisit aussi des choses à ta place. Ici, \`nc -l\` joue le serveur${N}: il répond \`204\` tout de suite et garde ce qu'il reçoit. Le fichier \`f\` contient deux lignes, \`ligne1\` et \`ligne2\`. curl l'envoie deux fois, avec \`-d @f\` puis avec \`--data-binary @f\`${N}; pour chaque envoi, l'en-tête \`Content-Length\` et les octets du corps, lus par \`od -c\`.`,
    },
    {
      type: 'prediction',
      id: 'curl-corps',
      terminal: 'bash',
      commande: CORPS,
      placeholder: `Le même fichier, deux options${N}: le même corps${N}?`,
      sortie: '-d : Content-Length: 12\n0000000   l   i   g   n   e   1   l   i   g   n   e   2\n--data-binary : Content-Length: 14\n0000000   l   i   g   n   e   1  \\n   l   i   g   n   e   2  \\n',
      surligner: ['Content-Length: 12', 'Content-Length: 14'],
      explication: `Avec \`-d\`, les fins de ligne ont disparu${N}: 12 octets au lieu de 14. Le manuel de curl 7.81 le dit${N}: «${N}When -d, --data is told to read from a file like that, carriage returns and newlines will be stripped out.${N}» Et pour \`--data-binary\`${N}: «${N}This posts data exactly as specified with no extra processing whatsoever.${N}» Un upload testé avec \`-d @fichier\` arrive donc modifié, et ton serveur n'y est pour rien. Pour envoyer un fichier, \`--data-binary\`, \`-T\` (un \`PUT\`) ou \`-F\` (un formulaire)${N}: page [Uploads](/comprendre/webserv/uploads).`,
      verif: { commande: CORPS, attendu: exacte('-d : Content-Length: 12\n0000000   l   i   g   n   e   1   l   i   g   n   e   2\n--data-binary : Content-Length: 14\n0000000   l   i   g   n   e   1  \\n   l   i   g   n   e   2  \\n') },
    },
    {
      type: 'texte',
      texte: `Deux autres options servent à chaque soutenance. \`-X\` change la méthode, et rien d'autre${N}: «${N}This option only changes the actual word used in the HTTP request, it does not alter the way curl behaves.${N}» \`--resolve\` fait croire à curl qu'un nom désigne une adresse${N}: c'est l'outil de la fiche pour «${N}different hostnames${N}». Même capture, trois requêtes${N}: \`-X DELETE\` avec \`-i\`, qui affiche les en-têtes de la réponse (ici, le 204 de \`nc\`) avant le corps${N}; \`-T f\`${N}; \`--resolve\`. Puis le début de ce que \`nc\` a reçu.`,
    },
    {
      type: 'prediction',
      id: 'methode-et-hote',
      terminal: 'bash',
      commande: METHODE_HOTE,
      placeholder: `La méthode et l'en-tête Host de chaque envoi`,
      sortie: 'HTTP/1.1 204 No Content\n\nDELETE /f.txt HTTP/1.1\nHost: 127.0.0.1:8152\nPUT /f.txt HTTP/1.1\nGET / HTTP/1.1\nHost: exemple.com:8152',
      surligner: ['DELETE /f.txt', 'PUT /f.txt', 'Host: exemple.com:8152'],
      explication: `\`-i\` a affiché la réponse de \`nc\`, sa ligne de statut puis la ligne vide qui clôt les en-têtes. \`-X DELETE\` a changé le premier mot, et c'est tout. \`-T\` envoie un fichier en \`PUT\`, pas en \`POST\` (avec \`Expect: 100-continue\`, page [Uploads](/comprendre/webserv/uploads)). Avec \`--resolve\`, curl s'est connecté à 127.0.0.1, comme toujours, mais a écrit \`Host: exemple.com:8152\`${N}: pour ton serveur, seul cet en-tête change. Le sujet 24.1 met les virtual hosts hors sujet («${N}considered out of scope${N}»), la fiche de 2023 les teste encore${N}: vérifie celle de ton intra (page [Le fichier de configuration](/comprendre/webserv/fichier-de-configuration)).`,
      verif: { commande: METHODE_HOTE, attendu: exacte('HTTP/1.1 204 No Content\n\nDELETE /f.txt HTTP/1.1\nHost: 127.0.0.1:8152\nPUT /f.txt HTTP/1.1\nGET / HTTP/1.1\nHost: exemple.com:8152') },
    },

    { type: 'titre', id: 'normalise', texte: 'Ce que curl te cache' },
    {
      type: 'texte',
      texte: `Tu veux vérifier que ton serveur ne sert rien hors de sa racine${N}: tu demandes \`/x/../../etc/passwd\` à nginx, une fois tel quel, une fois avec \`--path-as-is\`. Pour chacune, la ligne de requête que curl a écrite (\`>\`) et la ligne de statut reçue (\`<\`).`,
    },
    {
      type: 'prediction',
      id: 'path-as-is',
      terminal: 'bash',
      commande: NORMALISE,
      placeholder: `Quel chemin part vraiment, et que répond nginx${N}?`,
      sortie: '> GET /etc/passwd HTTP/1.1\n< HTTP/1.1 404 Not Found\n> GET /x/../../etc/passwd HTTP/1.1\n< HTTP/1.1 400 Bad Request',
      surligner: ['> GET /etc/passwd', '400 Bad Request'],
      explication: `Sans option, curl a retiré les \`..\` lui-même${N}: nginx n'a jamais vu la traversée, il a cherché \`/etc/passwd\` sous sa racine (404). Le test passait, et ne testait rien. Le manuel${N}: «${N}Normally curl will squash or merge them according to standards but with this option set you tell it not to do that.${N}» Avec \`--path-as-is\`, nginx reçoit les \`..\` et refuse (400). Un navigateur normalise sans doute aussi [déduit, non testé au banc]${N}; \`nc\` et \`telnet\` n'envoient que ce que tu écris. Qu'est-ce que ton serveur répond aux deux, et qu'est-ce qu'il ouvre sur le disque${N}?`,
      verif: { commande: NORMALISE, attendu: exacte('> GET /etc/passwd HTTP/1.1\n< HTTP/1.1 404 Not Found\n> GET /x/../../etc/passwd HTTP/1.1\n< HTTP/1.1 400 Bad Request') },
    },

    { type: 'titre', id: 'nc', texte: 'nc, la requête écrite à la main' },
    {
      type: 'texte',
      texte: `\`nc\` envoie les octets que tu lui donnes, rien de plus${N}: c'est l'outil des requêtes qu'aucun client ne fabrique (page [Requêtes et réponses HTTP](/comprendre/webserv/requetes-et-reponses-http)). Mais quand rend-il la main${N}? La même requête HTTP/1.1 part vers nginx, puis vers le serveur de Python, avec \`nc\` puis \`nc -N\`. \`timeout 5\` coupe \`nc\` s'il attend encore (exit 124). Pour chaque essai, le code de sortie et la première ligne reçue.`,
    },
    {
      type: 'prediction',
      id: 'nc-sans-n',
      terminal: 'bash',
      commande: NC_N,
      placeholder: `Lequel des quatre essais attend jusqu'au timeout${N}?`,
      sortie: 'nginx, nc : exit 124, HTTP/1.1 200 OK\nnginx, nc -N : exit 0, HTTP/1.1 200 OK\npython, nc : exit 0, HTTP/1.0 200 OK\npython, nc -N : exit 0, HTTP/1.0 200 OK',
      surligner: ['nginx, nc : exit 124'],
      explication: `Les quatre ont reçu la réponse. Mais nginx garde la connexion ouverte après sa réponse (HTTP/1.1, keep-alive), et \`nc\` sans option ne ferme pas son côté à la fin de son entrée${N}: chacun attend l'autre, jusqu'au \`timeout\`. \`-N\`${N}: «${N}Shutdown the network socket after EOF on stdin${N}» (\`nc -h\`)${N}; nginx lit alors la fin de la connexion et ferme. Python répond en HTTP/1.0 et ferme toujours. Un \`nc\` qui ne rend pas la main ne prouve donc pas que ton serveur pend${N}: regarde d'abord si la réponse est arrivée, et si sa longueur est juste.`,
      verif: { commande: NC_N, attendu: exacte('nginx, nc : exit 124, HTTP/1.1 200 OK\nnginx, nc -N : exit 0, HTTP/1.1 200 OK\npython, nc : exit 0, HTTP/1.0 200 OK\npython, nc -N : exit 0, HTTP/1.0 200 OK') },
    },

    { type: 'titre', id: 'telnet', texte: `telnet n'est pas nc` },
    {
      type: 'texte',
      texte: `Le sujet cite telnet, la fiche aussi. Au clavier, il envoie une ligne à chaque Entrée. Mais nourri par un \`printf\`, que fait-il de tes fins de ligne${N}? \`nc -l\` capture deux envois${N}: une requête HTTP/1.0 écrite avec \`\\r\\n\`, puis la même avec \`\\n\` seul. \`od -c\` montre chaque octet.`,
    },
    {
      type: 'prediction',
      id: 'telnet-octets',
      terminal: 'bash',
      commande: TELNET_OCTETS,
      placeholder: `Que devient \\r\\n${N}? Et \\n seul${N}?`,
      sortie: '0000000   G   E   T       /       H   T   T   P   /   1   .   0  \\r  \\0\n0000020  \\r  \\n  \\r  \\0  \\r  \\n\n0000000   G   E   T       /       H   T   T   P   /   1   .   0  \\r  \\n\n0000020  \\r  \\n',
      surligner: ['\\r  \\0', '0  \\r  \\n'],
      explication: `telnet n'envoie pas les octets tels quels${N}: c'est un protocole, avec ses règles de fin de ligne. Chaque \`\\r\` est devenu \`\\r\\0\`, et chaque \`\\n\` est devenu \`\\r\\n\`. Écrit avec \`\\r\\n\`, une fin de ligne arrive donc en \`\\r \\0 \\r \\n\`${N}; écrit avec \`\\n\` seul, elle arrive en \`\\r\\n\`, la fin de ligne d'HTTP. Au clavier, Entrée donne \`\\r\\n\` [déduit, non testé au banc]. Pour envoyer des octets exacts, c'est \`nc\`.`,
      verif: { commande: TELNET_OCTETS, attendu: exacte('0000000   G   E   T       /       H   T   T   P   /   1   .   0  \\r  \\0\n0000020  \\r  \\n  \\r  \\0  \\r  \\n\n0000000   G   E   T       /       H   T   T   P   /   1   .   0  \\r  \\n\n0000020  \\r  \\n') },
    },
    {
      type: 'texte',
      texte: `Les deux mêmes envois, cette fois vers nginx. Nourri par un tube, telnet quitte avant d'afficher la réponse${N}: on lit donc le journal d'accès de nginx, une ligne par requête (requête et code).`,
    },
    {
      type: 'prediction',
      id: 'telnet-nginx',
      terminal: 'bash',
      commande: TELNET_NGINX,
      placeholder: `Le code de chaque requête`,
      sortie: '"GET / HTTP/1.0" 400\n"GET / HTTP/1.0" 200',
      surligner: ['400'],
      explication: `La requête écrite «${N}correctement${N}», avec \`\\r\\n\`, est refusée${N}: nginx a lu \`\\r\\0\`. Celle écrite avec \`\\n\` passe. Si ton serveur rend 400 à un test fait au telnet, regarde d'abord ce que telnet a envoyé. Et si ton correcteur tape la requête au clavier, ton serveur reçoit-il chaque ligne en un seul \`recv\`, ou un caractère à la fois${N}?`,
      verif: { commande: TELNET_NGINX, attendu: exacte('"GET / HTTP/1.0" 400\n"GET / HTTP/1.0" 200') },
    },

    { type: 'titre', id: 'navigateur', texte: 'Le navigateur' },
    {
      type: 'texte',
      texte: `Aucun navigateur n'a été testé au banc${N}: ce paragraphe décrit ce que la fiche de **juin 2023** [fiche] fait regarder, sans sortie vérifiée. «${N}Use the reference browser of the team. Open the network part of it, and try to connect to the server using it.${N}» «${N}Look at the request header and response header.${N}» «${N}It should be compatible to serve a fully static website.${N}» «${N}Try a wrong URL on the server.${N}» «${N}Try to list a directory.${N}» «${N}Try a redirected URL.${N}» «${N}Try anything you want to.${N}» L'onglet réseau des outils de développement montre, pour chaque requête [déduit, non testé au banc], sa méthode, son code et ses en-têtes. Un site statique, c'est une page qui en appelle d'autres (feuilles de style, images)${N}: combien de requêtes ton navigateur envoie-t-il pour une seule page, sur combien de connexions, et que devient la page si l'un des fichiers a un mauvais \`Content-Type\`${N}?`,
    },

    { type: 'titre', id: 'nginx', texte: 'Comparer à nginx' },
    {
      type: 'texte',
      texte: `«${N}NGINX may be used to compare headers and answer behaviours (pay attention to differences between HTTP versions).${N}» Comparer, mais quoi${N}? Les mêmes fichiers servis par nginx sur le port 8158 et par Python sur le 8159, interrogés par \`curl -I\` (une requête \`HEAD\`)${N}: la ligne de statut, puis les noms des en-têtes reçus.`,
    },
    {
      type: 'prediction',
      id: 'en-tetes',
      terminal: 'bash',
      commande: EN_TETES,
      placeholder: `Quels en-têtes diffèrent${N}?`,
      sortie: 'HTTP/1.1 200 OK Server Date Content-Type Content-Length Last-Modified Connection ETag Accept-Ranges\nHTTP/1.0 200 OK Server Date Content-type Content-Length Last-Modified',
      surligner: ['Content-type', 'HTTP/1.0'],
      explication: `Les deux réponses sont justes, et différentes. Python écrit \`Content-type\`, avec un t minuscule${N}: la RFC 9110, §5.1, «${N}Field names are case-insensitive${N}». Ton serveur doit donc lire \`content-length\` comme \`Content-Length\`, et un test qui compare des en-têtes ne doit pas compter la casse. \`Date\`, \`Last-Modified\` et \`ETag\` changent d'un essai à l'autre${N}; \`Connection\` dépend de la version (page [Requêtes et réponses HTTP](/comprendre/webserv/requetes-et-reponses-http)). Comparer à nginx, c'est comparer le code et le sens, pas le texte${N}; et quand nginx 1.18 s'écarte de la RFC (un 405 sans \`Allow\`, page [Méthodes et codes de statut](/comprendre/webserv/methodes-et-codes-de-statut)), c'est la [RFC 9110](${RFC}/rfc9110) qui tranche.`,
      verif: { commande: EN_TETES, attendu: exacte('HTTP/1.1 200 OK Server Date Content-Type Content-Length Last-Modified Connection ETag Accept-Ranges\nHTTP/1.0 200 OK Server Date Content-type Content-Length Last-Modified') },
    },

    { type: 'titre', id: 'siege', texte: 'siege et la disponibilité' },
    {
      type: 'texte',
      texte: `La fiche [fiche] fait lancer siege («${N}Launch the installation of siege with homebrew.${N}»${N}; au banc, sous Ubuntu, c'est un paquet apt) et fixe un seuil${N}: «${N}Availability should be above 99.5% for a simple GET on an empty page with a siege -b on that page.${N}» Les options, d'après \`siege --help\` (4.0.7)${N}: \`-b\` pour «${N}no delays between requests${N}», \`-c\` le nombre de clients simultanés, \`-r\` le nombre de répétitions par client. Sans \`-r\` ni \`-t\` (une durée), siege tourne jusqu'à Ctrl-C [déduit de \`siege -C\`, qui affiche \`time to run: n/a\` et \`repetitions: n/a\`, non lancé sans borne]${N}: c'est le «${N}use siege indefinitely${N}» de la fiche. Le premier lancement crée \`~/.siege\` et le signale${N}; siege rend ensuite un résumé en JSON.`,
    },
    {
      type: 'texte',
      texte: `Ici, nginx sert une page vide (\`/\`), et deux routes qui échouent exprès, avec \`return\`${N}: \`/panne\` rend 500, et \`/coupe\` rend 444, un code de nginx qui «${N}closes a connection without sending a response header${N}» (sa documentation). \`/absent\` n'existe pas. Pour chaque cible, \`siege -b -c 10 -r 50\` (500 requêtes), et quatre champs du résumé.`,
    },
    {
      type: 'prediction',
      id: 'disponibilite',
      terminal: 'bash',
      commande: DISPO,
      placeholder: `Quelle disponibilité pour une route qui rend toujours 404${N}?`,
      sortie: '/ transactions:500 availability:100.00 successful_transactions:500 failed_transactions:0\n/absent transactions:500 availability:100.00 successful_transactions:0 failed_transactions:0\n/panne transactions:0 availability:0.00 successful_transactions:0 failed_transactions:500\n/coupe transactions:0 availability:0.00 successful_transactions:0 failed_transactions:500',
      surligner: ['/absent transactions:500 availability:100.00', 'availability:0.00'],
      explication: `Pour siege 4.0.7, au banc, un 404 est une transaction${N}: 100${N}% de disponibilité, et aucune réussie. Un 500 et une connexion coupée sans réponse sont des échecs${N}: 0${N}%. L'«${N}availability${N}» ne dit donc pas que tes réponses sont justes${N}; sur les trois cas mesurés au banc, elle compte le 404 comme une réponse, le 500 et la coupure (444) comme des échecs. Un serveur qui rend 404 à tout passe ce test. Le résumé contient aussi des durées et des débits, qui changent à chaque essai${N}; la commande ne les garde pas.`,
      verif: { commande: DISPO, attendu: exacte('/ transactions:500 availability:100.00 successful_transactions:500 failed_transactions:0\n/absent transactions:500 availability:100.00 successful_transactions:0 failed_transactions:0\n/panne transactions:0 availability:0.00 successful_transactions:0 failed_transactions:500\n/coupe transactions:0 availability:0.00 successful_transactions:0 failed_transactions:500') },
    },
    {
      type: 'texte',
      texte: `La fiche ajoute trois vérifications sous siege${N}: «${N}Verify there is no memory leak (Monitor the process memory usage. It should not go up indefinitely).${N}» «${N}Check if there is no hanging connection.${N}» «${N}You should be able to use siege indefinitely without having to restart the server (take a look at siege -b).${N}» Par défaut, siege ouvre une connexion par requête (dans \`siege -C\`, la ligne \`connection\` vaut \`close\`)${N}: 500 requêtes, c'est 500 \`accept\` et 500 fermetures pour ton serveur [déduit]. Combien de fd ton serveur tient-il pendant le test, et combien après${N}? Le premier essai de la partie Essaie le regarde chez nginx.`,
    },

    { type: 'titre', id: 'tester', texte: `Le tester de l'intra` },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Ce qui suit vient de copies publiques des pièces jointes (\`tester\` pour macOS, \`ubuntu_tester\` pour Linux), trouvées dans des dépôts d'étudiants, **pas** de l'intra${N}: leurs empreintes n'ont pas été comparées à celles de ton intra, et elles ne sont pas dans l'image du banc. Ce que la page en dit est résumé d'après ces copies, non vérifié au banc, et aucune de leurs sorties n'est recopiée. Une des copies trouvées n'était même pas un programme, mais une page \`404: Not Found\` enregistrée sous ce nom${N}: vérifie ce que tu télécharges.`,
    },
    {
      type: 'texte',
      texte: `Le sujet le présente comme une aide, pas comme une règle${N}: «${N}Using it is not mandatory if everything works fine with your browser and tests, but it can help you find and fix bugs.${N}» Lancé avec l'adresse de ton serveur, il décrit d'abord la mise en place qu'il attend, puis enchaîne ses tests. Résumée, cette mise en place demande${N}: un dossier \`YoupiBanane\` aux fichiers et sous-dossiers imposés${N}; une route \`/\` en \`GET\` seulement${N}; une route \`/put_test/\` qui accepte **\`PUT\`** et range les fichiers${N}; tout fichier en \`.bla\` servi en \`POST\` par **son** CGI (\`cgi_tester\`, joint aussi)${N}; une route \`/post_body\` en \`POST\` avec un corps limité à **100** octets${N}; une route \`/directory/\` dont la racine est \`YoupiBanane\`, avec un fichier par défaut imposé. Ses chaînes de caractères mentionnent aussi des tests \`HEAD\` [lu avec \`strings\`, non vu en marche].`,
    },
    {
      type: 'texte',
      texte: `Le sujet 24.1 ne demande ni \`PUT\` ni \`HEAD\` («${N}at least the GET, POST, and DELETE methods${N}»), ne fixe ni extension ni CGI («${N}at least one CGI (php-CGI, Python, and so forth)${N}»), et laisse les routes à ta configuration. Ce que le tester exige en plus, c'est **son** cahier des charges. Veux-tu l'adopter, et que coûte-t-il à ton serveur${N}? S'il échoue, est-ce un écart au sujet, ou à ses choix${N}? Et que réponds-tu à un correcteur qui le lance${N}?`,
    },

    { type: 'titre', id: 'tes-tests', texte: 'Écrire tes propres tests' },
    {
      type: 'texte',
      texte: `«${N}Write your tests in a more suitable language${N}»${N}: le sujet ne dit pas lesquels. Un test, c'est une requête, la réponse attendue, et la raison de l'attendre (la RFC, le sujet, ta configuration). Quels cas couvrent chaque ligne des chapitres IV.1 et IV.3${N}? Lesquels viennent des pages précédentes (requête coupée en deux, deux requêtes d'un coup, client muet, corps trop grand, CGI qui boucle)${N}? Lesquels demandent des octets qu'aucun client ne fabrique, donc \`nc\` ou une socket brute plutôt que curl${N}? Et comment les rejoues-tu tous après chaque modification, sans relancer ton serveur entre deux${N}?`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Les manuels.** Celui de curl 7.81, au banc${N}: \`curl --manual\` (\`-d\`, \`--data-binary\`, \`-X\`, \`-i\`, \`--resolve\`, \`--path-as-is\`)${N}; [en ligne](https://curl.se/docs/manpage.html), plus récent. \`nc -h\` et \`siege --help\` résument leurs options${N}; le code de siege est sur [GitHub](https://github.com/JoeDog/siege). Pour \`return\` et le code 444, la documentation de [ngx_http_rewrite_module](https://nginx.org/en/docs/http/ngx_http_rewrite_module.html), plus récente que le 1.18 du banc. La [feuille de correction de 2023](https://github.com/wormav/42_eval/tree/main/Cursus/Webserv), sections «${N}Check with a browser${N}» et «${N}Siege & stress test${N}».`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'fuites-sous-siege', texte: 'Des fd qui ne fuient pas' },
    {
      type: 'texte',
      texte: `nginx sert une page vide. Avant tout, on compte les fd de son worker (le processus qui sert les clients), dans \`/proc/<pid>/fd\`. Puis deux fois \`siege -b -c 10 -r 50\`, et on recompte. Enfin, les connexions encore établies vers son port, selon \`ss\`.`,
    },
    {
      type: 'prediction',
      id: 'fd-apres-siege',
      terminal: 'bash',
      commande: FUITES,
      placeholder: `Après 1000 requêtes, le worker tient-il plus de fd${N}?`,
      sortie: "transactions:500 availability:100.00\ntransactions:500 availability:100.00\nfd du worker : autant qu'avant\nconnexions encore établies : 0",
      surligner: ["autant qu'avant", 'connexions encore établies : 0'],
      explication: `1000 connexions ouvertes et refermées, et le worker tient autant de fd qu'au départ${N}: chaque client a rendu le sien. Aucune connexion ne reste établie après le test${N}: rien ne pend. C'est le même regard que la fiche demande sur la mémoire (\`ps -o rss= -p <pid>\`)${N}; sa valeur change d'un essai à l'autre, d'où la question${N}: monte-t-elle encore à la dixième série${N}? Le nombre de fd lui-même n'est pas affiché${N}: au banc, l'émulateur peut en ajouter pour son compte [déduit].`,
      verif: { commande: FUITES, attendu: exacte("transactions:500 availability:100.00\ntransactions:500 availability:100.00\nfd du worker : autant qu'avant\nconnexions encore établies : 0") },
    },

    { type: 'titre', id: 'un-test-en-python', texte: 'Un test en Python' },
    {
      type: 'texte',
      texte: `Le sujet cite Python. Sa bibliothèque standard a un client HTTP, \`http.client\`. Une seule requête par serveur, nginx puis Python${N}: le code, la valeur de l'en-tête \`content-type\` (écrit en minuscules), et le corps.`,
    },
    {
      type: 'prediction',
      id: 'http-client',
      terminal: 'bash',
      commande: HTTP_CLIENT,
      placeholder: `getheader("content-type") trouve-t-il l'en-tête de Python, écrit Content-type${N}?`,
      sortie: "200 text/html b'bonjour\\n'\n200 text/html b'bonjour\\n'",
      surligner: ['200 text/html'],
      explication: `Deux réponses aux en-têtes différents, et le même résultat${N}: \`getheader\` ignore la casse, comme le veut la RFC. Un test écrit ainsi compare le sens. Que mettrais-tu à la place de \`print\`${N}: quel code, quel en-tête, quel corps attends-tu, et d'où vient chaque attente${N}?`,
      verif: { commande: HTTP_CLIENT, attendu: exacte("200 text/html b'bonjour\\n'\n200 text/html b'bonjour\\n'") },
    },

    { type: 'titre', id: 'grille', texte: 'Sur papier, ta grille' },
    {
      type: 'texte',
      texte: `Avant d'écrire un test, remplis une grille à cinq colonnes${N}: la requête (écrite octet par octet), le code que la RFC ou le sujet impose, ce que répond nginx 1.18, ce que répond Python, ce que répond ton serveur. Mets-y au moins une ligne par méthode, par notion de ta configuration et par page de ce cours. Là où nginx et la RFC divergent, écris pourquoi tu suis l'un ou l'autre${N}: c'est ce que ton correcteur te demandera.`,
    },

    { type: 'titre', id: 'ton-serveur', texte: 'Sur ton propre serveur' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'curl qui cache', texte: `\`curl --path-as-is\` avec des \`..\`, puis sans${N}: ton serveur reçoit-il la même chose, et que répond-il à chacune${N}? Un upload avec \`-d @fichier\`, puis \`--data-binary @fichier\`, puis \`cmp\` entre l'original et le fichier rangé.` },
        { titre: 'nc qui attend', texte: `\`printf 'GET / HTTP/1.1\\r\\nHost: x\\r\\n\\r\\n' | nc 127.0.0.1 8080\`, sans \`-N\`${N}: \`nc\` rend-il la main${N}? Avec \`-N\`${N}? Sais-tu dire pourquoi, d'après ce que fait ton serveur de la connexion après sa réponse${N}?` },
        { titre: 'telnet', texte: `\`telnet 127.0.0.1 8080\`, puis tape une requête ligne par ligne. Puis la même par \`printf … | telnet\`. Ton serveur répond-il la même chose aux deux${N}?` },
        { titre: 'siege, comme en soutenance', texte: `Une page vide, \`siege -b\` sans \`-r\`, et laisse tourner. Pendant ce temps, dans un autre terminal, \`ls /proc/<pid>/fd | wc -l\` et \`ps -o rss= -p <pid>\` à intervalles${N}: ces nombres se stabilisent-ils${N}? Ctrl-C${N}: ta disponibilité dépasse-t-elle les 99,5${N}% de la fiche, et \`ss -tn\` montre-t-il encore des connexions établies${N}?` },
        { titre: 'Le navigateur', texte: `Ouvre l'onglet réseau, charge une page avec une feuille de style et une image, puis une URL fausse, un répertoire, une redirection. Pour chaque requête${N}: le code et les en-têtes sont-ils ceux que tu attendais${N}?` },
        { titre: `Le tester de l'intra`, texte: `Si tu l'utilises, lis d'abord sa mise en place, et note chaque point qui sort du sujet. Pour chaque test qu'il rate${N}: écart au sujet, ou à ses choix${N}?` },
      ],
    },
  ],
  verifie: [
    {
      question: `\`curl http://127.0.0.1:8080/x/../../etc/passwd\`${N}: quel chemin part dans la ligne de requête${N}?`,
      options: [`\`/x/../../etc/passwd\``, `\`/etc/passwd\``, `Aucun${N}: curl refuse l'URL`],
      bonne: 1,
      explication: `curl retire les \`..\` lui-même${N}: le serveur reçoit \`/etc/passwd\`. Pour tester une traversée, \`--path-as-is\` (nginx 1.18 rend alors 400), ou \`nc\`.`,
      revoir: 'normalise',
    },
    {
      question: `Le fichier \`f\` fait 14 octets, sur deux lignes. Que reçoit le serveur avec \`curl -d @f\`${N}?`,
      options: [`Les 14 octets`, `12 octets${N}: les fins de ligne sont retirées`, `Le nom du fichier, \`@f\``],
      bonne: 1,
      explication: `«${N}carriage returns and newlines will be stripped out${N}» (manuel de curl). \`--data-binary @f\` envoie les 14 octets.`,
      revoir: 'curl',
    },
    {
      question: `\`printf 'GET / HTTP/1.1\\r\\nHost: x\\r\\n\\r\\n' | nc 127.0.0.1 8080\` reçoit la réponse de nginx, mais ne rend pas la main. Pourquoi${N}?`,
      options: [`nginx n'a pas fini sa réponse`, `\`nc\` attend une seconde requête au clavier`, `nginx garde la connexion (keep-alive) et \`nc\` sans \`-N\` ne ferme pas son côté`],
      bonne: 2,
      explication: `Chacun attend l'autre. Avec \`-N\`, \`nc\` ferme son côté à la fin de son entrée, et nginx ferme à son tour. Python, en HTTP/1.0, ferme toujours.`,
      revoir: 'nc',
    },
    {
      question: `Avec siege 4.0.7, une route qui rend toujours 404${N}: quelle disponibilité${N}?`,
      options: [`0,00${N}%`, `100,00${N}%`, `50,00${N}%`],
      bonne: 1,
      explication: `Au banc, 500 transactions, \`availability\` 100.00, et 0 réussie. Un 500 ou une connexion coupée font tomber la disponibilité, pas un 404.`,
      revoir: 'siege',
    },
    {
      question: `Le tester joint à la fiche exige-t-il une méthode que le sujet 24.1 ne demande pas${N}?`,
      options: [`Oui${N}: \`PUT\``, `Non${N}: seulement GET, POST et DELETE`, `Oui${N}: \`OPTIONS\``],
      bonne: 0,
      explication: `Sa mise en place demande une route \`/put_test/\` en \`PUT\`${N}; ses chaînes mentionnent aussi \`HEAD\`. Le sujet${N}: «${N}at least the GET, POST, and DELETE methods${N}», et «${N}Using it is not mandatory${N}».`,
      revoir: 'tester',
    },
  ],
  defi: `Ton correcteur te demande d'afficher dans le terminal une ligne par requête servie${N}: méthode, cible, code rendu et durée de traitement. Fais-le sans IA, et chronomètre-toi. Puis lance \`siege -b -c 10 -r 50\` sur une page vide${N}: autant de lignes que de transactions${N}? Et que devient ta disponibilité quand le terminal affiche tout${N}?`,
  precedent: { slug: 'robustesse', titre: 'Ne jamais planter' },
  suivant: null,
}
