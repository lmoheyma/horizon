// Page « WordPress et PHP-FPM » : matiere dans docs/ressources/inception-carte.md, concept 9, pieges 2.3 (socket Unix, SCRIPT_FILENAME, environnement des workers, comptes WordPress), 5.A.10, 5.B.8.
// Banc (Debian 12.15 arm64, PHP 8.2.35, libfcgi-bin, --init, --network none, sans demon) : chaque `verif` est rejouee par npm run docs:verifier.
// php-fpm se detache : chaque commande l'attend par son fichier de pid, son pid (kill -0) et son ecoute, puis l'arrete ; chaque jouet a son port et son dossier /tmp/fpm-<port>.
// Pool jouet = un pool [jouet] ecrit a part (forme de B17 : workers nobody, 127.0.0.1:<port>, pm static) ; www.conf de Debian seulement lu tel quel (grep '^listen'), jamais copie ni modifie ; ni `php-fpm8.2 -h`, ni `-tt`.
// Anti-corrige (carte 5.C, ruling 5.B.8) : ni bloc location, ni directive fastcgi_* ecrite, ni lien vers ngx_http_fastcgi_module (son exemple de configuration est celle du projet), module nomme seulement ;
// aucune option de premier plan ; la directive qui rend l'environnement aux workers n'est pas nommee ; ni wp-config.php, ni WP-CLI, ni installation de WordPress : questions.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

// php-fpm avec la configuration de Debian, telle quelle : attendu par son fichier de pid, son pid et son socket.
const DEBIAN = `php-fpm8.2
for i in $(seq 100); do [ -s /run/php/php8.2-fpm.pid ] && break; sleep 0.1; done
m=$(cat /run/php/php8.2-fpm.pid)
for i in $(seq 100); do kill -0 $m || break; [ -S /run/php/php8.2-fpm.sock ] && break; sleep 0.1; done`

const ARRET_DEBIAN = `kill $m
for i in $(seq 100); do kill -0 $m 2> /dev/null || break; sleep 0.1; done`

// Le pool jouet, ecrit a part dans son dossier. `avant` precede la commande php-fpm8.2 (une variable d'environnement).
const lance = (port: number, avant = '') => `rm -rf /tmp/fpm-${port} && mkdir -p /tmp/fpm-${port} && cd /tmp/fpm-${port}
printf '[global]\\npid = /tmp/fpm-${port}/pid\\nerror_log = /tmp/fpm-${port}/fpm.log\\n\\n[jouet]\\nuser = nobody\\ngroup = nogroup\\nlisten = 127.0.0.1:${port}\\npm = static\\npm.max_children = 1\\n' > jouet.conf
${avant}php-fpm8.2 -y jouet.conf
for i in $(seq 100); do [ -s pid ] && break; sleep 0.1; done
m=$(cat pid)
for i in $(seq 100); do kill -0 $m || break; ss -tlnH | grep -q ' 127\\.0\\.0\\.1:${port} ' && break; sleep 0.1; done`

const arret = (port: number) => `${ARRET_DEBIAN}
cd / && rm -rf /tmp/fpm-${port}`

// Attend aussi les deux workers, deja passes a www-data et renommes, puisque la sortie les affiche.
const PROCESSUS = `${DEBIAN}
for i in $(seq 100); do kill -0 $m || break; [ "$(ps -o user=,args= -C php-fpm8.2 | grep -c -E '^(root +php-fpm: master process|www-data php-fpm: pool www$)')" = 3 ] && break; sleep 0.1; done
ps -o user=,args= -C php-fpm8.2
${ARRET_DEBIAN}`

const SOCKET = `${DEBIAN}
grep '^listen' /etc/php/8.2/fpm/pool.d/www.conf
stat -c '%A %U:%G %n' /run/php/php8.2-fpm.sock
echo '-- sockets Unix en ecoute'
ss -xlnH | awk '{print $5}'
echo '-- ports TCP en ecoute'
ss -tlnH | wc -l
${ARRET_DEBIAN}`

const PORT = `${lance(9123)}
echo '-- ports TCP en ecoute'
ss -tlnH | awk '{print $4}'
echo '-- sockets Unix en ecoute'
ss -xlnH | wc -l
${arret(9123)}`

