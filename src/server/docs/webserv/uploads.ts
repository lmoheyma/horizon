// Page « Uploads » : matiere dans docs/ressources/webserv-carte.md, concept 7, section 2.3 (ce que curl envoie, corps de requete chez nginx) et 5.B.12 (choix laisse a l'etudiant).
// Les sorties sont celles de l'image amd64 du banc (nginx 1.18.0, curl 7.81.0, netcat-openbsd 1.218), --network none : tout passe par le loopback.
// Anti-corrige (5.B.1, consigne de la tache) : aucun parser de multipart/form-data ni de corps chunked, ni en code, ni en pseudo-code, ni en prose pas a pas ; le format se lit sur des originaux (curl capture par nc -l, lu avec cat -A) et dans la RFC 7578 citee.
// Extraire le fichier du multipart ou ranger le corps entier : les deux formes sont montrees, le choix reste a l'etudiant (5.B.12).
// nginx : dav_methods sur un `server` d'une ligne, une notion par experience ; la limite en chunked a besoin de dav_methods PUT (sans lui, nginx 1.18 rend 405, page fichier-de-configuration).
// Expect: 100-continue (5.B.13) : la regex porte sur ce qui est recu, jamais sur la duree.
// Sondes par pid (modele : requetes-et-reponses-http apres ed1e886) : un port par commande (8121 a 8130), un dossier propre (mktemp -d, /tmp/ng<port>), tout ce qui est lance est arrete en fin de commande.
import type { DocsPage } from '../../../partage/docs.js'

const N = '\u00a0' // espace insecable avant : ; ? ! » et apres «

// Sortie exacte, ancree aux deux bouts ; `hasard` remplace le boundary de l'exemple, tire au hasard par curl a chaque envoi.
const exacte = (s: string) => '(?<![\\s\\S])' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*(?![\\s\\S])'
const hasard = (s: string) => exacte(s).replace(/c60ac4ecf0508532/g, '[0-9a-f]{16}')

// nc -l capture ce que curl envoie dans req ; curl abandonne au bout d'une seconde, faute de reponse.
const capture = (port: number) => `nc -l 127.0.0.1 ${port} > req & n=$!
until ss -ltnp | grep -q "pid=$n,"; do kill -0 $n || break; done`
const PETIT = `cd "$(mktemp -d)" && printf 'bonjour\\n' > petit`

// nginx au premier plan (daemon off) lance en fond : $g est son pid. www est en 777 : le worker de nginx (nobody) doit pouvoir y ecrire.
const nginx = (port: number, directives: string) => `rm -rf /tmp/ng${port}; mkdir -p /tmp/ng${port}/www && chmod 777 /tmp/ng${port}/www
printf 'pid /tmp/ng${port}/n.pid; error_log /tmp/ng${port}/e.log; events {}\\nhttp { access_log off; server { listen 127.0.0.1:${port}; root /tmp/ng${port}/www;${directives} } }\\n' > /tmp/ng${port}/n.conf
nginx -c /tmp/ng${port}/n.conf -g 'daemon off;' & g=$!
until ss -ltnp | grep -q "pid=$g,"; do kill -0 $g || break; done`
const FIN = 'kill $g; wait $g'

const MULTIPART = `${PETIT}
${capture(8121)}
curl -s --max-time 1 -F fichier=@petit -F titre=essai http://127.0.0.1:8121/up; wait $n; cat -A req`
const S_MULTIPART = 'POST /up HTTP/1.1^M$\nHost: 127.0.0.1:8121^M$\nUser-Agent: curl/7.81.0^M$\nAccept: */*^M$\nContent-Length: 307^M$\nContent-Type: multipart/form-data; boundary=------------------------c60ac4ecf0508532^M$\n^M$\n--------------------------c60ac4ecf0508532^M$\nContent-Disposition: form-data; name="fichier"; filename="petit"^M$\nContent-Type: application/octet-stream^M$\n^M$\nbonjour$\n^M$\n--------------------------c60ac4ecf0508532^M$\nContent-Disposition: form-data; name="titre"^M$\n^M$\nessai^M$\n--------------------------c60ac4ecf0508532--^M$'

