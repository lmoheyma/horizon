// Page « Operateurs et modes » : carte ft_irc, concept 9, §2.3, §5.A.8 (ecarts de ngircd), §5.B.8 (INVITE : deux lectures, l'etudiant justifie son choix
// devant la fiche), annexe A (ref-modes, ref-erreurs, refaits avec trois nc -C). Image amd64 du banc (ngircd 26.1, netcat-openbsd 1.218, --network none).
// Dispositif de canaux-et-messages : ngircd attendu sur « ready », arrete puis attendu ; chaque etape attend une ligne neuve ; une absence se prouve par PING/PONG.
// Anti-corrige (§5.C) : ni table mode -> traitement, ni controle « est-il operateur ? » suivi de l'action, ni lecture des parametres de MODE, ni etat d'un canal.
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

// alice, bob, carol : un nc -C chacun, sur une fifo gardee ouverte (fd 3, 4, 5), recu dans un fichier a son nom. attend : une ligne dans un fichier ;
// tous : PING :<mot> de chacun, attendu jusqu'au PONG ; montre : ce que chacun a recu apres PONG :<mot>, sans les PONG, dates masquees.
const TROIS = `${NGIRCD}
attend() { until grep -a -q -e "$2" $1 2>/dev/null; do kill -0 $G || exit 1; [ $SECONDS -lt 12 ] || exit 1; sleep 0.05; done; }
tous() { for f in 3 4 5; do printf 'PING :%s\\n' $1 >&$f; done; for n in alice bob carol; do attend $n "PONG .* :$1"; done; }
montre() { for n in alice bob carol; do echo "-- $n"; tr -d '\\r' < $n | sed "1,/PONG .* :$1/d" | grep -a -v ' PONG ' | sed 's/ [0-9]\\{10\\}$/ <date>/'; done; }
mkfifo a b c
timeout 15 nc -C 127.0.0.1 6667 < a > alice & exec 3<> a
timeout 15 nc -C 127.0.0.1 6667 < b > bob & exec 4<> b
timeout 15 nc -C 127.0.0.1 6667 < c > carol & exec 5<> c
printf 'PASS secret\\nNICK alice\\nUSER alice 0 * :Alice\\n' >&3; attend alice ' 376 '
printf 'PASS secret\\nNICK bob\\nUSER bob 0 * :Bob\\n' >&4; attend bob ' 376 '
printf 'PASS secret\\nNICK carol\\nUSER carol 0 * :Carol\\n' >&5; attend carol ' 376 '`

// alice cree #banc (operatrice), bob entre (membre ordinaire), carol reste dehors.
const DANS_BANC = `${TROIS}
printf 'JOIN #banc\\n' >&3; attend alice ' 366 '
printf 'JOIN #banc\\n' >&4; attend bob ' 366 '`

const REFUS = `${DANS_BANC}
tous debut
printf 'MODE #banc +i\\nKICK #banc alice\\nMODE #banc +o bob\\nTOPIC #banc :essai\\n' >&4; attend alice ' TOPIC '
printf 'MODE #banc +t\\n' >&3; attend bob ' MODE '
printf 'TOPIC #banc :encore\\nPING :t\\n' >&4; attend bob 'PONG .* :t'
tous fin; montre debut
${ARRETE}`

const INVITATION = `${DANS_BANC}
tous debut
printf 'MODE #banc +i\\n' >&3; attend bob ' MODE '
printf 'JOIN #banc\\n' >&5; attend carol ' 473 '
printf 'INVITE carol #banc\\n' >&4; attend bob ' 482 '
printf 'INVITE carol #banc\\n' >&3; attend carol ' INVITE '
printf 'JOIN #banc\\n' >&5; attend carol ' 366 '
tous fin; montre debut
${ARRETE}`

const INVITE_MEMBRE = `${DANS_BANC}
tous debut
printf 'INVITE carol #banc\\n' >&4; attend carol ' INVITE '
tous fin; montre debut
${ARRETE}`

const CLE = `${DANS_BANC}
tous debut
printf 'MODE #banc +k cle\\n' >&3; attend bob ' MODE '
printf 'MODE #banc\\nJOIN #banc\\nJOIN #banc mauvaise\\nJOIN #banc cle\\n' >&5; attend carol ' 366 '
printf 'MODE #banc\\n' >&5; attend carol ' 324 carol #banc +k cle'
printf 'MODE #banc -k cle\\n' >&3; attend carol ' MODE #banc -k'
tous fin; montre debut
${ARRETE}`

