// Page « Le fichier de configuration » : matiere dans docs/ressources/webserv-carte.md, concept 6, section 1.4 (IV.3 du sujet), 2.1 (fiche) et 2.3 (configuration, une directive a la fois).
// Les sorties sont celles de l'image amd64 du banc (nginx 1.18.0, curl 7.81.0), --network none : tout passe par le loopback.
// Anti-corrige (5.B.1, relecture stricte) : aucun parser du fichier de configuration, ni en code, ni en pseudo-code, ni en prose (blocs, accolades, points-virgules, heritage) ; aucune classe Config, Server ou Location ; le format reste le choix de l'etudiant.
// nginx : une notion par experience, sur un `server` d'une ligne ; jamais un `server` qui reunit routes, methodes, limites et pages d'erreur. limit_except et error_page sont dans la page precedente.
// Restent des questions : comment choisir la route, comment ton format exprimera le chemin du fichier, que faire de deux `server` sur le meme port ou d'une configuration invalide.
// Sondes par pid (modele : requetes-et-reponses-http apres ed1e886) : un port et un dossier /tmp/ng<port> par commande, nginx au premier plan lance en fond, arrete en fin de commande.
import type { DocsPage } from '../../../partage/docs.js'

const N = '\u00a0' // espace insecable avant : ; ? ! » et apres «

// Sortie exacte, ancree aux deux bouts.
const exacte = (s: string) => '(?<![\\s\\S])' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*(?![\\s\\S])'

// nginx au premier plan (daemon off) lance en fond : $g est son pid, que la sonde attend dans ss. `prep` remplit le dossier avant le lancement.
const nginx = (port: number, server: string, prep = '', sonde = `grep -q "pid=$g,"`, err = '') => `rm -rf /tmp/ng${port}; mkdir -p /tmp/ng${port}/www${prep}
printf 'pid /tmp/ng${port}/n.pid; error_log /tmp/ng${port}/e.log; events {}\\nhttp { access_log off; ${server} }\\n' > /tmp/ng${port}/n.conf
nginx -c /tmp/ng${port}/n.conf -g 'daemon off;'${err} & g=$!
until ss -ltnp | ${sonde}; do kill -0 $g || break; done`
const FIN = 'kill $g; wait $g'

const DEUX_PORTS = `${nginx(8101, 'server { listen 127.0.0.1:8101; root /tmp/ng8101/www/a; } server { listen 127.0.0.1:8102; root /tmp/ng8101/www/b; }', `/a /tmp/ng8101/www/b
echo 'site A' > /tmp/ng8101/www/a/index.html; echo 'site B' > /tmp/ng8101/www/b/index.html`, `grep "pid=$g," | grep -q ':8102 '`)}
curl -s http://127.0.0.1:8101/ http://127.0.0.1:8102/
ss -ltnp | grep "pid=$g," | awk '{print $4}' | sort
${FIN}`
const S_DEUX_PORTS = 'site A\nsite B\n127.0.0.1:8101\n127.0.0.1:8102'

// return 200 <mot> ne sert qu'a nommer la location qui repond.
const PREFIXE = `${nginx(8103, 'server { listen 127.0.0.1:8103; location / { return 200 racine; } location /img { return 200 img; } location /img/x/ { return 200 x; } }')}
for u in /img/a.png /imgs/a.png /img/x/a.png /IMG/a.png; do printf '%-13s' $u; curl -s -w '\\n' http://127.0.0.1:8103$u; done
${FIN}`
const S_PREFIXE = '/img/a.png   img\n/imgs/a.png  img\n/img/x/a.png x\n/IMG/a.png   racine'

// Le journal d'erreur est ecrit avant l'envoi du 404 : quand curl a fini, la ligne y est.
const ROOT_ALIAS = `${nginx(8104, 'server { listen 127.0.0.1:8104; location /kapouet/ { alias /tmp/ng8104/www/; } location /racine/ { root /tmp/ng8104/www; } }', `/pouic/toto && echo pouet > /tmp/ng8104/www/pouic/toto/pouet`)}
curl -s -w '%{http_code}\\n' http://127.0.0.1:8104/kapouet/pouic/toto/pouet
curl -s -o /dev/null -w '%{http_code}\\n' http://127.0.0.1:8104/racine/pouic/toto/pouet
grep -o 'open() "[^"]*"' /tmp/ng8104/e.log
${FIN}`
const S_ROOT_ALIAS = 'pouet\n200\n404\nopen() "/tmp/ng8104/www/racine/pouic/toto/pouet"'