// curl -T attend une seconde un `100 Continue` avant d'envoyer le corps : seul l'en-tete (jusqu'a la ligne vide) est sur d'etre arrive.
const BRUT = `${PETIT}
${capture(8122)}
curl -s --max-time 1 --data-binary @petit http://127.0.0.1:8122/up; wait $n; cat -A req; echo
${capture(8122)}
curl -s --max-time 1 -T petit http://127.0.0.1:8122/up/; wait $n; sed '/^\\r$/q' req | cat -A`
const S_BRUT = 'POST /up HTTP/1.1^M$\nHost: 127.0.0.1:8122^M$\nUser-Agent: curl/7.81.0^M$\nAccept: */*^M$\nContent-Length: 8^M$\nContent-Type: application/x-www-form-urlencoded^M$\n^M$\nbonjour$\n\nPUT /up/petit HTTP/1.1^M$\nHost: 127.0.0.1:8122^M$\nUser-Agent: curl/7.81.0^M$\nAccept: */*^M$\nContent-Length: 8^M$\nExpect: 100-continue^M$\n^M$'

const TEL_QUEL = `${nginx(8123, ' dav_methods PUT;')}
${PETIT}
curl -s -T petit http://127.0.0.1:8123/brut.txt
curl -s -X PUT -F fichier=@petit http://127.0.0.1:8123/form.txt
cmp petit /tmp/ng8123/www/brut.txt && echo identique
cat -A /tmp/ng8123/www/form.txt
${FIN}`
const S_TEL_QUEL = 'identique\n--------------------------c60ac4ecf0508532^M$\nContent-Disposition: form-data; name="fichier"; filename="petit"^M$\nContent-Type: application/octet-stream^M$\n^M$\nbonjour$\n^M$\n--------------------------c60ac4ecf0508532--^M$'

// Le 100 Continue de nginx peut preceder la reponse finale : grep -v le retire, la page le montre plus bas.
const CYCLE = `${nginx(8124, ' dav_methods PUT DELETE;')}
${PETIT}
for i in 1 2; do curl -si -T petit http://127.0.0.1:8124/ | grep -E '^(HTTP|Location)' | grep -v ' 100 ' | tr -d '\\r'; done
curl -s http://127.0.0.1:8124/petit
for i in 1 2; do curl -si -X DELETE http://127.0.0.1:8124/petit | head -1 | tr -d '\\r'; done
${FIN}`
const S_CYCLE = 'HTTP/1.1 201 Created\nLocation: http://127.0.0.1:8124/petit\nHTTP/1.1 204 No Content\nbonjour\nHTTP/1.1 204 No Content\nHTTP/1.1 404 Not Found'

// ferme : dossier de root en 755, ou le worker (nobody) ne peut pas ecrire ; absent n'existe pas. nginx journalise l'echec avant de repondre.
const DROITS = `${nginx(8125, ' dav_methods PUT;')}
mkdir /tmp/ng8125/www/ferme && chmod 755 /tmp/ng8125/www/ferme
${PETIT}
for d in ferme absent; do curl -si -T petit http://127.0.0.1:8125/$d/ | grep '^HTTP' | tail -1 | tr -d '\\r'; done
grep -o 'rename() .* failed ([^)]*)' /tmp/ng8125/e.log
${FIN}`
const S_DROITS = 'HTTP/1.1 500 Internal Server Error\nHTTP/1.1 500 Internal Server Error\nrename() "/var/lib/nginx/body/0000000001" to "/tmp/ng8125/www/ferme/petit" failed (13: Permission denied)\nrename() "/var/lib/nginx/body/0000000002" to "/tmp/ng8125/www/absent/petit" failed (2: No such file or directory)'
const R_DROITS = exacte(S_DROITS).replace(/000000000[12]/g, '[0-9]{10}')

// Les corps chunked sont ecrits a la main : 3 + 4 = 7 octets de donnees en 22 octets envoyes, puis 20 octets en un morceau (14 en hexadecimal).
const CHUNKED = `${nginx(8126, ' dav_methods PUT; client_max_body_size 10;')}
printf 'PUT /a.txt HTTP/1.1\\r\\nHost: x\\r\\nTransfer-Encoding: chunked\\r\\n\\r\\n3\\r\\nabc\\r\\n4\\r\\ndefg\\r\\n0\\r\\n\\r\\n' | nc -N 127.0.0.1 8126 | head -1 | tr -d '\\r'
printf 'PUT /b.txt HTTP/1.1\\r\\nHost: x\\r\\nTransfer-Encoding: chunked\\r\\n\\r\\n14\\r\\nabcdefghijklmnopqrst\\r\\n0\\r\\n\\r\\n' | nc -N 127.0.0.1 8126 | head -1 | tr -d '\\r'
printf 'PUT /c.txt HTTP/1.1\\r\\nHost: x\\r\\nContent-Length: 20\\r\\n\\r\\nabcdefghijklmnopqrst' | nc -N 127.0.0.1 8126 | head -1 | tr -d '\\r'
ls /tmp/ng8126/www; cat /tmp/ng8126/www/a.txt
${FIN}`
const S_CHUNKED = 'HTTP/1.1 201 Created\nHTTP/1.1 413 Request Entity Too Large\nHTTP/1.1 413 Request Entity Too Large\na.txt\nabcdefg'