const LIMITE = `${DANS_BANC}
tous debut
printf 'MODE #banc +l 2\\n' >&3; attend bob ' MODE '
printf 'JOIN #banc\\n' >&5; attend carol ' 471 '
printf 'MODE #banc -l\\n' >&3; attend bob ' MODE #banc -l'
printf 'JOIN #banc\\n' >&5; attend carol ' 366 '
tous fin; montre debut
${ARRETE}`

const OPERATEUR = `${DANS_BANC}
printf 'JOIN #banc\\n' >&5; attend carol ' 366 '
tous debut
printf 'MODE #banc +o bob\\n' >&3; attend carol ' MODE '
printf 'KICK #banc alice :au revoir\\n' >&4; attend carol ' KICK '
printf 'NAMES #banc\\nPING :noms\\n' >&5; attend carol 'PONG .* :noms'
tous fin; montre debut
${ARRETE}`

const PARAMETRES = `${NGIRCD}
printf 'PASS secret\\nNICK alice\\nUSER alice 0 * :Alice\\nJOIN #c\\nMODE #c +k\\nMODE #c +l\\nMODE #c +o\\nMODE #c +y\\nMODE #c +itkl cle 5\\nMODE #c +k autre\\nMODE #c\\nMODE #c -l+t-i\\nQUIT\\n' | timeout 5 nc -C 127.0.0.1 6667 > recu; echo "nc -> $?"
tr -d '\\r' < recu | sed '1,/ 376 /d' | grep -a -v -E ' (353|366|NOTICE) ' | sed 's/ [0-9]\\{10\\}$/ <date>/'
${ARRETE}`

const ERREURS = `${TROIS}
printf 'JOIN #c\\n' >&3; attend alice ' 366 '
tous debut
printf 'MODE #c +o personne\\nMODE #c +o bob\\nKICK #c bob\\nKICK #nulle bob\\nINVITE alice #c\\nINVITE personne #c\\nPING :a\\n' >&3; attend alice 'PONG .* :a'
tous fin; montre debut
${ARRETE}`

const SORTIE_REFUS = `-- alice
:bob!~bob@127.0.0.1 TOPIC #banc :essai
:alice!~alice@127.0.0.1 MODE #banc +t
-- bob
:irc.banc.test 482 bob #banc :You are not channel operator
:irc.banc.test 482 bob #banc :Your privileges are too low
:irc.banc.test 482 bob #banc :You are not channel operator
:bob!~bob@127.0.0.1 TOPIC #banc :essai
:alice!~alice@127.0.0.1 MODE #banc +t
:irc.banc.test 482 bob #banc :You are not channel operator
-- carol`
const SORTIE_INVITATION = `-- alice
:alice!~alice@127.0.0.1 MODE #banc +i
:carol!~carol@127.0.0.1 341 alice carol #banc
:carol!~carol@127.0.0.1 JOIN :#banc
-- bob
:alice!~alice@127.0.0.1 MODE #banc +i
:irc.banc.test 482 bob #banc :You are not channel operator
:carol!~carol@127.0.0.1 JOIN :#banc
-- carol
:irc.banc.test 473 carol #banc :Cannot join channel (+i) -- Invited users only
:alice!~alice@127.0.0.1 INVITE carol #banc
:carol!~carol@127.0.0.1 JOIN :#banc
:irc.banc.test 353 carol = #banc :carol bob @alice
:irc.banc.test 366 carol #banc :End of NAMES list`
const SORTIE_INVITE_MEMBRE = `-- alice
-- bob
:carol!~carol@127.0.0.1 341 bob carol #banc
-- carol
:bob!~bob@127.0.0.1 INVITE carol #banc`
const SORTIE_CLE = `-- alice
:alice!~alice@127.0.0.1 MODE #banc +k cle
:carol!~carol@127.0.0.1 JOIN :#banc
:alice!~alice@127.0.0.1 MODE #banc -k *
-- bob
:alice!~alice@127.0.0.1 MODE #banc +k cle
:carol!~carol@127.0.0.1 JOIN :#banc
:alice!~alice@127.0.0.1 MODE #banc -k *
-- carol
:irc.banc.test 324 carol #banc +k
:irc.banc.test 329 carol #banc <date>
:irc.banc.test 475 carol #banc :Cannot join channel (+k) -- Wrong channel key
:irc.banc.test 475 carol #banc :Cannot join channel (+k) -- Wrong channel key
:carol!~carol@127.0.0.1 JOIN :#banc
:irc.banc.test 353 carol = #banc :carol bob @alice
:irc.banc.test 366 carol #banc :End of NAMES list
:irc.banc.test 324 carol #banc +k cle
:irc.banc.test 329 carol #banc <date>
:alice!~alice@127.0.0.1 MODE #banc -k *`
const SORTIE_LIMITE = `-- alice
:alice!~alice@127.0.0.1 MODE #banc +l 2
:alice!~alice@127.0.0.1 MODE #banc -l
:carol!~carol@127.0.0.1 JOIN :#banc
-- bob
:alice!~alice@127.0.0.1 MODE #banc +l 2
:alice!~alice@127.0.0.1 MODE #banc -l
:carol!~carol@127.0.0.1 JOIN :#banc
-- carol
:irc.banc.test 471 carol #banc :Cannot join channel (+l) -- Channel is full, try later
:carol!~carol@127.0.0.1 JOIN :#banc
:irc.banc.test 353 carol = #banc :carol bob @alice
:irc.banc.test 366 carol #banc :End of NAMES list`
const SORTIE_OPERATEUR = `-- alice
:alice!~alice@127.0.0.1 MODE #banc +o bob
:bob!~bob@127.0.0.1 KICK #banc alice :au revoir
-- bob
:alice!~alice@127.0.0.1 MODE #banc +o bob
:bob!~bob@127.0.0.1 KICK #banc alice :au revoir
-- carol
:alice!~alice@127.0.0.1 MODE #banc +o bob
:bob!~bob@127.0.0.1 KICK #banc alice :au revoir
:irc.banc.test 353 carol = #banc :carol @bob
:irc.banc.test 366 carol #banc :End of NAMES list`
const SORTIE_PARAMETRES = `nc -> 0
:alice!~alice@127.0.0.1 JOIN :#c
:irc.banc.test 472 alice y :is unknown mode char for #c
:alice!~alice@127.0.0.1 MODE #c +itkl cle 5
:alice!~alice@127.0.0.1 MODE #c +k autre
:irc.banc.test 324 alice #c +itlk 5 autre
:irc.banc.test 329 alice #c <date>
:alice!~alice@127.0.0.1 MODE #c -l-i
ERROR :Closing connection`
const SORTIE_ERREURS = `-- alice
:irc.banc.test 401 alice personne :No such nick or channel name
:irc.banc.test 441 alice bob #c :They aren't on that channel
:irc.banc.test 441 alice bob #c :They aren't on that channel
:irc.banc.test 403 alice #nulle :No such channel
:irc.banc.test 443 alice alice #c :is already on channel
:irc.banc.test 401 alice personne :No such nick or channel name
-- bob
-- carol`