const INDEX = `${nginx(8105, 'server { listen 127.0.0.1:8105; root /tmp/ng8105/www; index page.txt; }', `/dossier && echo page > /tmp/ng8105/www/dossier/page.txt`)}
for u in /dossier/ /dossier /; do curl -s -o /dev/null -w "$u %{http_code} %{redirect_url}\\n" http://127.0.0.1:8105$u; done | sed 's/ $//'
${FIN}`
const S_INDEX = '/dossier/ 200\n/dossier 301 http://127.0.0.1:8105/dossier/\n/ 403'

// sed coupe la date et la taille de chaque ligne du listing, qui changent d'un essai a l'autre.
const AUTOINDEX = `${nginx(8106, 'server { listen 127.0.0.1:8106; root /tmp/ng8106/www; autoindex on; }', `/pouic/toto /tmp/ng8106/www/dossier
echo pouet > /tmp/ng8106/www/pouic/f.txt; echo index > /tmp/ng8106/www/dossier/index.html`)}
curl -s http://127.0.0.1:8106/pouic/ | tr -d '\\r' | sed 's/  .*//'
curl -s -w '%{http_code}\\n' http://127.0.0.1:8106/dossier/
${FIN}`
const S_AUTOINDEX = '<html>\n<head><title>Index of /pouic/</title></head>\n<body>\n<h1>Index of /pouic/</h1><hr><pre><a href="../">../</a>\n<a href="toto/">toto/</a>\n<a href="f.txt">f.txt</a>\n</pre><hr></body>\n</html>\nindex\n200'

const TAILLE = `${nginx(8107, 'server { listen 127.0.0.1:8107; root /tmp/ng8107/www; client_max_body_size 10; }', ` && echo bonjour > /tmp/ng8107/www/index.html`)}
curl -si --data court http://127.0.0.1:8107/ | head -1 | tr -d '\\r'
curl -si -X POST -H "Content-Type: plain/text" --data "BODY IS HERE write something shorter or longer than body limit" http://127.0.0.1:8107/ | head -1 | tr -d '\\r'
${FIN}`
const S_TAILLE = 'HTTP/1.1 405 Not Allowed\nHTTP/1.1 413 Request Entity Too Large'

const REDIRECTION = `${nginx(8108, 'server { listen 127.0.0.1:8108; root /tmp/ng8108/www; location /ancien { return 301 /dossier/; } }', `/dossier && echo dossier > /tmp/ng8108/www/dossier/index.html`)}
curl -si http://127.0.0.1:8108/ancien | grep -E '^(HTTP|Location)' | tr -d '\\r'
curl -sL -w '%{http_code} %{num_redirects}\\n' http://127.0.0.1:8108/ancien
${FIN}`
const S_REDIRECTION = 'HTTP/1.1 301 Moved Permanently\nLocation: http://127.0.0.1:8108/dossier/\ndossier\n200 1'

// nginx ecrit ses avertissements sur stderr au demarrage : 2>&1 les garde a leur place dans la sortie.
const MEME_PORT = `${nginx(8109, 'server { listen 127.0.0.1:8109; return 200 premier; } server { listen 127.0.0.1:8109; return 200 second; }', '', undefined, ' 2>&1')}
curl -s -w '\\n' http://127.0.0.1:8109/
${FIN}
printf 'pid /tmp/ng8109/n.pid; events {}\\nhttp { server { listen 127.0.0.1:8109; listen 127.0.0.1:8109; } }\\n' > /tmp/ng8109/d.conf
timeout 5 nginx -c /tmp/ng8109/d.conf -g 'daemon off;' 2>&1; echo "exit $?"`
const S_MEME_PORT = 'nginx: [warn] conflicting server name "" on 127.0.0.1:8109, ignored\npremier\nnginx: [emerg] a duplicate listen 127.0.0.1:8109 in /tmp/ng8109/d.conf:2\nexit 1'

