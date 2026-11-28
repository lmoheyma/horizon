// Page « Client de reference et bonus » : carte ft_irc, concept 10, §2.3 (irssi, WeeChat, DCC), §5.A.4 (rien sur WeeChat au-dela de ses quatre premieres
// lignes), §5.A.5 (le PING d'irssi n'a pas de delai garanti : cite, jamais verifie), §5.B.9 (DCC : le serveur relaie, les clients transferent ; bot : client
// separe ou interne, sans recommandation). Annexe A (client-irssi, client-weechat, irssi-join, dcc), refaits sans ecoute.py : nc -l a la place du serveur,
// rawlog d'irssi sur ngircd 26.1. Image amd64 du banc (irssi 1.2.3, WeeChat 3.5, ngircd 26.1, netcat-openbsd 1.218, --network none). Clients dans un
// pseudo-terminal (script), attendus sur une ligne, bornes par [ $SECONDS -lt 12 ] ; ngircd attendu sur « ready », arrete puis attendu.
// Anti-corrige (§5.C) : aucun traitement de CAP, MODE ou PING, aucun bot, aucun relais DCC ; les clients et ngircd sont observes, les choix restent des questions.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «
const exacte = (s: string) => '(?<![\\s\\S])' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*(?![\\s\\S])' // sortie exacte, ancree aux deux bouts

const NETTOIE = `trap 'kill $(jobs -p) 2>/dev/null; wait' EXIT`
const IRSSI = `script -qfc 'irssi --connect=127.0.0.1 --port=6667 --password=secret --nick=alice' /dev/null`

// ngircd sur 127.0.0.1:6667, mot de passe secret ; MaxPenaltyTime = 0 coupe son anti-flood (le rythme, pas les reponses), comme ngircd.sh de la carte.
// attend FICHIER MOTIF : borne a 12 s, parce qu'irssi sous charge peut mettre plusieurs secondes a demarrer.
const NGIRCD = `SECONDS=0; ${NETTOIE}
cd "$(mktemp -d)" && cat > ngircd.conf <<'EOF'
[Global]
Name = irc.banc.test
Password = secret
Ports = 6667
Listen = 127.0.0.1
[Limits]
MaxPenaltyTime = 0
[Options]
DNS = no
Ident = no
PAM = no
EOF
ngircd -n -f "$PWD/ngircd.conf" > journal 2>&1 & G=$!
until grep -q ' ready' journal 2>/dev/null; do kill -0 $G || exit 1; [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done
attend() { until grep -a -q -e "$2" $1 2>/dev/null; do kill -0 $G || exit 1; [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done; }
export TERM=xterm HOME="$PWD"`
const ARRETE = 'kill $G; wait $G'

// nc -l a la place du serveur (6667 pour irssi, 6668 pour WeeChat) : il affiche ce qu'il recoit et ne repond rien. Les deux clients partent ensemble,
// sous une seule borne ; on attend la ligne USER entiere (\r compris). sed -n 'l 0' montre \r et la fin de ligne ($).
const CLIENTS = `${NETTOIE}
cd "$(mktemp -d)"; export TERM=xterm HOME="$PWD"; R=$(printf '\\r')
timeout 15 nc -l 127.0.0.1 6667 > irssi & L1=$!
timeout 15 nc -l 127.0.0.1 6668 > weechat & L2=$!
until ss -ltn | grep -q '127.0.0.1:6667 ' && ss -ltn | grep -q '127.0.0.1:6668 '; do kill -0 $L1 && kill -0 $L2 || exit 1; sleep 0.05; done
${IRSSI} > /dev/null 2>&1 & C1=$!
weechat-headless --dir "$PWD/w" -r '/server add banc 127.0.0.1/6668 -notls -password=secret -nicks=bob -username=bob -realname=Bob;/connect banc' > /dev/null 2>&1 & C2=$!
until grep -q "^USER .*$R" irssi && grep -q "^USER .*$R" weechat; do [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done
kill $C1 $C2 $L1 $L2 2>/dev/null; wait $C1 $C2 $L1 $L2
echo "-- irssi 1.2.3"; sed -n '1,/USER/ l 0' irssi
echo "-- WeeChat 3.5"; sed -n '1,/USER/ l 0' weechat`

