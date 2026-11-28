// Page « Vue d'ensemble » : matiere dans docs/ressources/ft_irc-carte.md, sections 1, 2 et concept 1 ; sujet v11.0 cite au mot pres.
// Les sorties sont celles de l'image amd64 du banc (g++ 11.4, ngircd 26.1, netcat-openbsd 1.218), lancee avec --network none ;
// chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier). ngircd est attendu par une sonde (ss), jamais par une duree.
// Anti-corrige (carte §5.C) : aucune ligne de serveur ici ; le protocole se montre sur ngircd, etiquete, avec ses ecarts a la RFC.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const CPP98 = `cd "$(mktemp -d)" && cat > port.cpp <<'EOF'
#include <iostream>
#include <string>

int	main()
{
	std::string	port = std::to_string(6667);

	std::cout << "port " << port << std::endl;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror port.cpp && ./a.out
c++ -Wall -Wextra -Werror -std=c++98 port.cpp 2>&1 | grep -o 'error: [^;]*'`

// ngircd, serveur IRC reel, sur 127.0.0.1:6667 avec le mot de passe secret ; MaxPenaltyTime = 0 coupe son anti-flood (rythme seulement).
const NGIRCD = `SECONDS=0; cat > /tmp/ngircd.conf <<'EOF'
[Global]
Name = irc.banc.test
Password = secret
Ports = 6667
Listen = 127.0.0.1
MotdPhrase = banc
[Limits]
MaxPenaltyTime = 0
[Options]
DNS = no
Ident = no
PAM = no
EOF
ngircd -n -f /tmp/ngircd.conf > /dev/null 2>&1 &
until ss -ltn | grep -q '127.0.0.1:6667 '; do [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done`

const ENREGISTREMENT = `${NGIRCD}
printf 'PASS secret\\nNICK alice\\nUSER alice 0 * :Alice\\nQUIT\\n' | nc -C -N 127.0.0.1 6667 | tr -d '\\r' > /tmp/r
grep ' 001 ' /tmp/r
grep '^:' /tmp/r | cut -d ' ' -f 2 | paste -s -d ' ' -
tail -n 1 /tmp/r`

const MAUVAIS_PASS = `${NGIRCD}
printf 'PASS faux\\nNICK bob\\nUSER bob 0 * :Bob\\n' | nc -C -N 127.0.0.1 6667 | tr -d '\\r'`

export const vueEnsemble: DocsPage = {
  projet: 'ft_irc',
  slug: 'vue-ensemble',
  titre: "Vue d'ensemble",
  intro: `Après cette page, tu sauras ce que le sujet 11.0 de ft_irc te demande et ce qu'il ne dit pas, quelles règles mettent 0 d'office, ce que vérifie la feuille de correction, à quoi sert le client de référence, ce qui vient des RFC plutôt que du sujet, et dans quel ordre lire les concepts.`,
  duree: '15 min avec les tests',
  prerequis: null,
  mans: ['man 2 poll', 'man 1 nc'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet 11.0 demande' },
    {
      type: 'texte',
      texte: `Tu rends un **serveur**${N}: «${N}You are required to develop an IRC server using the C++ 98 standard.${N}» Le sujet ferme deux portes tout de suite${N}: «${N}You must not develop an IRC client.${N}» et «${N}You must not implement server-to-server communication.${N}» Le programme s'appelle \`ircserv\` et se lance avec deux arguments, \`./ircserv <port> <password>\`${N}: le port est «${N}The port number on which your IRC server will be listening for incoming IRC connections.${N}», le mot de passe «${N}will be needed by any IRC client that tries to connect to your server.${N}» Les fichiers à rendre${N}: «${N}\`Makefile, *.{h, hpp}, *.cpp, *.tpp, *.ipp\`, an optional configuration file${N}».`,
    },
    {
      type: 'texte',
      texte: `Ce que le serveur doit savoir faire tient en quelques lignes. «${N}You must be able to authenticate, set a nickname, a username, join a channel, send and receive private messages using your reference client.${N}» Puis «${N}All the messages sent from one client to a channel have to be forwarded to every other client that joined the channel.${N}» et «${N}You must have operators and regular users.${N}» Enfin, les commandes réservées aux opérateurs de canal${N}: \`KICK\`, \`INVITE\`, \`TOPIC\`, et \`MODE\` avec cinq modes, \`i\` (canal sur invitation), \`t\` (\`TOPIC\` réservé aux opérateurs), \`k\` (clé du canal), \`o\` (donner ou retirer le statut d'opérateur) et \`l\` (nombre maximal de membres). Le sujet le dit lui-même${N}: «${N}you only have to implement the following features${N}».`,
    },
    {
      type: 'texte',
      texte: `Ce qui change par rapport aux projets précédents${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Un programme réseau qui ne s\'arrête pas', texte: `«${N}The server must be capable of handling multiple clients simultaneously without hanging.${N}» La communication passe par «${N}TCP/IP (v4 or v6)${N}», au choix. Ton programme ne lit pas un fichier pour s'arrêter ensuite${N}: il attend, des heures s'il le faut, des clients qui arrivent, parlent et partent quand ils veulent.` },
        { titre: 'Ni fork ni attente', texte: `«${N}Forking is prohibited. All I/O operations must be non-blocking.${N}» Un seul process pour tous les clients, et aucun appel qui reste bloqué sur un client muet. Les pages [Sockets TCP](/comprendre/ft_irc/sockets-tcp) et [Non bloquant et poll](/comprendre/ft_irc/non-bloquant-et-poll) montrent pourquoi.` },
        { titre: 'C++98 et un Makefile', texte: `Pas de Norme cette fois, mais un Makefile (\`$(NAME)\`, \`all\`, \`clean\`, \`fclean\`, \`re\`, sans «${N}unnecessary relinking${N}»), \`c++\` avec \`-Wall -Wextra -Werror\`, et «${N}it should still compile if you add the flag -std=c++98.${N}» Le chapitre II ajoute «${N}Try to always code using C++ features when available (for example, choose <cstring> over <string.h>).${N}» et «${N}Any external library and Boost libraries are forbidden.${N}»` },
        { titre: 'Des fonctions externes de réseau', texte: `«${N}Everything in C++ 98.${N}», puis une liste${N}: \`socket\`, \`bind\`, \`listen\`, \`accept\`, \`connect\`, \`send\`, \`recv\`, \`setsockopt\`, \`getaddrinfo\`, \`htons\` et leurs voisines, \`signal\`, \`sigaction\` et les \`sig*set\`, \`lseek\`, \`fstat\`, \`fcntl\`, «${N}poll (or equivalent)${N}». \`read\` et \`write\` n'y sont **pas**, alors que les encadrés du sujet écrivent «${N}read/recv or write/send${N}»${N}: les appeler sur un socket, c'est risquer le flag «${N}Forbidden function${N}» de la feuille de correction. C'est une lecture du sujet, à trancher toi-même.` },
      ],
    },
    {
      type: 'texte',
      texte: `Le piège de «${N}C++ 98${N}» est le compilateur lui-même${N}: sans option, g++ 11 compile en C++17 et accepte sans rien dire ce que C++98 ne connaît pas. Ce programme convertit un port en texte avec \`std::to_string\`, une fonction très utilisée. Il est compilé deux fois, sans puis avec \`-std=c++98\`.`,
    },
    {
      type: 'prediction',
      id: 'cpp98',
      terminal: 'bash',
      commande: CPP98,
      placeholder: 'Ce qu\'affiche chacune des deux compilations',
      sortie: "port 6667\nerror: 'to_string' is not a member of 'std'",
      surligner: ["'to_string' is not a member of 'std'"],
      explication: `La première compilation passe et le programme tourne${N}: \`std::to_string\` existe depuis C++11. Avec \`-std=c++98\`, elle n'existe plus, et le code ne compile pas. C'est exactement l'option que le sujet demande de pouvoir ajouter. Compile toujours avec \`-std=c++98\` pendant que tu travailles${N}: une fonction de C++11 se voit tout de suite, pas en soutenance. Pour convertir un nombre en texte en C++98, cherche du côté de \`<sstream>\`.`,
      verif: { commande: CPP98, attendu: "(?<![\\s\\S])port 6667\\nerror: 'to_string' is not a member of 'std'\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'regles-zero', texte: 'Les règles qui mettent 0' },
    {
      type: 'texte',
      texte: `Trois phrases du sujet donnent 0 d'office, quel que soit le reste. La première suit «${N}Only 1 poll() (or equivalent) can be used for handling all these operations (read, write, but also listen, and so forth).${N}»${N}: un encadré explique qu'avec des fd non bloquants, on **pourrait** lire et écrire sans \`poll\`, mais «${N}it would consume more system resources. Therefore, if you attempt to read/recv or write/send in any file descriptor without using poll() (or equivalent), your grade will be 0.${N}»`,
    },
    {
      type: 'texte',
      texte: `La deuxième porte sur \`errno\`${N}: «${N}After a read/recv or a write/send, you must not rely on errno to decide what to do next (for instance, reading again after errno == EAGAIN). Doing so will set your grade to 0.${N}» La troisième est dans les règles communes${N}: «${N}Your program should not crash in any circumstances (even when it runs out of memory), and should not quit unexpectedly. If it happens, your project will be considered non-functional and your grade will be 0.${N}»`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `«${N}should not quit unexpectedly${N}» vise aussi les morts silencieuses. Un serveur qui écrit à un client déjà parti peut être tué par un signal, sans message ni core${N}: pour le correcteur, c'est un crash. La page [Déconnexions et SIGPIPE](/comprendre/ft_irc/deconnexions-et-sigpipe) le montre sur un jouet.`,
    },
    {
      type: 'texte',
      texte: `\`poll\` n'est pas imposé${N}: «${N}Even though poll() is mentioned in the subject and the evaluation scale, you may use any equivalent such as select(), kqueue(), or epoll().${N}» Un équivalent **remplace** \`poll\`, il ne s'y ajoute pas${N}: la règle reste «${N}Only 1${N}». Pour \`fcntl\`, la section «${N}For MacOS only${N}» dit «${N}you are allowed to use fcntl() only as follows: fcntl(fd, F_SETFL, O_NONBLOCK); Any other flag is forbidden.${N}» Lire les drapeaux d'un fd avec \`F_GETFL\`, par exemple, n'est donc pas permis.`,
    },

    { type: 'titre', id: 'fiche', texte: 'La feuille de correction' },
    {
      type: 'texte',
      texte: `La seule copie publique trouvée, [une transcription dans le dépôt wormav/42_eval](https://github.com/wormav/42_eval/tree/main/Cursus/Ft_irc), **n'est pas datée**, et la capture qu'elle cite manque. Celle de l'intra peut différer${N}: relis-la le jour de ta soutenance. Elle commence par des **Basic checks** éliminatoires${N}: «${N}If any of these points is wrong, the evaluation ends now and the final mark is 0.${N}» Il y en a quatre${N}: le Makefile et la compilation${N}; «${N}Ask and check how many poll() (or equivalent) are present in the code. There must be only one.${N}»${N}; «${N}Verify that the poll() (or equivalent) is called every time before each accept, read/recv, write/send.${N}»${N}; et chaque \`fcntl\` écrit exactement \`fcntl(fd, F_SETFL, O_NONBLOCK);\`.`,
    },
    {
      type: 'texte',
      texte: `Viennent ensuite les blocs **Networking** (le serveur écoute, \`nc\` s'y connecte, le client de référence aussi, plusieurs connexions à la fois, un message de canal reçu par tous les autres membres), **Networking specials**, **Client Commands basic** (s'enregistrer et entrer dans un canal «${N}With both nc and the reference IRC client${N}», \`PRIVMSG\` «${N}with different parameters${N}»), puis les commandes d'opérateur, notées de 0 à 5${N}: «${N}remove one point for each feature that is not working${N}». Le bloc Networking specials commence par «${N}Network communications can be disturbed by many strange situations.${N}» et demande d'envoyer une commande en morceaux avec \`nc\`, de tuer un client, de tuer un \`nc\` au milieu d'une commande, et de stopper un client par \`^Z\` pendant qu'on inonde son canal.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Plusieurs exigences ne viennent que de la feuille. **Fiche seule**${N}: \`poll\` avant chaque \`accept\` (le sujet ne parle que de \`read/recv\` et \`write/send\`)${N}; la règle de \`fcntl\` appliquée partout, pas seulement sous macOS${N}; «${N}listens on all network interfaces${N}» (le sujet dit seulement «${N}The port number on which your IRC server will be listening for incoming IRC connections.${N}»)${N}; les tests avec \`nc\` **et** le client de référence en même temps${N}; le client stoppé, dont «${N}all stored commands should be processed normally${N}» à la reprise, sans fuite. Cette dernière phrase se lit de deux façons, et un serveur réel peut au contraire couper un client trop lent${N}: la page [Messages en morceaux et tampons](/comprendre/ft_irc/messages-partiels-et-tampons) pose la question.`,
    },

    { type: 'titre', id: 'client-reference', texte: 'Le client de référence, et nc' },
    {
      type: 'texte',
      texte: `«${N}Several IRC clients exist. You have to choose one of them as a reference. Your reference client will be used during the evaluation process.${N}» Il doit se connecter «${N}without encountering any error${N}», et «${N}Using your reference client with your server must be similar to using it with any official IRC server.${N}» Le sujet ne nomme aucun client${N}: irssi et WeeChat tournent dans un terminal, HexChat a une fenêtre. Le choix est à toi, mais fais-le **tôt**${N}: dès la première seconde, un client réel envoie des lignes que le sujet ne cite pas. La page [Client de référence et bonus](/comprendre/ft_irc/client-de-reference-et-bonus) montre ce qu'envoient irssi et WeeChat, octet par octet.`,
    },
    {
      type: 'texte',
      texte: `Le second outil du correcteur est \`nc\`. Le sujet donne un test (chapitre IV.3)${N}: lancer \`nc -C 127.0.0.1 6667\`, taper \`com\`, Ctrl-D, \`man\`, Ctrl-D, \`d\`, Entrée. «${N}Use ctrl+D to send the command in several parts: 'com', then 'man', then 'd\\n'. In order to process a command, you have to first aggregate the received packets in order to rebuild it.${N}» L'option \`-C\` fait envoyer \`\\r\\n\` à la place de chaque \`\\n\`. Le PDF imprime l'invite \`\\$>\`${N}: le \`\\\` est sans doute un reste de mise en page. Et \`command\` n'est pas une commande IRC${N}: ton serveur doit y répondre comme à n'importe quelle commande inconnue. Ce test a sa page, [Messages en morceaux et tampons](/comprendre/ft_irc/messages-partiels-et-tampons).`,
    },

    { type: 'titre', id: 'rfc', texte: 'Ce qui vient des RFC, pas du sujet' },
    {
      type: 'texte',
      texte: `Le sujet ne cite **aucune** RFC et ne donne **aucune** réponse du serveur${N}: ni format de message, ni code numérique. Tout cela vient du protocole IRC, décrit par des RFC publiques${N}: la [RFC 1459](https://www.rfc-editor.org/rfc/rfc1459) (1993, l'originale), la [RFC 2812](https://www.rfc-editor.org/rfc/rfc2812) (les commandes d'un client et les réponses numériques) et la [RFC 2811](https://www.rfc-editor.org/rfc/rfc2811) (canaux, opérateurs et modes). [Modern IRC](https://modern.ircdocs.horse/) décrit ce que font les serveurs actuels${N}; il se dit lui-même «${N}a heavy work in progress${N}»${N}: lis-le **après** les RFC.`,
    },
    {
      type: 'texte',
      texte: `«${N}any official IRC server${N}»${N}: le sujet n'en nomme aucun. Ces pages interrogent [ngircd](https://ngircd.barton.de/) 26.1, un vrai serveur IRC, lancé sur \`127.0.0.1:6667\` avec le mot de passe \`secret\`. Pour lancer ces commandes, un conteneur Ubuntu 22.04 avec les paquets \`ngircd\` et \`netcat-openbsd\` suffit${N}; sinon, lis la commande et prédis. Ce qu'il répond est **un** comportement possible, pas une règle${N}: chaque écart avec la RFC est signalé. Ici, \`nc -C\` envoie les trois commandes d'un enregistrement (\`PASS\`, \`NICK\`, \`USER\`) puis \`QUIT\`, et la commande affiche la ligne \`001\`, la liste des codes reçus, et la dernière ligne.`,
    },
    {
      type: 'prediction',
      id: 'enregistrement',
      terminal: 'bash',
      commande: ENREGISTREMENT,
      placeholder: 'Combien de lignes un vrai serveur renvoie-t-il, et lesquelles',
      sortie: ':irc.banc.test 001 alice :Welcome to the Internet Relay Network alice!~alice@127.0.0.1\n001 002 003 004 005 005 251 254 255 265 266 250 375 372 376 NOTICE\nERROR :Closing connection',
      surligner: ['001 alice', '001 002 003 004'],
      explication: `Avant le \`NOTICE\` (des statistiques de connexion, propres à ngircd) et le \`ERROR\`, qui répondent tous deux à \`QUIT\`, ngircd 26.1 envoie quinze lignes, sans qu'aucune ait été demandée. La RFC 2812 (§5.1) n'en exige que quatre${N}: «${N}The server sends Replies 001 to 004 to a user upon successful registration.${N}» \`251\`, \`254\`, \`255\` (\`252\` et \`253\`, opérateurs et connexions inconnues, manquent, sans doute faute d'en avoir) et le message du jour (\`375\`, \`372\`, \`376\`) sont aussi dans la RFC. Le reste est propre aux serveurs actuels${N}: pour la RFC, \`005\` est \`RPL_BOUNCE\` («${N}Try server${N}»)${N}; ngircd s'en sert pour annoncer ses paramètres, ce que Modern IRC appelle \`RPL_ISUPPORT\`. \`265\` et \`266\` ne sont pas dans la RFC 2812, \`250\` n'y est que dans la liste des codes réservés, et le \`~\` devant \`alice\` est la marque de ngircd pour un nom d'utilisateur que ni IDENT ni PAM n'a confirmé (sa configuration le dit). Ce n'est **pas** la liste de ce qu'\`ircserv\` doit envoyer${N}: ce que ton client de référence attend vraiment se vérifie avec lui. La ligne \`003\`, qui contient la date de démarrage, est l'une des quinze${N}; la commande ne l'affiche pas.`,
      verif: { commande: ENREGISTREMENT, attendu: '(?<![\\s\\S]):irc\\.banc\\.test 001 alice :Welcome to the Internet Relay Network alice!~alice@127\\.0\\.0\\.1\\n001 002 003 004 005 005 251 254 255 265 266 250 375 372 376 NOTICE\\nERROR :Closing connection\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ne-dit-pas', texte: 'Ce que le sujet ne dit pas' },
    {
      type: 'texte',
      texte: `Le sujet se tait sur beaucoup de points, et c'est à toi de choisir, puis de défendre ton choix en soutenance. Il ne dit rien de l'ordre de \`PASS\`, \`NICK\` et \`USER\`, ni de ce que reçoit un client au mauvais mot de passe. Il parle des «${N}commands that are specific to channel operators${N}», mais ne dit pas qui devient opérateur d'un canal, ni ce qui se passe quand le dernier opérateur s'en va. Il ne cite ni \`PING\`, ni \`QUIT\`, ni \`CAP\`, alors que les clients réels en envoient. Il ne dit rien d'un port invalide (\`./ircserv 70000 x\`), du nombre maximal de clients, ni de l'arrêt du serveur par Ctrl-C.`,
    },
    {
      type: 'texte',
      texte: `Sur certains points, le sujet, la RFC et ngircd ne disent pas la même chose. Le sujet range \`INVITE\` parmi les commandes d'opérateur, quand la RFC 2812 laisse un simple membre inviter dans un canal sans \`+i\`. Pour un mauvais mot de passe, la RFC prévoit un code (tu le verras dans Essaie), et ngircd ne l'envoie pas. Les pages présentent les deux lectures sans trancher${N}: la tienne doit tenir devant la feuille de correction. Avant de choisir, demande-toi ce que verra ton client de référence.`,
    },

    { type: 'titre', id: 'bonus-readme', texte: 'Le bonus, le README et la soutenance' },
    {
      type: 'texte',
      texte: `Le bonus (chapitre VI) tient en deux lignes${N}: «${N}Handle file transfer.${N}» et «${N}A bot.${N}» Le sujet ne dit pas si le bot est un programme à part ou une partie du serveur, ni ce que «${N}file transfer${N}» demande au serveur${N}; la page [Client de référence et bonus](/comprendre/ft_irc/client-de-reference-et-bonus) montre par où passe un fichier envoyé par irssi.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `«${N}The bonus part will only be assessed if the mandatory part is PERFECT. Perfect means the mandatory part has been integrally done and works without malfunctioning.${N}» La feuille de correction ajoute une condition${N}: «${N}and the error management handles unexpected or bad usage${N}». Un serveur qui bloque quand un client se tait n'aura pas son bonus évalué.`,
    },
    {
      type: 'texte',
      texte: `Le README suit les règles communes du chapitre V (première ligne en italique, sections Description, Instructions et Resources, usage de l'IA)${N}; pour ft_irc, rien ne s'y ajoute, sinon «${N}Your README must be written in English.${N}» Le chapitre VII t'encourage à écrire des programmes de test${N}: «${N}You are encouraged to create test programs for your project even though they will not be submitted or graded.${N}» Il prévoit aussi, si la feuille le mentionne, une courte modification en soutenance${N}: «${N}a minor behaviour change, a few lines of code to write or rewrite, or an easy-to-add feature${N}».`,
    },

    { type: 'titre', id: 'parcours', texte: 'Par où commencer' },
    {
      type: 'texte',
      texte: `Les concepts se lisent dans cet ordre${N}: d'abord le réseau (un socket, plusieurs sans bloquer, les départs), puis le protocole (le format d'une ligne, les messages en morceaux), puis ce que les clients demandent au serveur, enfin le client réel et le bonus. Chaque page fait **observer** un mécanisme sur un jouet ou sur un original, et pose les questions de conception sans y répondre.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Sockets TCP', texte: `Ce que font \`bind\`, \`listen\` et \`accept\`, chacun seul, le port en ordre réseau, et «${N}Address already in use${N}» au deuxième lancement. [Lire la page](/comprendre/ft_irc/sockets-tcp).` },
        { titre: 'Non bloquant et poll', texte: `Un \`recv\` qui attend, puis le même en \`O_NONBLOCK\`, et ce que \`poll\` rapporte sur un socket. [Lire la page](/comprendre/ft_irc/non-bloquant-et-poll).` },
        { titre: 'Déconnexions et SIGPIPE', texte: `Un client qui part, un client tué, et ce qui arrive quand on écrit à un client parti. [Lire la page](/comprendre/ft_irc/deconnexions-et-sigpipe).` },
        { titre: 'Le protocole IRC', texte: `Une ligne, un préfixe, une commande, des paramètres, \`\\r\\n\` et 512 octets, observés sur ngircd. [Lire la page](/comprendre/ft_irc/protocole-irc).` },
        { titre: 'Messages en morceaux et tampons', texte: `Le test \`com^Dman^Dd\`, deux commandes dans un seul \`recv\`, un client qui ne lit plus. [Lire la page](/comprendre/ft_irc/messages-partiels-et-tampons).` },
        { titre: `Enregistrement d'un client`, texte: `\`PASS\`, \`NICK\`, \`USER\` et les refus que ngircd renvoie avant \`001\`. [Lire la page](/comprendre/ft_irc/enregistrement).` },
        { titre: 'Canaux et messages', texte: `Qui reçoit quoi quand on entre dans un canal, qu'on y parle ou qu'on le quitte. [Lire la page](/comprendre/ft_irc/canaux-et-messages).` },
        { titre: 'Opérateurs et modes', texte: `\`KICK\`, \`INVITE\`, \`TOPIC\` et les modes \`i\`, \`t\`, \`k\`, \`o\`, \`l\`, vus par un opérateur et par un simple membre. [Lire la page](/comprendre/ft_irc/operateurs-et-modes).` },
        { titre: 'Client de référence et bonus', texte: `Ce qu'envoient irssi et WeeChat, comment voir leur trafic, et le chemin d'un fichier envoyé. [Lire la page](/comprendre/ft_irc/client-de-reference-et-bonus).` },
      ],
    },
  ],
  essaie: [
    { type: 'titre', id: 'mauvais-mot-de-passe', texte: 'Un mauvais mot de passe' },
    {
      type: 'texte',
      texte: `Le sujet dit que le mot de passe «${N}will be needed by any IRC client that tries to connect to your server${N}», et rien de plus. Voici ce que fait ngircd 26.1, lancé avec le mot de passe \`secret\`, quand un client envoie \`PASS faux\` puis son pseudo et son nom d'utilisateur.`,
    },
    {
      type: 'prediction',
      id: 'mauvais-pass',
      terminal: 'bash',
      commande: MAUVAIS_PASS,
      placeholder: 'Ce que ngircd renvoie au client',
      sortie: 'ERROR :Access denied: Bad password?',
      surligner: ['ERROR'],
      explication: `Une seule ligne, \`ERROR\`, puis ngircd ferme la connexion. Aucun code numérique${N}: la RFC 2812 prévoit pourtant \`464\` (\`ERR_PASSWDMISMATCH\`), «${N}Returned to indicate a failed attempt at registering a connection for which a password was required and was either not given or incorrect.${N}», sans dire s'il faut fermer ensuite. Envoyer \`464\` puis fermer, ou seulement fermer${N}: les deux se défendent. Teste ce que ton client de référence affiche dans chaque cas avant de choisir. La page [Enregistrement d'un client](/comprendre/ft_irc/enregistrement) reprend les autres refus.`,
      verif: { commande: MAUVAIS_PASS, attendu: '(?<![\\s\\S])ERROR :Access denied: Bad password\\?\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'checklist', texte: 'Préparer la soutenance avant de coder' },
    {
      type: 'texte',
      texte: `Les Basic checks se vérifient en lisant le code, et tu peux les vérifier toi-même. Les tests réseau se rejouent avec \`nc\` dans plusieurs terminaux. Écris cette liste **avant** ta première ligne de serveur, et garde-la à côté de toi${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Compilation', texte: `\`make\`, puis \`make\` une deuxième fois${N}: rien ne doit se recompiler. Puis la même chose avec \`-std=c++98\` ajouté, si ton Makefile ne l'a pas déjà.` },
        { titre: 'Un seul poll', texte: `Compte les appels avec \`grep -n 'poll *(' *.cpp\`. Pour chaque \`accept\`, \`recv\` et \`send\`, sache montrer quel retour de \`poll\` l'autorise.` },
        { titre: 'fcntl et errno', texte: `\`grep -n 'fcntl' *.cpp\`${N}: chaque ligne doit être \`fcntl(fd, F_SETFL, O_NONBLOCK);\`. Puis \`grep -n 'errno' *.cpp\`${N}: aucune ligne ne doit décider de la suite après un \`recv\` ou un \`send\`.` },
        { titre: 'Les tests réseau, avec nc', texte: `Prévois les commandes et ce que tu attends${N}: une commande en morceaux dans un \`nc\` pendant qu'un autre parle${N}; un client tué par \`kill -9\`${N}; un \`nc\` tué au milieu d'une commande${N}; ton client de référence stoppé par \`^Z\` dans un canal pendant qu'un autre l'inonde. Pour chacun${N}: que doivent voir les autres clients, et que doit devenir la mémoire${N}?` },
        { titre: 'Le client de référence', texte: `Choisi, installé, et capable d'entrer dans un canal sur ngircd. Sais-tu ce qu'il envoie en se connectant${N}? Sinon, la page [Client de référence et bonus](/comprendre/ft_irc/client-de-reference-et-bonus) te montre comment le voir.` },
      ],
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Un vrai serveur IRC, sur ta machine, sert de point de comparaison${N}: envoie-lui avec \`nc -C\` ce que tu enverras à ton serveur, et compare les réponses. Méfie-toi des testers d'étudiants${N}: beaucoup prennent les réponses d'**un** serveur d'étudiant pour la vérité. Un écart avec ngircd n'est pas une faute${N}; un écart que tu ne sais pas expliquer en est une en soutenance.`,
    },
  ],
  verifie: [
    {
      question: `Combien d'appels à \`poll\` (ou à un équivalent) ton code peut-il contenir${N}?`,
      options: [
        `Un par client connecté, plus un pour le socket d'écoute`,
        `Un seul, pour toutes les opérations`,
        `Deux${N}: un pour les lectures, un pour les écritures`,
      ],
      bonne: 1,
      explication: `«${N}Only 1 poll() (or equivalent) can be used for handling all these operations (read, write, but also listen, and so forth).${N}» La feuille de correction le vérifie dans les Basic checks, éliminatoires${N}: «${N}There must be only one.${N}»`,
      revoir: 'regles-zero',
    },
    {
      question: `Ton \`recv\` rend -1 et \`errno\` vaut \`EAGAIN\`. Rappeler \`recv\` tout de suite parce que \`errno\` vaut \`EAGAIN\`, est-ce permis${N}?`,
      options: [
        `Non${N}: le sujet donne exactement cet exemple, et met 0`,
        `Oui${N}: le fd est non bloquant, donc rien ne bloque`,
        `Oui${N}: \`EAGAIN\` veut justement dire de réessayer`,
      ],
      bonne: 0,
      explication: `«${N}After a read/recv or a write/send, you must not rely on errno to decide what to do next (for instance, reading again after errno == EAGAIN). Doing so will set your grade to 0.${N}» C'est le retour de \`poll\`, pas \`errno\`, qui dit quand appeler \`recv\`.`,
      revoir: 'regles-zero',
    },
    {
      question: `Que doit répondre ton serveur à un client qui donne un mauvais mot de passe, d'après le sujet${N}?`,
      options: [
        `\`464\`, puis fermer la connexion`,
        `Une ligne \`ERROR\`, comme ngircd`,
        `Le sujet ne le dit pas${N}: c'est à toi de choisir et de le défendre`,
      ],
      bonne: 2,
      explication: `Le sujet ne donne aucune réponse du serveur. La RFC 2812 prévoit \`464\`${N}; ngircd 26.1 envoie seulement \`ERROR\` et ferme. Les deux sont des choix possibles, à tester avec ton client de référence.`,
      revoir: 'ne-dit-pas',
    },
  ],
  defi: `Ton correcteur te demande que le serveur affiche, sur sa propre sortie, chaque connexion et chaque déconnexion avec l'adresse du client, ou qu'il change le texte de bienvenue envoyé avec \`001\`. Fais l'un des deux dans ton ircserv, sans IA, et chronomètre-toi${N}: combien de fichiers as-tu ouverts, et ton client de référence se connecte-t-il toujours sans erreur${N}?`,
  precedent: null,
  suivant: { slug: 'sockets-tcp', titre: 'Sockets TCP' },
}
