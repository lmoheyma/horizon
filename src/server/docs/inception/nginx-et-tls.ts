// Page « NGINX et TLS » : matiere dans docs/ressources/inception-carte.md, concept 7, pieges 2.3 (certificat auto-signe, TLS 1.0 et 1.1 refuses par OpenSSL, config de Debian, http contre https, nginx -t), 5.A.7, 5.B.12, 5.B.14, 5.B.16.
// Banc (Debian 12.15 arm64, OpenSSL 3.0, nginx 1.22.1, --init, --network none, sans demon) : chaque `verif` est rejouee par npm run docs:verifier ;
// chaque serveur (openssl s_server, nginx) est attendu par son pid et arrete par la commande, avec un port et un dossier a elle.
// Anti-corrige (carte 5.C) : aucun bloc server TLS, aucune directive ssl_* ecrite dans une config ; le serveur TLS est openssl s_server (CN=jouet.test, jamais login.42.fr) ;
// NGINX n'est lance que sur la config de Debian lue telle quelle (port 80, HTTP), et nginx -t ne teste qu'un jouet HTTP jamais lance, une modification a la fois.
// Mesure NGINX en TLS (B28, 5.B.16) : resultat cite en texte, sans commande ni config. La config TLS du projet reste une question.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const CERT = `cd "$(mktemp -d)"
openssl req -x509 -newkey rsa:2048 -noenc -keyout jouet.key -out jouet.crt -days 30 -subj '/CN=jouet.test' 2> /dev/null
stat -c '%A %n' jouet.key jouet.crt
openssl x509 -in jouet.crt -noout -subject -issuer
openssl verify jouet.crt 2>&1
echo "exit=$?"`

// Un s_server jouet, attendu par son pid : la boucle s'arrete des qu'une connexion aboutit, ou si le serveur est mort.
const serveur = (port: number, option = '') => `cd "$(mktemp -d)"
openssl req -x509 -newkey rsa:2048 -noenc -keyout j.key -out j.crt -days 30 -subj '/CN=jouet.test' 2> /dev/null
openssl s_server -accept 127.0.0.1:${port} -cert j.crt -key j.key -www -quiet${option} & s=$!
for i in $(seq 100); do kill -0 $s || break; openssl s_client -connect 127.0.0.1:${port} < /dev/null > /dev/null 2>&1 && break; sleep 0.1; done`

const VERSIONS = `${serveur(8441)}
for v in '' -tls1 -tls1_1 -tls1_2 -tls1_3; do
\techo "-- s_client \${v:-sans option}"
\topenssl s_client -brief -connect 127.0.0.1:8441 $v < /dev/null 2>&1 | grep -o -E 'Protocol version: .*|alert [a-z ]*error|legacy sigalg [a-z ]*'
done
kill $s; wait $s`

const REFUS = `${serveur(8442, " -cipher 'DEFAULT:@SECLEVEL=0'")}
for c in '' '-cipher DEFAULT:@SECLEVEL=0'; do
\techo "-- s_client -tls1_1\${c:+ $c}"
\topenssl s_client -brief -connect 127.0.0.1:8442 -tls1_1 $c < /dev/null 2>&1 | grep -o -E 'Protocol version: .*|Hash used: .*|alert [a-z ]*error|legacy sigalg [a-z ]*'
done
kill $s; wait $s`

const DEBIAN = `nginx -T 2> /dev/null | grep -E '^# configuration file|^[[:space:]]*(ssl_protocols|listen) '`

const PORT80 = `nginx
for i in $(seq 100); do [ -s /run/nginx.pid ] && break; sleep 0.1; done
m=$(cat /run/nginx.pid)
for i in $(seq 100); do kill -0 $m || break; curl -s -o /dev/null http://127.0.0.1/ && break; sleep 0.1; done
ss -tlnH | awk '{print $4}' | sort
curl -sS -o /dev/null -w 'http://127.0.0.1/ -> %{http_code}\\n' http://127.0.0.1/
kill -QUIT $m
for i in $(seq 100); do kill -0 $m 2> /dev/null || break; sleep 0.1; done
curl -sS http://127.0.0.1/ 2>&1; echo "exit=$?"`