// irssi sur ngircd, journal brut ouvert apres l'enregistrement (/rawlog open ecrit aussi ce qui precede). Retires : lignes --> (notes d'irssi),
// 002 a 005, statistiques et message du jour, 329 (date), PING et PONG (irssi en envoie un a un moment non garanti) ; arret a 324 (WHO, qu'irssi met ~2 s a envoyer, n'est pas attendu).
const RAWLOG = `${NGIRCD}
mkfifo clavier; ${IRSSI} < clavier > /dev/null 2>&1 & C=$!; exec 3> clavier
attend journal 'User "alice'
printf '/rawlog open %s/brut\\r' "$PWD" >&3; attend brut 'MODE alice :+i'
printf '/join #banc\\r' >&3; attend brut ' 324 '
grep -a -v -E '^-->| (00[2-5]|25[0-9]|26[56]|37[256]|329) |PING|PONG' brut | sed '/ 324 /q'
kill $C; wait $C
${ARRETE}`

// bob : un nc -C enregistre sur ngircd ; alice : irssi, qui envoie fichier.txt a bob par /dcc send. Le port choisi par irssi est lu dans le PRIVMSG, puis masque.
const DCC = `${NGIRCD}
printf 'Bonjour depuis le banc\\n' > fichier.txt; mkfifo b clavier
timeout 15 nc -C 127.0.0.1 6667 < b > bob & exec 4<> b
printf 'PASS secret\\nNICK bob\\nUSER bob 0 * :Bob\\n' >&4; attend bob ' 376 '
${IRSSI} < clavier > /dev/null 2>&1 & C=$!; exec 3> clavier
attend journal 'User "alice'
printf '/rawlog open %s/brut\\r' "$PWD" >&3; attend brut 'MODE alice :+i'
printf '/dcc send bob %s/fichier.txt\\r' "$PWD" >&3; attend bob "$(printf ' 23\\001')"
P=$(grep -a -o 'SEND fichier.txt [0-9]* [0-9]*' bob | cut -d' ' -f4)
echo "-- bob recoit"; grep -a PRIVMSG bob | sed "s/ $P / <port> /" | sed -n 'l 0'
echo "-- qui ecoute sur ce port ?"; ss -ltnp | grep ":$P " | tr -s ' ' | cut -d' ' -f1,4,6 | sed "s/:$P /:<port> /; s/,pid=[0-9]*,fd=[0-9]*//"
: > recu; timeout 15 nc -d 127.0.0.1 $P > recu & R=$!; until [ "$(wc -c < recu)" -ge 23 ]; do [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done
echo "-- nc 127.0.0.1 <port> a recu $(wc -c < recu) octets"; cat recu; kill $R; wait $R
echo "-- connexions acceptees par ngircd : $(grep -c 'Accepted connection' journal)"
kill $C; wait $C
${ARRETE}`

// Les quatre lignes de WeeChat, envoyees a ngircd par un nc -C ; PING avant CAP END pour voir si l'enregistrement est fait.
const CAP = `${NGIRCD}
mkfifo b; timeout 15 nc -C 127.0.0.1 6667 < b > bob & B=$!; exec 4<> b
printf 'PASS secret\\nCAP LS 302\\nNICK bob\\nUSER bob 0 * :Bob\\n' >&4; attend bob ' CAP '
printf 'PING :avant\\n' >&4; attend bob ' 451 '
printf 'CAP END\\n' >&4; attend bob ' 376 '
printf 'MODE bob +i\\nMODE bob\\nPING irc.banc.test\\nPING\\nQUIT\\n' >&4; exec 4>&-; wait $B; echo "nc -> $?"
tr -d '\\r' < bob | grep -a -v -E ' (00[2-5]|25[0-9]|26[56]|37[256]|NOTICE) '
${ARRETE}`