// Seules les lignes d'en-tete sont gardees : le corps de zeros n'a pas de fin de ligne.
const SEUIL = `cd "$(mktemp -d)" && head -c 1048576 /dev/zero > m && head -c 1048577 /dev/zero > m1
for f in m m1; do
  ${capture(8127)}
  curl -s --max-time 1 --data-binary @$f http://127.0.0.1:8127/up; wait $n
  grep -a -E '^(Content-Length|Expect)' req | cat -A
done`
const S_SEUIL = 'Content-Length: 1048576^M$\nContent-Length: 1048577^M$\nExpect: 100-continue^M$'

// La limite par defaut de nginx est 1 Mio : gros (1 Mio + 1) la depasse.
const NGINX_100 = `${nginx(8128, ' dav_methods PUT;')}
${PETIT} && head -c 1048577 /dev/zero > gros
for f in petit gros; do curl -sv -T $f http://127.0.0.1:8128/ 2>&1 | grep -E '^> (PUT|Content-Length|Expect)|^< HTTP' | tr -d '\\r'; done
ls /tmp/ng8128/www
${FIN}`
const S_NGINX_100 = '> PUT /petit HTTP/1.1\n> Content-Length: 8\n> Expect: 100-continue\n< HTTP/1.1 100 Continue\n< HTTP/1.1 201 Created\n> PUT /gros HTTP/1.1\n> Content-Length: 1048577\n> Expect: 100-continue\n< HTTP/1.1 413 Request Entity Too Large\npetit'

const NOM = `${PETIT}
${capture(8129)}
curl -s --max-time 1 -F 'fichier=@petit;filename=../../etc/x' http://127.0.0.1:8129/up; wait $n
grep -a '^Content-Disposition' req | cat -A`
const S_NOM = 'Content-Disposition: form-data; name="fichier"; filename="../../etc/x"^M$'

// nc ne repond jamais : curl attend son 100 Continue, envoie le corps quand meme, puis attend une reponse jusqu'a --max-time 4. On compte ce que nc a recu apres la ligne vide.
const SANS_100 = `cd "$(mktemp -d)" && head -c 1048577 /dev/zero > m1
${capture(8130)}
curl -s --max-time 4 --data-binary @m1 http://127.0.0.1:8130/up; echo "curl exit $?"; wait $n
grep -a -c '^Expect: 100-continue' req; sed '1,/^\\r$/d' req | wc -c`
const S_SANS_100 = 'curl exit 28\n1\n1048577'

const RFC = 'https://www.rfc-editor.org/rfc'