const NGINX_T = `mkdir -p /tmp/nginx-t && cd /tmp/nginx-t
printf 'events {}\\nhttp {\\n\\tserver {\\n\\t\\tlisten 127.0.0.1:8081;\\n\\t\\treturn 200 jouet;\\n\\t}\\n}\\n' > jouet.conf
for e in '' 's/8081;/8081/' 's/listen/listne/' 's/200/2000/'; do
\techo "== sed '$e'"
\tsed "$e" jouet.conf > essai.conf
\tnginx -t -c /tmp/nginx-t/essai.conf 2> sortie; c=$?
\tsed -E 's/^nginx: //; s/^.*\\[emerg\\] [0-9#]+: //' sortie
\techo "exit=$c"
done`

const CURL = `${serveur(8443)}
echo '-- sans -k'
curl -sS -o /dev/null --resolve jouet.test:8443:127.0.0.1 https://jouet.test:8443/ 2> erreur; echo "exit=$?"
head -1 erreur
echo '-- avec -k'
curl -skv -o /dev/null --resolve jouet.test:8443:127.0.0.1 https://jouet.test:8443/ 2>&1 | grep -E 'SSL connection|subject:|issuer:|^< HTTP'
kill $s; wait $s`

export const nginxEtTls: DocsPage = {
  projet: 'inception',
  slug: 'nginx-et-tls',
  titre: 'NGINX et TLS',
  intro: `Après cette page, tu sauras ce qu'un certificat auto-signé chiffre et ce qu'il ne prouve pas, lire la version de TLS négociée entre un client et un serveur, dire pourquoi un refus de TLS 1.1 ne prouve rien sur une configuration, ce que la configuration NGINX de Debian fait écouter, et tester une configuration avec \`nginx -t\` avant de reconstruire une image.`,
  duree: '30 min avec les tests',
  prerequis: { slug: 'reseaux-docker', titre: 'Réseaux Docker' },
  mans: ['man openssl-req', 'man openssl-s_client', 'man SSL_CTX_set_security_level', 'nginx -h'],
  comprendre: [
    { type: 'titre', id: 'tls', texte: 'Ce que TLS apporte' },
    {
      type: 'texte',
      texte: `Le sujet, dans la liste de la partie obligatoire${N}: «${N}A Docker container that contains NGINX with TLSv1.2 or TLSv1.3 only.${N}» Et plus loin${N}: «${N}Your NGINX container must be the only entrypoint into your infrastructure via the port 443 only, using the TLSv1.2 or TLSv1.3 protocol.${N}» **TLS** (Transport Layer Security) fait deux choses${N}: il chiffre la connexion, et il permet au client de vérifier à qui il parle. Pour cela, le serveur présente un **certificat**${N}: sa clé publique, un nom, une signature. La **clé privée** qui va avec ne quitte pas le serveur. **HTTPS**, c'est HTTP à l'intérieur de TLS, sur le port 443 par convention. TLS a plusieurs versions, et la [RFC 8996](https://www.rfc-editor.org/rfc/rfc8996) a retiré les deux plus anciennes${N}: «${N}This document formally deprecates Transport Layer Security (TLS) versions 1.0 (RFC 2246) and 1.1 (RFC 4346).${N}» Restent 1.2 et 1.3, celles du sujet. La fiche de correction veut le voir${N}: «${N}The use of a TLS v1.2/v1.3 certificate is mandatory and must be demonstrated.${N}» Avec quel outil, elle ne le dit pas.`,
    },

    { type: 'titre', id: 'auto-signe', texte: 'Un certificat auto-signé' },
    {
      type: 'texte',
      texte: `D'habitude, un certificat est signé par une autorité que le client connaît déjà. **Auto-signé**, il est signé par sa propre clé${N}: l'émetteur (\`issuer\`) est le sujet (\`subject\`) lui-même. La commande générique est dans les exemples de [openssl-req](https://docs.openssl.org/3.0/man1/openssl-req/)${N}: \`-x509\` produit un certificat plutôt qu'une demande de signature, \`-newkey rsa:2048\` crée la clé, \`-noenc\` la laisse non chiffrée, \`-subj\` donne le nom. Au banc, un certificat jouet au nom de \`jouet.test\`, valable 30 jours${N}: les droits des deux fichiers, le sujet et l'émetteur, puis ce qu'en dit \`openssl verify\`.`,
    },
    {
      type: 'prediction',
      id: 'certificat',
      terminal: 'bash',
      commande: CERT,
      placeholder: "Les droits, le sujet et l'émetteur, puis le verdict de verify",
      sortie: '-rw------- jouet.key\n-rw-r--r-- jouet.crt\nsubject=CN = jouet.test\nissuer=CN = jouet.test\nCN = jouet.test\nerror 18 at 0 depth lookup: self-signed certificate\nerror jouet.crt: verification failed\nexit=2',
      surligner: ['issuer=CN = jouet.test', 'self-signed certificate', '-rw-------'],
      explication: `Le sujet et l'émetteur portent le même nom${N}: personne d'autre ne garantit ce certificat. \`openssl verify\` cherche une autorité qui l'aurait signé, n'en trouve pas et rend l'erreur 18, avec le code 2. La clé est créée en \`-rw-------\`, lisible par son seul propriétaire${N}; le certificat est public, le serveur l'envoie à chaque client. La fiche accepte l'avertissement qui en résulte${N}: «${N}The SSL/TLS certificate doesn't have to be recognized. A self-signed certificate warning may appear.${N}» Chiffrer et prouver son identité sont deux choses${N}; un auto-signé ne fait que la première.`,
      verif: { commande: CERT, attendu: '(?<![\\s\\S])-rw------- jouet\\.key\\n-rw-r--r-- jouet\\.crt\\nsubject=CN = jouet\\.test\\nissuer=CN = jouet\\.test\\nCN = jouet\\.test\\nerror 18 at 0 depth lookup: self-signed certificate\\nerror jouet\\.crt: verification failed\\nexit=2\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'versions', texte: 'La version négociée' },
    {
      type: 'texte',
      texte: `Au début de la connexion, pendant la **poignée de main** (handshake), le client annonce les versions qu'il sait parler, et le serveur choisit. \`openssl s_server\` est un serveur TLS de test${N}; il est lancé ici sans aucune option de version, sur \`127.0.0.1:8441\`, avec un certificat jouet. \`openssl s_client\` s'y connecte${N}: \`-tls1\`, \`-tls1_1\`, \`-tls1_2\` et \`-tls1_3\` le limitent à une seule version, \`-brief\` résume la connexion. De ce résumé, la commande garde la version négociée (\`Protocol version\`) ou la raison d'un échec. Sans restriction côté serveur, lesquelles passent${N}?`,
    },
    {
      type: 'prediction',
      id: 'versions-negociees',
      terminal: 'bash',
      commande: VERSIONS,
      placeholder: 'Pour chaque version demandée, ce qui est négocié ou la raison du refus',
      sortie: '-- s_client sans option\nProtocol version: TLSv1.3\n-- s_client -tls1\nalert internal error\n-- s_client -tls1_1\nalert internal error\n-- s_client -tls1_2\nProtocol version: TLSv1.2\n-- s_client -tls1_3\nProtocol version: TLSv1.3',
      surligner: ['Protocol version: TLSv1.3', 'alert internal error'],
      explication: `Sans option, client et serveur s'accordent sur la plus haute version commune, 1.3. Limité à 1.2 ou 1.3, le client les obtient. En 1.0 et 1.1, la connexion échoue, et c'est le **serveur** qui refuse${N}: \`alert internal error\` est une alerte qu'il envoie au client. Pourtant, personne ne lui a interdit ces versions. Qui l'a fait${N}?`,
      verif: { commande: VERSIONS, attendu: '(?<![\\s\\S])-- s_client sans option\\nProtocol version: TLSv1\\.3\\n-- s_client -tls1\\nalert internal error\\n-- s_client -tls1_1\\nalert internal error\\n-- s_client -tls1_2\\nProtocol version: TLSv1\\.2\\n-- s_client -tls1_3\\nProtocol version: TLSv1\\.3\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'refus', texte: 'Ce que prouve un refus de TLS 1.1' },
    {
      type: 'texte',
      texte: `La réponse est le **niveau de sécurité** d'OpenSSL, un réglage qui écarte les algorithmes jugés trop faibles. La page [SSL_CTX_set_security_level](https://docs.openssl.org/3.0/man3/SSL_CTX_set_security_level/) le dit dès le niveau 1${N}: «${N}Note that signatures using SHA1 and MD5 are also forbidden at this level as they have less than 80 security bits.${N}» Or TLS 1.0 et 1.1 signent la poignée de main avec MD5 et SHA-1${N}: au niveau par défaut d'OpenSSL sur Debian 12, il ne leur reste aucune signature permise. Ce niveau se règle aussi dans la liste de chiffrements, avec \`@SECLEVEL=\`. Au banc, un serveur descendu à \`@SECLEVEL=0\`, qui accepte donc aussi TLS 1.0 et 1.1, sur \`127.0.0.1:8442\`. Un client en TLS 1.1 s'y connecte, d'abord à son niveau par défaut, puis descendu au même niveau.`,
    },
    {
      type: 'prediction',
      id: 'qui-refuse',
      terminal: 'bash',
      commande: REFUS,
      placeholder: 'Ce que donne TLS 1.1 face à un serveur qui accepte tout',
      sortie: '-- s_client -tls1_1\nlegacy sigalg disallowed or unsupported\n-- s_client -tls1_1 -cipher DEFAULT:@SECLEVEL=0\nProtocol version: TLSv1.1\nHash used: MD5-SHA1',
      surligner: ['legacy sigalg disallowed or unsupported', 'Hash used: MD5-SHA1'],
      explication: `À son niveau par défaut, c'est le **client** qui refuse, de lui-même${N}: \`legacy sigalg disallowed or unsupported\` est une erreur à lui, pas une alerte du serveur. Descendu au niveau 0, il négocie TLS 1.1, signé \`MD5-SHA1\`. Sur Debian 12, les deux côtés refusent donc TLS 1.1 d'eux-mêmes, sans qu'aucune liste de versions l'écarte${N}; pour 1.0, le serveur refusait déjà plus haut, et côté client c'est une déduction (même mécanisme, non mesuré ici). Un \`s_client -tls1_1\` qui échoue montre que la connexion n'a pas eu lieu${N}; il ne dit ni qui l'a refusée, ni pourquoi.`,
      verif: { commande: REFUS, attendu: '(?<![\\s\\S])-- s_client -tls1_1\\nlegacy sigalg disallowed or unsupported\\n-- s_client -tls1_1 -cipher DEFAULT:@SECLEVEL=0\\nProtocol version: TLSv1\\.1\\nHash used: MD5-SHA1\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Et NGINX${N}? Une mesure faite au banc d'Horizon, sans commande sur cette page${N}: nginx 1.22.1, le \`nginx.conf\` de Debian, dont la ligne \`ssl_protocols\` cite TLSv1 et TLSv1.1 (section suivante), et un serveur TLS jouet au nom de \`jouet.test\`. Résultat${N}: TLS 1.0 et 1.1 refusés, même par un client descendu à \`@SECLEVEL=0\`${N}; 1.2 et 1.3 acceptés. Avec le niveau de sécurité du serveur baissé dans sa configuration, 1.0 et 1.1 passent. La configuration de cette mesure n'est pas reproduite${N}: la montrer, ce serait écrire un serveur TLS de NGINX, et c'est ton travail. Elle dit la même chose que \`s_server\`${N}: Debian 12 refuse TLS 1.0 et 1.1 de lui-même, et un refus au \`s_client\` contre ton site ne prouve pas que ta configuration le refuse. Montrer «${N}1.2 ou 1.3 seulement${N}» demande aussi de **lire** la configuration que NGINX charge.`,
    },

    { type: 'titre', id: 'debian', texte: 'La configuration de Debian' },
    {
      type: 'texte',
      texte: `Le paquet \`nginx\` de Debian 12 arrive avec sa configuration${N}: \`/etc/nginx/nginx.conf\`, qui inclut d'autres fichiers, dont les sites de \`/etc/nginx/sites-enabled/\`. \`nginx -T\` teste la configuration, puis l'affiche **en entier**, chaque fichier inclus précédé d'une ligne \`# configuration file\`. Au banc, sur la configuration de Debian, sans rien y changer, la commande garde les noms de fichiers et les lignes \`ssl_protocols\` et \`listen\` actives.`,
    },
    {
      type: 'prediction',
      id: 'nginx-T',
      terminal: 'bash',
      commande: DEBIAN,
      placeholder: "Les fichiers chargés, et ce qu'ils disent des versions et des ports",
      sortie: '# configuration file /etc/nginx/nginx.conf:\n\tssl_protocols TLSv1 TLSv1.1 TLSv1.2 TLSv1.3; # Dropping SSLv3, ref: POODLE\n# configuration file /etc/nginx/mime.types:\n# configuration file /etc/nginx/sites-enabled/default:\n\tlisten 80 default_server;\n\tlisten [::]:80 default_server;',
      surligner: ['ssl_protocols TLSv1 TLSv1.1 TLSv1.2 TLSv1.3;', 'listen 80 default_server;'],
      explication: `Deux lignes concernent la soutenance, et personne ne les a écrites. \`ssl_protocols\` cite TLSv1 et TLSv1.1, avec le commentaire de Debian sur SSLv3. Le site \`default\` écoute le port **80**, en IPv4 et en IPv6 (\`[::]\`), sans adresse, donc sur toutes. \`nginx -T\` montre ce que NGINX charge vraiment, include compris, pas ce que tu crois avoir écrit.`,
      verif: { commande: DEBIAN, attendu: '(?<![\\s\\S])# configuration file /etc/nginx/nginx\\.conf:\\n\\s+ssl_protocols TLSv1 TLSv1\\.1 TLSv1\\.2 TLSv1\\.3; # Dropping SSLv3, ref: POODLE\\n# configuration file /etc/nginx/mime\\.types:\\n# configuration file /etc/nginx/sites-enabled/default:\\n\\s+listen 80 default_server;\\n\\s+listen \\[::\\]:80 default_server;\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'port-80', texte: 'http refusé' },
    {
      type: 'texte',
      texte: `La fiche, dans le bloc NGINX${N}: «${N}Try to access the service via http (port 80) and verify that you cannot connect.${N}» Au banc, NGINX lancé sur la configuration de Debian telle quelle (ce n'est pas un jouet${N}: c'est le défaut qu'on lit), attendu par son pid, puis arrêté${N}: les ports en écoute, une requête http, puis la même une fois NGINX arrêté.`,
    },
    {
      type: 'prediction',
      id: 'http-80',
      terminal: 'bash',
      commande: PORT80,
      placeholder: "Les ports en écoute, puis la requête http avant et après l'arrêt",
      sortie: "0.0.0.0:80\n[::]:80\nhttp://127.0.0.1/ -> 200\ncurl: (7) Failed to connect to 127.0.0.1 port 80 after 0 ms: Couldn't connect to server\nexit=7",
      surligner: ['http://127.0.0.1/ -> 200', "Couldn't connect to server"],
      explication: `Tant que le site \`default\` est chargé, le port 80 écoute sur toutes les adresses, et une requête http reçoit la page d'accueil de NGINX (200)${N}: la connexion a lieu. NGINX arrêté, plus rien n'écoute sur 80${N}: \`curl\` sort avec le code 7, «${N}Couldn't connect to server${N}». C'est cette réponse que la fiche attend. Ce que ta pile publie, et sur quels ports, c'est la page [Réseaux Docker](/comprendre/inception/reseaux-docker).`,
      verif: { commande: PORT80, attendu: "(?<![\\s\\S])0\\.0\\.0\\.0:80\\n\\[::\\]:80\\nhttp://127\\.0\\.0\\.1/ -> 200\\ncurl: \\(7\\) Failed to connect to 127\\.0\\.0\\.1 port 80 after \\d+ ms: Couldn't connect to server\\nexit=7\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'nginx-t', texte: 'Tester avant de reconstruire' },
    {
      type: 'texte',
      texte: `Une configuration NGINX est faite de **directives** terminées par \`;\` et de **contextes** entre accolades (\`events\`, \`http\`, \`server\`)${N}; le guide de démarrage de NGINX («${N}Beginner's Guide${N}») en décrit la structure. \`nginx -t\` lit une configuration sans lancer de serveur, et dit où elle est fausse. Au banc, un jouet qui répondrait \`jouet\` en HTTP sur \`127.0.0.1:8081\` (il n'est jamais lancé), testé tel quel, puis trois fois avec **une seule** modification faite par \`sed\`${N}: le \`;\` retiré après le \`listen\`, \`listen\` mal écrit, un code de retour impossible. La commande retire de chaque message la date et le numéro de processus.`,
    },
    {
      type: 'prediction',
      id: 'test-config',
      terminal: 'bash',
      commande: NGINX_T,
      placeholder: 'Pour chaque essai, le verdict de nginx -t et la ligne citée',
      sortie: `== sed ''\nthe configuration file /tmp/nginx-t/essai.conf syntax is ok\nconfiguration file /tmp/nginx-t/essai.conf test is successful\nexit=0\n== sed 's/8081;/8081/'\ninvalid parameter "return" in /tmp/nginx-t/essai.conf:5\nconfiguration file /tmp/nginx-t/essai.conf test failed\nexit=1\n== sed 's/listen/listne/'\nunknown directive "listne" in /tmp/nginx-t/essai.conf:4\nconfiguration file /tmp/nginx-t/essai.conf test failed\nexit=1\n== sed 's/200/2000/'\ninvalid return code "2000" in /tmp/nginx-t/essai.conf:5\nconfiguration file /tmp/nginx-t/essai.conf test failed\nexit=1`,
      surligner: ['invalid parameter "return" in /tmp/nginx-t/essai.conf:5', 'unknown directive "listne"'],
      explication: `Le \`;\` oublié est signalé à la ligne **5**, pas à la 4${N}: NGINX lit la directive \`listen\` jusqu'au prochain \`;\`, et bute sur \`return\`, qu'il prend pour un paramètre de trop. Une directive inconnue est signalée à sa propre ligne, une valeur impossible aussi. Chaque erreur rend le code 1, et rien n'est lancé. Tester ainsi coûte moins cher que reconstruire une image pour découvrir, au démarrage du conteneur, une faute de frappe.`,
      verif: { commande: NGINX_T, attendu: `(?<![\\s\\S])== sed ''\\nthe configuration file /tmp/nginx-t/essai\\.conf syntax is ok\\nconfiguration file /tmp/nginx-t/essai\\.conf test is successful\\nexit=0\\n== sed 's/8081;/8081/'\\ninvalid parameter "return" in /tmp/nginx-t/essai\\.conf:5\\nconfiguration file /tmp/nginx-t/essai\\.conf test failed\\nexit=1\\n== sed 's/listen/listne/'\\nunknown directive "listne" in /tmp/nginx-t/essai\\.conf:4\\nconfiguration file /tmp/nginx-t/essai\\.conf test failed\\nexit=1\\n== sed 's/200/2000/'\\ninvalid return code "2000" in /tmp/nginx-t/essai\\.conf:5\\nconfiguration file /tmp/nginx-t/essai\\.conf test failed\\nexit=1\\s*(?![\\s\\S])` },
    },

    { type: 'titre', id: 'a-toi', texte: 'Ce que la page ne montre pas' },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Cette page ne montre aucune configuration TLS de NGINX, et ne dit pas laquelle écrire. Les questions sont à toi. Quelles directives du module SSL de NGINX (\`ngx_http_ssl_module\`) activent TLS sur un port, désignent le certificat et la clé, limitent les versions${N}? Que charge réellement ton conteneur, d'après \`nginx -T\`${N}? Où et quand ton certificat est-il créé, avec quel nom, et qui peut lire sa clé${N}? Et puisqu'un refus ne prouve rien, comment montres-tu au correcteur que seules 1.2 et 1.3 passent${N}?`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'curl-et-ta-pile', texte: 'Avec curl, puis sur ta pile' },
    {
      type: 'texte',
      texte: `Les commandes de cette page tournent au banc d'Horizon (Debian 12.15, sans démon Docker)${N}; les étapes plus bas portent sur ta pile, depuis ta VM. Côté client, \`curl\` dit les mêmes choses que \`s_client\`. Ici, contre un \`s_server\` jouet sur \`127.0.0.1:8443\`, joint par le nom \`jouet.test\`${N}: \`--resolve\` donne l'adresse de ce nom à \`curl\` seul, sans toucher à \`/etc/hosts\` (pour le nom de ton site, voir la page [Réseaux Docker](/comprendre/inception/reseaux-docker)).`,
    },
    {
      type: 'prediction',
      id: 'curl-k',
      terminal: 'bash',
      commande: CURL,
      placeholder: 'curl sans -k, puis avec -kv',
      sortie: '-- sans -k\nexit=60\ncurl: (60) SSL certificate problem: self-signed certificate\n-- avec -k\n* SSL connection using TLSv1.3 / TLS_AES_256_GCM_SHA384\n*  subject: CN=jouet.test\n*  issuer: CN=jouet.test\n< HTTP/1.0 200 ok',
      surligner: ['exit=60', 'SSL connection using TLSv1.3'],
      explication: `Sans \`-k\`, \`curl\` vérifie le certificat comme \`openssl verify\`, et refuse${N}: code 60${N}; un navigateur, lui, affiche un avertissement. Avec \`-k\`, il accepte sans vérifier, et \`-v\` affiche la version négociée, puis le sujet et l'émetteur, le même nom. \`-k\` ne change rien au chiffrement${N}: il saute la vérification de l'identité.`,
      verif: { commande: CURL, attendu: '(?<![\\s\\S])-- sans -k\\nexit=60\\ncurl: \\(60\\) SSL certificate problem: self-signed certificate\\n-- avec -k\\n\\* SSL connection using TLSv1\\.3 / \\S+\\n\\*  subject: CN=jouet\\.test\\n\\*  issuer: CN=jouet\\.test\\n< HTTP/1\\.0 200 ok\\s*(?![\\s\\S])' },
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Ce que charge ton NGINX',
          texte: `\`nginx -T\` dans ton conteneur${N}: quelles lignes \`listen\`, quelle ligne \`ssl_protocols\`, et de quel fichier vient chacune${N}? Reste-t-il un fichier que tu n'as pas écrit${N}?`,
        },
        {
          titre: 'Tes versions',
          texte: `\`openssl s_client -brief\` contre ton site, version par version${N}: laquelle est négociée sans option${N}? Qui refuse 1.0 et 1.1, et que lis-tu en plus pour montrer que ta configuration les refuse aussi${N}?`,
        },
        {
          titre: 'Ton port 80',
          texte: `Depuis la VM, une requête http vers ton domaine${N}: quel code d'erreur, et pourquoi celui-là${N}? Quels ports \`docker ps\` montre-t-il publiés${N}?`,
        },
        {
          titre: 'Ton certificat',
          texte: `\`openssl x509 -noout -subject -issuer -dates\` sur le certificat que ton site envoie${N}: quel nom, quelle durée${N}? Dans le conteneur, qui peut lire la clé${N}?`,
        },
      ],
    },
  ],
  verifie: [
    {
      question: `Un certificat auto-signé chiffre-t-il la connexion${N}?`,
      options: [
        `Non${N}: sans autorité, la connexion reste en clair`,
        `Oui, mais il ne prouve pas l'identité du serveur`,
        `Seulement en TLS 1.3`,
      ],
      bonne: 1,
      explication: `Le chiffrement ne dépend pas de qui a signé. Ce qui manque, c'est un tiers qui garantit le nom${N}: d'où l'erreur 18 d'\`openssl verify\` et l'avertissement que la fiche accepte.`,
      revoir: 'auto-signe',
    },
    {
      question: `Sur Debian 12, \`openssl s_server\` sans option de version, et \`openssl s_client\` sans option non plus. Quelle version est négociée${N}?`,
      options: [`TLSv1.3`, `TLSv1.2`, `La plus ancienne que les deux connaissent`],
      bonne: 0,
      explication: `Client et serveur prennent la plus haute version commune${N}: 1.3.`,
      revoir: 'versions',
    },
    {
      question: `Sur Debian 12, \`openssl s_client -tls1_1\` échoue contre un NGINX dont la configuration cite encore \`TLSv1.1\`. Cela prouve-t-il que la configuration interdit TLS 1.1${N}?`,
      options: [
        `Oui, l'échec vient forcément du serveur`,
        `Non${N}: au niveau de sécurité par défaut, OpenSSL refuse TLS 1.1 de lui-même, quelle que soit la liste`,
        `Non${N}: \`s_client\` ne sait pas parler TLS 1.1`,
      ],
      bonne: 1,
      explication: `Le client refuse déjà de lui-même (\`legacy sigalg disallowed\`), et le serveur aussi, tant que son niveau n'est pas baissé${N}: même la ligne \`ssl_protocols\` de Debian, qui cite TLSv1.1, ne le fait pas passer. \`s_client\` sait parler TLS 1.1 une fois descendu à \`@SECLEVEL=0\`.`,
      revoir: 'refus',
    },
    {
      question: `Le correcteur tente \`http://login.42.fr\`, sur le port 80. Quelle réponse attend la fiche${N}?`,
      options: [
        `Une connexion refusée${N}: rien n'écoute sur le port 80`,
        `La page d'accueil de NGINX, code 200`,
        `Une erreur de certificat`,
      ],
      bonne: 0,
      explication: `«${N}verify that you cannot connect${N}»${N}: \`curl\` sort avec le code 7, «${N}Couldn't connect to server${N}». Une réponse, quelle qu'elle soit, veut dire que la connexion a eu lieu.`,
      revoir: 'port-80',
    },
    {
      question: `\`nginx -t\` sur un fichier dont la ligne 4 est \`listen 127.0.0.1:8081\` (sans \`;\`) et la ligne 5 \`return 200 jouet;\`. Quelle ligne l'erreur cite-t-elle${N}?`,
      options: [`La ligne 4`, `Aucune${N}: le \`;\` est facultatif en fin de ligne`, `La ligne 5`],
      bonne: 2,
      explication: `NGINX lit la directive jusqu'au prochain \`;\`${N}: \`return\` devient un paramètre de \`listen\`, invalide, signalé là où il se trouve.`,
      revoir: 'nginx-t',
    },
  ],
  defi: `Ton correcteur te demande de lui prouver que ta configuration n'accepte pas TLS 1.1, et pas seulement que la connexion échoue. Fais-le sans IA. Ensuite, il te demande de régénérer ton certificat avec une durée de 7 jours et de montrer la nouvelle date d'expiration, sans redémarrer autre chose que NGINX${N}: où est ton certificat, qui le crée, et qu'est-ce qui fait que NGINX lit le nouveau${N}?`,
  precedent: { slug: 'volumes-et-persistance', titre: 'Volumes et persistance' },
  suivant: { slug: 'mariadb', titre: 'MariaDB' },
}