// nc -l a la place du serveur : apres USER, il envoie 001 et un PING ; on attend la reponse d'irssi.
const PING_SERVEUR = `${NETTOIE}
cd "$(mktemp -d)"; export TERM=xterm HOME="$PWD"; mkfifo reponses
timeout 15 nc -l 127.0.0.1 6667 < reponses > recu & L=$!; exec 3<> reponses
until ss -ltn | grep -q '127.0.0.1:6667 '; do kill -0 $L || exit 1; sleep 0.05; done
${IRSSI} > /dev/null 2>&1 & C=$!
until grep -q USER recu; do [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done
printf ':irc.banc.test 001 alice :Welcome alice\\r\\nPING :banc\\r\\n' >&3
until grep -q PONG recu; do [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done
sed -n '1,/PONG/ l 0' recu`

const SORTIE_CLIENTS = String.raw`-- irssi 1.2.3
CAP LS\r$
PASS secret\r$
NICK alice\r$
USER root root 127.0.0.1 :root\r$
-- WeeChat 3.5
PASS secret\r$
CAP LS 302\r$
NICK bob\r$
USER bob 0 * :Bob\r$`
const SORTIE_RAWLOG = `<< CAP LS
<< PASS secret
<< NICK alice
<< USER root root 127.0.0.1 :root
>> :irc.banc.test CAP * LS :multi-prefix
<< CAP REQ :multi-prefix
>> :irc.banc.test CAP alice ACK :multi-prefix
<< CAP END
>> :irc.banc.test 001 alice :Welcome to the Internet Relay Network alice!~root@127.0.0.1
<< MODE alice +i
>> :alice!~root@127.0.0.1 MODE alice :+i
<< JOIN #banc
>> :alice!~root@127.0.0.1 JOIN :#banc
>> :irc.banc.test 353 alice = #banc :@alice
>> :irc.banc.test 366 alice #banc :End of NAMES list
<< MODE #banc
>> :irc.banc.test 324 alice #banc +`
const SORTIE_DCC = String.raw`-- bob recoit
:alice!~root@127.0.0.1 PRIVMSG bob :\001DCC SEND fichier.txt 2130706433 <port> 23\001\r$
-- qui ecoute sur ce port ?
LISTEN 0.0.0.0:<port> users:(("irssi"))
-- nc 127.0.0.1 <port> a recu 23 octets
Bonjour depuis le banc
-- connexions acceptees par ngircd : 2`
const SORTIE_CAP = `nc -> 0
:irc.banc.test CAP * LS :multi-prefix
:irc.banc.test 451 bob :Connection not registered
:irc.banc.test 001 bob :Welcome to the Internet Relay Network bob!~bob@127.0.0.1
:bob!~bob@127.0.0.1 MODE bob :+i
:irc.banc.test 221 bob +i
:irc.banc.test PONG irc.banc.test :irc.banc.test
:irc.banc.test 409 bob :No origin specified
ERROR :Closing connection`
const SORTIE_PING = String.raw`CAP LS\r$
PASS secret\r$
NICK alice\r$
USER root root 127.0.0.1 :root\r$
MODE alice +i\r$
PONG :banc\r$`

