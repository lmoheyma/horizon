// Page « Canaux et messages » : carte ft_irc, concept 8, §2.3 (message d'un canal, message de l'exterieur, premier entre operateur, JOIN 0, #a,#b),
// §5.A.8 (ecarts de ngircd), §5.B.7 (mode n : montre comme un comportement de ngircd, sans recommandation), annexe A (ref-canal, ref-erreurs, refaits ici
// avec trois nc -C). Sorties de l'image amd64 du banc (ngircd 26.1, netcat-openbsd 1.218, --network none). ngircd est attendu sur la ligne « ready »
// de son journal, kill -0 a chaque tour, arrete puis attendu (kill $G; wait $G) en fin de commande. Les clients s'enregistrent l'un apres l'autre ; chaque
// etape attend une ligne recue par un client, et l'absence d'une ligne se prouve par un PING du client et son PONG (ngircd ecrit dans l'ordre sur une
// connexion), jamais par une duree. Dates (329, 333) et tailles (NOTICE de ngircd au QUIT) masquees.
// Anti-corrige (§5.C) : ni classe Channel, ni liste de membres, ni traitement de JOIN, PART, PRIVMSG ou TOPIC, ni en code ni en prose pas a pas ;
// les fichiers des clients sont montres, la RFC citee, et la diffusion reste une question. Le tableau « qui recoit quoi » est laisse a remplir.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «
const exacte = (s: string) => '(?<![\\s\\S])' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*(?![\\s\\S])' // sortie exacte, ancree aux deux bouts

const NETTOIE = `trap 'kill $(jobs -p) 2>/dev/null; wait' EXIT`