const REQUETES = `${lance(9124)}
echo '<?php echo "bonjour de PHP ", PHP_VERSION, "\\n";' > bonjour.php
requete() { env -i REQUEST_METHOD=GET "$@" cgi-fcgi -bind -connect 127.0.0.1:9124 2> erreur | tr -d '\\r'; [ -s erreur ] && echo "stderr: $(cat erreur)"; }
echo '-- SCRIPT_FILENAME=/tmp/fpm-9124/bonjour.php'
requete SCRIPT_FILENAME=/tmp/fpm-9124/bonjour.php
echo '-- sans SCRIPT_FILENAME'
requete
echo '-- SCRIPT_FILENAME=/tmp/fpm-9124/absent.php'
requete SCRIPT_FILENAME=/tmp/fpm-9124/absent.php
${arret(9124)}`

const FICHIER = `${lance(9125)}
echo '<?php echo "execute par ", posix_getpwuid(posix_geteuid())["name"], "\\n";' > page.php
chown nobody: page.php && chmod 600 page.php
stat -c '%A %U %n' page.php
echo '-- daemon lit le fichier'
runuser -u daemon -- cat page.php 2>&1
echo '-- daemon envoie la requete'
runuser -u daemon -- env -i REQUEST_METHOD=GET SCRIPT_FILENAME=/tmp/fpm-9125/page.php cgi-fcgi -bind -connect 127.0.0.1:9125 | tr -d '\\r' | tail -n 1
chown root: page.php
stat -c '%A %U %n' page.php
echo '-- root envoie la requete'
env -i REQUEST_METHOD=GET SCRIPT_FILENAME=/tmp/fpm-9125/page.php cgi-fcgi -bind -connect 127.0.0.1:9125 2> erreur | tr -d '\\r' | grep -v '^$'
grep -o 'Unable to open primary script.*' erreur
${arret(9125)}`

const ENVIRONNEMENT = `${lance(9126, 'JOUET=present ')}
echo '<?php var_dump(getenv("JOUET"));' > env.php
echo '-- php-fpm, getenv("JOUET") dans le script'
env -i REQUEST_METHOD=GET SCRIPT_FILENAME=/tmp/fpm-9126/env.php cgi-fcgi -bind -connect 127.0.0.1:9126 | tr -d '\\r' | tail -n 1
echo '-- php en ligne de commande, meme variable'
JOUET=present php -r 'var_dump(getenv("JOUET"));'
${arret(9126)}`

const DROITS = `${DEBIAN}
echo '<?php echo "bonjour\\n";' > /tmp/socket.php
echo '-- root, par le fichier'
env -i REQUEST_METHOD=GET SCRIPT_FILENAME=/tmp/socket.php cgi-fcgi -bind -connect /run/php/php8.2-fpm.sock | tr -d '\\r' | tail -n 1
echo '-- nobody, par le fichier'
runuser -u nobody -- env -i REQUEST_METHOD=GET SCRIPT_FILENAME=/tmp/socket.php cgi-fcgi -bind -connect /run/php/php8.2-fpm.sock 2>&1; echo "exit=$?"
${ARRET_DEBIAN}
rm /tmp/socket.php`

const SPEC = 'https://fastcgi-archives.github.io/FastCGI_Specification.html'