export const uploads: DocsPage = {
  projet: 'webserv',
  slug: 'uploads',
  titre: 'Uploads',
  intro: `Après cette page, tu sauras ce qu'envoie un client qui téléverse un fichier (un corps brut, ou un corps \`multipart/form-data\`), ce que nginx 1.18 en range sur le disque, ce qu'il répond (201, 204, 413, 500), comment la taille maximale s'applique à un corps \`chunked\`, et ce que veut dire \`Expect: 100-continue\`. Ce que ton serveur garde du corps, et sous quel nom, reste ton choix.`,
  duree: '30 min avec les tests',
  prerequis: { slug: 'fichier-de-configuration', titre: 'Le fichier de configuration' },
  mans: [],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que dit le sujet' },
    {
      type: 'texte',
      texte: `Chapitre IV.1${N}: «${N}Clients must be able to upload files.${N}» Chapitre IV.3, parmi les règles d'une route${N}: «${N}Uploading files from the clients to the server is authorized, and storage location is provided.${N}» C'est tout. Ni méthode, ni format de corps, ni code de réponse, ni nom du fichier rangé. La feuille de correction de juin 2023 [fiche] ajoute${N}: «${N}Upload some file to the server and get it back.${N}» Vérifie cette ligne sur la fiche de ton intra.`,
    },
    {
      type: 'texte',
      texte: `Un upload est donc un **corps de requête**, celui de la page [Requêtes et réponses HTTP](/comprendre/webserv/requetes-et-reponses-http), annoncé par \`Content-Length\` ou \`Transfer-Encoding: chunked\`. Ce qui change, c'est ce qu'il y a dedans. Cette page le lit sur des originaux${N}: ce que curl envoie, capturé par \`nc -l\` et lu avec \`cat -A\` (\`^M\` pour CR, \`$\` pour LF), puis ce qu'en fait nginx 1.18 avec son module WebDAV (\`dav_methods\`), une notion par expérience. Chaque commande a son port et son dossier, et arrête ce qu'elle a lancé.`,
    },

    { type: 'titre', id: 'multipart', texte: 'Ce qu\'envoie un formulaire' },
    {
      type: 'texte',
      texte: `Un formulaire HTML qui envoie un fichier (\`<input type="file">\`) utilise le format \`multipart/form-data\`${N}; curl le produit avec \`-F\` (le navigateur n'a pas été testé au banc). Deux champs${N}: \`fichier\`, le contenu de \`petit\` (\`bonjour\` et un saut de ligne, 8 octets), et \`titre\`, le texte \`essai\`.`,
    },
    {
      type: 'prediction',
      id: 'capture-multipart',
      terminal: 'bash',
      commande: MULTIPART,
      placeholder: `Où sont les 8 octets de petit, et son nom${N}?`,
      sortie: S_MULTIPART,
      surligner: ['boundary=------------------------c60ac4ecf0508532', 'filename="petit"', 'bonjour$'],
      explication: `Un seul corps de 307 octets pour 8 octets de fichier. Le \`Content-Type\` annonce un \`boundary\`, que curl tire au hasard à chaque envoi. La [RFC 7578](${RFC}/rfc7578), §4${N}: «${N}A multipart/form-data body contains a series of parts separated by a boundary.${N}» §4.1${N}: «${N}the parts are delimited with a boundary delimiter, constructed using CRLF, "--", and the value of the "boundary" parameter.${N}» §4.2, chaque partie a son en-tête \`Content-Disposition\` avec le \`name\` du champ, et, pour un fichier, «${N}a name for the file SHOULD be supplied as well, by using a "filename" parameter${N}». Le nom du fichier n'est donc pas dans l'URL, mais au milieu du corps, et \`bonjour$\` est entouré de lignes qui ne sont pas à lui.`,
      verif: { commande: MULTIPART, attendu: hasard(S_MULTIPART) },
    },

    { type: 'titre', id: 'brut', texte: 'Un corps brut' },
    {
      type: 'texte',
      texte: `L'autre forme${N}: le corps **est** le fichier. curl l'envoie avec \`--data-binary\` (en \`POST\`) ou avec \`-T\`, qui fait un \`PUT\` et ajoute le nom du fichier à une URL finie par \`/\`. Deux captures${N}: la requête entière de \`--data-binary\`, puis l'en-tête seul de \`-T\`, jusqu'à la ligne vide.`,
    },
    {
      type: 'prediction',
      id: 'capture-brut',
      terminal: 'bash',
      commande: BRUT,
      placeholder: `Où est le nom du fichier, cette fois${N}?`,
      sortie: S_BRUT,
      surligner: ['Content-Type: application/x-www-form-urlencoded', 'PUT /up/petit HTTP/1.1', 'Expect: 100-continue'],
      explication: `Avec \`--data-binary\`, le corps est \`bonjour$\`, rien d'autre, et le nom \`petit\` n'est nulle part${N}: c'est l'URL qui dira où ranger. curl l'étiquette pourtant \`application/x-www-form-urlencoded\`, ce qu'il n'est pas${N}: \`Content-Type\` est ce que le client **déclare**. Avec \`-T\`, le nom est dans la cible, \`/up/petit\`. Et cet en-tête porte \`Expect: 100-continue\`, alors que le fichier fait 8 octets${N}: une section plus bas y revient. Le sujet ne demande pas \`PUT\` («${N}at least the GET, POST, and DELETE methods${N}»)${N}: si ton serveur ne le fait pas, c'est par \`POST\` que les fichiers arriveront.`,
      verif: { commande: BRUT, attendu: exacte(S_BRUT) },
    },

    { type: 'titre', id: 'ranger', texte: 'Extraire le fichier, ou ranger le corps' },
    {
      type: 'texte',
      texte: `nginx range ce qu'il reçoit tel quel. \`dav_methods PUT\`, seule directive ajoutée, lui fait accepter \`PUT\`${N}; le dossier servi est ouvert en écriture. Deux envois${N}: \`petit\` en corps brut vers \`brut.txt\`, puis le même fichier en \`multipart\` (\`-X PUT -F\`) vers \`form.txt\`. \`cmp\` compare \`brut.txt\` à l'original${N}; \`cat -A\` montre \`form.txt\`.`,
    },
    {
      type: 'prediction',
      id: 'tel-quel',
      terminal: 'bash',
      commande: TEL_QUEL,
      placeholder: `Que contient form.txt${N}: bonjour, ou autre chose${N}?`,
      sortie: S_TEL_QUEL,
      surligner: ['identique', 'filename="petit"'],
      explication: `En corps brut, le fichier rangé est l'original, octet pour octet. En \`multipart\`, nginx a rangé **le corps entier**, boundary et en-têtes de partie compris${N}: nginx n'est pas un serveur de formulaires. Deux choix possibles pour ton serveur, et le sujet n'en impose aucun${N}: ranger le corps tel quel, ou en extraire le fichier. Lequel répond à «${N}Upload some file to the server and get it back${N}», si le correcteur envoie son fichier par un formulaire${N}? Et si tu extrais, sous quel nom ranges-tu, celui de \`filename\`, celui de l'URL, un nom à toi${N}? Ce choix, tu le justifieras en soutenance.`,
      verif: { commande: TEL_QUEL, attendu: hasard(S_TEL_QUEL) },
    },

    { type: 'titre', id: 'codes', texte: 'Créé, remplacé, relu, effacé' },
    {
      type: 'texte',
      texte: `RFC 9110, §9.3.4${N}: «${N}If the target resource does not have a current representation and the PUT successfully creates one, then the origin server MUST inform the user agent by sending a 201 (Created) response. If the target resource does have a current representation and that representation is successfully modified in accordance with the state of the enclosed representation, then the origin server MUST send either a 200 (OK) or a 204 (No Content) response to indicate successful completion of the request.${N}» \`dav_methods PUT DELETE\`, seule directive. Le même \`PUT\` deux fois, un \`GET\`, puis le même \`DELETE\` deux fois.`,
    },
    {
      type: 'prediction',
      id: 'cycle',
      terminal: 'bash',
      commande: CYCLE,
      placeholder: `Les deux PUT ont-ils le même code${N}?`,
      sortie: S_CYCLE,
      surligner: ['201 Created', 'Location: http://127.0.0.1:8124/petit', '204 No Content'],
      explication: `201 et \`Location\` pour la création, 204 pour le remplacement, comme la RFC le demande à \`PUT\`. Pour \`POST\`, §9.3.3 est plus souple${N}: «${N}If one or more resources has been created on the origin server as a result of successfully processing a POST request, the origin server SHOULD send a 201 (Created) response containing a Location header field that provides an identifier for the primary resource created${N}». \`GET\` relit \`bonjour\`, le «${N}get it back${N}» de la fiche. \`DELETE\`${N}: 204, puis 404${N}; le cas d'un dossier protégé est dans [Méthodes et codes de statut](/comprendre/webserv/methodes-et-codes-de-statut). Quel code rend ton \`POST\` d'upload, et que met-il dans \`Location\`${N}?`,
      verif: { commande: CYCLE, attendu: exacte(S_CYCLE) },
    },

    { type: 'titre', id: 'disque', texte: 'Où ranger, et quand ça échoue' },
    {
      type: 'texte',
      texte: `Le lieu de stockage vient de la configuration («${N}storage location is provided${N}»). Écrire dans un fichier ordinaire ne passe pas par \`poll\`, chapitre IV.1${N}: «${N}You are not required to use poll() (or an equivalent function) for regular disk files; read() and write() on them do not require readiness notifications.${N}» Et quand le disque refuse${N}? Deux \`PUT\`${N}: dans \`ferme\`, un dossier où le worker de nginx (\`nobody\`) n'a pas le droit d'écrire, puis dans \`absent\`, qui n'existe pas. Puis les lignes du journal d'erreur.`,
    },
    {
      type: 'prediction',
      id: 'droits',
      terminal: 'bash',
      commande: DROITS,
      placeholder: `403, 404, 409 ou 500${N}?`,
      sortie: S_DROITS,
      surligner: ['500 Internal Server Error', '13: Permission denied', '2: No such file or directory'],
      explication: `nginx 1.18 rend **500** dans les deux cas. Le journal nomme l'appel qui a échoué, \`rename\` (qui n'est pas dans la liste des fonctions du sujet), et l'erreur${N}: droit refusé, puis dossier absent. La RFC laisse le choix${N}: 403, quand le serveur «${N}understood the request but refuses to fulfill it${N}» (§15.5.4), 409 (§15.5.10), ou 500, «${N}an unexpected condition${N}» (§15.6.1). Qu'est-ce qui est inattendu pour ton serveur${N}: un dossier de stockage sans droits, que la configuration a pourtant nommé${N}? Et que fait-il d'un fichier à moitié écrit quand le client disparaît${N}?`,
      verif: { commande: DROITS, attendu: R_DROITS },
    },

    { type: 'titre', id: 'limite', texte: 'La taille maximale, en chunked' },
    {
      type: 'texte',
      texte: `La page [Le fichier de configuration](/comprendre/webserv/fichier-de-configuration) a montré \`client_max_body_size\` sur un corps annoncé par \`Content-Length\`. Sans module DAV, nginx sert les fichiers en lecture seule et refuse les méthodes qui écrivent (page [Méthodes et codes de statut](/comprendre/webserv/methodes-et-codes-de-statut))${N}: \`dav_methods PUT\` lui fait lire et ranger le corps, et \`client_max_body_size 10\` est la notion étudiée. Trois \`PUT\` écrits à la main${N}: 7 octets en deux morceaux \`chunked\` (22 octets sur le fil), 20 octets en un morceau, 20 octets par \`Content-Length\`. Puis le dossier, et \`a.txt\`.`,
    },
    {
      type: 'prediction',
      id: 'limite-chunked',
      terminal: 'bash',
      commande: CHUNKED,
      placeholder: `22 octets envoyés pour 7 de données${N}: 201 ou 413${N}?`,
      sortie: S_CHUNKED,
      surligner: ['201 Created', '413 Request Entity Too Large', 'abcdefg'],
      explication: `Le premier passe${N}: 22 octets sur le fil, mais 7 de données, et c'est sur les données que nginx compte. Le second, 20 octets de données, reçoit 413 comme le troisième, sans qu'aucun \`Content-Length\` l'ait annoncé. \`a.txt\` contient \`abcdefg\`${N}: le corps rangé est décodé, sans tailles ni CRLF. Comment ton serveur sait-il qu'un corps \`chunked\` dépasse, alors que rien ne l'annonce${N}? À partir de quel octet répond-il, et que fait-il de ce qui arrive encore${N}?`,
      verif: { commande: CHUNKED, attendu: exacte(S_CHUNKED) },
    },

    { type: 'titre', id: 'expect', texte: 'Expect: 100-continue' },
    {
      type: 'texte',
      texte: `RFC 9110, §10.1.1${N}: «${N}A "100-continue" expectation informs recipients that the client is about to send (presumably large) content in this request and wishes to receive a 100 (Continue) interim response if the method, target URI, and header fields are not sufficient to cause an immediate success, redirect, or error response.${N}» curl le fait avec \`-T\`, on l'a vu. Avec \`--data-binary\`${N}? Deux corps de zéros capturés par \`nc -l\`, 1${N}048${N}576 octets (1 Mio) puis un de plus${N}; seuls \`Content-Length\` et \`Expect\` sont gardés.`,
    },
    {
      type: 'prediction',
      id: 'seuil',
      terminal: 'bash',
      commande: SEUIL,
      placeholder: `Lequel des deux porte Expect${N}?`,
      sortie: S_SEUIL,
      surligner: ['Expect: 100-continue'],
      explication: `Au-delà de 1 Mio, curl 7.81 ajoute \`Expect: 100-continue\`${N}; d'autres versions de curl ont d'autres seuils, et aucun navigateur n'a été testé au banc. Le serveur ne choisit pas${N}: il reçoit l'en-tête ou non. Et s'il ne répond pas \`100 Continue\`, le manuel de curl dit, pour \`--expect100-timeout\`${N}: «${N}By default curl will wait one second.${N}» La RFC le permet au client${N}: «${N}such a client MAY proceed to send the content even if it has not yet received a response.${N}»`,
      verif: { commande: SEUIL, attendu: exacte(S_SEUIL) },
    },
    {
      type: 'texte',
      texte: `Côté serveur, §10.1.1 demande, à une requête HTTP/1.1 qui porte cette attente, «${N}an immediate response with a final status code, if that status can be determined by examining just the method, target URI, and header fields${N}», ou sinon «${N}an immediate 100 (Continue) response to encourage the client to send the request content.${N}» nginx 1.18, avec \`dav_methods PUT\` et sa limite par défaut, 1 Mio (la documentation donne pour défaut \`client_max_body_size 1m;\`)${N}: \`petit\`, puis 1 Mio et un octet. \`curl -v\` marque d'un \`>\` ce qu'il envoie, d'un \`<\` ce qu'il reçoit.`,
    },
    {
      type: 'prediction',
      id: 'nginx-100',
      terminal: 'bash',
      commande: NGINX_100,
      placeholder: `nginx répond-il 100 Continue aux deux${N}?`,
      sortie: S_NGINX_100,
      surligner: ['< HTTP/1.1 100 Continue', '< HTTP/1.1 413 Request Entity Too Large'],
      explication: `Pour \`petit\`, nginx répond \`100 Continue\`, reçoit le corps, puis rend le code final, 201. Pour \`gros\`, l'en-tête suffit${N}: \`Content-Length\` dépasse la limite par défaut (aucune directive de limite n'est ajoutée ici), et nginx rend 413 tout de suite, sans 100${N}; le corps n'est jamais rangé (\`ls\` ne montre que \`petit\`). Un 100 n'est pas la réponse, §15.2${N}: «${N}The 1xx (Informational) class of status code indicates an interim response for communicating connection status or request progress prior to completing the requested action and sending a final response.${N}» Que fait ton serveur d'un \`Expect\`${N}: rien, et le client attend une seconde${N}; ou bien il répond, et alors à quel moment${N}?`,
      verif: { commande: NGINX_100, attendu: exacte(S_NGINX_100) },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Les textes.** La [RFC 7578](${RFC}/rfc7578) («${N}Returning Values from Forms: multipart/form-data${N}», 2015), §4 pour le format${N}; la [RFC 9110](${RFC}/rfc9110), §9.3.3 (\`POST\`), §9.3.4 (\`PUT\`), §10.1.1 (\`Expect\`), §15.3.2 (201)${N}; la [RFC 9112](${RFC}/rfc9112) pour \`chunked\`. Côté nginx, le [module DAV](https://nginx.org/en/docs/http/ngx_http_dav_module.html) et \`client_max_body_size\` dans le [module core](https://nginx.org/en/docs/http/ngx_http_core_module.html), en version récente${N}; le banc a nginx 1.18.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'nom-du-client', texte: 'Un nom de fichier venu du client' },
    {
      type: 'texte',
      texte: `curl laisse choisir le \`filename\` envoyé (\`;filename=\`). Un client peut donc écrire n'importe quoi. Capture de l'en-tête de la partie, pour \`filename=../../etc/x\`.`,
    },
    {
      type: 'prediction',
      id: 'nom-traversee',
      terminal: 'bash',
      commande: NOM,
      placeholder: `curl nettoie-t-il le nom${N}?`,
      sortie: S_NOM,
      surligner: ['filename="../../etc/x"'],
      explication: `curl l'envoie tel quel. La RFC 7578, §4.2, s'adresse au serveur${N}: «${N}do not use the file name blindly, check and possibly change to match local file system conventions if applicable, and do not use directory path information that may be present.${N}» Si ton serveur range sous ce nom, dans quel dossier finit le fichier${N}? Et un nom vide, un nom avec \`/\`, un nom qui existe déjà${N}?`,
      verif: { commande: NOM, attendu: exacte(S_NOM) },
    },

    { type: 'titre', id: 'sans-100', texte: 'Un serveur qui ignore Expect' },
    {
      type: 'texte',
      texte: `\`nc -l\` ne répond jamais${N}: ni \`100 Continue\`, ni réponse finale. curl envoie 1 Mio et un octet avec \`--max-time 4\`. Puis le nombre de lignes \`Expect\` reçues, et le nombre d'octets reçus après la ligne vide.`,
    },
    {
      type: 'prediction',
      id: 'corps-sans-100',
      terminal: 'bash',
      commande: SANS_100,
      placeholder: `nc reçoit-il le corps, sans avoir répondu 100${N}?`,
      sortie: S_SANS_100,
      surligner: ['1048577'],
      explication: `Le corps entier est arrivé${N}: curl a cessé d'attendre le \`100\` et l'a envoyé. Le 28 de curl («${N}Operation timeout${N}») vient de la réponse finale, qui n'est jamais venue. Un serveur qui ignore \`Expect\` reçoit donc ses gros uploads, une seconde plus tard${N}; un serveur qui répond 413 sur l'en-tête, comme nginx, s'épargne le corps. Lequel est le tien${N}?`,
      verif: { commande: SANS_100, attendu: exacte(S_SANS_100) },
    },

    { type: 'titre', id: 'papier', texte: 'Sur papier, deux questions sur le multipart' },
    {
      type: 'texte',
      texte: `Reprends la sortie de l'expérience «${N}Ce qu'envoie un formulaire${N}» et réponds à ces deux questions en t'appuyant sur la RFC 7578, sans écrire de code.`,
    },
    { type: 'texte', texte: `Les octets de \`petit\` sont \`bonjour\` et un LF. Le \`^M$\` qui suit \`bonjour$\` est-il au fichier${N}? Relis la phrase de §4.1 sur le délimiteur.` },
    { type: 'texte', texte: `Le corps arrive en plusieurs \`recv\`, et un \`recv\` peut s'arrêter au milieu du boundary. Qu'est-ce que cela change pour ton serveur${N}?` },

    { type: 'titre', id: 'ton-serveur', texte: 'Sur ton propre serveur' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Envoyer, relire', texte: `\`curl -F fichier=@image.png\` vers ta route d'upload, puis \`curl -o copie.png\` et \`cmp image.png copie.png\`. Le fichier relu est-il l'original, ou le corps entier${N}? C'était ton choix${N}: lequel${N}?` },
        { titre: 'Un fichier binaire', texte: `Une image, ou \`head -c 100000 /dev/urandom\`${N}: des octets nuls et des CRLF au milieu du fichier passent-ils intacts${N}?` },
        { titre: 'La limite', texte: `Un corps juste sous la limite de ta configuration, puis juste au-dessus, en \`Content-Length\` puis avec \`-H 'Transfer-Encoding: chunked'\`. Les codes sont-ils ceux que tu as prévus${N}?` },
        { titre: 'Plus de 1 Mio', texte: `\`curl -v --data-binary @gros\` vers ton serveur${N}: vois-tu \`Expect: 100-continue\`, et une réponse \`100\` de ta part${N}?` },
        { titre: 'Effacer', texte: `\`DELETE\` du fichier envoyé, deux fois${N}; puis dans un dossier sans droit d'écriture. La fiche demande «${N}with and without permission${N}».` },
      ],
    },
  ],
  verifie: [
    {
      question: `\`curl -T petit http://127.0.0.1:8080/up/\` envoie quelle requête${N}?`,
      options: [`\`POST /up/\` avec un corps \`multipart\``, `\`PUT /up/petit\` avec le fichier comme corps`, `\`PUT /up/\` avec le nom dans un en-tête`],
      bonne: 1,
      explication: `\`-T\` fait un \`PUT\`, ajoute le nom à une URL finie par \`/\`, et le corps est le fichier, rien d'autre.`,
      revoir: 'brut',
    },
    {
      question: `Dans un corps \`multipart/form-data\` envoyé par \`curl -F fichier=@petit\`, où est le nom \`petit\`${N}?`,
      options: [`Dans l'URL`, `Dans l'en-tête \`Content-Type\` de la requête`, `Dans le \`Content-Disposition\` de la partie, \`filename="petit"\``],
      bonne: 2,
      explication: `RFC 7578, §4.2${N}: le nom du fichier va dans le paramètre \`filename\` du \`Content-Disposition\` de sa partie, au milieu du corps.`,
      revoir: 'multipart',
    },
    {
      question: `nginx 1.18 avec \`dav_methods PUT\` reçoit le corps \`multipart\` d'un \`curl -X PUT -F\`. Que range-t-il${N}?`,
      options: [`Le corps entier, boundary et en-têtes de partie compris`, `Le contenu du fichier seul`, `Rien${N}: il rend 415`],
      bonne: 0,
      explication: `nginx range le corps tel quel. Extraire le fichier est un choix, que le sujet n'impose pas.`,
      revoir: 'ranger',
    },
    {
      question: `\`client_max_body_size 10\`, un \`PUT\` en \`chunked\` de deux morceaux, 3 et 4 octets, 22 octets sur le fil. Que répond nginx 1.18${N}?`,
      options: [`413, 22 octets dépassent 10`, `201${N}: la limite porte sur les 7 octets de données`, `411, faute de \`Content-Length\``],
      bonne: 1,
      explication: `La limite porte sur le corps décodé${N}: 7 octets, sous la limite. Le fichier rangé contient \`abcdefg\`.`,
      revoir: 'limite',
    },
    {
      question: `curl 7.81 envoie 1${N}048${N}577 octets avec \`--data-binary\` à un serveur qui ne répond jamais \`100 Continue\`. Que se passe-t-il${N}?`,
      options: [`curl abandonne sans envoyer le corps`, `curl envoie le corps tout de suite, sans \`Expect\``, `curl envoie \`Expect: 100-continue\`, attend, puis envoie le corps quand même`],
      bonne: 2,
      explication: `Au-delà de 1 Mio, curl 7.81 annonce \`Expect\`, attend une seconde par défaut, puis envoie le corps${N}: \`nc\` reçoit ses 1${N}048${N}577 octets.`,
      revoir: 'expect',
    },
  ],
  defi: `Ton correcteur te demande que ton serveur refuse un upload si un fichier du même nom existe déjà dans le dossier de stockage, avec un code que tu justifies par la RFC 9110. Fais-le sans IA, et chronomètre-toi. Puis montre-le avec \`curl\`, deux fois de suite.`,
  precedent: { slug: 'fichier-de-configuration', titre: 'Le fichier de configuration' },
  suivant: { slug: 'cgi', titre: 'CGI' },
}
