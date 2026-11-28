// Page « Vue d'ensemble » : matiere dans docs/ressources/webserv-carte.md, sections 1, 2 et concept 1.
// Les sorties sont celles de l'image amd64 du banc (nginx 1.18.0, curl 7.81.0, Python 3.10.12, g++ 11.4), --network none : tout passe par le loopback.
// Anti-corrige (carte 5.B.1) : aucune boucle, aucun parser, aucune classe, aucune configuration pour webserv ; nginx ne recoit qu'un `server` d'une ligne.
// Les reponses HTTP finissent par CRLF : chaque commande qui les affiche passe par `tr -d '\r'`.
import type { DocsPage } from '../../../partage/docs.js'

const N = '\u00a0' // espace insecable avant : ; ? ! » et apres «

// nginx avec un `server` d'une ligne, attendu par une sonde (jamais un sleep fixe).
const NGINX = `mkdir -p /tmp/www && echo bonjour > /tmp/www/index.html
printf 'pid /tmp/n.pid; error_log /tmp/e.log; events {}\\nhttp { access_log off; server { listen 127.0.0.1:8080; root /tmp/www; } }\\n' > /tmp/n.conf
nginx -c /tmp/n.conf; until ss -ltn | grep -q ':8080 '; do :; done`

const CPP98 = `cd "$(mktemp -d)" && cat > n.cpp <<'F'
#include <iostream>
#include <string>

int main()
{
	std::string s = std::to_string(42);
	std::cout << s << std::endl;
	return 0;
}
F
c++ -Wall -Wextra -Werror n.cpp && ./a.out
c++ -Wall -Wextra -Werror -std=c++98 n.cpp 2>&1 | grep -m1 error`

const ECARTS = `${NGINX}
printf 'POST / HTTP/1.1\\r\\nHost: x\\r\\nContent-Length: 0\\r\\n\\r\\n' | nc -N 127.0.0.1 8080 | grep -E '^(HTTP|Allow)' | tr -d '\\r'
printf 'FOO / HTTP/1.1\\r\\nHost: x\\r\\n\\r\\n' | nc -N 127.0.0.1 8080 | grep -E '^(HTTP|Allow)' | tr -d '\\r'`

const CURL_V = `${NGINX}
curl -sv http://127.0.0.1:8080/ 2>&1 | grep -E '^[<>]|^bonjour' | tr -d '\\r'`

const HOST = `${NGINX}
printf 'GET / HTTP/1.1\\r\\n\\r\\n' | nc -N 127.0.0.1 8080 | head -1 | tr -d '\\r'
printf 'GET / HTTP/1.0\\r\\n\\r\\n' | nc -N 127.0.0.1 8080 | head -1 | tr -d '\\r'`

const PYTHON = `${NGINX}
cd /tmp/www && python3 -m http.server --bind 127.0.0.1 8081 > /dev/null 2>&1 &
until ss -ltn | grep -q ':8081 '; do :; done
for p in 8080 8081; do curl -sI http://127.0.0.1:$p/ | grep -E '^(HTTP|Server)' | tr -d '\\r'; done`