export const wordpressEtPhpFpm: DocsPage = {
  projet: 'inception',
  slug: 'wordpress-et-php-fpm',
  titre: 'WordPress et PHP-FPM',
  intro: `Après cette page, tu sauras pourquoi NGINX confie une page PHP à un autre programme, ce que transporte une requête FastCGI et à quoi sert \`SCRIPT_FILENAME\`, ce qu'est un pool de PHP-FPM et ce que change son écoute, socket Unix ou port TCP, qui ouvre le fichier PHP et pourquoi deux conteneurs ont affaire aux mêmes fichiers, pourquoi une variable d'environnement n'arrive pas au code PHP, et quelles questions WordPress te pose avant d'être installé.`,
  duree: '30 min avec les tests',
  prerequis: { slug: 'reseaux-docker', titre: 'Réseaux Docker' },
  mans: ['man cgi-fcgi', 'man ss', 'man runuser'],
  comprendre: [
    { type: 'titre', id: 'relais', texte: 'NGINX ne parle pas PHP' },
    {
      type: 'texte',
      texte: `Le sujet, dans sa liste de la partie obligatoire${N}: «${N}A Docker container that contains WordPress + php-fpm (it must be installed and configured) only, without nginx.${N}» WordPress est écrit en PHP. NGINX, lui, sert des fichiers et relaie des requêtes${N}: il n'exécute pas de PHP. Pour une page \`.php\`, il passe la requête à un autre programme, **PHP-FPM** (FastCGI Process Manager), qui exécute le script et lui rend la réponse. Les deux se parlent en **FastCGI**, un protocole né de CGI. La [spécification](${SPEC}) marque la différence${N}: «${N}FastCGI is designed to support long-lived application processes, i.e. application servers.${N}» CGI lance un processus par requête${N}; FastCGI garde des processus qui enchaînent les requêtes.`,
    },
    {
      type: 'texte',
      texte: `Une requête FastCGI porte des **paramètres**, des couples nom-valeur${N}: «${N}FCGI_PARAMS is a stream record type used in sending name-value pairs from the Web server to the application.${N}» Ce sont les variables de CGI (méthode, chemin demandé, en-têtes…), dont une qui compte pour PHP-FPM, \`SCRIPT_FILENAME\`. Pour voir ce qui passe sans NGINX, le banc a \`cgi-fcgi\` (paquet \`libfcgi-bin\`), un petit client qui, d'après son manuel, «${N}forwards the CGI environment variables and stdin data to the FastCGI application${N}». Ses paramètres sont donc ses variables d'environnement${N}: les commandes de cette page le lancent sous \`env -i\`, qui vide l'environnement, pour n'envoyer que les paramètres écrits.`,
    },

    { type: 'titre', id: 'pool', texte: 'Un master, un pool de workers' },
    {
      type: 'texte',
      texte: `PHP-FPM, c'est un processus **master** et des **pools** de **workers**. Chaque pool a ses réglages, son utilisateur et son écoute${N}; ses workers exécutent les scripts. Sur Debian, le paquet \`php8.2-fpm\` fournit une configuration générale, \`/etc/php/8.2/fpm/php-fpm.conf\`, et un pool, \`www\`, dans \`pool.d/www.conf\`. Au banc, \`php-fpm8.2\` lancé sans option${N}: il rend la main aussitôt, la commande lit son pid dans son fichier de pid, l'attend, liste ses processus avec leur utilisateur, puis l'arrête. Rendre la main, c'est se détacher${N}: la page [Dockerfile et PID 1](/comprendre/inception/dockerfile-et-pid-1) pose la question pour chaque serveur, et elle reste à toi.`,
    },
    {
      type: 'prediction',
      id: 'processus',
      terminal: 'bash',
      commande: PROCESSUS,
      placeholder: `Combien de processus, et sous quel utilisateur${N}?`,
      sortie: 'root     php-fpm: master process (/etc/php/8.2/fpm/php-fpm.conf)\nwww-data php-fpm: pool www\nwww-data php-fpm: pool www',
      surligner: ['master process', 'www-data php-fpm: pool www'],
      explication: `Un master en root, qui lit la configuration et ouvre l'écoute, et deux workers du pool \`www\`, sous \`www-data\` (le pool de Debian demande \`pm = dynamic\` et \`pm.start_servers = 2\`). C'est un worker qui exécutera le script, avec les droits de \`www-data\`. PHP-FPM réécrit le nom de ses processus${N}: \`ps\` affiche \`php-fpm: master process\`, pas la ligne de commande.`,
      verif: { commande: PROCESSUS, attendu: '(?<![\\s\\S])root +php-fpm: master process \\(/etc/php/8\\.2/fpm/php-fpm\\.conf\\)\\nwww-data php-fpm: pool www\\nwww-data php-fpm: pool www\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'socket', texte: 'Le pool de Debian écoute un fichier' },
    {
      type: 'texte',
      texte: `Chaque pool écoute là où le dit sa directive \`listen\`, que la documentation de PHP-FPM définit ainsi${N}: «${N}The address on which to accept FastCGI requests.${N}» Cette adresse peut être un **socket Unix**, un fichier spécial qui ne sert qu'aux programmes de la même machine, ou un **port TCP**. Au banc, même lancement${N}: les lignes \`listen\` du pool de Debian, le fichier de socket, puis ce que \`ss\` voit en écoute.`,
    },
    {
      type: 'prediction',
      id: 'socket-debian',
      terminal: 'bash',
      commande: SOCKET,
      placeholder: `Un fichier, un port, ou les deux${N}?`,
      sortie: 'listen = /run/php/php8.2-fpm.sock\nlisten.owner = www-data\nlisten.group = www-data\nsrw-rw---- www-data:www-data /run/php/php8.2-fpm.sock\n-- sockets Unix en ecoute\n/run/php/php8.2-fpm.sock\n-- ports TCP en ecoute\n0',
      surligner: ['listen = /run/php/php8.2-fpm.sock', 'srw-rw----'],
      explication: `Le pool \`www\` écoute un **fichier**, \`/run/php/php8.2-fpm.sock\` (le \`s\` en tête des droits), et aucun port TCP. Un client du même conteneur s'y connecte par son chemin. Un client d'un autre conteneur ne trouve pas ce chemin dans son propre système de fichiers. Les droits du fichier décident qui peut s'y connecter${N}: la partie Essaie le montre.`,
      verif: { commande: SOCKET, attendu: '(?<![\\s\\S])listen = /run/php/php8\\.2-fpm\\.sock\\nlisten\\.owner = www-data\\nlisten\\.group = www-data\\nsrw-rw---- www-data:www-data /run/php/php8\\.2-fpm\\.sock\\n-- sockets Unix en ecoute\\n/run/php/php8\\.2-fpm\\.sock\\n-- ports TCP en ecoute\\n0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'port', texte: 'Un jouet sur un port' },
    {
      type: 'texte',
      texte: `Les expériences suivantes n'utilisent plus le pool de Debian, mais un pool **jouet**, écrit à part dans un fichier de configuration complet que \`php-fpm8.2 -y\` lit à la place de celui de Debian. La section \`[global]\` range le fichier de pid et le journal dans le dossier de la commande${N}; le pool \`[jouet]\` a un seul worker, sous \`nobody\`, et écoute un port TCP de la boucle locale. Chaque commande a son port et son dossier, \`/tmp/fpm-<port>\`, et arrête son php-fpm avant de finir. Au banc, ce qui écoute.`,
    },
    {
      type: 'prediction',
      id: 'port-jouet',
      terminal: 'bash',
      commande: PORT,
      placeholder: `Un fichier de socket, un port, ou les deux${N}?`,
      sortie: '-- ports TCP en ecoute\n127.0.0.1:9123\n-- sockets Unix en ecoute\n0',
      surligner: ['127.0.0.1:9123'],
      explication: `Avec une adresse et un port, le pool écoute en TCP, ici sur le port 9123 de la **boucle locale**, et ne crée aucun fichier de socket. Le port 9123 est celui du jouet, sans rapport avec le schéma du sujet.`,
      verif: { commande: PORT, attendu: '(?<![\\s\\S])-- ports TCP en ecoute\\n127\\.0\\.0\\.1:9123\\n-- sockets Unix en ecoute\\n0\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Le schéma du sujet («${N}Here is an example diagram of the expected result${N}») relie WordPress et NGINX par le port 9000${N}; le texte du sujet ne fixe ni port ni adresse. La page [Réseaux Docker](/comprendre/inception/reseaux-docker) a montré qu'un serveur qui écoute sur \`127.0.0.1\` n'est joignable que depuis son propre conteneur. Pour ta pile, donc${N}: socket ou port, quelle adresse, quel port, et dans quel fichier l'écris-tu${N}? La documentation de PHP-FPM met un avertissement juste sous \`listen\`${N}: «${N}An exposed FastCGI endpoint allows arbitrary code execution.${N}» Qui doit pouvoir joindre ton pool, et qui ne le doit pas${N}?`,
    },

    { type: 'titre', id: 'script-filename', texte: `SCRIPT_FILENAME${N}: le chemin du script` },
    {
      type: 'texte',
      texte: `PHP-FPM ne reçoit pas le script dans la requête${N}: il reçoit son **chemin**, dans le paramètre \`SCRIPT_FILENAME\`, et ouvre le fichier lui-même. Au banc, un script jouet d'une ligne, \`bonjour.php\`, et trois requêtes de \`cgi-fcgi\` vers le pool jouet${N}: avec \`SCRIPT_FILENAME\`, sans, puis vers un fichier qui n'existe pas. Chaque requête porte aussi \`REQUEST_METHOD=GET\`, la méthode HTTP. La fonction \`requete\` affiche la réponse, puis, préfixé par \`stderr\`, ce que PHP-FPM a envoyé sur le flux d'erreur de la réponse.`,
    },
    {
      type: 'prediction',
      id: 'requetes',
      terminal: 'bash',
      commande: REQUETES,
      placeholder: 'La réponse, dans chacun des trois cas',
      sortie: '-- SCRIPT_FILENAME=/tmp/fpm-9124/bonjour.php\nContent-type: text/html; charset=UTF-8\n\nbonjour de PHP 8.2.35\n-- sans SCRIPT_FILENAME\nStatus: 404 Not Found\nContent-type: text/html; charset=UTF-8\n\nFile not found.\nstderr: Primary script unknown\n-- SCRIPT_FILENAME=/tmp/fpm-9124/absent.php\nStatus: 404 Not Found\nContent-type: text/html; charset=UTF-8\n\nFile not found.\nstderr: Primary script unknown',
      surligner: ['bonjour de PHP 8.2.35', 'Status: 404 Not Found', 'Primary script unknown'],
      explication: `La réponse FastCGI ressemble à une réponse HTTP${N}: des en-têtes, une ligne vide, le corps. C'est le serveur web qui en fait la vraie réponse au navigateur. Sans \`SCRIPT_FILENAME\`, ou si le chemin ne mène à rien chez PHP-FPM, même résultat${N}: «${N}Primary script unknown${N}» sur le flux d'erreur, et une 404 «${N}File not found.${N}». Dans ta pile, pas de \`cgi-fcgi\`${N}: c'est NGINX qui envoie la requête et ses paramètres, par son module \`ngx_http_fastcgi_module\`. Quels paramètres doit-il envoyer, avec quelles valeurs, et vers quelle adresse${N}? C'est ta configuration.`,
      verif: { commande: REQUETES, attendu: '(?<![\\s\\S])-- SCRIPT_FILENAME=/tmp/fpm-9124/bonjour\\.php\\nContent-type: text/html; charset=UTF-8\\n\\nbonjour de PHP 8\\.2\\.\\d+\\n-- sans SCRIPT_FILENAME\\nStatus: 404 Not Found\\nContent-type: text/html; charset=UTF-8\\n\\nFile not found\\.\\nstderr: Primary script unknown\\n-- SCRIPT_FILENAME=/tmp/fpm-9124/absent\\.php\\nStatus: 404 Not Found\\nContent-type: text/html; charset=UTF-8\\n\\nFile not found\\.\\nstderr: Primary script unknown\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'fichiers', texte: 'Qui ouvre le fichier' },
    {
      type: 'texte',
      texte: `Ce chemin, qui l'ouvre${N}? Les workers du jouet tournent sous \`nobody\`. Au banc, \`daemon\` joue le rôle du serveur web${N}: un autre utilisateur, qui envoie la requête. Le script appartient à \`nobody\`, en \`600\`, et affiche l'utilisateur qui l'exécute${N}; \`daemon\` ne peut pas le lire. Puis le même fichier passe à root, toujours en \`600\`, et c'est root qui envoie la requête. La commande garde la ligne utile du flux d'erreur.`,
    },
    {
      type: 'prediction',
      id: 'qui-ouvre',
      terminal: 'bash',
      commande: FICHIER,
      placeholder: `daemon, qui ne peut pas lire le fichier, obtient-il la page${N}? Et root${N}?`,
      sortie: '-rw------- nobody page.php\n-- daemon lit le fichier\ncat: page.php: Permission denied\n-- daemon envoie la requete\nexecute par nobody\n-rw------- root page.php\n-- root envoie la requete\nStatus: 403 Forbidden\nContent-type: text/html; charset=UTF-8\nAccess denied.\nUnable to open primary script: /tmp/fpm-9125/page.php (Permission denied)',
      surligner: ['execute par nobody', 'Status: 403 Forbidden'],
      explication: `Celui qui envoie la requête ne lit jamais le fichier${N}: \`daemon\` obtient la page d'un script qu'il ne peut pas ouvrir. C'est le worker qui l'ouvre, sous son propre utilisateur, \`nobody\`, sur **son** système de fichiers. À l'inverse, root peut lire le fichier, mais le worker non${N}: 403, «${N}Access denied.${N}». Ce qui compte, ce sont le chemin et les droits **du côté de PHP-FPM**.`,
      verif: { commande: FICHIER, attendu: '(?<![\\s\\S])-rw------- nobody page\\.php\\n-- daemon lit le fichier\\ncat: page\\.php: Permission denied\\n-- daemon envoie la requete\\nexecute par nobody\\n-rw------- root page\\.php\\n-- root envoie la requete\\nStatus: 403 Forbidden\\nContent-type: text/html; charset=UTF-8\\nAccess denied\\.\\nUnable to open primary script: /tmp/fpm-9125/page\\.php \\(Permission denied\\)\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Dans ta pile, NGINX et PHP-FPM sont dans deux conteneurs, chacun avec son système de fichiers (page [Images et conteneurs](/comprendre/inception/images-et-conteneurs)). Le chemin que NGINX envoie doit donc exister dans le conteneur WordPress, et le fichier y être lisible par l'utilisateur des workers. Le schéma du sujet relie le volume «${N}WordPress${N}» aux deux conteneurs, WordPress et NGINX. Pourquoi NGINX aurait-il besoin de ces fichiers, lui qui n'exécute pas de PHP${N}? Sous quel chemin chaque conteneur les voit-il, et le chemin envoyé à PHP-FPM est-il celui que voit PHP-FPM${N}? À qui appartiennent-ils dans le volume${N}?`,
    },

    { type: 'titre', id: 'environnement', texte: 'Une variable que PHP ne voit pas' },
    {
      type: 'texte',
      texte: `Dans un conteneur, les variables d'environnement arrivent au processus principal, et ses enfants en héritent. PHP-FPM transmet-il les siennes au code PHP${N}? Au banc, le pool jouet lancé avec \`JOUET=present\` dans son environnement, et un script qui affiche \`getenv("JOUET")\`. Pour comparer, le même appel avec \`php\` en ligne de commande, la même variable dans son environnement.`,
    },
    {
      type: 'prediction',
      id: 'variable-invisible',
      terminal: 'bash',
      commande: ENVIRONNEMENT,
      placeholder: `Que rend getenv("JOUET") dans le script servi par PHP-FPM${N}?`,
      sortie: '-- php-fpm, getenv("JOUET") dans le script\nbool(false)\n-- php en ligne de commande, meme variable\nstring(7) "present"',
      surligner: ['bool(false)', 'string(7) "present"'],
      explication: `Même PHP, même variable, deux résultats. En ligne de commande, \`getenv\` lit l'environnement du processus. Servi par PHP-FPM, le script ne voit rien${N}: avec le réglage par défaut, les workers ne reçoivent pas l'environnement du master. La requête ne portait que deux paramètres, et \`JOUET\` n'en faisait pas partie. Une variable donnée à ton conteneur n'arrive donc pas d'elle-même au code PHP.`,
      verif: { commande: ENVIRONNEMENT, attendu: '(?<![\\s\\S])-- php-fpm, getenv\\("JOUET"\\) dans le script\\nbool\\(false\\)\\n-- php en ligne de commande, meme variable\\nstring\\(7\\) "present"\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Une directive du pool décide de ce que les workers reçoivent de l'environnement. Laquelle, et que vaut-elle par défaut${N}? La documentation de PHP-FPM liste les directives d'un pool. Mais avant de la chercher${N}: ton code PHP a-t-il besoin de lire l'environnement, ou peut-il obtenir ses valeurs autrement${N}? Lesquelles, lues par qui, et à quel moment${N}? La page suivante, [Secrets et variables](/comprendre/inception/secrets-et-variables), montre qui peut lire une variable d'environnement.`,
    },

    { type: 'titre', id: 'wordpress', texte: 'Ce que WordPress doit savoir' },
    {
      type: 'texte',
      texte: `WordPress, ce sont des fichiers PHP et une base de données. Le sujet le veut «${N}installed and configured${N}», et la fiche le vérifie dès le bloc «${N}Simple setup${N}»${N}: «${N}Ensure that the WordPress website is properly installed and configured (you shouldn't see the WordPress Installation page).${N}» La fiche suppose donc qu'un WordPress pas encore installé montre cette page au visiteur${N}: le correcteur ne doit jamais la voir, même sur une VM où tout vient d'être reconstruit.`,
    },
    {
      type: 'texte',
      texte: `Le sujet ajoute${N}: «${N}In your WordPress database, there must be two users, one of them being the administrator. The administrator’s username can’t contain admin/Admin or administrator/Administrator (e.g., admin, administrator, Administrator, admin-123, and so forth).${N}» La fiche s'en sert${N}: «${N}Ensure that you can add a comment using the available WordPress user. Sign in with the administrator account to access the Administration dashboard.${N}», puis «${N}From the Administration dashboard, edit a page.${N}» Ces deux comptes sont des utilisateurs **de WordPress**, rangés dans les tables de sa base. Ils n'ont rien à voir avec les comptes \`'user'@'host'\` de MariaDB (page [MariaDB](/comprendre/inception/mariadb)), qui disent qui peut se connecter au serveur de base de données.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Cette page n'installe pas WordPress et ne dit pas comment le faire${N}: rien de WordPress n'a tourné au banc. Les questions sont à toi. Que doit savoir WordPress pour joindre sa base (quel serveur, quelle base, quel compte, quel mot de passe), et où le lit-il${N}? Comment l'installer, avec ses deux comptes, sans jamais passer par la page d'installation dans un navigateur${N}? Quand le faire, et comment t'assurer que ce n'est fait **qu'une fois**, alors que les volumes gardent les fichiers et la base d'un démarrage à l'autre${N}? Et si le conteneur WordPress démarre avant que MariaDB accepte les connexions${N}? La documentation de WordPress est la source${N}; la réponse, c'est ton projet.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'sur-ta-pile', texte: 'Sur ta pile' },
    {
      type: 'texte',
      texte: `Les commandes de cette page tournent au banc d'Horizon (Debian 12.15, sans démon Docker)${N}; les étapes plus bas portent sur ta pile, depuis ta VM. Une dernière lecture d'abord, sur la configuration de Debian${N}: un socket Unix est un fichier, avec des droits. Le même genre de script jouet, demandé par le socket du pool \`www\`, par root, puis par \`nobody\`.`,
    },
    {
      type: 'prediction',
      id: 'droits-socket',
      terminal: 'bash',
      commande: DROITS,
      placeholder: `nobody peut-il se connecter au socket${N}?`,
      sortie: '-- root, par le fichier\nbonjour\n-- nobody, par le fichier\nCould not connect to /run/php/php8.2-fpm.sock\nexit=13',
      surligner: ['Could not connect', 'exit=13'],
      explication: `Root se connecte, \`nobody\` non${N}: le socket est en \`srw-rw----\`, et \`nobody\` n'est ni \`www-data\` ni dans son groupe. \`cgi-fcgi\` sort avec le code 13, celui d'\`EACCES\`, la permission refusée. Un port TCP n'a pas de droits de fichier${N}: qui peut le joindre dépend de l'adresse écoutée et des réseaux. Dans ta pile, qu'est-ce qui empêche un inconnu de joindre ton pool${N}?`,
      verif: { commande: DROITS, attendu: '(?<![\\s\\S])-- root, par le fichier\\nbonjour\\n-- nobody, par le fichier\\nCould not connect to /run/php/php8\\.2-fpm\\.sock\\nexit=13\\s*(?![\\s\\S])' },
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Ton pool',
          texte: `Dans ton conteneur WordPress, quels processus PHP-FPM tournent, sous quels utilisateurs, et qui est PID 1${N}? Sur quoi le pool écoute-t-il${N}: un fichier, ou une adresse et un port${N}?`,
        },
        {
          titre: 'Depuis NGINX',
          texte: `Depuis le conteneur NGINX, ce que le pool écoute est-il joignable, et comment le prouves-tu sans navigateur${N}? Depuis la VM, l'est-il aussi, alors que le sujet veut NGINX comme seule entrée${N}?`,
        },
        {
          titre: 'Tes fichiers',
          texte: `Quel chemin NGINX envoie-t-il dans \`SCRIPT_FILENAME\` pour la page d'accueil${N}? Ce chemin existe-t-il dans le conteneur WordPress, et l'utilisateur des workers peut-il lire le fichier${N}? Que dit le journal d'erreurs de NGINX quand il n'existe pas${N}?`,
        },
        {
          titre: 'Ton WordPress',
          texte: `Après la commande de nettoyage de la fiche puis \`make\`, la page d'installation apparaît-elle${N}? Combien d'utilisateurs WordPress existent, avec quels rôles, et le nom de l'administrateur respecte-t-il la règle du sujet${N}? Comment le vérifies-tu en ligne de commande${N}?`,
        },
      ],
    },
  ],
  verifie: [
    {
      question: `NGINX reçoit une requête pour \`index.php\`. Que fait-il${N}?`,
      options: [
        `Il exécute le script lui-même`,
        `Il passe la requête à PHP-FPM en FastCGI, avec des paramètres dont le chemin du script`,
        `Il envoie le contenu du fichier à PHP-FPM, qui l'exécute`,
      ],
      bonne: 1,
      explication: `NGINX n'exécute pas de PHP, et il n'envoie pas le fichier${N}: il envoie des paramètres, dont \`SCRIPT_FILENAME\`, et PHP-FPM ouvre le fichier lui-même.`,
      revoir: 'relais',
    },
    {
      question: `Sur Debian 12, sans rien changer à la configuration du paquet, où écoute le pool \`www\` de PHP-FPM${N}?`,
      options: [`Sur un port TCP`, `Sur le socket Unix \`/run/php/php8.2-fpm.sock\``, `Sur un socket Unix et sur un port TCP`],
      bonne: 1,
      explication: `\`listen = /run/php/php8.2-fpm.sock\`${N}: un fichier, et \`ss\` ne voit aucun port TCP en écoute.`,
      revoir: 'socket',
    },
    {
      question: `Une requête rend «${N}Primary script unknown${N}» et une 404 «${N}File not found.${N}». Que regarder en premier${N}?`,
      options: [
        `Si PHP-FPM tourne`,
        `\`SCRIPT_FILENAME\`${N}: présent, et menant à un fichier qui existe chez PHP-FPM`,
        `Le port publié par Docker`,
      ],
      bonne: 1,
      explication: `La 404 vient de PHP-FPM lui-même${N}: il tourne et a reçu la requête, mais n'a pas trouvé de script au chemin donné, ou n'a pas reçu de chemin.`,
      revoir: 'script-filename',
    },
    {
      question: `\`daemon\` ne peut pas lire \`page.php\`, que \`nobody\` peut lire. Il envoie une requête FastCGI pour ce fichier à un pool dont les workers tournent sous \`nobody\`. Résultat${N}?`,
      options: [`La page s'affiche`, `403, parce que daemon n'a pas le droit de lire le fichier`, `404, parce que le fichier est invisible pour daemon`],
      bonne: 0,
      explication: `Le client n'ouvre jamais le fichier${N}: c'est le worker, sous \`nobody\`, qui l'ouvre. Seuls comptent le chemin et les droits du côté de PHP-FPM.`,
      revoir: 'fichiers',
    },
    {
      question: `Un pool de PHP-FPM au réglage par défaut, et \`JOUET=1\` dans l'environnement de php-fpm. Que rend \`getenv("JOUET")\` dans un script qu'il sert${N}?`,
      options: [`\`"1"\``, `\`false\``, `Une erreur PHP`],
      bonne: 1,
      explication: `Les workers ne reçoivent pas l'environnement du master avec cette configuration${N}: \`getenv\` ne trouve rien. \`php\` en ligne de commande, lui, voit la variable.`,
      revoir: 'environnement',
    },
  ],
  defi: `Ton correcteur te demande de changer le titre du site WordPress depuis la ligne de commande, sans navigateur, puis de montrer le nouveau titre sur le site. Fais-le sans IA. Ensuite, il te demande d'ajouter un troisième utilisateur WordPress, avec le rôle d'auteur, et de te connecter avec lui${N}: qu'as-tu lancé, dans quel conteneur, et pourquoi ce changement survit-il au redémarrage de la VM${N}?`,
  precedent: { slug: 'mariadb', titre: 'MariaDB' },
  suivant: { slug: 'secrets-et-variables', titre: 'Secrets et variables' },
}