export const operateursEtModes: DocsPage = {
  projet: 'ft_irc',
  slug: 'operateurs-et-modes',
  titre: 'Opérateurs et modes',
  intro: `Après cette page, tu sauras ce que reçoit un membre ordinaire qui tente une commande d'opérateur (\`482\`), ce que ngircd 26.1 répond à \`KICK\`, à \`INVITE\` et aux cinq modes du sujet, \`i\`, \`t\`, \`k\`, \`o\` et \`l\`, où il s'écarte des RFC 2811 et 2812, et quelles questions ton serveur doit trancher, dont celle d'\`INVITE\` envoyé par un membre ordinaire.`,
  duree: '30 min avec les tests',
  prerequis: { slug: 'canaux-et-messages', titre: 'Canaux et messages' },
  mans: ['man 1 nc', 'man 1 mkfifo'],
  comprendre: [
    { type: 'titre', id: 'droits', texte: 'Opérateur et membre ordinaire' },
    {
      type: 'texte',
      texte: `Le sujet${N}: «${N}You must have operators and regular users.${N}» Puis «${N}Then, you have to implement the commands that are specific to channel operators:${N}» \`KICK\` («${N}Eject a client from the channel${N}»), \`INVITE\` («${N}Invite a client to a channel${N}»), \`TOPIC\` («${N}Change or view the channel topic${N}») et \`MODE\` («${N}Change the channel’s mode:${N}»), avec cinq modes, \`i\`, \`t\`, \`k\`, \`o\` et \`l\`. Il ne dit pas qui devient opérateur${N}; la page [Canaux et messages](/comprendre/ft_irc/canaux-et-messages) a montré que ngircd 26.1 donne \`@\` au créateur, comme la RFC 2811 (§3.1). La RFC 2811 (§2.4.1)${N}: «${N}The channel operators (also referred to as a "chop" or "chanop") on a given channel are considered to 'own' that channel. Ownership of a channel is shared among channel operators.${N}» La RFC 2812 (§5.2) définit \`482\`, \`ERR_CHANOPRIVSNEEDED\`${N}: «${N}Any command requiring 'chanop' privileges (such as MODE messages) MUST return this error if the client making the attempt is not a chanop on the specified channel.${N}»`,
    },
    {
      type: 'texte',
      texte: `Toutes les commandes de cette section reprennent le dispositif de [Canaux et messages](/comprendre/ft_irc/canaux-et-messages)${N}: ngircd 26.1 (\`127.0.0.1:6667\`, mot de passe \`secret\`), trois \`nc -C\` (alice, bob, carol) qui lisent chacun une fifo et rangent ce qu'ils reçoivent dans un fichier à leur nom, \`attend\` qui guette une ligne dans un fichier, \`tous\` qui fait répondre chacun à un \`PING\`, et \`montre\` qui affiche ce que chacun a reçu après \`PING :debut\`. alice crée \`#banc\` et en est opératrice, bob y entre en membre ordinaire, carol reste dehors. Ici, bob tente \`MODE #banc +i\`, \`KICK #banc alice\`, \`MODE #banc +o bob\`, puis change le sujet. alice pose ensuite \`+t\`, et bob change le sujet une seconde fois.`,
    },
    {
      type: 'prediction',
      id: 'membre-ordinaire',
      terminal: 'bash',
      commande: REFUS,
      placeholder: `Que reçoit bob pour chaque tentative${N}? alice en voit-elle quelque chose${N}?`,
      sortie: SORTIE_REFUS,
      surligner: ['482 bob #banc :You are not channel operator', '482 bob #banc :Your privileges are too low', 'MODE #banc +t'],
      explication: `bob reçoit trois \`482\`, un par tentative, et ni alice ni carol n'en voient rien. Le numéro est celui de la RFC${N}; **écart** de texte, la RFC écrit «${N}You're not channel operator${N}», ngircd 26.1 «${N}You are not channel operator${N}» pour \`MODE\` et «${N}Your privileges are too low${N}» pour \`KICK\`. Sans \`+t\`, le \`TOPIC\` de bob passe et revient à alice et à bob. \`MODE #banc +t\` revient à alice et à bob, auteur compris. La RFC 2811 (§4.2.8)${N}: «${N}The channel flag 't' is used to restrict the usage of the TOPIC command to channel operators.${N}» Sous \`+t\`, le même \`TOPIC\` vaut à bob un \`482\`. **Fiche seule**${N}: «${N}With both nc and the reference IRC client, check that a regular user does not have privileges to do channel operator actions. Then test with an operator.${N}» Que doit savoir ton serveur, quand une ligne de bob arrive, pour lui répondre \`482\`${N}?`,
      verif: { commande: REFUS, attendu: exacte(SORTIE_REFUS) },
    },
    { type: 'titre', id: 'inviter', texte: 'Le mode i et INVITE' },
    {
      type: 'texte',
      texte: `La RFC 2811 (§4.2.2)${N}: «${N}When the channel flag 'i' is set, new members are only accepted if their mask matches Invite-list (See section 4.3.2) or they have been invited by a channel operator. This flag also restricts the usage of the INVITE command (See "IRC Client Protocol" [IRC-CLIENT]) to channel operators.${N}» L'Invite-list (mode \`I\`) est hors sujet. La RFC 2812 (§3.2.7)${N}: «${N}Only the user inviting and the user being invited will receive notification of the invitation. Other channel members are not notified.${N}» Sur ngircd 26.1, alice pose \`+i\`. carol essaie d'entrer${N}; bob, membre ordinaire, l'invite${N}; alice l'invite${N}; carol réessaie.`,
    },
    {
      type: 'prediction',
      id: 'sur-invitation',
      terminal: 'bash',
      commande: INVITATION,
      placeholder: `Qui reçoit quoi quand alice invite carol${N}? bob le sait-il${N}?`,
      sortie: SORTIE_INVITATION,
      surligner: ['473 carol', '482 bob', ':carol!~carol@127.0.0.1 341 alice carol #banc', ':alice!~alice@127.0.0.1 INVITE carol #banc'],
      explication: `carol reçoit \`473\` (\`ERR_INVITEONLYCHAN\`)${N}: ngircd 26.1 ajoute «${N}-- Invited users only${N}» au texte de la RFC, «${N}Cannot join channel (+i)${N}». Sous \`+i\`, bob reçoit \`482\`, comme le veut le §3.2.7. L'invitation d'alice donne deux lignes${N}: carol reçoit \`INVITE\`, sous la forme de l'exemple \`:Angel!wings@irc.org INVITE Wiz #Dust\`, et alice reçoit \`341\` (\`RPL_INVITING\`)${N}; bob n'est pas prévenu. **Deux écarts** sur \`341\`. La RFC le définit \`"<channel> <nick>"\`, ngircd écrit \`carol #banc\`, le pseudo d'abord. Et il le préfixe de carol, \`:carol!~carol@127.0.0.1\`, alors que le §2.4 dit d'une réponse numérique${N}: «${N}A numeric reply is not allowed to originate from a client.${N}» carol entre ensuite, et son \`JOIN\` va à tous. Que garde ton serveur d'une invitation${N}? Vaut-elle encore après l'entrée de carol, ou si carol sort et revient${N}?`,
      verif: { commande: INVITATION, attendu: exacte(SORTIE_INVITATION) },
    },
    { type: 'texte', texte: `Sans \`+i\` cette fois. Sur ngircd 26.1, bob, membre ordinaire, invite carol dans \`#banc\`.` },
    {
      type: 'prediction',
      id: 'invite-membre',
      terminal: 'bash',
      commande: INVITE_MEMBRE,
      placeholder: `482 pour bob, ou une invitation${N}?`,
      sortie: SORTIE_INVITE_MEMBRE,
      surligner: ['341 bob carol #banc', ':bob!~bob@127.0.0.1 INVITE carol #banc'],
      explication: `bob reçoit \`341\`, avec les deux mêmes écarts${N}; carol reçoit l'\`INVITE\` de bob${N}; alice, opératrice, n'en sait rien. Sur ce point, ngircd 26.1 suit la RFC 2812 (§3.2.7)${N}: «${N}if the channel exists, only members of the channel are allowed to invite other users. When the channel has invite-only flag set, only channel operators may issue INVITE command.${N}» La RFC 2811 (§2.4) le dit aussi${N}: parmi les actions réservées aux membres privilégiés, «${N}INVITE - Invite a client to an invite-only channel (mode +i)${N}».`,
      verif: { commande: INVITE_MEMBRE, attendu: exacte(SORTIE_INVITE_MEMBRE) },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `\`INVITE\` par un membre ordinaire, deux lectures. Le sujet range \`INVITE\` parmi «${N}the commands that are specific to channel operators${N}», sans le lier à \`+i\`. La RFC 2812 et ngircd 26.1 le permettent à tout membre tant que le canal n'est pas \`+i\`. Le correcteur suit la fiche, qui vérifie «${N}that a regular user does not have privileges to do channel operator actions${N}» (**fiche seule**). Ton serveur laisse-t-il bob inviter carol dans un canal sans \`+i\`${N}? Choisis, puis justifie ce choix devant la fiche${N}: le sujet, la RFC, ce que tu montres au correcteur quand il teste \`INVITE\` en membre ordinaire.`,
    },
    { type: 'titre', id: 'cle-et-limite', texte: 'Clé et limite' },
    {
      type: 'texte',
      texte: `La RFC 2811 (§4.2.10)${N}: «${N}When a channel key is set (by using the mode 'k'), servers MUST reject their local users request to join the channel unless this key is given.${N}» Et «${N}The channel key MUST only be made visible to the channel members in the reply sent by the server to a MODE query.${N}» La clé se donne au \`JOIN\`, dont la RFC 2812 (§3.2.1) écrit les paramètres \`( <channel> *( "," <channel> ) [ <key> *( "," <key> ) ] ) / "0"\`. Sur ngircd 26.1, alice pose \`+k cle\`. carol, dehors, demande les modes du canal, essaie d'entrer sans clé, avec une mauvaise, avec la bonne, puis redemande les modes. alice retire enfin la clé avec \`MODE #banc -k cle\`, comme l'exemple \`MODE #42 -k oulu\` du §3.2.3.`,
    },
    {
      type: 'prediction',
      id: 'cle',
      terminal: 'bash',
      commande: CLE,
      placeholder: `Que montre 324 à carol, dehors puis dedans${N}?`,
      sortie: SORTIE_CLE,
      surligner: ['324 carol #banc +k', '475 carol', '324 carol #banc +k cle', 'MODE #banc -k *'],
      explication: `\`MODE #banc +k cle\` va à alice et à bob, clé comprise${N}; carol, dehors, n'en reçoit rien. Sa demande \`MODE #banc\` reçoit \`324\` (\`RPL_CHANNELMODEIS\`) avec \`+k\` et sans la clé${N}; une fois membre, \`+k cle\`. C'est le §4.2.10. \`329\`, la date de création (masquée), est un ajout de ngircd 26.1, absent de la RFC 2812. Sans clé, puis avec la mauvaise, \`475\` (\`ERR_BADCHANNELKEY\`)${N}: au texte de la RFC, «${N}Cannot join channel (+k)${N}», ngircd ajoute «${N}-- Wrong channel key${N}». Avec la bonne, carol entre. Au retrait, ngircd diffuse \`-k *\`${N}: la clé est masquée. La RFC ne montre que la ligne envoyée par le client, \`MODE #42 -k oulu\`. Que répond ton serveur à \`MODE #banc\`, à un membre et à un client de dehors${N}? Que diffuse-t-il quand la clé change${N}?`,
      verif: { commande: CLE, attendu: exacte(SORTIE_CLE) },
    },
    {
      type: 'texte',
      texte: `La RFC 2811 (§4.2.9)${N}: «${N}A user limit may be set on channels by using the channel flag 'l'. When the limit is reached, servers MUST forbid their local users to join the channel.${N}» Sur ngircd 26.1, alice et bob sont dans \`#banc\`. alice pose \`+l 2\`, carol essaie d'entrer, alice retire la limite par \`MODE #banc -l\`, comme l'exemple \`:WiZ!jto@tolsun.oulu.fi MODE #eu-opers -l\` du §3.2.3, et carol réessaie.`,
    },
    {
      type: 'prediction',
      id: 'limite',
      terminal: 'bash',
      commande: LIMITE,
      placeholder: `Deux membres, une limite de 2${N}: que reçoit carol${N}?`,
      sortie: SORTIE_LIMITE,
      surligner: ['MODE #banc +l 2', '471 carol', 'MODE #banc -l'],
      explication: `\`+l 2\` et \`-l\` vont à alice et à bob${N}; alice a envoyé \`-l\` seul. carol reçoit \`471\` (\`ERR_CHANNELISFULL\`)${N}: au texte de la RFC, «${N}Cannot join channel (+l)${N}», ngircd 26.1 ajoute «${N}-- Channel is full, try later${N}». Sans limite, elle entre. Le sujet n'en dit pas plus que «${N}Set/remove the user limit to channel${N}». Et si alice pose une limite plus petite que le nombre de membres déjà là${N}? Que fait ton serveur de \`+l 0\`, de \`+l -3\`, de \`+l abc\`${N}?`,
      verif: { commande: LIMITE, attendu: exacte(SORTIE_LIMITE) },
    },
    { type: 'titre', id: 'operateur', texte: 'Donner @, puis KICK' },
    {
      type: 'texte',
      texte: `La RFC 2811 (§4.1.2)${N}: «${N}The mode 'o' is used to toggle the operator status of a channel member.${N}» L'exemple du §3.2.3 de la RFC 2812${N}: \`MODE #Finnish +o Kilroy\`. Pour \`KICK\` (§3.2.8)${N}: «${N}The KICK command can be used to request the forced removal of a user from a channel. It causes the <user> to PART from the <channel> by force.${N}» Et «${N}If a "comment" is given, this will be sent instead of the default message, the nickname of the user issuing the KICK.${N}» Sur ngircd 26.1, alice, bob et carol sont dans \`#banc\`. alice donne \`@\` à bob${N}; bob expulse alice${N}; carol demande \`NAMES #banc\`.`,
    },
    {
      type: 'prediction',
      id: 'nouvel-operateur',
      terminal: 'bash',
      commande: OPERATEUR,
      placeholder: `alice, expulsée, reçoit-elle le KICK${N}? Qui reste opérateur${N}?`,
      sortie: SORTIE_OPERATEUR,
      surligner: ['MODE #banc +o bob', 'KICK #banc alice :au revoir', ':carol @bob'],
      explication: `\`MODE #banc +o bob\` va aux trois, auteur compris. bob, devenu opérateur, expulse alice, et le \`KICK\` va aussi aux trois, alice comprise${N}: c'est la forme de l'exemple \`:WiZ!jto@tolsun.oulu.fi KICK #Finnish John\`, ici avec un motif. Ensuite, \`353\` montre \`carol @bob\`${N}: alice n'est plus dans le canal, et \`@\` est resté à bob. Le sujet ne dit rien de ce qui suit, et c'est à toi de le trancher. bob envoie \`MODE #banc -o bob\` alors qu'il est le seul opérateur${N}: que se passe-t-il${N}? Le dernier opérateur part ou est tué${N}: le canal reste-t-il sans opérateur${N}? La RFC 2811 (§4.2.7) décrit un mécanisme de «${N}reop${N}» réservé aux canaux \`!\`, hors sujet.`,
      verif: { commande: OPERATEUR, attendu: exacte(SORTIE_OPERATEUR) },
    },
    { type: 'titre', id: 'parametres', texte: 'Plusieurs modes, paramètres manquants' },
    {
      type: 'texte',
      texte: `La RFC 2812 (§3.2.3) écrit les paramètres de \`MODE\` \`<channel> *( ( "-" / "+" ) *<modes> *<modeparams> )\`, et ajoute${N}: «${N}Note that there is a maximum limit of three (3) changes per command for modes that take a parameter.${N}» Ses exemples${N}: \`MODE #42 +k oulu\`, \`MODE #eu-opers +l 10\`, \`MODE #Finnish +o Kilroy\`. Une seule connexion, alice, seule dans \`#c\` sur ngircd 26.1. Elle envoie \`+k\`, \`+l\` et \`+o\` sans paramètre, le mode inconnu \`+y\`, puis \`+itkl cle 5\`, \`+k autre\`, \`MODE #c\` et \`-l+t-i\`. La commande retire \`353\`, \`366\` et le \`NOTICE\` final.`,
    },
    {
      type: 'prediction',
      id: 'plusieurs-modes',
      terminal: 'bash',
      commande: PARAMETRES,
      placeholder: 'Une réponse par ligne envoyée, ou moins',
      sortie: SORTIE_PARAMETRES,
      surligner: ['472 alice y', 'MODE #c +itkl cle 5', 'MODE #c +k autre', '324 alice #c +itlk 5 autre', 'MODE #c -l-i'],
      explication: `\`+k\`, \`+l\` et \`+o\` sans paramètre ne reçoivent **rien**${N}: **écart**, la liste des réponses du §3.2.3 commence par \`ERR_NEEDMOREPARAMS\` (\`461\`). \`+y\` reçoit \`472\` (\`ERR_UNKNOWNMODE\`), avec un autre texte que «${N}is unknown mode char to me for <channel>${N}». \`+itkl cle 5\` est appliqué, et diffusé en une ligne. \`+k autre\` sur un canal qui a déjà une clé${N}: le §3.2.3 liste \`467\` (\`ERR_KEYSET\`, «${N}Channel key already set${N}») sans dire quand l'envoyer${N}; ngircd 26.1 remplace la clé et diffuse. \`324\` range les modes à sa façon, \`+itlk 5 autre\`. \`-l+t-i\` revient \`-l-i\`${N}: \`t\` était déjà posé, et ngircd ne diffuse que ce qui change. Dans \`+itkl cle 5\`, à quelle lettre va \`cle\`, à laquelle \`5\`${N}? En \`-\`, quelles lettres prennent encore un paramètre (compare \`MODE #42 -k oulu\` et \`MODE #eu-opers -l\`)${N}? Que répond ton serveur à \`MODE #c +k\`${N}?`,
      verif: { commande: PARAMETRES, attendu: exacte(SORTIE_PARAMETRES) },
    },
  ],
  essaie: [
    { type: 'titre', id: 'refus', texte: 'Les refus de KICK, INVITE et MODE' },
    {
      type: 'texte',
      texte: `Sur ngircd 26.1, alice crée \`#c\`${N}; bob et carol sont connectés, hors du canal. alice envoie \`MODE #c +o personne\`, \`MODE #c +o bob\`, \`KICK #c bob\`, \`KICK #nulle bob\`, \`INVITE alice #c\` et \`INVITE personne #c\`. Prédis chaque réponse, et qui la reçoit, avant de lancer.`,
    },
    {
      type: 'prediction',
      id: 'refus-kick-invite',
      terminal: 'bash',
      commande: ERREURS,
      placeholder: 'Un numéro par ligne envoyée',
      sortie: SORTIE_ERREURS,
      surligner: ['401 alice personne', '441 alice bob #c', '403 alice #nulle', '443 alice alice #c'],
      explication: `Tout va à alice${N}; bob et carol ne reçoivent rien. \`+o personne\` reçoit \`401\` (\`ERR_NOSUCHNICK\`), que la liste du §3.2.3 ne prévoit pas (elle a \`441\`). \`+o bob\`, bob hors du canal, reçoit \`441\` (\`ERR_USERNOTINCHANNEL\`, qui y est), avec le texte de la RFC. \`KICK #c bob\` reçoit le même \`441\`, et \`KICK #nulle bob\` reçoit \`403\`, tous deux dans la liste du §3.2.8. \`INVITE alice #c\` reçoit \`443\` (\`ERR_USERONCHANNEL\`), texte de la RFC${N}; \`INVITE personne #c\` reçoit \`401\`, dans la liste du §3.2.7, avec «${N}No such nick or channel name${N}» au lieu de «${N}No such nick/channel${N}». La RFC 2812 donne des listes de réponses, pas d'ordre entre elles. Quand une ligne mérite plusieurs refus, lequel ton serveur envoie-t-il${N}?`,
      verif: { commande: ERREURS, attendu: exacte(SORTIE_ERREURS) },
    },
    { type: 'titre', id: 'ton-serveur', texte: 'Sur ton serveur' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Un membre ordinaire', texte: `Comme la fiche, mets un \`nc -C\` en membre ordinaire et ton client de référence en opérateur, dans le même canal. Avec \`nc\`, tente chacune des commandes d'opérateur du sujet, et chacun des cinq modes. Que reçoit \`nc\` à chaque fois${N}? Que voit ton client${N}? Inverse ensuite les rôles.` },
        { titre: 'INVITE', texte: `Teste \`INVITE\` envoyé par un membre ordinaire, sans \`+i\` puis sous \`+i\`. Écris en une phrase ce que fait ton serveur et pourquoi, avec la phrase du sujet ou de la RFC qui le justifie${N}: c'est ce que tu diras au correcteur.` },
        { titre: 'Le dernier opérateur', texte: `Seul opérateur d'un canal, retire-toi \`-o\`. Puis recommence, et pars, ou arrête ton \`nc\` par Ctrl-C. Qui peut encore poser un mode, inviter, expulser${N}? Lance ngircd chez toi et compare.` },
        { titre: 'Valeurs étranges', texte: `\`+l 0\`, \`+l -1\`, \`+l abc\`, \`+o\` sur toi-même, \`+i\` déjà posé, \`+kl cle\` sans limite, quatre \`+k\` dans une ligne, \`+k autre\` sur un canal qui a déjà une clé. Ton serveur ne doit ni planter ni bloquer les autres clients. Que répond-il, et que diffuse-t-il${N}?` },
      ],
    },
  ],
  verifie: [
    {
      question: `bob, membre ordinaire de \`#banc\`, envoie \`KICK #banc alice\`. Que se passe-t-il sur ngircd 26.1${N}?`,
      options: ['bob seul reçoit `482`', 'Le `KICK` est diffusé à tout le canal', 'bob reçoit `441`'],
      bonne: 0,
      explication: `\`482 bob #banc :Your privileges are too low\`, à bob seul${N}; alice reste dans le canal. Le numéro est celui de la RFC, le texte celui de ngircd.`,
      revoir: 'droits',
    },
    {
      question: `\`#banc\` est \`+k cle\`. carol, dehors, envoie \`MODE #banc\`. Que montre \`324\` sur ngircd 26.1${N}?`,
      options: ['`+k cle`', '`+k`, sans la clé', '`482`, carol n\'est pas opératrice'],
      bonne: 1,
      explication: `La RFC 2811 (§4.2.10) ne montre la clé qu'aux membres${N}: carol reçoit \`324 carol #banc +k\`, puis \`+k cle\` une fois entrée.`,
      revoir: 'cle-et-limite',
    },
    {
      question: `Selon la RFC 2812, un membre ordinaire peut-il envoyer \`INVITE\` pour un canal sans \`+i\`${N}?`,
      options: ['Oui', 'Non, seulement un opérateur', 'Non, personne sans `+i`'],
      bonne: 0,
      explication: `§3.2.7${N}: seuls les membres peuvent inviter, et seuls les opérateurs sous \`+i\`. ngircd 26.1 suit la RFC${N}; le sujet range \`INVITE\` parmi les commandes d'opérateur. Le choix est le tien, à justifier devant la fiche.`,
      revoir: 'inviter',
    },
    {
      question: `\`MODE #c +k\`, sans clé. Que prévoit la RFC 2812${N}?`,
      options: ['`461`', '`472`', 'Aucune réponse'],
      bonne: 0,
      explication: `\`ERR_NEEDMOREPARAMS\` est dans la liste du §3.2.3. ngircd 26.1, lui, ne répond rien.`,
      revoir: 'parametres',
    },
    {
      question: `bob, opérateur, expulse alice de \`#banc\` où est aussi carol. Qui reçoit la ligne \`KICK\` sur ngircd 26.1${N}?`,
      options: ['alice seule', 'carol et bob, pas alice', 'alice, bob et carol'],
      bonne: 2,
      explication: `Les trois reçoivent \`:bob!~bob@127.0.0.1 KICK #banc alice :au revoir\`, l'expulsée comprise.`,
      revoir: 'operateur',
    },
  ],
  defi: `Ton correcteur te demande d'ajouter le mode \`n\`${N}: sur un canal \`+n\`, un client qui n'en est pas membre reçoit \`404\` s'il y écrit${N}; sans \`+n\`, il peut y écrire, comme sur ngircd 26.1. Fais-le dans ton ircserv, sans IA, et chronomètre-toi.`,
  precedent: { slug: 'canaux-et-messages', titre: 'Canaux et messages' },
  suivant: { slug: 'client-de-reference-et-bonus', titre: 'Client de référence et bonus' },
}