const ALIAS_BARRE = `${nginx(8110, 'server { listen 127.0.0.1:8110; location /kapouet { alias /tmp/ng8110/www/; } }', `/pouic && echo pouet > /tmp/ng8110/www/pouic/f
echo secret > /tmp/ng8110/secret`)}
curl -s -w '%{http_code}\\n' http://127.0.0.1:8110/kapouet/pouic/f
curl -s -w '%{http_code}\\n' http://127.0.0.1:8110/kapouet../secret
${FIN}`
const S_ALIAS_BARRE = 'pouet\n200\nsecret\n200'

const NGX = 'https://nginx.org/en/docs/http'

export const fichierDeConfiguration: DocsPage = {
  projet: 'webserv',
  slug: 'fichier-de-configuration',
  titre: 'Le fichier de configuration',
  intro: `Après cette page, tu sauras ce que le sujet demande au fichier de configuration, et ce que fait nginx 1.18 de chacune de ces notions, une à la fois${N}: un \`server\` par adresse et port, la \`location\` au plus long préfixe, \`root\` contre \`alias\`, \`index\` et \`autoindex\`, \`client_max_body_size\`, la redirection par \`return\`. Le format de ton fichier, et la manière de le lire, restent à toi.`,
  duree: '30 min avec les tests',
  prerequis: { slug: 'methodes-et-codes-de-statut', titre: 'Méthodes et codes de statut' },
  mans: [],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que dit le sujet' },
    {
      type: 'texte',
      texte: `Chapitre IV.1${N}: «${N}Your program must use a configuration file, provided as an argument on the command line, or available in a default path.${N}» Chapitre IV.3, un seul conseil de forme${N}: «${N}You can take inspiration from the ’server’ section of the NGINX configuration file.${N}» Puis ce que le fichier doit permettre${N}: «${N}Define all the interface:port pairs on which your server will listen to (defining multiple websites served by your program).${N}», «${N}Set up default error pages.${N}», «${N}Set the maximum allowed size for client request bodies.${N}», et des règles par route, «${N}no regex required here${N}»${N}: les méthodes acceptées, la redirection, le dossier où chercher le fichier, le listing, le fichier servi pour un dossier, les uploads, le CGI.`,
    },
    {
      type: 'texte',
      texte: `Le sujet n'impose **aucun format**${N}: ni syntaxe, ni noms de directives, ni comportement face à un fichier invalide. Il exige seulement${N}: «${N}You must provide configuration files and default files to test and demonstrate that every feature works during the evaluation.${N}» La feuille de correction de juin 2023 [fiche] fait, elle, «${N}Setup routes in a server to different directories.${N}», «${N}Setup a default file to search for if you ask for a directory.${N}» et «${N}Limit the client body${N}». Vérifie ces lignes sur la fiche de ton intra.`,
    },
    {
      type: 'texte',
      texte: `Cette page lit nginx 1.18, la référence que cite le sujet, **une notion par expérience**${N}: chaque configuration est un \`server\` d'une ligne, plus la directive étudiée, ou les \`location\` comparées, et \`return\` quand il ne sert qu'à savoir qui répond. Ce n'est pas un format pour webserv. Lire ton fichier, le découper et ranger ce qu'il dit${N}: ce travail et ses choix sont les tiens. Chaque commande a son port et son dossier \`/tmp/ng<port>\`${N}; nginx tourne au premier plan (\`daemon off\`), lancé en fond, \`$g\` est son pid, la sonde attend qu'il écoute, et la commande l'arrête en finissant.`,
    },

    { type: 'titre', id: 'server-listen', texte: 'server et listen' },
    {
      type: 'texte',
      texte: `Le sujet${N}: «${N}Your server must be able to listen to multiple ports to deliver different content (see Configuration file).${N}» Deux \`server\` d'une ligne, chacun avec son \`listen\` et son \`root\`${N}: le premier sert \`site A\` (un \`index.html\`, le fichier d'index par défaut de nginx) sur le port 8101, le second \`site B\` sur 8102. Puis \`ss\` liste les sockets en écoute de ce nginx.`,
    },
    {
      type: 'prediction',
      id: 'deux-ports',
      terminal: 'bash',
      commande: DEUX_PORTS,
      placeholder: `Combien de sockets en écoute, pour un seul nginx lancé${N}?`,
      sortie: S_DEUX_PORTS,
      surligner: ['site A', 'site B', '127.0.0.1:8102'],
      explication: `Un seul nginx lancé (le maître \`$g\` et son worker), deux sockets en écoute, deux sites. Une socket en écoute, c'est ce que la page [Sockets TCP](/comprendre/webserv/sockets-tcp) obtient avec \`bind\` et \`listen\`${N}; et le sujet veut un seul \`poll\` pour tout, «${N}listen included${N}» ([Non bloquant et poll](/comprendre/webserv/non-bloquant-et-poll)). Quand une connexion arrive sur l'une de ces sockets, comment ton serveur saura-t-il de quel \`server\` de ta configuration elle relève${N}?`,
      verif: { commande: DEUX_PORTS, attendu: exacte(S_DEUX_PORTS) },
    },

    { type: 'titre', id: 'location', texte: `location${N}: le plus long préfixe` },
    {
      type: 'texte',
      texte: `Une route s'écrit chez nginx \`location <préfixe> { … }\`. La documentation du module core${N}: «${N}Among them, the location with the longest matching prefix is selected and remembered.${N}» (\`them\`${N}: les \`location\` définies par un préfixe, les seules dont le sujet a besoin, puisque «${N}no regex required${N}».) Trois \`location\`, \`/\`, \`/img\` et \`/img/x/\`, qui répondent chacune par leur nom (\`return 200 <nom>\` ne sert ici qu'à savoir laquelle a répondu). Quatre URI.`,
    },
    {
      type: 'prediction',
      id: 'plus-long-prefixe',
      terminal: 'bash',
      commande: PREFIXE,
      placeholder: `Quelle location pour /imgs/a.png${N}? Et pour /IMG/a.png${N}?`,
      sortie: S_PREFIXE,
      surligner: ['/imgs/a.png  img', 'racine'],
      explication: `\`/img/x/a.png\` va à \`/img/x/\`, alors que \`/img\` est écrite avant${N}: chez nginx, la première écrite n'est pas celle qui gagne. \`/imgs/a.png\` va à \`/img\`${N}: le préfixe se compare caractère par caractère, et \`/imgs\` commence par \`/img\`. \`/IMG/a.png\` retombe sur \`/\`${N}: sous Linux, nginx distingue les majuscules (la documentation précise que sous macOS il ne le fait pas). Trois questions pour ton serveur, que le sujet ne tranche pas${N}: \`/imgs\` relève-t-il de la route \`/img\`${N}? Que fait-il si aucune route ne correspond, faute de \`/\`${N}? Et l'ordre des routes dans ton fichier compte-t-il${N}?`,
      verif: { commande: PREFIXE, attendu: exacte(S_PREFIXE) },
    },

    { type: 'titre', id: 'root-alias', texte: 'root contre alias' },
    {
      type: 'texte',
      texte: `L'exemple du sujet${N}: «${N}if URL /kapouet is rooted to /tmp/www, URL /kapouet/pouic/toto/pouet will search for /tmp/www/pouic/toto/pouet${N}». nginx a deux directives pour dire où chercher. \`root\`${N}: «${N}A path to the file is constructed by merely adding a URI to the value of the root directive.${N}» \`alias\`${N}: «${N}Defines a replacement for the specified location.${N}» Le dossier contient \`pouic/toto/pouet\`. Deux \`location\`, \`/kapouet/\` avec \`alias\`, \`/racine/\` avec \`root\`, sur le même dossier${N}; puis le chemin que nginx a essayé d'ouvrir, lu dans son journal d'erreur.`,
    },
    {
      type: 'prediction',
      id: 'root-contre-alias',
      terminal: 'bash',
      commande: ROOT_ALIAS,
      placeholder: `Lequel trouve pouet, et où l'autre a-t-il cherché${N}?`,
      sortie: S_ROOT_ALIAS,
      surligner: ['pouet', '/tmp/ng8104/www/racine/pouic/toto/pouet'],
      explication: `\`alias\` trouve \`pouet\`${N}: le préfixe \`/kapouet/\` a été remplacé par le dossier. \`root\` rend 404, et le journal dit pourquoi${N}: nginx a ajouté l'URI entière, \`/racine/\` compris, au dossier. L'exemple du sujet, qui **retire** le préfixe de la route, est donc un \`alias\` au sens de nginx, même s'il dit «${N}rooted${N}». Ton fichier dira-t-il «${N}remplacer le préfixe${N}», «${N}ajouter l'URI${N}», ou les deux${N}? Et pour une URI qui contient \`..\`, où ton chemin peut-il mener (l'onglet Essaie en montre un cas)${N}?`,
      verif: { commande: ROOT_ALIAS, attendu: exacte(S_ROOT_ALIAS) },
    },

    { type: 'titre', id: 'index-listing', texte: `Un dossier${N}: index, listing ou refus` },
    {
      type: 'texte',
      texte: `Le sujet veut deux réglages par route${N}: «${N}Enabling or disabling directory listing.${N}» et «${N}Default file to serve when the requested resource is a directory.${N}» Chez nginx, le second est \`index\` («${N}Defines files that will be used as an index.${N}»). Une seule directive, \`index page.txt\`${N}; le dossier \`dossier\` contient \`page.txt\`, la racine n'en a pas. Trois requêtes${N}: \`/dossier/\`, \`/dossier\` sans barre finale, \`/\`${N}; pour chacune le code et, s'il y en a une, l'adresse de redirection.`,
    },
    {
      type: 'prediction',
      id: 'index-page',
      terminal: 'bash',
      commande: INDEX,
      placeholder: `Et la racine, qui n'a pas de page.txt${N}?`,
      sortie: S_INDEX,
      surligner: ['301 http://127.0.0.1:8105/dossier/', '/ 403'],
      explication: `\`/dossier/\`${N}: 200, le dossier a son \`page.txt\`. \`/dossier\`${N}: nginx ne sert pas le dossier, il redirige vers \`/dossier/\` par un 301 (la redirection est le sujet d'une section plus bas). \`/\`${N}: **403**, et non 404${N}: le dossier existe, mais nginx n'a ni fichier d'index ni listing à rendre. Quel code rend ton serveur pour un dossier sans fichier d'index, et pour un dossier demandé sans barre finale${N}?`,
      verif: { commande: INDEX, attendu: exacte(S_INDEX) },
    },
    {
      type: 'texte',
      texte: `Le listing, chez nginx, est \`autoindex on\`. Sa documentation${N}: «${N}Usually a request is passed to the ngx_http_autoindex_module module when the ngx_http_index_module module cannot find an index file.${N}» Une seule directive, \`autoindex on\`. Le dossier \`pouic\` contient \`toto/\` et \`f.txt\`, sans fichier d'index${N}; \`dossier\` contient un \`index.html\`, le fichier d'index par défaut de nginx. \`sed\` coupe la date et la taille de chaque ligne du listing.`,
    },
    {
      type: 'prediction',
      id: 'autoindex-on',
      terminal: 'bash',
      commande: AUTOINDEX,
      placeholder: `Le listing de /pouic/, et /dossier/${N}: listing ou index${N}?`,
      sortie: S_AUTOINDEX,
      surligner: ['Index of /pouic/', '<a href="toto/">toto/</a>'],
      explication: `\`/pouic/\`${N}: une page HTML que nginx écrit lui-même, un lien par entrée, \`../\` compris, et les dossiers finis par \`/\`. \`/dossier/\`${N}: le fichier d'index, pas le listing, comme le dit la phrase citée. Le sujet ne dit rien de la forme du listing${N}: quels liens écris-tu, relatifs ou absolus, et que mets-tu pour \`../\` à la racine${N}?`,
      verif: { commande: AUTOINDEX, attendu: exacte(S_AUTOINDEX) },
    },

    { type: 'titre', id: 'taille', texte: 'client_max_body_size' },
    {
      type: 'texte',
      texte: `La documentation${N}: «${N}Sets the maximum allowed size of the client request body. If the size in a request exceeds the configured value, the 413 (Request Entity Too Large) error is returned to the client.${N}» Une seule directive, \`client_max_body_size 10\`. Deux \`POST\` sur \`/\`${N}: un corps de 5 octets, \`court\`, puis la commande de la fiche [fiche], «${N}Limit the client body (use: curl -X POST -H "Content-Type: plain/text" --data "BODY IS HERE write something shorter or longer than body limit")${N}». curl annonce chaque corps par \`Content-Length\`.`,
    },
    {
      type: 'prediction',
      id: 'taille-max',
      terminal: 'bash',
      commande: TAILLE,
      placeholder: `Le code de chaque POST${N}?`,
      sortie: S_TAILLE,
      surligner: ['413 Request Entity Too Large'],
      explication: `Le corps de 62 octets reçoit **413**. Le court reçoit 405${N}: nginx ne sert pas \`POST\` sur un fichier statique, comme dans la page [Méthodes et codes de statut](/comprendre/webserv/methodes-et-codes-de-statut). Le libellé est celui de nginx 1.18${N}; la RFC 9110, §15.5.14, l'appelle aujourd'hui «${N}413 (Content Too Large)${N}» et ajoute${N}: «${N}The server MAY terminate the request, if the protocol version in use allows it; otherwise, the server MAY close the connection.${N}» Ici le corps était annoncé. Et s'il arrive en \`chunked\`, sans longueur annoncée${N}: quand ton serveur sait-il qu'il dépasse, et la limite porte-t-elle sur les octets reçus ou sur le corps décodé${N}? La page [Uploads](/comprendre/webserv/uploads) y revient.`,
      verif: { commande: TAILLE, attendu: exacte(S_TAILLE) },
    },

    { type: 'titre', id: 'redirection', texte: 'La redirection' },
    {
      type: 'texte',
      texte: `Le sujet demande «${N}HTTP redirection.${N}» pour une route, sans dire laquelle. Chez nginx, \`return\`${N}: «${N}Stops processing and returns the specified code to a client.${N}» Une seule \`location /ancien\`, avec \`return 301 /dossier/\`. La ligne de statut et \`Location\`, puis la même requête avec \`curl -L\`, qui suit la redirection, et le nombre de redirections suivies.`,
    },
    {
      type: 'prediction',
      id: 'return-301',
      terminal: 'bash',
      commande: REDIRECTION,
      placeholder: `Que vaut Location${N}: /dossier/ ou autre chose${N}?`,
      sortie: S_REDIRECTION,
      surligner: ['301 Moved Permanently', 'Location: http://127.0.0.1:8108/dossier/'],
      explication: `La configuration dit \`/dossier/\`, la réponse dit \`http://127.0.0.1:8108/dossier/\`${N}: nginx complète l'adresse. La RFC 9110 ne l'exige pas, §10.2.2${N}: «${N}The field value consists of a single URI-reference. When it has the form of a relative reference ([URI], Section 4.2), the final value is computed by resolving it against the target URI${N}». curl suit, et obtient 200 après une redirection. Le code, ensuite${N}: 301 est «${N}Moved Permanently${N}» (§15.4.2), et la RFC en définit d'autres, 302, 303, 307, 308 (§15.4). Lesquels ta configuration permet-elle, et que mets-tu dans \`Location\`${N}?`,
      verif: { commande: REDIRECTION, attendu: exacte(S_REDIRECTION) },
    },

    { type: 'titre', id: 'methodes-erreurs', texte: 'Méthodes par route, pages d\'erreur' },
    {
      type: 'texte',
      texte: `Les deux réglages restants sont dans la page [Méthodes et codes de statut](/comprendre/webserv/methodes-et-codes-de-statut)${N}: \`limit_except GET { deny all; }\` fait répondre **403** à nginx 1.18 pour toute méthode autre que \`GET\` et \`HEAD\`, là où la RFC décrit un 405 avec \`Allow\`${N}; \`error_page 404 /perdu.html\` change le corps et garde le code **404**. Les mêmes questions valent ici${N}: 403 ou 405 pour une méthode refusée sur une route, et que faire si la page d'erreur prévue par le fichier n'existe pas${N}?`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Les textes.** La documentation de nginx, directive par directive${N}: le [module core](${NGX}/ngx_http_core_module.html) (\`listen\`, \`location\`, \`root\`, \`alias\`, \`client_max_body_size\`, \`error_page\`, \`limit_except\`), le [module index](${NGX}/ngx_http_index_module.html) (\`index\`), le [module autoindex](${NGX}/ngx_http_autoindex_module.html) (\`autoindex\`), le [module rewrite](${NGX}/ngx_http_rewrite_module.html) (\`return\`), et «${N}How nginx processes a request${N}». C'est la version en ligne, récente${N}; le banc a nginx 1.18 (2020), qui peut répondre autrement sur un détail.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'deux-server', texte: 'Deux server sur le même port' },
    {
      type: 'texte',
      texte: `La fiche [fiche]${N}: «${N}In the configuration, try to setup the same port multiple times. It should not work.${N}» Deux essais. D'abord deux \`server\`, chacun d'une ligne, sur le même \`listen\` (\`2>&1\` garde les messages de nginx à leur place). Puis un \`server\` qui répète deux fois le même \`listen\`, lancé sous \`timeout\` au cas où il démarrerait.`,
    },
    {
      type: 'prediction',
      id: 'meme-port',
      terminal: 'bash',
      commande: MEME_PORT,
      placeholder: `nginx démarre-t-il, et qui répond${N}?`,
      sortie: S_MEME_PORT,
      surligner: ['[warn]', 'premier', '[emerg]', 'exit 1'],
      explication: `Deux \`server\` sur un même port${N}: nginx démarre, avertit, et le premier répond. Sa documentation choisit le \`server\` d'un port par l'en-tête \`Host\`, parmi des \`server_name\`, et appelle le premier le «${N}default server${N}» de ce port${N}: ce sont les virtual hosts, que le sujet déclare «${N}out of scope${N}». Le même \`listen\` deux fois dans un \`server\`${N}: refus, avec le fichier et la ligne, et nginx ne démarre pas. «${N}It should not work${N}» est donc une exigence de la fiche, pas le comportement de nginx dans le premier cas. Que fait ton serveur des deux${N}? Et d'un fichier invalide en général, dont le sujet ne dit rien${N}: refuser de démarrer, avec quel message${N}?`,
      verif: { commande: MEME_PORT, attendu: exacte(S_MEME_PORT) },
    },

    { type: 'titre', id: 'alias-barre', texte: 'alias et la barre finale' },
    {
      type: 'texte',
      texte: `Une \`location /kapouet\` sans barre finale, avec \`alias\` vers un dossier qui en a une. Un fichier \`secret\` est posé à côté du dossier servi, **hors** de lui. Deux requêtes${N}: \`/kapouet/pouic/f\`, puis \`/kapouet../secret\`.`,
    },
    {
      type: 'prediction',
      id: 'alias-sans-barre',
      terminal: 'bash',
      commande: ALIAS_BARRE,
      placeholder: `secret est hors du dossier servi${N}: 404, 403 ou 200${N}?`,
      sortie: S_ALIAS_BARRE,
      surligner: ['secret'],
      explication: `nginx 1.18 sert \`secret\`, qui est hors du dossier. \`/kapouet../secret\` commence par \`/kapouet\`${N}; si \`alias\` remplace ce préfixe par \`/tmp/ng8110/www/\`, comme dans l'expérience \`root\` contre \`alias\`, le chemin devient \`/tmp/ng8110/www/../secret\` (déduit${N}: la sortie ne montre que le fichier servi). Pour nginx, \`kapouet..\` n'était pas un \`..\` de l'URI. La cause est dans la configuration${N}: la \`location\` finit sans barre, l'\`alias\` avec une. Ton serveur compose un chemin à partir d'une URI${N}: peut-il sortir de son dossier, par \`..\`, par \`%2e%2e\`, par un préfixe mal coupé${N}?`,
      verif: { commande: ALIAS_BARRE, attendu: exacte(S_ALIAS_BARRE) },
    },

    { type: 'titre', id: 'papier', texte: `Sur papier, quelle route${N}?` },
    {
      type: 'texte',
      texte: `Une configuration nginx avec trois routes${N}: \`location / { root /srv/site; }\`, \`location /img/ { alias /srv/images/; }\`, \`location /docs { root /srv; }\`. Pour chaque URI, écris la \`location\` choisie et le chemin que nginx cherchera${N}; puis refais l'exercice pour **ton** format, et note où les deux diffèrent. Les réponses se vérifient en lançant nginx comme ci-dessus.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'A', texte: `\`/img/chat.png\`` },
        { titre: 'B', texte: `\`/img\`, sans barre finale.` },
        { titre: 'C', texte: `\`/docs/guide.html\`` },
        { titre: 'D', texte: `\`/docsplus/a.html\`` },
        { titre: 'E', texte: `\`/index.html\`` },
      ],
    },

    { type: 'titre', id: 'ton-serveur', texte: 'Sur ton propre serveur' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Deux ports', texte: `Deux sites sur deux ports dans ton fichier, puis \`curl\` sur chacun${N}: le bon contenu revient-il${N}? \`ss -ltnp\` montre-t-il les deux sockets, pour un seul processus${N}?` },
        { titre: 'L\'exemple /kapouet', texte: `Configure la route du sujet et demande \`/kapouet/pouic/toto/pouet\`${N}: quel fichier ton serveur ouvre-t-il${N}? Ajoute une trace temporaire du chemin si tu ne le sais pas.` },
        { titre: 'Un dossier', texte: `Un dossier avec fichier par défaut, un sans, listing activé puis désactivé${N}: les codes sont-ils ceux que tu avais prévus${N}?` },
        { titre: 'La limite', texte: `La commande \`curl\` de la fiche, avec une limite plus petite puis plus grande que le corps. Puis le même corps en \`-H 'Transfer-Encoding: chunked'\`.` },
        { titre: 'Un fichier faux', texte: `Une erreur de syntaxe dans ton format, une option inconnue, le même port deux fois${N}: ton serveur refuse-t-il de démarrer, avec un message qui dit où${N}?` },
      ],
    },
  ],
  verifie: [
    {
      question: `nginx, \`location /img/ { root /srv; }\`, requête \`/img/a.png\`. Quel fichier cherche-t-il${N}?`,
      options: [`\`/srv/a.png\``, `\`/srv/img/a.png\``, `\`/srv/img/img/a.png\``],
      bonne: 1,
      explication: `\`root\` ajoute l'URI entière au dossier${N}: «${N}merely adding a URI to the value of the root directive${N}».`,
      revoir: 'root-alias',
    },
    {
      question: `nginx, \`location /img/ { alias /srv/; }\`, même requête. Quel fichier${N}?`,
      options: [`\`/srv/a.png\``, `\`/srv/img/a.png\``, `\`/img/a.png\``],
      bonne: 0,
      explication: `\`alias\` remplace le préfixe \`/img/\` par \`/srv/\`. C'est le comportement de l'exemple \`/kapouet\` du sujet.`,
      revoir: 'root-alias',
    },
    {
      question: `nginx 1.18, deux routes, \`location /img\` et \`location /\`. Laquelle reçoit \`/imgs/a.png\`${N}?`,
      options: [`\`/\`, car \`/imgs\` n'est pas le dossier \`/img\``, `Aucune, nginx rend 404`, `\`/img\`, le plus long préfixe qui correspond`],
      bonne: 2,
      explication: `Le préfixe se compare caractère par caractère${N}: \`/imgs/a.png\` commence par \`/img\`, qui est plus long que \`/\`.`,
      revoir: 'location',
    },
    {
      question: `nginx 1.18, un dossier sans fichier d'index, \`autoindex\` désactivé. Quel code${N}?`,
      options: [`404 (Not Found)`, `403 (Forbidden)`, `200 avec un corps vide`],
      bonne: 1,
      explication: `Le dossier existe, mais nginx n'a rien à rendre${N}: 403. C'est la requête \`/\` de l'expérience \`index page.txt\`.`,
      revoir: 'index-listing',
    },
    {
      question: `nginx 1.18 avec \`client_max_body_size 10\` reçoit un \`POST\` de 62 octets annoncé par \`Content-Length\`. Quelle ligne de statut${N}?`,
      options: [`\`HTTP/1.1 413 Request Entity Too Large\``, `\`HTTP/1.1 405 Not Allowed\``, `\`HTTP/1.1 400 Bad Request\``],
      bonne: 0,
      explication: `413, avec le libellé de nginx 1.18${N}; la RFC 9110 dit aujourd'hui «${N}Content Too Large${N}». Le 405 est celui du corps court.`,
      revoir: 'taille',
    },
  ],
  defi: `Ton correcteur te demande d'ajouter à ton fichier de configuration une option qui change le fichier servi pour un dossier, sur une seule route, puis de la montrer avec \`curl\`. Fais-le sans IA, et chronomètre-toi. Que se passe-t-il si le fichier nommé n'existe pas${N}?`,
  precedent: { slug: 'methodes-et-codes-de-statut', titre: 'Méthodes et codes de statut' },
  suivant: { slug: 'uploads', titre: 'Uploads' },
}