// ngircd sur 127.0.0.1:6667, mot de passe secret ; MaxPenaltyTime = 0 coupe son anti-flood (le rythme, pas les reponses), comme ngircd.sh de la carte.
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
until grep -q ' ready' journal 2>/dev/null; do kill -0 $G || exit 1; [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done`
const ARRETE = 'kill $G; wait $G'

// alice, bob et carol : un nc -C chacun, qui lit une fifo gardee ouverte (descripteurs 3, 4, 5) et ecrit ce qu'il recoit dans un fichier a son nom.
// attend : jusqu'a ce qu'une ligne soit arrivee dans un fichier ; abandonne si ngircd meurt ou apres 12 s depuis le debut de la commande (un passage dure ~2 s, ~9 s sous forte charge). tous : chacun envoie PING :<mot> et attend son PONG.
// montre : pour chacun, ce qui est arrive apres son PONG :<mot>, sans les PONG, dates et tailles masquees.
const TROIS = `${NGIRCD}
attend() { until grep -a -q -e "$2" $1 2>/dev/null; do kill -0 $G || exit 1; [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done; }
tous() { for f in 3 4 5; do printf 'PING :%s\\n' $1 >&$f; done; for n in alice bob carol; do attend $n "PONG .* :$1"; done; }
montre() { for n in alice bob carol; do echo "-- $n"; tr -d '\\r' < $n | sed "1,/PONG .* :$1/d" | grep -a -v ' PONG ' | sed -e 's/ [0-9]\\{10\\}$/ <date>/' -e 's/[0-9.]* kb/<n> kb/g'; done; }
mkfifo a b c
timeout 15 nc -C 127.0.0.1 6667 < a > alice & exec 3<> a
timeout 15 nc -C 127.0.0.1 6667 < b > bob & exec 4<> b
timeout 15 nc -C 127.0.0.1 6667 < c > carol & exec 5<> c
printf 'PASS secret\\nNICK alice\\nUSER alice 0 * :Alice\\n' >&3; attend alice ' 376 '
printf 'PASS secret\\nNICK bob\\nUSER bob 0 * :Bob\\n' >&4; attend bob ' 376 '
printf 'PASS secret\\nNICK carol\\nUSER carol 0 * :Carol\\n' >&5; attend carol ' 376 '`

const DEUX_DANS_BANC = `printf 'JOIN #banc\\n' >&3; attend alice ' 366 '
printf 'JOIN #banc\\n' >&4; attend bob ' 366 '`

const ENTRER = `${TROIS}
tous debut
${DEUX_DANS_BANC}
tous fin; montre debut
${ARRETE}`

const MESSAGES = `${TROIS}
${DEUX_DANS_BANC}
tous debut
printf 'PRIVMSG #banc :salut\\n' >&4; attend alice salut
printf 'PRIVMSG bob :juste pour toi\\nPRIVMSG bob,carol :a vous deux\\n' >&3; attend carol 'a vous deux'
tous fin; montre debut
${ARRETE}`

const SUJET = `${TROIS}
${DEUX_DANS_BANC}
tous debut
printf 'TOPIC #banc\\n' >&3; attend alice ' 331 '
printf 'TOPIC #banc\\n' >&5; attend carol ' 442 '
printf 'TOPIC #banc :sujet de bob\\n' >&4; attend alice ' TOPIC '
printf 'JOIN #banc\\n' >&5; attend carol ' 366 '
tous fin; montre debut
${ARRETE}`

const PARTIR = `${TROIS}
${DEUX_DANS_BANC}
tous debut
printf 'PART #banc :a plus\\nPRIVMSG #banc :de dehors\\n' >&4; attend alice 'de dehors'
printf 'MODE #banc +n\\n' >&3; attend alice ' MODE '
printf 'PRIVMSG #banc :encore\\n' >&4; attend bob ' 404 '
printf 'PART #banc :bonne nuit\\n' >&3; attend alice '^:alice[^ ]* PART'
printf 'JOIN #banc\\nMODE #banc\\n' >&4; attend bob ' 329 '
tous fin; montre debut
${ARRETE}`

// bob quitte : seuls alice et carol peuvent encore repondre a un PING ; le fichier de bob se termine par ERROR.
const QUITTER = `${TROIS}
printf 'JOIN #banc,#autre\\n' >&3; attend alice ' 366 alice #autre'
printf 'JOIN #banc,#autre\\n' >&4; attend bob ' 366 bob #autre'
printf 'JOIN #seule\\n' >&5; attend carol ' 366 '
tous debut
printf 'NICK bobby\\n' >&4; attend alice ' NICK '
printf 'QUIT :bye\\n' >&4; attend bob '^ERROR'; attend alice ' QUIT '
printf 'PING :fin\\n' >&3; printf 'PING :fin\\n' >&5; attend alice 'PONG .* :fin'; attend carol 'PONG .* :fin'
montre debut
${ARRETE}`

const REFUS = `${NGIRCD}
printf 'PASS secret\\nNICK alice\\nUSER alice 0 * :Alice\\nJOIN\\nJOIN sansdiese\\nPART #nulle\\nTOPIC #nulle\\nPRIVMSG #nulle :y\\nJOIN #a,#b\\nPART #b\\nJOIN 0\\nPART #a\\nQUIT\\n' | timeout 5 nc -C 127.0.0.1 6667 > recu; echo "nc -> $?"
tr -d '\\r' < recu | sed '1,/ 376 /d' | grep -a -v -E ' (353|366|NOTICE) '
${ARRETE}`

const SORTIE_ENTRER = `-- alice
:alice!~alice@127.0.0.1 JOIN :#banc
:irc.banc.test 353 alice = #banc :@alice
:irc.banc.test 366 alice #banc :End of NAMES list
:bob!~bob@127.0.0.1 JOIN :#banc
-- bob
:bob!~bob@127.0.0.1 JOIN :#banc
:irc.banc.test 353 bob = #banc :bob @alice
:irc.banc.test 366 bob #banc :End of NAMES list
-- carol`
const SORTIE_MESSAGES = `-- alice
:bob!~bob@127.0.0.1 PRIVMSG #banc :salut
-- bob
:alice!~alice@127.0.0.1 PRIVMSG bob :juste pour toi
:alice!~alice@127.0.0.1 PRIVMSG bob :a vous deux
-- carol
:alice!~alice@127.0.0.1 PRIVMSG carol :a vous deux`
const SORTIE_SUJET = `-- alice
:irc.banc.test 331 alice #banc :No topic is set
:bob!~bob@127.0.0.1 TOPIC #banc :sujet de bob
:carol!~carol@127.0.0.1 JOIN :#banc
-- bob
:bob!~bob@127.0.0.1 TOPIC #banc :sujet de bob
:carol!~carol@127.0.0.1 JOIN :#banc
-- carol
:irc.banc.test 442 carol #banc :You are not on that channel
:carol!~carol@127.0.0.1 JOIN :#banc
:irc.banc.test 332 carol #banc :sujet de bob
:irc.banc.test 333 carol #banc bob <date>
:irc.banc.test 353 carol = #banc :carol bob @alice
:irc.banc.test 366 carol #banc :End of NAMES list`
const SORTIE_PARTIR = `-- alice
:bob!~bob@127.0.0.1 PART #banc :a plus
:bob!~bob@127.0.0.1 PRIVMSG #banc :de dehors
:alice!~alice@127.0.0.1 MODE #banc +n
:alice!~alice@127.0.0.1 PART #banc :bonne nuit
-- bob
:bob!~bob@127.0.0.1 PART #banc :a plus
:irc.banc.test 404 bob #banc :Cannot send to channel
:bob!~bob@127.0.0.1 JOIN :#banc
:irc.banc.test 353 bob = #banc :@bob
:irc.banc.test 366 bob #banc :End of NAMES list
:irc.banc.test 324 bob #banc +
:irc.banc.test 329 bob #banc <date>
-- carol`
const SORTIE_QUITTER = `-- alice
:bob!~bob@127.0.0.1 NICK :bobby
:bobby!~bob@127.0.0.1 QUIT :"bye"
-- bob
:bob!~bob@127.0.0.1 NICK :bobby
:irc.banc.test NOTICE bobby :Connection statistics: client <n> kb, server <n> kb.
ERROR :"bye"
-- carol`
const SORTIE_REFUS = `nc -> 0
:irc.banc.test 461 alice JOIN :Syntax error
:irc.banc.test 403 alice sansdiese :No such channel
:irc.banc.test 403 alice #nulle :No such channel
:irc.banc.test 403 alice #nulle :No such channel
:irc.banc.test 401 alice #nulle :No such nick or channel name
:alice!~alice@127.0.0.1 JOIN :#a
:alice!~alice@127.0.0.1 JOIN :#b
:alice!~alice@127.0.0.1 PART #b :
:alice!~alice@127.0.0.1 PART #a :alice
:irc.banc.test 403 alice #a :No such channel
ERROR :Closing connection`

export const canauxEtMessages: DocsPage = {
  projet: 'ft_irc',
  slug: 'canaux-et-messages',
  titre: 'Canaux et messages',
  intro: `Après cette page, tu sauras qui reçoit quoi quand un client entre dans un canal, y écrit, en change le sujet, en sort, change de pseudo ou quitte le serveur, ce que ngircd 26.1 envoie à chacun (\`353\`, \`366\`, \`332\`, \`404\`, \`QUIT\`), où il s'écarte de la RFC 2812, et quelles questions ton serveur doit trancher.`,
  duree: '25 min avec les tests',
  prerequis: { slug: 'enregistrement', titre: "Enregistrement d'un client" },
  mans: ['man 1 nc', 'man 1 mkfifo'],
  comprendre: [
    { type: 'titre', id: 'entrer', texte: 'Entrer dans un canal' },
    {
      type: 'texte',
      texte: `Le sujet en dit deux phrases${N}: «${N}You must be able to authenticate, set a nickname, a username, join a channel, send and receive private messages using your reference client.${N}» et «${N}All the messages sent from one client to a channel have to be forwarded to every other client that joined the channel.${N}» Le reste vient des RFC. La RFC 2811 (§3.1)${N}: les canaux «${N}are created implicitly when the first user joins it, and cease to exist when the last user leaves it${N}», et «${N}The user creating a channel automatically becomes channel operator with the notable exception of channels which name is prefixed by the character '+'${N}». La RFC 2812 (§3.2.1)${N}: «${N}If a JOIN is successful, the user receives a JOIN message as confirmation and is then sent the channel's topic (using RPL_TOPIC) and the list of users who are on the channel (using RPL_NAMREPLY), which MUST include the user joining.${N}»`,
    },
    {
      type: 'texte',
      texte: `Pour voir qui reçoit quoi, il faut plusieurs clients à la fois. Chaque commande de cette page lance ngircd 26.1 (\`127.0.0.1:6667\`, mot de passe \`secret\`) et trois \`nc -C\`${N}: alice, bob et carol. Chaque \`nc\` lit une fifo (\`mkfifo\`) que la commande garde ouverte sur un descripteur (3, 4, 5), et range ce qu'il reçoit dans un fichier à son nom. Les trois s'enregistrent l'un après l'autre. La commande n'attend jamais une durée${N}: \`attend\` guette une ligne dans le fichier d'un client. Pour montrer qu'une ligne n'est **pas** arrivée, \`tous\` fait envoyer \`PING\` à chacun et attend son \`PONG\`${N}: ngircd écrit dans l'ordre sur une connexion, donc tout ce qu'il devait à ce client avant est déjà là. \`montre\` affiche, pour chacun, ce qui est arrivé après la réponse à \`PING :debut\`, sans les \`PONG\`. Ici, alice entre dans \`#banc\`, puis bob${N}; carol ne bouge pas.`,
    },
    {
      type: 'prediction',
      id: 'deux-arrivees',
      terminal: 'bash',
      commande: ENTRER,
      placeholder: `Que reçoit alice quand bob arrive${N}? Et carol${N}?`,
      sortie: SORTIE_ENTRER,
      surligner: [':@alice', ':bob @alice', ':bob!~bob@127.0.0.1 JOIN :#banc'],
      explication: `alice reçoit son propre \`JOIN\`, avec son préfixe complet (ngircd écrit \`JOIN :#banc\`, l'exemple du §3.2.1 \`JOIN #Twilight_zone\`${N}: le même paramètre, écrit en \`trailing\` ou non), puis \`353\` (\`RPL_NAMREPLY\`) et \`366\` (\`RPL_ENDOFNAMES\`). Le \`@\` devant \`alice\` la marque opératrice${N}: elle a créé le canal (RFC 2811, §2.4.1${N}: «${N}Channel operators are identified by the '@' symbol next to their nickname whenever it is associated with a channel (i.e., replies to the NAMES, WHO and WHOIS commands).${N}»). Le \`=\` dit un canal public, d'après la forme de \`353\` au §5.1, \`( "=" / "*" / "@" ) <channel>\`. Quand bob entre, alice reçoit le \`JOIN\` de bob et rien d'autre${N}; bob reçoit le même \`JOIN\`, puis la liste, où il figure. carol ne reçoit rien. Pas de \`332\`${N}: le canal n'a pas de sujet. Le §3.2.1 ne nomme pas \`366\`${N}; la RFC le décrit avec \`NAMES\` (§5.1) et ngircd 26.1 l'envoie aussi ici. L'ordre des noms, \`bob @alice\`, est celui de ngircd${N}: la RFC n'en impose pas. Que doit savoir ton serveur pour écrire \`353\` à bob${N}? Et le \`JOIN\` de bob, qui d'autre que bob doit le recevoir${N}?`,
      verif: { commande: ENTRER, attendu: exacte(SORTIE_ENTRER) },
    },
    { type: 'titre', id: 'messages', texte: 'Un message au canal, un message à bob' },
    {
      type: 'texte',
      texte: `La RFC 2812 (§3.3.1)${N}: «${N}PRIVMSG is used to send private messages between users, as well as to send messages to channels. <msgtarget> is usually the nickname of the recipient of the message, or a channel name.${N}» Et la grammaire (§2.3.1) admet une liste${N}: \`msgtarget = msgto *( "," msgto )\`. Sur ngircd 26.1, alice et bob sont dans \`#banc\`, carol dehors. bob écrit au canal${N}; puis alice écrit à bob, et à \`bob,carol\` d'une seule ligne.`,
    },
    {
      type: 'prediction',
      id: 'qui-recoit',
      terminal: 'bash',
      commande: MESSAGES,
      placeholder: `bob reçoit-il sa propre ligne${N}? Que voit carol${N}?`,
      sortie: SORTIE_MESSAGES,
      surligner: ['PRIVMSG #banc :salut', 'PRIVMSG carol :a vous deux'],
      explication: `alice reçoit la ligne de bob, préfixée de son identifiant complet. bob ne reçoit rien de sa propre ligne${N}; carol, hors du canal, non plus. C'est ce que dit le sujet, «${N}every other client${N}». La RFC 1459 (§3.2.2) le dit aussi, avec l'exemple d'un canal à un seul membre${N}: «${N}Any channel with 1 client in it. Messages to the channel go to the server and then nowhere else.${N}» ngircd 26.1 suit les deux${N}; le \`JOIN\` plus haut, lui, revenait à son auteur. Le message à bob ne va qu'à bob. La liste \`bob,carol\` donne deux lignes, et ngircd réécrit la cible de chacune${N}: \`bob\` pour bob, \`carol\` pour carol. Voici la question de la page${N}: quand bob écrit au canal, comment ton serveur fait-il parvenir la ligne à chaque autre membre, et à eux seuls${N}? Et si l'un d'eux ne lit plus (page [Messages en morceaux et tampons](/comprendre/ft_irc/messages-partiels-et-tampons))${N}?`,
      verif: { commande: MESSAGES, attendu: exacte(SORTIE_MESSAGES) },
    },
    { type: 'titre', id: 'sujet', texte: "Le sujet d'un canal" },
    {
      type: 'texte',
      texte: `La RFC 2812 (§3.2.4)${N}: «${N}The TOPIC command is used to change or view the topic of a channel. The topic for channel <channel> is returned if there is no <topic> given.${N}» Deux réponses possibles, \`331\` (\`RPL_NOTOPIC\`) et \`332\` (\`RPL_TOPIC\`). Le sujet range \`TOPIC\` parmi «${N}the commands that are specific to channel operators${N}», et son mode \`t\` est «${N}Set/remove the restrictions of the TOPIC command to channel operators${N}». Sur ngircd 26.1, pas de \`+t\`. alice lit le sujet, carol aussi, de dehors${N}; bob, membre ordinaire, le change${N}; puis carol entre.`,
    },
    {
      type: 'prediction',
      id: 'topic',
      terminal: 'bash',
      commande: SUJET,
      placeholder: `Qui reçoit la ligne TOPIC de bob${N}? Que reçoit carol en entrant${N}?`,
      sortie: SORTIE_SUJET,
      surligner: ['331 alice', '442 carol', ':bob!~bob@127.0.0.1 TOPIC #banc :sujet de bob', '332 carol', '333 carol'],
      explication: `\`331\` à alice seule, avec le texte de la RFC. carol, de dehors, reçoit \`442\`${N}: ngircd 26.1 ne lui donne pas le sujet. La RFC liste \`ERR_NOTONCHANNEL\` pour \`TOPIC\` sans dire si la lecture est concernée${N}; son texte est «${N}You're not on that channel${N}», celui de ngircd «${N}You are not on that channel${N}». Le changement de bob revient à alice **et** à bob, sous la forme de l'exemple du §3.2.4, \`:WiZ!jto@tolsun.oulu.fi TOPIC #test :New topic\`${N}: ici, l'auteur reçoit sa ligne. En entrant, carol reçoit \`332\`, puis \`333\`, qui dit qui a posé le sujet et quand (date masquée)${N}; \`333\` n'est pas dans la RFC 2812, ngircd l'ajoute. Que garde ton serveur pour répondre \`332\` à un arrivant${N}? Sans \`+t\`, qui peut changer le sujet chez toi${N}? La page [Opérateurs et modes](/comprendre/ft_irc/operateurs-et-modes) reprend \`+t\`.`,
      verif: { commande: SUJET, attendu: exacte(SORTIE_SUJET) },
    },
    { type: 'titre', id: 'partir', texte: 'Partir, écrire de dehors' },
    {
      type: 'texte',
      texte: `La RFC 2812 (§3.2.2)${N}: «${N}The PART command causes the user sending the message to be removed from the list of active members for all given channels listed in the parameter string. If a "Part Message" is given, this will be sent instead of the default message, the nickname.${N}» Sur ngircd 26.1, bob quitte \`#banc\` avec un motif, puis y écrit de dehors. alice pose ensuite le mode \`n\`, et bob réessaie. Enfin alice, la dernière, part à son tour, et bob revient et demande les modes du canal (\`MODE #banc\`).`,
    },
    {
      type: 'prediction',
      id: 'de-dehors',
      terminal: 'bash',
      commande: PARTIR,
      placeholder: `Le message de dehors arrive-t-il${N}? Et après +n${N}?`,
      sortie: SORTIE_PARTIR,
      surligner: ['PRIVMSG #banc :de dehors', '404 bob', ':@bob', '324 bob #banc +'],
      explication: `Le \`PART\` de bob revient à alice et à bob, avec son motif. De dehors, bob écrit encore au canal, et alice reçoit sa ligne${N}: ngircd 26.1 ne refuse pas un message d'un non-membre tant que le canal n'a pas le mode \`n\`. Après \`MODE #banc +n\`, que reçoit alice et pas bob (il est dehors), la même tentative reçoit \`404\`${N}; la RFC prévoit ce numéro pour un client «${N}not on a channel which is mode +n${N}», avec le même texte. Quand alice part, le canal n'a plus personne${N}: bob y revient et en devient opérateur, \`@bob\`, comme un créateur. \`324\` (\`RPL_CHANNELMODEIS\`) affiche \`+\` sans aucune lettre${N}: le \`n\` n'est plus là. \`329\`, la date de création (masquée), n'est pas dans la RFC 2812${N}; c'est un ajout de ngircd. Que reste-t-il d'un canal vide sur ton serveur${N}?`,
      verif: { commande: PARTIR, attendu: exacte(SORTIE_PARTIR) },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Le mode \`n\`, deux lectures. Le sujet demande cinq modes, \`i\`, \`t\`, \`k\`, \`o\` et \`l\`${N}; \`n\` n'en fait pas partie. La RFC 2811 (§4.2.4) le définit${N}: «${N}When the channel flag 'n' is set, only channel members MAY send messages to the channel.${N}» Elle ne dit pas avec quels modes un canal naît. ngircd 26.1 crée \`#banc\` sans aucun (\`324 bob #banc +\`), donc accepte un message de dehors, et sait poser \`n\` quand on le lui demande. Ton serveur accepte-t-il un \`PRIVMSG\` d'un non-membre${N}? S'il le refuse, avec quelle réponse${N}? Choisis, et sache dire pourquoi.`,
    },
    { type: 'titre', id: 'quitter', texte: 'Changer de pseudo, quitter' },
    {
      type: 'texte',
      texte: `La page [Enregistrement d'un client](/comprendre/ft_irc/enregistrement) a laissé une question${N}: qui d'autre que l'intéressé reçoit \`NICK\`${N}? La RFC 2812 (§3.1.7), pour \`QUIT\`${N}: «${N}A client session is terminated with a quit message. The server acknowledges this by sending an ERROR message to the client.${N}» Elle donne l'exemple \`:syrk!kalt@millennium.stealth.net QUIT :Gone to have lunch\`. Sur ngircd 26.1, alice et bob partagent deux canaux, \`#banc\` et \`#autre\`${N}; carol est seule dans \`#seule\`. bob devient \`bobby\`, puis envoie \`QUIT :bye\`.`,
    },
    {
      type: 'prediction',
      id: 'voisins',
      terminal: 'bash',
      commande: QUITTER,
      placeholder: `Combien de lignes QUIT pour alice, qui partage deux canaux avec bob${N}?`,
      sortie: SORTIE_QUITTER,
      surligner: [':bob!~bob@127.0.0.1 NICK :bobby', 'QUIT :"bye"', 'ERROR :"bye"'],
      explication: `alice reçoit **une** ligne \`NICK\` et **une** ligne \`QUIT\`, bien qu'elle partage deux canaux avec bob${N}; carol, qui n'en partage aucun, ne reçoit rien. Le \`QUIT\` porte déjà le nouveau pseudo, \`bobby\`, et \`NICK :bobby\` est le \`NICK Kilroy\` de l'exemple du §3.1.2, écrit en \`trailing\`. bob reçoit son \`NICK\`, un \`NOTICE\` de statistiques propre à ngircd 26.1 (tailles masquées), puis \`ERROR\`, comme le dit le §3.1.7. **Écart**${N}: ngircd met le motif entre guillemets, \`QUIT :"bye"\`, là où l'exemple de la RFC n'en met pas. Quand bob change de pseudo ou part, qui ton serveur prévient-il, et combien de fois chacun${N}? Et si bob ne dit rien parce qu'il est tué${N}? La page [Déconnexions et SIGPIPE](/comprendre/ft_irc/deconnexions-et-sigpipe) a montré ce que ngircd envoie alors à ses voisins.`,
      verif: { commande: QUITTER, attendu: exacte(SORTIE_QUITTER) },
    },
  ],
  essaie: [
    { type: 'titre', id: 'refus', texte: 'Les refus, les listes, JOIN 0' },
    {
      type: 'texte',
      texte: `Une seule connexion, alice, sur ngircd 26.1. Après l'enregistrement, elle envoie \`JOIN\` sans paramètre, \`JOIN sansdiese\`, puis \`PART\`, \`TOPIC\` et \`PRIVMSG\` vers \`#nulle\`, qui n'existe pas. Puis \`JOIN #a,#b\`, \`PART #b\` sans motif, \`JOIN 0\`, \`PART #a\` et \`QUIT\`. La commande retire les \`353\`, les \`366\` et le \`NOTICE\` final. Prédis chaque ligne avant de lancer.`,
    },
    {
      type: 'prediction',
      id: 'refus-et-listes',
      terminal: 'bash',
      commande: REFUS,
      placeholder: 'Une réponse par commande, ou plus, ou moins',
      sortie: SORTIE_REFUS,
      surligner: ['461 alice JOIN', '403 alice sansdiese', '401 alice #nulle', 'PART #b :', 'PART #a :alice', '403 alice #a'],
      explication: `\`JOIN\` sans paramètre reçoit \`461\`, le numéro de la RFC (\`ERR_NEEDMOREPARAMS\`) avec un autre texte. \`sansdiese\` reçoit \`403\`${N}: un nom de canal commence par \`&\`, \`#\`, \`+\` ou \`!\` (§1.3). \`PART #nulle\` reçoit \`403\`, que le §3.2.2 prévoit. \`TOPIC #nulle\` aussi, que la liste du §3.2.4 ne prévoit pas (elle a \`442\`)${N}; \`403\` y garde son sens général du §5.2, «${N}Used to indicate the given channel name is invalid.${N}» \`PRIVMSG\` reçoit \`401\`, \`ERR_NOSUCHNICK\` (texte de la RFC${N}: «${N}No such nick/channel${N}»). \`JOIN #a,#b\` donne deux \`JOIN\`, comme le veut le §3.2.1${N}: «${N}Servers MUST be able to parse arguments in the form of a list of target, but SHOULD NOT use lists when sending JOIN messages to clients.${N}» **Écart**${N}: \`PART #b\` sans motif revient avec un motif vide, alors que le §3.2.2 annonce le pseudo par défaut${N}; \`JOIN 0\`, lui, envoie \`PART #a :alice\`. Le dernier \`PART #a\` reçoit \`403\`${N}: alice était seule, le canal n'existe plus. Le sujet ne demande ni listes ni \`JOIN 0\`${N}; ton client de référence en envoie-t-il${N}?`,
      verif: { commande: REFUS, attendu: exacte(SORTIE_REFUS) },
    },
    { type: 'titre', id: 'ton-serveur', texte: 'Sur ton serveur' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Qui reçoit quoi', texte: `Dresse un tableau. En lignes${N}: \`JOIN\`, \`PRIVMSG\` au canal, \`PRIVMSG\` à un pseudo, \`TOPIC\` lu, \`TOPIC\` changé, \`PART\`, \`NICK\`, \`QUIT\`. En colonnes${N}: l'auteur, le destinataire (pour un \`PRIVMSG\` à un pseudo), les autres membres, les clients hors du canal. Remplis-le pour ton serveur, puis compare avec les sorties de cette page (\`MODE\` et \`KICK\` viendront avec la page [Opérateurs et modes](/comprendre/ft_irc/operateurs-et-modes)). Pour chaque case où il s'écarte de ngircd 26.1, sache dire pourquoi.` },
        { titre: 'nc et ton client ensemble', texte: `**Fiche seule**${N}: «${N}Join a channel thanks to the appropriate command. Ensure that all messages from one client on that channel are sent to all other clients that joined the channel.${N}» Mets un \`nc -C\` et ton client de référence dans le même canal, puis un troisième client. Chacun voit-il les lignes des autres${N}? Ton client affiche-t-il ta propre ligne si ton serveur ne la renvoie pas${N}? Et s'il la renvoie${N}?` },
        { titre: 'Le canal vide', texte: `Entre seul dans un canal, pose un sujet et le mode \`n\` si ton serveur le connaît, pars, reviens. Le sujet est-il encore là${N}? Qui est opérateur${N}? Compare avec ngircd.` },
        { titre: 'Majuscules', texte: `La RFC 2812 (§1.3)${N}: «${N}Channel names are case insensitive.${N}» alice entre dans \`#banc\`, bob dans \`#BANC\`. Sont-ils dans le même canal, sur ngircd et sur ton serveur${N}? Que montre \`353\`${N}?` },
        { titre: 'Deux canaux en commun', texte: `alice et bob partagent deux canaux sur ton serveur${N}; bob change de pseudo, puis arrête son \`nc\` par Ctrl-C. Combien de lignes \`NICK\` et \`QUIT\` alice reçoit-elle${N}?` },
      ],
    },
  ],
  verifie: [
    {
      question: `bob envoie \`PRIVMSG #banc :salut\`. Sur ngircd 26.1, bob reçoit-il sa ligne${N}?`,
      options: ['Oui, comme tous les membres', 'Non, seuls les autres membres la reçoivent', 'Oui, avec un numérique de confirmation'],
      bonne: 1,
      explication: `Le sujet dit «${N}every other client that joined the channel${N}», et ngircd 26.1 ne renvoie rien à l'auteur.`,
      revoir: 'messages',
    },
    {
      question: `alice crée \`#banc\`. Comment la voit-on dans \`353\`${N}?`,
      options: ['`alice`', '`@alice`', '`+alice`'],
      bonne: 1,
      explication: `Le créateur devient opérateur (RFC 2811, §3.1), et un opérateur porte \`@\` (§2.4.1)${N}: \`353 alice = #banc :@alice\`.`,
      revoir: 'entrer',
    },
    {
      question: `bob, membre ordinaire, envoie \`TOPIC #banc :sujet de bob\` sur un canal sans \`+t\`. Qui reçoit la ligne \`TOPIC\` sur ngircd 26.1${N}?`,
      options: ['bob seul', 'Les autres membres, sans bob', 'Tous les membres, bob compris'],
      bonne: 2,
      explication: `alice et bob reçoivent \`:bob!~bob@127.0.0.1 TOPIC #banc :sujet de bob\`. carol, dehors, rien${N}; en entrant, elle reçoit \`332\`.`,
      revoir: 'sujet',
    },
    {
      question: `Le sujet exige-t-il qu'un non-membre ne puisse pas écrire au canal${N}?`,
      options: [`Oui, c'est le mode \`n\``, `Non${N}: \`n\` n'est pas dans ses cinq modes`, 'Oui, la RFC 2812 le rend obligatoire'],
      bonne: 1,
      explication: `Le sujet demande \`i\`, \`t\`, \`k\`, \`o\` et \`l\`. ngircd 26.1 accepte un message de dehors tant que le canal n'a pas \`+n\`, puis répond \`404\`. Les deux choix se défendent.`,
      revoir: 'partir',
    },
    {
      question: `bob partage \`#banc\` et \`#autre\` avec alice, puis envoie \`QUIT :bye\`. Combien de lignes \`QUIT\` alice reçoit-elle de ngircd 26.1${N}?`,
      options: ['Une', 'Deux, une par canal', 'Aucune, seul bob reçoit `ERROR`'],
      bonne: 0,
      explication: `Une seule, \`:bobby!~bob@127.0.0.1 QUIT :"bye"\`${N}; carol, sans canal commun, n'en reçoit pas. bob, lui, reçoit \`ERROR :"bye"\`.`,
      revoir: 'quitter',
    },
  ],
  defi: `Ton correcteur te demande d'ajouter la commande \`NAMES #canal\`${N}: le client qui l'envoie reçoit \`353\` puis \`366\`, comme à son arrivée dans le canal, et personne d'autre ne reçoit rien. Fais-le dans ton ircserv, sans IA, et chronomètre-toi.`,
  precedent: { slug: 'enregistrement', titre: "Enregistrement d'un client" },
  suivant: { slug: 'operateurs-et-modes', titre: 'Opérateurs et modes' },
}