export const clientDeReferenceEtBonus: DocsPage = {
  projet: 'ft_irc',
  slug: 'client-de-reference-et-bonus',
  titre: 'Client de référence et bonus',
  intro: `Après cette page, tu sauras ce qu'envoient irssi 1.2.3 et WeeChat 3.5 en se connectant, ce que sont \`CAP\`, \`MODE alice +i\`, \`MODE #banc\` et \`PING\`, comment voir le trafic de ton client de référence, par où passe un fichier envoyé par \`/dcc send\`, et quelles questions pose le bonus «${N}A bot${N}».`,
  duree: '30 min avec les tests',
  prerequis: { slug: 'enregistrement', titre: "Enregistrement d'un client" },
  mans: ['man 1 nc', 'man 1 script'],
  comprendre: [
    { type: 'titre', id: 'ce-qu-ils-envoient', texte: "Ce qu'envoient irssi et WeeChat" },
    {
      type: 'texte',
      texte: `Le sujet${N}: «${N}Several IRC clients exist. You have to choose one of them as a reference. Your reference client will be used during the evaluation process.${N}» Et «${N}Using your reference client with your server must be similar to using it with any official IRC server.${N}» La fiche demande à l'équipe quel est son client, puis le reprend à chaque bloc${N}: «${N}With both nc and the reference IRC client, check that you can authenticate, set a nickname, a username, join a channel.${N}» (**fiche seule**). Pour voir ce qu'un client envoie, le plus simple est de mettre \`nc -l\` à la place du serveur${N}: il accepte une connexion, écrit ce qu'il reçoit et ne répond rien. Ici, irssi 1.2.3 se connecte à un \`nc -l\` sur le port 6667, WeeChat 3.5 à un autre sur le port 6668, tous deux avec le mot de passe \`secret\`${N}; chacun est arrêté dès sa ligne \`USER\` reçue. \`sed -n 'l 0'\` montre \`\\r\` et marque la fin de chaque ligne par \`$\`.`,
    },
    {
      type: 'prediction',
      id: 'deux-clients',
      terminal: 'bash',
      commande: CLIENTS,
      placeholder: `Quelle est la première ligne de chacun${N}?`,
      sortie: SORTIE_CLIENTS,
      surligner: ['CAP LS\\r$', 'CAP LS 302\\r$', 'USER root root 127.0.0.1 :root', 'USER bob 0 * :Bob'],
      explication: `Quatre lignes chacun, toutes finies par \`\\r\\n\`, et un ordre différent. irssi commence par \`CAP LS\`, WeeChat par \`PASS\`, puis \`CAP LS 302\`. \`PASS\` passe bien, chez les deux, avant \`NICK\` et \`USER\`${N}: la RFC 2812 (§3.1) veut qu'il «${N}MUST precede the latter of the NICK/USER combination${N}». Les deux \`USER\` n'ont pas la même forme. Celui d'irssi suit la RFC 1459 (§4.1.3), \`<username> <hostname> <servername> <realname>\`, et \`root\` y est le compte du conteneur. Celui de WeeChat suit la RFC 2812 (§3.1.3), \`<user> <mode> <unused> <realname>\`. Au-delà de ces quatre lignes, cette page ne montre rien de WeeChat. Ton serveur reçoit \`CAP\` avant \`PASS\`${N}: qu'en fait-il${N}? Les deux formes de \`USER\` lui conviennent-elles${N}?`,
      verif: { commande: CLIENTS, attendu: exacte(SORTIE_CLIENTS) },
    },
    { type: 'titre', id: 'cap-et-mode', texte: 'CAP, MODE et le journal brut' },
    {
      type: 'texte',
      texte: `\`CAP\` n'est ni dans le sujet ni dans la RFC 2812. Il vient d'IRCv3, [Client Capability Negotiation](https://ircv3.net/specs/extensions/capability-negotiation.html)${N}: «${N}If a server receives an LS subcommand while client registration is in progress, it MUST suspend registration until an END subcommand is received from the client.${N}» Un serveur qui ne connaît pas \`CAP\` reste possible${N}: «${N}clients will either receive a CAP message indicating that registration is paused while capability negotiation happens, or registration will complete immediately, indicating that the server doesn't support capability negotiation.${N}» La page [Enregistrement d'un client](/comprendre/ft_irc/enregistrement) a montré qu'irssi se contente d'un \`001\` sans réponse à \`CAP\`. Ici, irssi se connecte à ngircd 26.1, qui connaît \`CAP\`. Une fois alice enregistrée, la commande tape \`/rawlog open\`, qui selon \`/help rawlog\` «${N}Saves all the raw data that is received from and transmitted to the active server into a log file.${N}» \`<<\` marque ce qu'irssi envoie, \`>>\` ce qu'il reçoit. Puis elle tape \`/join #banc\`. La sortie retire les notes d'irssi (\`-->\`), \`002\` à \`005\`, les statistiques, le message du jour, la date (\`329\`), \`PING\` et \`PONG\`, et s'arrête à \`324\`.`,
    },
    {
      type: 'prediction',
      id: 'journal-brut',
      terminal: 'bash',
      commande: RAWLOG,
      placeholder: `Que fait irssi de la réponse à CAP LS${N}? Et après son JOIN${N}?`,
      sortie: SORTIE_RAWLOG,
      surligner: ['CAP * LS :multi-prefix', '<< CAP END', '<< MODE alice +i', '<< MODE #banc'],
      explication: `ngircd 26.1 répond à \`CAP LS\` par sa liste, \`multi-prefix\`. irssi la demande (\`CAP REQ\`), ngircd l'accepte (\`ACK\`), irssi envoie \`CAP END\`, et \`001\` n'arrive qu'après${N}: l'enregistrement a attendu la fin de la négociation. Dès \`001\`, \`MODE alice +i\`, un mode **utilisateur**, et la RFC 2812 (§3.1.5) précise${N}: «${N}A user MODE command MUST only be accepted if both the sender of the message and the nickname given as a parameter are both the same.${N}» ngircd confirme par une ligne \`MODE\`. Après le \`JOIN\`, irssi demande \`MODE #banc\` (\`324\`, \`RPL_CHANNELMODEIS\`${N}; \`+\` seul, aucun mode posé, est la forme de ngircd). Lors des essais au banc, irssi a ensuite envoyé \`WHO #banc\`${N}; la commande s'arrête avant. Le sujet ne demande rien de tout cela, et irssi l'envoie sans qu'on tape autre chose que \`/join\`. Que répond ton serveur à \`CAP LS\`${N}: rien, \`421\`, ou une liste${N}? S'il envoie une liste, que doit-il attendre avant \`001\`${N}? Et que verra irssi s'il reçoit \`421\` pour \`WHO\`${N}?`,
      verif: { commande: RAWLOG, attendu: exacte(SORTIE_RAWLOG) },
    },
    {
      type: 'texte',
      texte: `Reste \`PING\`. La RFC 2812 (§3.7.2)${N}: «${N}The PING command is used to test the presence of an active client or server at the other end of the connection.${N}» Et «${N}When a PING message is received, the appropriate PONG message MUST be sent as reply to <server1> (server which sent the PING message out) as soon as possible.${N}» Lors d'un essai au banc, irssi 1.2.3 a envoyé de lui-même \`PING irc.banc.test\`, le nom porté par le préfixe de \`001\`, environ 3${N}s après \`001\`. Ce délai n'est pas garanti${N}: aucune commande de cette page ne l'attend, et la précédente retire \`PING\` et \`PONG\`. Ce qu'irssi fait quand le \`PONG\` ne vient pas n'est pas montré ici. Essaie montre ce que ngircd répond à ce \`PING\`.`,
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Voir le trafic de ton client de référence, sur ton serveur${N}: irssi, \`/rawlog open fichier\` ou \`/rawlog save fichier\` ([documentation d'irssi](https://irssi.org/documentation/))${N}; WeeChat, le tampon \`irc_raw\` ([guide de WeeChat](https://weechat.org/files/doc/weechat/stable/weechat_user.en.html))${N}; n'importe quel client, \`nc -l\` à la place du serveur. Pour comparer, lance [ngircd](https://ngircd.barton.de/) chez toi et branche le même client dessus.`,
    },
    { type: 'titre', id: 'transfert', texte: `Le bonus «${N}file transfer${N}» et DCC` },
    {
      type: 'texte',
      texte: `Le sujet (chapitre VI)${N}: «${N}Here are additional features you may add to your IRC server to make it resemble an actual IRC server more closely:${N}» «${N}Handle file transfer.${N}» et «${N}A bot.${N}» La fiche${N}: «${N}File transfer works with the reference IRC client.${N}» (**fiche seule**). Les clients IRC envoient un fichier par DCC. [Modern IRC](https://modern.ircdocs.horse/dcc.html)${N}: «${N}To initiate a DCC SEND session, send a CTCP query with the format:${N}» \`DCC SEND <filename> <host> <port>\`, et pour l'hôte, «${N}For IPv4 hosts, this parameter is the string representation of the positive integer that is the IP address in network byte order${N}». Une requête CTCP est un \`PRIVMSG\` dont le texte est encadré par l'octet \`0x01\` ([CTCP](https://modern.ircdocs.horse/ctcp.html)${N}: «${N}CTCP queries are sent with PRIVMSG, and replies are sent with NOTICE.${N}»). Sur ngircd 26.1, bob est un \`nc -C\` enregistré${N}; alice est irssi, qui tape \`/dcc send bob\` suivi du chemin de \`fichier.txt\` (23 octets). La commande montre ce que reçoit bob, qui écoute sur le port annoncé (masqué, il change à chaque fois), ce que reçoit un \`nc\` qui s'y connecte, et combien de connexions ngircd a acceptées.`,
    },
    {
      type: 'prediction',
      id: 'dcc-send',
      terminal: 'bash',
      commande: DCC,
      placeholder: `Le fichier passe-t-il par ngircd${N}?`,
      sortie: SORTIE_DCC,
      surligner: ['\\001DCC SEND fichier.txt 2130706433 <port> 23\\001', 'LISTEN 0.0.0.0:<port> users:(("irssi"))', 'connexions acceptees par ngircd : 2'],
      explication: `bob reçoit un \`PRIVMSG\` ordinaire, dont le texte commence et finit par \`\\001\` (l'octet \`0x01\`, écrit en octal par \`sed\`). \`2130706433\` vaut \`127 × 2^24 + 1\`, soit \`127.0.0.1\`${N}; \`23\` est la taille du fichier, un champ qu'irssi ajoute au format de Modern IRC. Le port est ouvert par irssi lui-même, sur \`0.0.0.0\`${N}: un \`nc\` qui s'y connecte reçoit les 23 octets, et ngircd n'a vu que deux connexions, celles de bob et d'alice. Modern IRC${N}: «${N}Once established, DCC connections bypass the IRC network and servers${N}». Le serveur relaie, les clients transfèrent. Ton serveur transmet-il l'octet \`0x01\` sans le toucher${N}? Que devient la ligne si le nom du fichier est très long${N}?`,
      verif: { commande: DCC, attendu: exacte(SORTIE_DCC) },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Le sujet ne dit pas ce que «${N}Handle file transfer${N}» demande au serveur, et la fiche juge le résultat avec le client de référence. Avec DCC, le serveur relaie un \`PRIVMSG\` et les clients transfèrent. Ce que ton équipe montre au correcteur, et ce que ton serveur fait de plus, est un choix à défendre devant la fiche. \`lseek\` et \`fstat\` sont dans la liste des fonctions autorisées${N}; le sujet ne dit pas à quoi ils servent.`,
    },
    { type: 'titre', id: 'bot', texte: 'Le bonus bot' },
    {
      type: 'texte',
      texte: `«${N}A bot.${N}» Le sujet n'en dit pas plus, et la fiche vérifie seulement «${N}There's an IRC bot.${N}» (**fiche seule**). Rien ne dit si le bot est un programme à part ou une partie du serveur. Le sujet interdit «${N}You must not develop an IRC client.${N}», une phrase du rendu principal${N}; qu'elle vise aussi un bot de bonus, le sujet ne le dit pas. L'encadré du chapitre VI vaut pour les deux bonus${N}: «${N}The bonus part will only be assessed if the mandatory part is PERFECT.${N}»`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Le bot, deux lectures. **Un client séparé**${N}: un programme qui se connecte comme les autres, envoie \`PASS\`, \`NICK\` et \`USER\`, et que ton serveur ne distingue pas d'un humain. **Une partie du serveur**${N}: un pseudo sans connexion, dont les messages naissent dans ircserv. Dans le premier cas, que se passe-t-il quand le bot est expulsé, ou quand ton serveur redémarre${N}? Dans le second, quel préfixe portent ses messages, apparaît-il dans \`353\`, un client peut-il prendre son pseudo${N}? Choisis, et sache dire au correcteur pourquoi.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'lignes-de-weechat', texte: 'Les lignes de WeeChat, sur ngircd' },
    {
      type: 'texte',
      texte: `Un \`nc -C\` tape vers ngircd 26.1 les quatre lignes de WeeChat${N}: c'est \`nc\`, pas WeeChat. Puis \`PING :avant\`, \`CAP END\`, \`MODE bob +i\`, \`MODE bob\`, \`PING irc.banc.test\` (la ligne d'irssi), \`PING\` sans paramètre et \`QUIT\`. La sortie retire \`002\` à \`005\`, les statistiques, le message du jour et le \`NOTICE\` final. Prédis chaque réponse avant de lancer.`,
    },
    {
      type: 'prediction',
      id: 'cap-end',
      terminal: 'bash',
      commande: CAP,
      placeholder: `001 arrive-t-il après USER${N}?`,
      sortie: SORTIE_CAP,
      surligner: ['451 bob', '001 bob', '221 bob +i', 'PONG irc.banc.test :irc.banc.test', '409 bob'],
      explication: `Après \`USER\`, pas de \`001\`${N}: la liste de \`CAP\`, puis \`451\` pour \`PING :avant\` (comme sur la page [Enregistrement d'un client](/comprendre/ft_irc/enregistrement)${N}: \`451\` n'est dans la liste d'aucune commande de la RFC 2812, sa définition générale du §5.2 s'applique, et son texte est celui de ngircd, pas celui de la RFC). bob a envoyé \`PASS\`, \`NICK\` et \`USER\`, mais ngircd attend \`CAP END\`, comme le veut IRCv3${N}; \`001\` suit \`CAP END\`. \`MODE bob +i\` revient en ligne \`MODE\`, \`MODE bob\` reçoit \`221\` (\`RPL_UMODEIS\`). \`PING irc.banc.test\` reçoit \`PONG irc.banc.test :irc.banc.test\`, et \`PING\` seul \`409\` (\`ERR_NOORIGIN\`), avec le texte de la RFC. Ce que WeeChat ferait de la liste de \`CAP\` n'est pas montré. Si ton serveur ne connaît pas \`CAP\`, que reçoit ce \`nc\` après \`USER\`${N}?`,
      verif: { commande: CAP, attendu: exacte(SORTIE_CAP) },
    },
    { type: 'titre', id: 'ping-serveur', texte: 'Le PING venu du serveur' },
    {
      type: 'texte',
      texte: `Dans l'autre sens, la RFC 2812 (§3.7.2)${N}: «${N}Servers send a PING message at regular intervals if no other activity detected coming from a connection. If a connection fails to respond to a PING message within a set amount of time, that connection is closed.${N}» Un \`nc -l\` remplace le serveur${N}; après la ligne \`USER\` d'irssi, il envoie \`001\` et \`PING :banc\`, la forme de l'exemple \`PING :irc.funet.fi\`, puis attend la réponse.`,
    },
    {
      type: 'prediction',
      id: 'ping-du-serveur',
      terminal: 'bash',
      commande: PING_SERVEUR,
      placeholder: 'Que renvoie irssi, et avec quel paramètre',
      sortie: SORTIE_PING,
      surligner: ['MODE alice +i\\r$', 'PONG :banc\\r$'],
      explication: `irssi répond \`PONG :banc\`, avec le paramètre reçu, juste après \`MODE alice +i\`. Le sujet n'exige pas que ton serveur envoie des \`PING\`. S'il le fait, combien de temps attend-il le \`PONG\`, et que fait-il d'un client qui ne répond plus${N}? La page [Déconnexions et SIGPIPE](/comprendre/ft_irc/deconnexions-et-sigpipe) pose la question de ce qui part avec lui.`,
      verif: { commande: PING_SERVEUR, attendu: exacte(SORTIE_PING) },
    },
    { type: 'titre', id: 'ton-serveur', texte: 'Sur ton serveur' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'nc -l à la place', texte: `Arrête ton serveur, lance \`nc -l 127.0.0.1 6667\` et connecte ton client de référence avec son mot de passe. Note chaque ligne reçue, dans l'ordre.` },
        { titre: 'Le journal brut', texte: `Rebranche le client sur ton serveur, journal brut ouvert. Pour chaque ligne envoyée, dis si le sujet l'exige, si une RFC la décrit, et ce que ton serveur répond. Recommence sur ngircd et compare.` },
        { titre: 'CAP', texte: `Avec \`nc -C\`, rejoue les quatre premières lignes de ton client sur ton serveur. Reçois-tu \`001\`${N}? Et si tu ajoutes \`CAP END\`${N}?` },
        { titre: 'Le PING du client', texte: `Laisse ton client connecté quelques minutes sans rien taper, journal brut ouvert. Voit-on un \`PING\`, et la réponse de ton serveur${N}?` },
        { titre: 'Un fichier', texte: `Deux clients de référence sur ton serveur${N}: l'un envoie un fichier à l'autre (irssi${N}: \`/dcc send\`, puis \`/dcc get\` chez le destinataire). Le fichier arrive-t-il entier${N}? Qu'a vu ton serveur${N}?` },
        { titre: 'Le bot', texte: `Quel que soit ton choix, liste ce que le correcteur verra du bot dans son client de référence, et ce qu'il peut lui faire${N}: lui écrire, l'inviter, l'expulser.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Quelle est la première ligne qu'envoie irssi 1.2.3 en se connectant${N}?`,
      options: ['`PASS secret`', '`CAP LS`', '`NICK alice`'],
      bonne: 1,
      explication: `\`CAP LS\`, puis \`PASS\`, \`NICK\` et \`USER\`. WeeChat 3.5 commence par \`PASS\`, puis \`CAP LS 302\`.`,
      revoir: 'ce-qu-ils-envoient',
    },
    {
      question: `Un client envoie \`CAP LS\`, \`PASS\`, \`NICK\` et \`USER\` à ngircd 26.1. Quand reçoit-il \`001\`${N}?`,
      options: ['Juste après `USER`', 'Après son `CAP END`', 'Jamais, ngircd refuse `CAP`'],
      bonne: 1,
      explication: `ngircd répond par sa liste et suspend l'enregistrement jusqu'à \`CAP END\`, comme le veut IRCv3. Avec un serveur qui ne connaît pas \`CAP\`, «${N}registration will complete immediately${N}».`,
      revoir: 'cap-et-mode',
    },
    {
      question: `irssi envoie \`MODE alice +i\` juste après \`001\`. De quoi s'agit-il${N}?`,
      options: ['Un mode utilisateur', 'Un mode du canal `#alice`', 'Une demande d\'invitation'],
      bonne: 0,
      explication: `Un mode **utilisateur** (RFC 2812, §3.1.5), accepté seulement si le pseudo est celui de l'expéditeur. \`MODE #banc\`, envoyé après le \`JOIN\`, demande les modes du canal.`,
      revoir: 'cap-et-mode',
    },
    {
      question: `alice envoie un fichier à bob par \`/dcc send\`. Par où passent les octets du fichier${N}?`,
      options: ['Par le serveur, dans des `PRIVMSG`', 'Directement de l\'irssi d\'alice à bob', 'Par le serveur, sur un second port'],
      bonne: 1,
      explication: `Le serveur relaie seulement le \`PRIVMSG\` CTCP \`DCC SEND\`. irssi écoute sur le port annoncé et le destinataire s'y connecte${N}: ngircd n'a vu aucune connexion de plus.`,
      revoir: 'transfert',
    },
    {
      question: `Dans \`DCC SEND fichier.txt 2130706433 <port> 23\`, que vaut \`2130706433\`${N}?`,
      options: ['`127.0.0.1`', 'La taille du fichier', 'Un numéro de connexion'],
      bonne: 0,
      explication: `L'adresse IPv4 écrite comme un entier, octets dans l'ordre réseau${N}: \`127 × 2^24 + 1\`. La taille est le dernier champ, \`23\`.`,
      revoir: 'transfert',
    },
  ],
  defi: `Ton correcteur te demande que ton serveur réponde à \`MODE alice\`, envoyé par alice, par \`221\` (\`RPL_UMODEIS\`) avec ses modes utilisateur, et à \`MODE bob +i\`, envoyé par alice, par \`502\` (\`ERR_USERSDONTMATCH\`, «${N}Cannot change mode for other users${N}»). Fais-le dans ton ircserv, sans IA, et chronomètre-toi.`,
  precedent: { slug: 'operateurs-et-modes', titre: 'Opérateurs et modes' },
  suivant: null,
}