export const vueEnsemble: DocsPage = {
  projet: 'webserv',
  slug: 'vue-ensemble',
  titre: "Vue d'ensemble",
  intro: `Après cette page, tu sauras ce que le sujet 24.1 de webserv te demande, les deux règles qui valent 0, ce que le sujet ne dit pas, ce que la feuille de correction de 2023 ajoute ou contredit, comment te servir de NGINX sans le prendre pour la norme, et dans quel ordre lire les concepts.`,
  duree: '15 min avec les tests',
  prerequis: null,
  mans: [],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet 24.1 demande' },
    {
      type: 'texte',
      texte: `Cette fois, tu rends un **programme** complet, en C++${N}: «${N}You must write an HTTP server in C++ 98.${N}» Il s'appelle \`webserv\` et se lance avec \`./webserv [configuration file]\`. Le tableau de rendu demande un Makefile (\`NAME\`, \`all\`, \`clean\`, \`fclean\`, \`re\`${N}; sans relink, précise le chapitre II), tes sources (\`*.{h, hpp}\`, \`*.cpp\`, \`*.tpp\`, \`*.ipp\`) et des **fichiers de configuration**${N}: «${N}You must provide configuration files and default files to test and demonstrate that every feature works during the evaluation.${N}» Le fichier est donné en argument, ou cherché à un chemin par défaut${N}: «${N}Your program must use a configuration file, provided as an argument on the command line, or available in a default path.${N}»`,
    },
    {
      type: 'texte',
      texte: `Ce que ton serveur doit savoir faire, d'après les chapitres IV.1 et IV.3 du sujet${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Servir un site', texte: `«${N}You must be able to serve a fully static website.${N}» et «${N}Your server must be compatible with standard web browsers of your choice.${N}» Le navigateur est un vrai client, pas seulement curl.` },
        { titre: 'Trois méthodes au moins', texte: `«${N}You need at least the GET, POST, and DELETE methods.${N}» \`HEAD\` et \`PUT\` ne sont pas demandés.` },
        { titre: 'Recevoir des fichiers', texte: `«${N}Clients must be able to upload files.${N}» Le sujet ne dit pas sous quelle forme (voir plus bas).` },
        { titre: 'Lancer un CGI', texte: `«${N}Your server should support at least one CGI (php-CGI, Python, and so forth).${N}» C'est le seul usage permis de \`fork\`${N}: «${N}You can't use fork for anything other than CGI (like PHP, or Python, and so forth).${N}»` },
        { titre: 'Écouter sur plusieurs ports', texte: `«${N}Your server must be able to listen to multiple ports to deliver different content (see Configuration file).${N}»` },
        { titre: 'Répondre juste, même en erreur', texte: `«${N}Your HTTP response status codes must be accurate.${N}» et «${N}Your server must have default error pages if none are provided.${N}»` },
      ],
    },
    {
      type: 'texte',
      texte: `Le chapitre IV.3 liste ce que la configuration doit permettre${N}: les paires \`interface:port\` d'écoute, les pages d'erreur, la taille maximale d'un corps de requête, et, par route, les méthodes acceptées, une redirection, le répertoire des fichiers, le listing de répertoire, le fichier par défaut, l'upload et le CGI par extension. Il conseille «${N}You can take inspiration from the 'server' section of the NGINX configuration file.${N}» mais n'impose **aucun format**${N}: la syntaxe de ton fichier est à toi. La page [Le fichier de configuration](/comprendre/webserv/fichier-de-configuration) étudie chaque notion sur nginx, une à la fois. Enfin, «${N}You cannot execve another web server.${N}»${N}: nginx sert à comparer, jamais à répondre à ta place.`,
    },

    { type: 'titre', id: 'cpp98', texte: 'C++98, sans Norme' },
    {
      type: 'texte',
      texte: `Le chapitre II remplace la Norme des projets en C${N}: «${N}Compile your code with c++ and the flags -Wall -Wextra -Werror${N}» et «${N}Your code must comply with the C++ 98 standard and should still compile when adding the flag -std=c++98.${N}» Il demande aussi «${N}choose <cstring> over <string.h>${N}» et interdit «${N}Any external library and Boost libraries${N}». La libft n'a pas cours (\`Libft authorized: n/a\`). Le sujet ne reprend pas les interdictions des modules C++ (\`using namespace\`, STL)${N}: \`std::string\`, \`std::vector\` ou \`std::map\` sont donc utilisables, en C++98.`,
    },
    {
      type: 'texte',
      texte: `Le piège est le compilateur lui-même${N}: sans \`-std\`, le g++ 11 du banc compile en C++17. Ce petit programme utilise \`std::to_string\`. Il est compilé deux fois, sans puis avec \`-std=c++98\`.`,
    },
    {
      type: 'prediction',
      id: 'to-string',
      terminal: 'bash',
      commande: CPP98,
      placeholder: 'Ce que donne chacune des deux compilations',
      sortie: `42\nn.cpp:6:30: error: 'to_string' is not a member of 'std'; did you mean 'wstring'?`,
      surligner: [`'to_string' is not a member of 'std'`],
      explication: `Sans \`-std\`, tout compile et affiche \`42\`. Avec \`-std=c++98\`, \`std::to_string\` n'existe pas${N}: elle date de C++11, comme \`nullptr\`, \`auto\` au sens de «${N}type déduit${N}» ou \`std::unordered_map\`. Ton Makefile peut compiler sans le drapeau, mais le code doit «${N}still compile when adding the flag -std=c++98${N}»${N}: compile **toujours** avec \`-std=c++98\` pendant que tu écris, et une conversion de nombre en texte passe par \`std::ostringstream\` (\`<sstream>\`).`,
      verif: { commande: CPP98, attendu: `(?<![\\s\\S])42\\nn\\.cpp:\\d+:\\d+: error: .to_string. is not a member of .std.[^\\n]*\\s*(?![\\s\\S])` },
    },

    { type: 'titre', id: 'un-seul-poll', texte: 'Un seul poll, et la note 0' },
    {
      type: 'texte',
      texte: `Le cœur du sujet tient en cinq phrases de IV.1${N}: «${N}Your server must remain non-blocking at all times and properly handle client disconnections when necessary.${N}» «${N}It must be non-blocking and use only 1 poll() (or equivalent) for all the I/O operations between the clients and the server (listen included).${N}» «${N}poll() (or equivalent) must monitor both reading and writing simultaneously.${N}» «${N}You must never do a read or a write operation without going through poll() (or equivalent).${N}» «${N}Checking the value of errno to adjust the server behaviour is strictly forbidden after performing a read or write operation.${N}»`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `«${N}I/O that can wait for data (sockets, pipes/FIFOs, etc.) must be non-blocking and driven by a single poll() (or equivalent). Calling read/recv or write/send on these descriptors without prior readiness will result in a grade of 0. Regular disk files are exempt.${N}» Un \`recv\` sur une socket client, ou un \`write\` vers le pipe d'un CGI, sans que \`poll\` l'ait annoncé prêt${N}: 0. Un \`read\` sur un fichier du site${N}: permis.`,
    },
    {
      type: 'texte',
      texte: `\`poll\` n'est pas imposé${N}: «${N}Even though poll() is mentioned in the subject and evaluation sheet, you can use any equivalent function such as select(), kqueue(), or epoll().${N}» Ce que le sujet ne dit pas, c'est **comment** organiser ton serveur autour de cet unique appel${N}: où attendre, quand accepter un client, que faire d'une requête arrivée à moitié, où garder une réponse que \`send\` n'a pas prise en entier. Ce sont les questions des pages [Sockets TCP](/comprendre/webserv/sockets-tcp) et [Non bloquant et poll](/comprendre/webserv/non-bloquant-et-poll)${N}; leurs réponses sont à toi, et tu devras les expliquer en soutenance.`,
    },

    { type: 'titre', id: 'ne-jamais-planter', texte: 'Ne jamais planter, ne jamais pendre' },
    {
      type: 'texte',
      texte: `La première règle générale est éliminatoire${N}: «${N}Your program must not crash under any circumstances (even if it runs out of memory) or terminate unexpectedly. If this occurs, your project will be considered non-functional and your grade will be 0.${N}» «${N}even if it runs out of memory${N}» fait penser à un \`new\` qui échoue${N}: en C++, il lance \`std::bad_alloc\`, et une exception que personne n'attrape termine le programme.`,
    },
    {
      type: 'texte',
      texte: `Ne pas planter ne suffit pas${N}: «${N}A request to your server should never hang indefinitely.${N}» Et l'encadré de fin de IV.3${N}: «${N}Resilience is key. Your server must remain operational at all times.${N}» Un client qui envoie la moitié d'une requête puis se tait, un CGI qui boucle, un navigateur fermé pendant une réponse${N}: aucun ne doit bloquer ni tuer ton serveur, et les autres clients doivent continuer d'être servis. Le sujet ne fixe aucune durée${N}: c'est à toi de décider quand une attente devient trop longue. La page [Ne jamais planter](/comprendre/webserv/robustesse) montre ces cas un par un.`,
    },

    { type: 'titre', id: 'nginx', texte: 'NGINX pour comparer, la RFC pour trancher' },
    {
      type: 'texte',
      texte: `Le sujet te renvoie à deux références. Avant de commencer${N}: «${N}Please read the RFCs defining the HTTP protocol, and perform tests with telnet and NGINX before starting this project.${N}» Pendant le projet${N}: «${N}NGINX may be used to compare headers and answer behaviours (pay attention to differences between HTTP versions).${N}» et «${N}If you have a question about a specific behaviour, you can compare your program's behaviour with NGINX's.${N}» Pour la version, «${N}The HTTP 1.0 is suggested as a reference point, but not enforced.${N}»`,
    },
    {
      type: 'texte',
      texte: `Aujourd'hui, les RFC d'HTTP/1.1 sont la [RFC 9112](https://www.rfc-editor.org/rfc/rfc9112) (le format des messages) et la [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110) (le sens des méthodes et des codes). nginx, lui, est un programme, avec ses choix. Le banc a la version d'Ubuntu 22.04, **nginx 1.18**${N}; ce nginx sert un dossier \`/tmp/www\` avec un \`server\` d'une ligne. On lui envoie d'abord un \`POST\` sur une page statique, puis une méthode qui n'existe pas, \`FOO\`.`,
    },
    {
      type: 'prediction',
      id: 'ecarts-nginx',
      terminal: 'bash',
      commande: ECARTS,
      placeholder: 'Le code de chaque réponse, et si un en-tête Allow apparaît',
      sortie: 'HTTP/1.1 405 Not Allowed\nHTTP/1.1 405 Not Allowed',
      surligner: ['405 Not Allowed'],
      explication: `Deux fois \`405\`, et aucun en-tête \`Allow\`. La RFC 9110 dit pourtant «${N}The origin server MUST generate an Allow header field in a 405 response${N}» (§15.5.6), et, pour une méthode inconnue, «${N}SHOULD respond with the 501 (Not Implemented) status code${N}» (§9.1). nginx 1.18 s'écarte donc de la RFC sur ces deux points. Quand nginx et la RFC divergent, la RFC tranche, et ton choix se défend en la citant. La page [Méthodes et codes de statut](/comprendre/webserv/methodes-et-codes-de-statut) reprend ces codes.`,
      verif: { commande: ECARTS, attendu: '(?<![\\s\\S])HTTP/1\\.1 405 Not Allowed\\nHTTP/1\\.1 405 Not Allowed\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `«${N}We deliberately chose to offer only a subset of the HTTP RFC. In this context, the virtual host feature is considered out of scope. But you are allowed to implement it if you want.${N}» Plusieurs sites sur un même port, choisis par l'en-tête \`Host\` (le \`server_name\` de nginx), ne sont donc pas demandés. Beaucoup de dépôts et de tutoriels suivent une version plus ancienne du sujet, de 2022, qui parlait encore de \`server_names\`${N}: ils ne sont pas une référence pour la 24.1.`,
    },

    { type: 'titre', id: 'ne-dit-pas', texte: 'Ce que le sujet ne dit pas' },
    {
      type: 'texte',
      texte: `Le sujet est court pour un serveur HTTP, et il se tait sur beaucoup de choses. Sur chacune, tu choisis, puis tu sais défendre ton choix en soutenance, RFC ou comparaison avec nginx à l'appui${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'La version d\'HTTP', texte: `HTTP/1.0 est «${N}suggested${N}», mais curl et les navigateurs envoient \`HTTP/1.1\`. Rien sur les connexions gardées ouvertes (keep-alive) entre deux requêtes.` },
        { titre: 'Les durées et les limites', texte: `Aucun timeout chiffré, ni pour une requête, ni pour un CGI. Aucune taille maximale d'en-tête ou d'URI, aucun nombre maximal de clients.` },
        { titre: 'La liste des codes', texte: `Seulement «${N}accurate${N}». La liste de référence est dans la RFC 9110, section 15.` },
        { titre: 'La forme des uploads', texte: `Rien sur \`multipart/form-data\`, ni sur le nom du fichier stocké, ni sur le code à rendre. Voir [Uploads](/comprendre/webserv/uploads).` },
        { titre: 'DELETE dans les cas difficiles', texte: `Un fichier absent, protégé, un répertoire${N}: le sujet ne dit pas quoi répondre.` },
        { titre: 'La configuration invalide', texte: `Ni le «${N}default path${N}», ni ce que fait ton serveur si le fichier est faux ou absent.` },
        { titre: 'Le CGI qui finit mal', texte: `Une boucle infinie, un crash, une sortie vide${N}: seul «${N}never hang${N}» s'applique. Voir [CGI](/comprendre/webserv/cgi).` },
      ],
    },

    { type: 'titre', id: 'fiche', texte: 'La feuille de correction de 2023 et ses écarts' },
    {
      type: 'texte',
      texte: `La seule copie publique de la feuille de correction est [une capture de l'intra en anglais](https://github.com/wormav/42_eval/tree/main/Cursus/Webserv) datée de **juin 2023**${N}: elle a trois ans de plus que le sujet 24.1. Celle de ton intra peut différer${N}; relis-la avant ta soutenance. Ses questions commencent par «${N}Ask explanations about the basics of an HTTP server.${N}» et «${N}Ask what function the group used for I/O Multiplexing.${N}» Ce qui suit est étiqueté **[fiche]**${N}: ce sont des exigences de cette capture, pas du sujet.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: `[fiche] Lecture et écriture en même temps`, texte: `«${N}The select() (or equivalent) should be in the main loop and should check file descriptors for read and write AT THE SAME TIME. If not, the grade is 0 and the evaluation process ends now.${N}» C'est la phrase «${N}monitor both reading and writing simultaneously${N}» du sujet, avec la sanction.` },
        { titre: `[fiche] Une opération par client et par tour`, texte: `«${N}There should be only one read or one write per client per select() (or equivalent).${N}» Le sujet ne le dit pas. Le correcteur te demandera de lui montrer le chemin de ton code, de l'appel à \`poll\` jusqu'au \`recv\` ou au \`send\` d'un client.` },
        { titre: `[fiche] -1 et 0`, texte: `«${N}checking only -1 or 0 values is not enough, both should be checked${N}», et «${N}if an error is returned, the client is removed${N}». Puis${N}: «${N}If errno is checked after read/recv/write/send, the grade is 0 and the evaluation process ends now.${N}»` },
        { titre: `[fiche] Tous les fd, ou pas les fichiers${N}?`, texte: `«${N}Writing or reading ANY file descriptor without going through the select() (or equivalent) is strictly FORBIDDEN.${N}» Le sujet 24.1, plus récent, exempte les fichiers ordinaires. Sache ce que dit la fiche de ton intra.` },
        { titre: `[fiche] Plusieurs noms d'hôte`, texte: `«${N}Setup multiple servers with different hostnames (use something like: curl --resolve example.com:80:127.0.0.1 http://example.com/).${N}» C'est le virtual host que le sujet 24.1 met hors sujet${N}: contradiction directe, à vérifier sur ta fiche.` },
        { titre: `[fiche] Le même port deux fois`, texte: `«${N}In the configuration, try to setup the same port multiple times. It should not work.${N}» nginx 1.18, la référence du sujet, accepte pourtant deux \`server\` sur le même port${N}: c'est une exigence de la fiche, pas un comportement de nginx.` },
        { titre: `[fiche] siege et 99,5${N}%`, texte: `«${N}Availability should be above 99.5% for a simple GET on an empty page with a siege -b on that page.${N}» Le sujet dit seulement «${N}Stress test your server to ensure it remains available at all times.${N}» La fiche vérifie aussi que la mémoire ne monte pas sans fin et qu'aucune connexion ne pend.` },
        { titre: `[fiche] Un CGI qui échoue`, texte: `«${N}You can use a script containing an infinite loop or an error${N}»${N}: le serveur ne doit ni planter ni pendre, et l'erreur doit être visible.` },
      ],
    },
    {
      type: 'texte',
      texte: `La fiche fait aussi tester une méthode inconnue («${N}UNKNOWN requests should not result in a crash.${N}»), un fichier envoyé puis récupéré («${N}Upload some file to the server and get it back.${N}»), et la vérification des codes («${N}Search for the HTTP response status codes list on the internet.${N}»). Elle joint un \`tester\` et un \`cgi_tester\`. Le sujet le présente comme une aide${N}: «${N}Using it is not mandatory if everything works fine with your browser and tests${N}». Ce tester demande \`PUT\`, que le sujet n'exige pas${N}: c'est un outil, pas la spécification. La page [Tester son serveur](/comprendre/webserv/tester-son-serveur) y revient.`,
    },

    { type: 'titre', id: 'bonus-readme', texte: 'Le bonus, le README et la soutenance' },
    {
      type: 'texte',
      texte: `Le bonus a deux lignes${N}: «${N}Support cookies and session management (provide simple examples).${N}» et «${N}Handle multiple CGI types.${N}» Il n'est évalué que si l'obligatoire est parfait${N}: «${N}The bonus part will only be assessed if the mandatory part is fully completed without issues.${N}» Les cookies sont des en-têtes comme les autres (page [Requêtes et réponses HTTP](/comprendre/webserv/requetes-et-reponses-http))${N}; plusieurs CGI, c'est la page [CGI](/comprendre/webserv/cgi).`,
    },
    {
      type: 'texte',
      texte: `Le README suit le chapitre V, comme pour les projets précédents (première ligne en italique, sections Description, Instructions et Resources, usage de l'IA). Le sujet n'y ajoute aucune section, mais une exigence nouvelle${N}: «${N}Your README must be written in English.${N}» Le chapitre VII prévoit, si la feuille de correction le mentionne, une courte modification en soutenance${N}: «${N}a minor behaviour change, a few lines of code to write or rewrite, or an easy-to-add feature${N}». La fiche de 2023 n'en parle pas${N}; celle de ton intra, peut-être.`,
    },

    { type: 'titre', id: 'parcours', texte: 'Par où commencer' },
    {
      type: 'texte',
      texte: `Les concepts se lisent dans cet ordre${N}: ce que le noyau fait d'une connexion, comment en suivre plusieurs sans bloquer, ce qui circule sur la connexion, ce qu'on répond, comment nginx se configure, puis les trois sujets durs. Chaque page te fait observer des originaux (curl, nc, nginx, Python, php-cgi) et de petits programmes qui font une seule chose${N}; aucune ne te donne un morceau de serveur à assembler.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Sockets TCP', texte: `Ce que font \`socket\`, \`bind\`, \`listen\` et \`accept\`, pourquoi «${N}Address already in use${N}», et ce que vaut \`htons\`. [Lire la page](/comprendre/webserv/sockets-tcp).` },
        { titre: 'Non bloquant et poll', texte: `\`O_NONBLOCK\`, ce que \`poll\` annonce et ce qu'il ne promet pas, les envois partiels, les fichiers ordinaires. [Lire la page](/comprendre/webserv/non-bloquant-et-poll).` },
        { titre: 'Requêtes et réponses HTTP', texte: `Ce qu'envoient curl et un navigateur, les CRLF, \`Host\`, la fin d'un corps. [Lire la page](/comprendre/webserv/requetes-et-reponses-http).` },
        { titre: 'Méthodes et codes de statut', texte: `GET, POST, DELETE, et le code «${N}accurate${N}» pour chaque cas. [Lire la page](/comprendre/webserv/methodes-et-codes-de-statut).` },
        { titre: 'Le fichier de configuration', texte: `Ce que fait nginx de chaque notion du sujet, une directive à la fois, et l'exemple \`/kapouet\`. [Lire la page](/comprendre/webserv/fichier-de-configuration).` },
        { titre: 'Uploads', texte: `Ce qu'envoie un formulaire, la taille maximale d'un corps, \`Expect: 100-continue\`. [Lire la page](/comprendre/webserv/uploads).` },
        { titre: 'CGI', texte: `Les variables de la RFC 3875, le corps sur stdin, EOF, le répertoire courant. [Lire la page](/comprendre/webserv/cgi).` },
        { titre: 'Ne jamais planter', texte: `Déconnexions, \`SIGPIPE\`, requêtes absurdes ou incomplètes, timeouts. [Lire la page](/comprendre/webserv/robustesse).` },
        { titre: 'Tester son serveur', texte: `curl, nc, telnet, le navigateur, siege et le tester de l'intra, avec ce qu'ils exigent en plus du sujet. [Lire la page](/comprendre/webserv/tester-son-serveur).` },
      ],
    },
  ],
  essaie: [
    { type: 'titre', id: 'premier-echange', texte: 'Un premier échange avec nginx' },
    {
      type: 'texte',
      texte: `Le sujet te demande de tester nginx **avant** d'écrire une ligne. Sur un poste Linux, ou dans le conteneur du banc, ce nginx sert \`/tmp/www/index.html\` (le texte \`bonjour\`). \`curl -v\` affiche ce qu'il envoie, préfixé par \`>\`, et ce qu'il reçoit, préfixé par \`<\`, puis le corps.`,
    },
    {
      type: 'prediction',
      id: 'curl-v',
      terminal: 'bash',
      commande: CURL_V,
      placeholder: `La première ligne de chaque côté, et ce qui sépare l'en-tête du corps`,
      sortie: '> GET / HTTP/1.1\n> Host: 127.0.0.1:8080\n> User-Agent: curl/7.81.0\n> Accept: */*\n> \n< HTTP/1.1 200 OK\n< Server: nginx/1.18.0 (Ubuntu)\n< Date: Thu, 12 Nov 2026 23:37:29 GMT\n< Content-Type: text/html\n< Content-Length: 8\n< Last-Modified: Thu, 12 Nov 2026 23:37:29 GMT\n< Connection: keep-alive\n< ETag: "6af64db9-8"\n< Accept-Ranges: bytes\n< \nbonjour',
      surligner: ['GET / HTTP/1.1', 'HTTP/1.1 200 OK', 'Content-Length: 8'],
      explication: `Une requête est une ligne (méthode, cible, version), des en-têtes, puis une **ligne vide**${N}: c'est le \`>\` seul. La réponse a la même forme${N}: une ligne de statut, des en-têtes, une ligne vide, puis le corps. \`Content-Length: 8\` compte \`bonjour\` et son \`\\n\`${N}: c'est ainsi que curl sait où finit la réponse sans attendre la fermeture, puisque \`Connection: keep-alive\` la garde ouverte. Chaque ligne d'en-tête finit en réalité par \`\\r\\n\` (la commande les retire avec \`tr\` pour l'affichage). \`Date\`, \`Last-Modified\` et \`ETag\` changent à chaque essai. La page [Requêtes et réponses HTTP](/comprendre/webserv/requetes-et-reponses-http) reprend chaque ligne.`,
      verif: { commande: CURL_V, attendu: '(?<![\\s\\S])> GET / HTTP/1\\.1\\n> Host: 127\\.0\\.0\\.1:8080\\n> User-Agent: curl/7\\.81\\.0\\n> Accept: \\*/\\*\\n> \\n< HTTP/1\\.1 200 OK\\n< Server: nginx/1\\.18\\.0 \\(Ubuntu\\)\\n< Date: [^\\n]+\\n< Content-Type: text/html\\n< Content-Length: 8\\n< Last-Modified: [^\\n]+\\n< Connection: keep-alive\\n< ETag: [^\\n]+\\n< Accept-Ranges: bytes\\n< \\nbonjour\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'versions', texte: 'HTTP/1.0 et HTTP/1.1 ne demandent pas la même chose' },
    {
      type: 'texte',
      texte: `«${N}pay attention to differences between HTTP versions${N}»${N}: voici la plus visible. \`nc -N\` envoie exactement les octets donnés par \`printf\`, puis ferme son côté. La même requête, sans aucun en-tête, est envoyée deux fois au même nginx${N}: d'abord en \`HTTP/1.1\`, puis en \`HTTP/1.0\`. Seule la première ligne de chaque réponse est gardée.`,
    },
    {
      type: 'prediction',
      id: 'host',
      terminal: 'bash',
      commande: HOST,
      placeholder: `Le code de chaque réponse${N}: les deux sont-ils pareils${N}?`,
      sortie: 'HTTP/1.1 400 Bad Request\nHTTP/1.1 200 OK',
      surligner: ['400 Bad Request'],
      explication: `En HTTP/1.1, l'en-tête \`Host\` est obligatoire${N}: «${N}A server MUST respond with a 400 (Bad Request) status code to any HTTP/1.1 request message that lacks a Host header field${N}» (RFC 9112, §3.2). HTTP/1.0 ne le connaît pas${N}: la même requête passe. Ton serveur reçoit les deux formes, et doit savoir laquelle il lit. Remarque aussi que nginx répond \`HTTP/1.1\` à une requête \`HTTP/1.0\`.`,
      verif: { commande: HOST, attendu: '(?<![\\s\\S])HTTP/1\\.1 400 Bad Request\\nHTTP/1\\.1 200 OK\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `«${N}Do not test with only one program.${N}» dit le sujet. Python a un petit serveur de fichiers, \`python3 -m http.server\`${N}: on le lance sur le port 8081, dans le même dossier, à côté de nginx, puis \`curl -I\` (une requête \`HEAD\`, sans corps) interroge les deux.`,
    },
    {
      type: 'prediction',
      id: 'python',
      terminal: 'bash',
      commande: PYTHON,
      placeholder: 'La ligne de statut et le nom du serveur, pour chacun',
      sortie: 'HTTP/1.1 200 OK\nServer: nginx/1.18.0 (Ubuntu)\nHTTP/1.0 200 OK\nServer: SimpleHTTP/0.6 Python/3.10.12',
      surligner: ['HTTP/1.0 200 OK'],
      explication: `curl a envoyé \`HTTP/1.1\` aux deux. nginx répond en \`HTTP/1.1\`, le serveur de Python en \`HTTP/1.0\`, et il ferme la connexion après chaque réponse. Deux serveurs de référence, deux choix différents, tous deux acceptés par curl${N}: la version annoncée dans ta réponse est une décision, et elle a des conséquences sur la connexion. L'en-tête \`Server\` est facultatif${N}; chacun y met son nom.`,
      verif: { commande: PYTHON, attendu: '(?<![\\s\\S])HTTP/1\\.1 200 OK\\nServer: nginx/1\\.18\\.0 \\(Ubuntu\\)\\nHTTP/1\\.0 200 OK\\nServer: SimpleHTTP/0\\.6 Python/3\\.10\\.12\\s*(?![\\s\\S])' },
    },
  ],
  verifie: [
    {
      question: `Peut-on servir chaque client dans un processus créé par \`fork\`${N}?`,
      options: [
        `Oui${N}: c'est le moyen le plus simple de ne jamais bloquer`,
        `Non${N}: \`fork\` n'est permis que pour lancer un CGI`,
        `Oui, si un seul \`poll\` surveille tous ces processus`,
      ],
      bonne: 1,
      explication: `«${N}You can't use fork for anything other than CGI (like PHP, or Python, and so forth).${N}» Tous les clients sont servis par le même processus, autour d'un seul \`poll\` (ou équivalent).`,
      revoir: 'sujet',
    },
    {
      question: `Un \`recv\` sur une socket client rend -1. Peut-on lire \`errno\` pour savoir s'il faut réessayer${N}?`,
      options: [
        `Non${N}: le sujet l'interdit après une lecture ou une écriture, et la fiche de 2023 met 0`,
        `Oui${N}: c'est la seule façon de reconnaître \`EAGAIN\``,
        `Oui, à condition de ne le faire qu'après \`recv\`, jamais après \`read\``,
      ],
      bonne: 0,
      explication: `«${N}Checking the value of errno to adjust the server behaviour is strictly forbidden after performing a read or write operation.${N}» La fiche de 2023${N}: «${N}If errno is checked after read/recv/write/send, the grade is 0${N}». \`recv\` est une lecture comme \`read\`.`,
      revoir: 'un-seul-poll',
    },
    {
      question: `La fiche de 2023 fait tester plusieurs noms d'hôte sur un même port. Que dit le sujet 24.1 des virtual hosts${N}?`,
      options: [
        `Ils sont obligatoires${N}: la fiche le vérifie`,
        `Ils sont interdits${N}: un port ne sert qu'un site`,
        `Ils sont hors sujet, mais permis`,
      ],
      bonne: 2,
      explication: `«${N}the virtual host feature is considered out of scope. But you are allowed to implement it if you want.${N}» La fiche publique date de juin 2023, trois ans avant le sujet 24.1${N}: vérifie celle de ton intra.`,
      revoir: 'fiche',
    },
  ],
  defi: `Ton correcteur te demande d'ajouter un en-tête \`Server: webserv\` à **toutes** tes réponses, pages d'erreur et réponses de CGI comprises. Fais-le sans IA, et chronomètre-toi${N}: combien d'endroits de ton code as-tu touchés, et une réponse \`400\` à une requête illisible le porte-t-elle aussi${N}?`,
  precedent: null,
  suivant: { slug: 'sockets-tcp', titre: 'Sockets TCP' },
}
