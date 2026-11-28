// Page « Le protocole IRC » : carte ft_irc, concept 5, §2.3, §5.A.10, §5.A.12, §5.B.4, annexe A (crlf, ref-entree, ref-long, ref-erreurs). Sorties de l'image
// amd64 du banc (ngircd 26.1, netcat-openbsd 1.218, --network none). ngircd tourne sous l'utilisateur nobody : ss -p ne montre pas son pid, il est donc attendu
// sur la ligne « ready » de son journal, avec kill -0 sur son pid a chaque tour (la commande s'arrete s'il meurt) ; un nc -l est attendu sur son pid (ss -ltnp).
// Chaque nc vers ngircd finit par QUIT, sans -N (ngircd jette les lignes encore en attente quand il lit la fin du flux), sous timeout 5, son code affiche ;
// la ligne trop longue n'est suivie de rien (des octets non lus a la fermeture font une reinitialisation qui peut perdre la reponse, carte §5.A.10).
// Le trap arrete ngircd et nc en fin de commande. Anti-corrige (§5.C) : aucun parser, ni en code ni en prose ; la grammaire est citee, les parties sont nommees.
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

// Toutes les lignes partent d'un coup, terminees par QUIT ; nc s'arrete quand ngircd ferme (nc -> 0), ou au bout de 5 s (nc -> 124).
const ALICE = `printf 'PASS secret\\nNICK alice\\nUSER alice 0 * :Alice\\n`
const ENVOIE = `QUIT\\n' | timeout 5 nc -C 127.0.0.1 6667 > recu; echo "nc -> $?"`

const CRLF = `${NETTOIE}
cd "$(mktemp -d)"
envoie() {
	nc -l 127.0.0.1 6667 > recu & P=$!
	until ss -ltnp | grep -q "pid=$P,"; do sleep 0.05; done
	printf "$1" | nc $2 -N 127.0.0.1 6667; wait $P
	echo "-- printf '$1' | nc\${2:+ $2}"; od -An -c recu
}
envoie 'NICK alice\\n'
envoie 'NICK alice\\n' -C
envoie 'NICK alice\\r\\n' -C`

const TRAILING = `${NGIRCD}
${ALICE}PRIVMSG alice :salut tout le monde\\nPRIVMSG alice salut\\nPRIVMSG alice salut tout\\nPRIVMSG alice ::)\\nPRIVMSG alice :\\n${ENVOIE}
grep -a -E ' (PRIVMSG|461) ' recu | tr -d '\\r'`

const PREFIXE = `${NGIRCD}
${ALICE}:alice PRIVMSG alice :avec mon pseudo\\n:bob PRIVMSG alice :avec un autre\\nPING :toujours la\\n${ENVOIE}
grep -a -E ' (PRIVMSG|PONG) |^ERROR :Inv' recu | tr -d '\\r'
grep -a -o 'Ignoring command.*' journal | sed 's/connection [0-9]*, //'`

const SEUL = `${NGIRCD}
printf 'PASS secret\\nNICK carol\\nUSER carol 0 * :C\\nQUIT\\n' | timeout 5 nc 127.0.0.1 6667 > lf; echo "-- LF seul : nc -> $?"
grep -a -E ' 001 |^ERROR' lf | tr -d '\\r'
printf 'PASS secret\\rNICK dave\\rUSER dave 0 * :D\\rQUIT\\r' | timeout 5 nc 127.0.0.1 6667 > cr; echo "-- CR seul : nc -> $?"
grep -a -E ' 001 |^ERROR' cr | tr -d '\\r'`

const LONG = `${NGIRCD}
for n in 510 511; do
	{ printf 'PASS secret\\r\\nNICK a%s\\r\\nUSER a 0 * :A\\r\\nPING :' $n; head -c $((n - 6)) /dev/zero | tr '\\0' x; printf '\\r\\n'; [ $n = 511 ] || printf 'QUIT\\r\\n'; } > ligne
	timeout 5 nc 127.0.0.1 6667 < ligne > recu; e=$?
	echo "-- $n octets avant CR LF : nc -> $e"
	grep -a -E ' PONG |^ERROR' recu | tr -d '\\r' | cut -c1-45
done
grep -a -o '[0-9]* bytes (max. 512 expected)' journal`

const NUMERIQUES = `${NGIRCD}
printf 'PASS secret\\nPRIVMSG alice :trop tot\\nNICK alice\\nUSER alice 0 * :Alice\\nPRIVMSG\\nPRIVMSG alice\\nPRIVMSG personne :y\\nFOO bar\\n${ENVOIE}
grep -a -E '^:[^ ]+ (001|4[0-9][0-9]) ' recu | tr -d '\\r'`

const TOLERANCES = `${NGIRCD}
${ALICE}ping :x y\\n\\n   \\nPRIVMSG  alice   :deux  espaces\\nprivmsg ALICE :casse\\n${ENVOIE}
grep -a -v -E ' (00[1-5]|25[0-9]|26[56]|37[256]) |NOTICE|^ERROR' recu | tr -d '\\r'`

const SORTIE_CRLF = "-- printf 'NICK alice\\n' | nc\n   N   I   C   K       a   l   i   c   e  \\n\n-- printf 'NICK alice\\n' | nc -C\n   N   I   C   K       a   l   i   c   e  \\r  \\n\n-- printf 'NICK alice\\r\\n' | nc -C\n   N   I   C   K       a   l   i   c   e  \\r  \\n"
const SORTIE_TRAILING = 'nc -> 0\n:alice!~alice@127.0.0.1 PRIVMSG alice :salut tout le monde\n:alice!~alice@127.0.0.1 PRIVMSG alice :salut\n:irc.banc.test 461 alice PRIVMSG :Syntax error\n:alice!~alice@127.0.0.1 PRIVMSG alice ::)\n:alice!~alice@127.0.0.1 PRIVMSG alice :'
const SORTIE_PREFIXE = 'nc -> 0\n:alice!~alice@127.0.0.1 PRIVMSG alice :avec mon pseudo\nERROR :Invalid prefix "bob"\n:irc.banc.test PONG irc.banc.test :toujours la\nIgnoring command with invalid prefix "bob" from "alice" (command "PRIVMSG")!'
const SORTIE_SEUL = '-- LF seul : nc -> 0\n:irc.banc.test 001 carol :Welcome to the Internet Relay Network carol!~carol@127.0.0.1\nERROR :Closing connection\n-- CR seul : nc -> 0\n:irc.banc.test 001 dave :Welcome to the Internet Relay Network dave!~dave@127.0.0.1\nERROR :Closing connection'
const SORTIE_LONG = '-- 510 octets avant CR LF : nc -> 0\n:irc.banc.test PONG irc.banc.test :xxxxxxxxxx\nERROR :Closing connection\n-- 511 octets avant CR LF : nc -> 0\nERROR :Request too long\n513 bytes (max. 512 expected)'
const SORTIE_NUMERIQUES = 'nc -> 0\n:irc.banc.test 451 * :Connection not registered\n:irc.banc.test 001 alice :Welcome to the Internet Relay Network alice!~alice@127.0.0.1\n:irc.banc.test 411 alice :No recipient given (PRIVMSG)\n:irc.banc.test 412 alice :No text to send\n:irc.banc.test 401 alice personne :No such nick or channel name\n:irc.banc.test 421 alice FOO :Unknown command'
const SORTIE_TOLERANCES = 'nc -> 0\n:irc.banc.test PONG irc.banc.test :x y\n:irc.banc.test 421 alice  :Unknown command\n:alice!~alice@127.0.0.1 PRIVMSG alice :deux  espaces\n:alice!~alice@127.0.0.1 PRIVMSG alice :casse'

export const protocoleIrc: DocsPage = {
  projet: 'ft_irc',
  slug: 'protocole-irc',
  titre: 'Le protocole IRC',
  intro: `Après cette page, tu sauras ce que la RFC 2812 appelle un message IRC (un préfixe, une commande, des paramètres, un \`:\` final, \`\\r\\n\`, 512 octets au plus), ce que \`nc -C\` change aux octets envoyés, comment se lit une réponse numérique, et ce que fait ngircd 26.1, un vrai serveur, d'un \`\\n\` seul, d'un préfixe emprunté ou d'une ligne de 511 octets.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  mans: ['man 1 nc', 'man 1 od', 'man 7 ascii'],
  comprendre: [
    { type: 'titre', id: 'ligne', texte: 'Une ligne, trois parties' },
    {
      type: 'texte',
      texte: `Le sujet ne décrit aucun message${N}: il ne cite aucune RFC et ne donne qu'un test, \`nc -C 127.0.0.1 6667\` (chapitre IV.3). Le format vient de la RFC 2812, §2.3${N}: «${N}Each IRC message may consist of up to three main parts: the prefix (OPTIONAL), the command, and the command parameters (maximum of fifteen (15)). The prefix, command, and all parameters are separated by one ASCII space character (0x20) each.${N}» La phrase suivante dit que le préfixe commence par «${N}a single leading ASCII colon character (':', 0x3b)${N}». C'est une coquille${N}: \`0x3b\` est le point-virgule (\`man 7 ascii\`), et l'erratum 384 de la RFC, au statut «${N}Verified${N}», corrige en \`0x3a\`, le deux-points. Puis${N}: «${N}The command MUST either be a valid IRC command or a three (3) digit number represented in ASCII text.${N}»`,
    },
    {
      type: 'texte',
      texte: `Le §2.3.1 donne la grammaire, en ABNF. La ligne entière${N}: \`message = [ ":" prefix SPACE ] command [ params ] crlf\`. Ses parties${N}: \`prefix = servername / ( nickname [ [ "!" user ] "@" host ] )\`, \`command = 1*letter / 3digit\`, \`params = *14( SPACE middle ) [ SPACE ":" trailing ]\`. Un paramètre \`middle\` ne contient ni espace, ni \`\\r\`, ni \`\\n\`, ni NUL, et ne commence pas par \`:\`, mais peut en contenir un plus loin (\`a:b\`)${N}; seul le \`trailing\`, le dernier, introduit par \`:\`, peut contenir des espaces ou commencer par \`:\`. La RFC ajoute une seconde forme de \`params\`, où un quinzième paramètre peut se passer du \`:\` (l'erratum 8597 y rétablit le nom \`params\`, oublié en tête de ligne). Sa note 1${N}: «${N}After extracting the parameter list, all parameters are equal whether matched by <middle> or <trailing>. <trailing> is just a syntactic trick to allow SPACE within the parameter.${N}» Cette page nomme les parties d'une ligne sur des lignes réelles${N}; comment ton serveur les retrouve dans ce qu'il reçoit, elle ne le dit pas.`,
    },
    { type: 'titre', id: 'trailing', texte: 'Le deux-points final' },
    {
      type: 'texte',
      texte: `Pour \`PRIVMSG\`, la RFC 2812 (§3.3.1) attend deux paramètres${N}: «${N}Parameters: <msgtarget> <text to be sent>${N}». ngircd 26.1 tourne sur \`127.0.0.1:6667\`, mot de passe \`secret\`. alice s'y enregistre avec \`nc -C\`, puis s'envoie à elle-même cinq \`PRIVMSG\`${N}: \`:salut tout le monde\`, \`salut\` sans \`:\`, \`salut tout\` sans \`:\`, \`::)\`, et un \`:\` suivi de rien. La commande affiche ce que ngircd lui renvoie, les \`PRIVMSG\` et les erreurs, \`\\r\` retirés. Toutes les lignes partent d'un coup, \`QUIT\` en dernier, et \`timeout 5\` garde \`nc\`${N}: la première ligne, \`nc -> 0\`, dit que \`nc\` s'est arrêté parce que ngircd a fermé la connexion après \`QUIT\`${N}; \`nc -> 124\` dirait qu'il a fallu l'arrêter. Les commandes suivantes font de même.`,
    },
    {
      type: 'prediction',
      id: 'cinq-privmsg',
      terminal: 'bash',
      commande: TRAILING,
      placeholder: `Lesquels arrivent, et avec quel texte${N}?`,
      sortie: SORTIE_TRAILING,
      surligner: ['461 alice PRIVMSG :Syntax error', 'PRIVMSG alice ::)'],
      explication: `Ligne par ligne, avec les noms de la grammaire. \`:salut tout le monde\` est un \`trailing\`${N}: deux paramètres, \`alice\` et \`salut tout le monde\`. \`salut\`, sans \`:\`, est un \`middle\`${N}: toujours deux paramètres, et ngircd le renvoie avec un \`:\`, ce que permet la note 1. \`salut tout\` fait **trois** paramètres${N}: ngircd 26.1 refuse avec \`461\`, «${N}Syntax error${N}». Écart${N}: dans la RFC, \`461\` est \`ERR_NEEDMOREPARAMS\`, \`"<command> :Not enough parameters"\`, pour un paramètre qui **manque**${N}; elle ne prévoit pas de code pour un paramètre de trop. \`::)\`${N}: seul le premier \`:\` introduit le \`trailing\`, le texte est \`:)\`. Enfin \`:\` suivi de rien donne un \`trailing\` vide, que ngircd transmet tel quel. Les deux RFC l'autorisent (RFC 1459${N}: «${N}The last parameter may be an empty string.${N}»), et toutes deux ont aussi \`412\`, «${N}No text to send${N}»${N}: un texte vide est-il un texte${N}? Dans \`PRIVMSG #a :salut à tous\`, où sont la commande, la cible et le texte, et que fait ton serveur de \`PRIVMSG #a salut à tous\`${N}?`,
      verif: { commande: TRAILING, attendu: exacte(SORTIE_TRAILING) },
    },
    { type: 'titre', id: 'prefixe', texte: `Le préfixe${N}: qui parle` },
    {
      type: 'texte',
      texte: `Les lignes que ngircd vient de renvoyer commencent toutes par \`:\`. Le préfixe est \`irc.banc.test\` (un \`servername\`, le serveur lui-même) ou \`alice!~alice@127.0.0.1\` (\`nickname\`, \`!\`, \`user\`, \`@\`, \`host\`). RFC 2812, §2.3${N}: «${N}The prefix is used by servers to indicate the true origin of the message. If the prefix is missing from the message, it is assumed to have originated from the connection from which it was received from. Clients SHOULD NOT use a prefix when sending a message; if they use one, the only valid prefix is the registered nickname associated with the client.${N}» Ici, alice envoie à ngircd 26.1 deux \`PRIVMSG\` avec un préfixe, le sien puis celui de bob, qui n'existe pas, puis un \`PING\`. La dernière ligne vient du journal de ngircd, sans son numéro de connexion.`,
    },
    {
      type: 'prediction',
      id: 'prefixe-emprunte',
      terminal: 'bash',
      commande: PREFIXE,
      placeholder: `ngircd accepte-t-il ces préfixes${N}? Garde-t-il alice${N}?`,
      sortie: SORTIE_PREFIXE,
      surligner: [':alice!~alice@127.0.0.1 PRIVMSG alice :avec mon pseudo', 'ERROR :Invalid prefix "bob"', 'PONG'],
      explication: `Le préfixe \`:alice\` est accepté, et ngircd le remplace par le préfixe complet qu'il connaît. \`:bob\` est refusé${N}: le message n'est pas transmis, ngircd répond \`ERROR :Invalid prefix "bob"\`, et alice reste connectée (\`PONG\`). La RFC 1459 (§2.3) demandait d'ignorer un tel message «${N}silently${N}»${N}; ngircd l'ignore, mais pas en silence. La RFC 2812 ne dit plus rien de ce cas. Ton client de référence envoie-t-il un préfixe${N}? Ton serveur l'ignore-t-il, le vérifie-t-il, ou prend-il \`:bob\` pour un nom de commande${N}?`,
      verif: { commande: PREFIXE, attendu: exacte(SORTIE_PREFIXE) },
    },
    { type: 'titre', id: 'crlf', texte: 'CR LF, et ce que fait nc -C' },
    {
      type: 'texte',
      texte: `RFC 2812, §2.3${N}: «${N}IRC messages are always lines of characters terminated with a CR-LF (Carriage Return - Line Feed) pair${N}», \`\\r\\n\`, soit \`0x0d 0x0a\`. Tape une ligne dans \`nc\` puis Entrée${N}: \`nc\` la lit terminée par \`\\n\` seul. D'où le \`-C\` du sujet. \`man 1 nc\` (netcat-openbsd 1.218)${N}: «${N}Send CRLF as line-ending. Each line feed (LF) character from the input data is translated into CR+LF before being written to the socket. Line feed characters that are already preceded with a carriage return (CR) are not translated. Received data is not affected.${N}» La commande lance trois fois un \`nc -l\` sur \`127.0.0.1:6667\`, lui envoie une ligne avec \`nc\` ou \`nc -C\`, et montre les octets reçus avec \`od -c\`.`,
    },
    {
      type: 'prediction',
      id: 'octets-envoyes',
      terminal: 'bash',
      commande: CRLF,
      placeholder: `Quels octets terminent chaque ligne${N}?`,
      sortie: SORTIE_CRLF,
      surligner: ['\\r  \\n'],
      explication: `Sans \`-C\`, la ligne finit par \`\\n\` seul. Avec \`-C\`, \`\\n\` devient \`\\r\\n\`. Une ligne qui a déjà son \`\\r\\n\` n'est pas doublée en \`\\r\\r\\n\`. «${N}Received data is not affected${N}»${N}: les \`\\r\` que le serveur envoie arrivent tels quels dans le terminal, et les commandes de cette page les retirent avec \`tr -d '\\r'\`. Le correcteur qui suit le sujet tape donc des lignes en \`\\r\\n\`${N}; avec \`nc\` sans \`-C\`, ton serveur recevrait des \`\\n\` seuls.`,
      verif: { commande: CRLF, attendu: exacte(SORTIE_CRLF) },
    },
    { type: 'titre', id: 'lf-seul', texte: `Et un \\n seul${N}?` },
    {
      type: 'texte',
      texte: `Les RFC donnent deux lectures. Pour la RFC 2812, un message est «${N}terminated with a CR-LF (Carriage Return - Line Feed) pair${N}» (§2.3), et la grammaire finit par \`crlf = %x0D %x0A\`. Le §2.3.1 ajoute pourtant${N}: «${N}The current solution is to designate two characters, CR and LF, as message separators. Empty messages are silently ignored, which permits use of the sequence CR-LF between messages without extra problems.${N}» La RFC 1459 (§8, «${N}Current implementations${N}») relève, comme différence du serveur de 1993 avec son propre texte, la «${N}recognition that any LF or CR anywhere in a message marks the end of that message (instead of requiring CR-LF);${N}». Et ngircd 26.1${N}? Deux clients s'enregistrent avec \`nc\` sans \`-C\`${N}: carol termine ses lignes par \`\\n\` seul, dave par \`\\r\` seul.`,
    },
    {
      type: 'prediction',
      id: 'lf-cr-seuls',
      terminal: 'bash',
      commande: SEUL,
      placeholder: `carol et dave reçoivent-ils leur 001${N}?`,
      sortie: SORTIE_SEUL,
      surligner: ['001 carol', '001 dave'],
      explication: `ngircd 26.1 accepte les deux${N}: \`\\n\` seul et \`\\r\` seul terminent chacun un message, comme le décrit la RFC 1459. C'est **un** serveur réel, pas une règle${N}: la RFC 2812 garde \`\\r\\n\` dans sa grammaire, et le sujet ne dit rien.`,
      verif: { commande: SEUL, attendu: exacte(SORTIE_SEUL) },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Accepter un \`\\n\` seul est un **choix**, que le sujet ne tranche pas. Lecture stricte${N}: seul \`\\r\\n\` termine un message, comme dans la grammaire de la RFC 2812${N}; le test du sujet passe par \`nc -C\`, et un client IRC est censé envoyer \`\\r\\n\`. Lecture tolérante${N}: \`\\n\` ou \`\\r\` suffit, comme chez ngircd et dans la RFC 1459. Laquelle choisis-tu${N}? Avec elle, que se passe-t-il pour un correcteur qui oublie \`-C\`${N}? Et que fait ton serveur d'un \`\\r\` seul au milieu d'une ligne${N}? Les deux lectures se défendent${N}; ne pas savoir laquelle ton serveur applique ne se défend pas.`,
    },
    { type: 'titre', id: 'limite', texte: '512 octets' },
    {
      type: 'texte',
      texte: `La suite du §2.3${N}: «${N}these messages SHALL NOT exceed 512 characters in length, counting all characters including the trailing CR-LF. Thus, there are 510 characters maximum allowed for the command and its parameters. There is no provision for continuation of message lines.${N}» Pour le vérifier, un client s'enregistre, puis envoie \`PING :xxx…\`${N}: 510 octets avant \`\\r\\n\`, puis 511. Rien ne suit la ligne de 511 octets${N}: ngircd n'a pas d'autre ligne à lire quand il ferme. La dernière ligne vient du journal de ngircd.`,
    },
    {
      type: 'prediction',
      id: '510-511',
      terminal: 'bash',
      commande: LONG,
      placeholder: `Que répond ngircd à 510, puis à 511 octets${N}?`,
      sortie: SORTIE_LONG,
      surligner: ['PONG', 'ERROR :Request too long', '513 bytes (max. 512 expected)'],
      explication: `510 octets plus \`\\r\\n\`, soit 512${N}: ngircd 26.1 répond \`PONG\` (la commande coupe la ligne à 45 caractères). 511 plus \`\\r\\n\`, soit 513${N}: \`ERROR :Request too long\`, puis ngircd ferme la connexion. Son journal compte bien \`\\r\\n\` dans les 512. Fermer est **son** choix${N}: la RFC fixe la limite, pas ce qu'on fait au-delà. Le document Modern IRC (ircdocs) définit \`417\`, \`ERR_INPUTTOOLONG\`, \`"<client> :Input line was too long"\`, que ngircd 26.1 n'envoie pas. Et dans l'autre sens${N}: si ton serveur relaie à un canal un \`PRIVMSG\` de 510 octets, en ajoutant le préfixe de son auteur devant, combien d'octets envoie-t-il${N}?`,
      verif: { commande: LONG, attendu: exacte(SORTIE_LONG) },
    },
    { type: 'titre', id: 'numeriques', texte: 'Les réponses numériques' },
    {
      type: 'texte',
      texte: `RFC 2812, §2.4${N}: «${N}The numeric reply MUST be sent as one message consisting of the sender prefix, the three-digit numeric, and the target of the reply. A numeric reply is not allowed to originate from a client.${N}» Et au §5.2${N}: «${N}Error replies are found in the range from 400 to 599.${N}» Un client de ngircd 26.1 envoie un \`PRIVMSG\` avant d'avoir un pseudo, puis s'enregistre, puis envoie \`PRIVMSG\` seul, \`PRIVMSG alice\` sans texte, un \`PRIVMSG\` à \`personne\`, et \`FOO bar\`. La commande garde \`001\` et les réponses de 400 à 499.`,
    },
    {
      type: 'prediction',
      id: 'quatre-erreurs',
      terminal: 'bash',
      commande: NUMERIQUES,
      placeholder: `Quel destinataire pour chaque réponse${N}?`,
      sortie: SORTIE_NUMERIQUES,
      surligner: ['451 * :', '401 alice personne', '421 alice FOO'],
      explication: `Chaque ligne suit le §2.4${N}: le préfixe \`irc.banc.test\`, le numéro, puis le destinataire. Avant \`NICK\`, ngircd n'a pas de pseudo à mettre${N}: il met \`*\`. Ensuite viennent les paramètres que la RFC liste pour ce numéro (\`personne\` pour \`401\`, \`FOO\` pour \`421\`), et un \`trailing\` de texte. Les numéros et les paramètres suivent la RFC 2812, §5.2${N}; deux textes s'en écartent. Pour \`451\`, la RFC écrit \`":You have not registered"\` et ngircd \`Connection not registered\`${N}; pour \`401\`, la RFC écrit \`"<nickname> :No such nick/channel"\` et ngircd \`No such nick or channel name\`. Modern IRC le dit de \`421\`${N}: «${N}The text used in the last param of this message may vary.${N}» Un client se fie au numéro, pas au texte.`,
      verif: { commande: NUMERIQUES, attendu: exacte(SORTIE_NUMERIQUES) },
    },
    {
      type: 'texte',
      texte: `Pour les commandes du sujet, la RFC 2812 (§5) prévoit entre autres \`001\` à \`004\` à l'enregistrement, \`324\`, \`331\`, \`332\`, \`341\`, \`353\` et \`366\` pour les canaux, et parmi les erreurs \`401\`, \`403\`, \`404\`, \`411\`, \`412\`, \`421\`, \`431\` à \`433\`, \`441\` à \`443\`, \`451\`, \`461\`, \`462\`, \`464\`, \`471\` à \`473\`, \`475\` et \`482\`. Chaque commande du §3 en donne la liste complète, dans sa rubrique «${N}Numeric Replies${N}». Lesquels ton client de référence affiche-t-il, et lesquels ignore-t-il${N}?`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'tolerances', texte: 'Ce que ngircd tolère' },
    {
      type: 'texte',
      texte: `Cinq lignes après l'enregistrement d'alice${N}: \`ping :x y\` en minuscules, une ligne vide, une ligne de trois espaces, \`PRIVMSG  alice   :deux  espaces\` avec des espaces en trop, et \`privmsg ALICE :casse\`. La commande retire l'accueil et la fin. Combien de lignes reviennent${N}?`,
    },
    {
      type: 'prediction',
      id: 'tolerances-ngircd',
      terminal: 'bash',
      commande: TOLERANCES,
      placeholder: 'Une réponse par ligne envoyée, ou moins',
      sortie: SORTIE_TOLERANCES,
      surligner: ['PONG irc.banc.test :x y', '421 alice  :Unknown command', ':deux  espaces'],
      explication: `Quatre réponses pour cinq lignes. La ligne vide n'en a aucune${N}: «${N}Empty messages are silently ignored${N}» (§2.3.1). ngircd 26.1 accepte les commandes en minuscules, ce qu'aucune des deux RFC ne dit en toutes lettres. La ligne d'espaces reçoit \`421\` avec une commande vide (les deux espaces après \`alice\`)${N}: pour ngircd, ce n'est pas un message vide. Les espaces en trop entre paramètres passent, comme dans la RFC 1459 («${N}separated by one (or more) ASCII space character(s)${N}»), quand la RFC 2812 n'en prévoit qu'**un**${N}; dans le \`trailing\`, les deux espaces restent. Et \`ALICE\` désigne alice${N}: ngircd compare les pseudos sans tenir compte de la casse, ce que suppose la RFC 2812 (§2.2) quand elle fait de \`{}|^\` les minuscules de \`[]\\~\`. Chacun de ces cas est un comportement de ngircd, pas une exigence du sujet${N}: lesquels ton serveur reproduit-il, et pourquoi${N}?`,
      verif: { commande: TOLERANCES, attendu: exacte(SORTIE_TOLERANCES) },
    },
    { type: 'titre', id: 'ton-serveur', texte: 'Sur ton serveur' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Sur papier', texte: `Prends \`:alice!~alice@127.0.0.1 PRIVMSG alice ::)\` et \`:irc.banc.test 401 alice personne :No such nick or channel name\`. Marque le \`prefix\`, la \`command\`, chaque \`middle\` et le \`trailing\`, avec la grammaire du §2.3.1 sous les yeux. Combien de paramètres dans chacune${N}?` },
        { titre: 'Les cinq PRIVMSG', texte: `Envoie à ton serveur, avec \`nc -C\`, les cinq \`PRIVMSG\` de la première expérience. Compare avec ngircd ligne par ligne, et sache dire pour chaque écart lequel des deux suit la RFC.` },
        { titre: '510, 511, puis 600', texte: `Une ligne de 510 octets, puis de 511, puis de 600 suivie d'un \`PING\`. Que répond ton serveur${N}? Le \`PING\` reçoit-il son \`PONG\`${N}? Les autres clients sont-ils servis pendant ce temps${N}?` },
        { titre: 'Sans -C', texte: `Connecte un \`nc\` sans \`-C\` et enregistre-toi. Le résultat correspond-il au choix que tu as fait pour \`\\n\` seul${N}? Et avec \`printf 'NICK bob\\r' | nc\`${N}?` },
        { titre: 'Ton client de référence', texte: `Regarde ce qu'il envoie (irssi${N}: \`/rawlog\`, WeeChat${N}: le tampon \`irc_raw\`). Met-il un préfixe${N}? Termine-t-il ses lignes par \`\\r\\n\`${N}? Et ce que ton serveur lui renvoie suit-il le §2.4 (préfixe, numéro, destinataire)${N}?` },
      ],
    },
  ],
  verifie: [
    {
      question: `Longueur maximale d'un message IRC selon la RFC 2812, \`\\r\\n\` compris${N}?`,
      options: ['510 octets', '512 octets', '1024 octets'],
      bonne: 1,
      explication: `«${N}SHALL NOT exceed 512 characters in length, counting all characters including the trailing CR-LF${N}», soit 510 pour la commande et ses paramètres. ngircd 26.1 refuse 513.`,
      revoir: 'limite',
    },
    {
      question: `Dans \`:alice!~alice@127.0.0.1 PRIVMSG #banc :salut tout le monde\`, combien de paramètres${N}?`,
      options: ['Un', 'Cinq', 'Deux'],
      bonne: 2,
      explication: `\`alice!~alice@127.0.0.1\` est le préfixe, \`PRIVMSG\` la commande. Restent \`#banc\` (un \`middle\`) et \`salut tout le monde\` (le \`trailing\`, introduit par \`:\`, qui peut contenir des espaces).`,
      revoir: 'trailing',
    },
    {
      question: `Quels octets terminent la ligne envoyée par \`printf 'NICK alice\\r\\n' | nc -C 127.0.0.1 6667\`${N}?`,
      options: [`\`\\r\\n\``, `\`\\r\\r\\n\``, `\`\\n\` seul`],
      bonne: 0,
      explication: `«${N}Line feed characters that are already preceded with a carriage return (CR) are not translated.${N}» \`od -c\` le montre au banc.`,
      revoir: 'crlf',
    },
    {
      question: `ngircd 26.1 répond par un numérique à un client qui n'a pas encore envoyé \`NICK\`. Que met-il à la place du destinataire${N}?`,
      options: [`L'adresse IP du client`, `\`*\``, 'Rien, la place reste vide'],
      bonne: 1,
      explication: `\`:irc.banc.test 451 * :Connection not registered\`. La RFC exige un destinataire après le numéro (§2.4)${N}; sans pseudo connu, ngircd met \`*\`.`,
      revoir: 'numeriques',
    },
    {
      question: `Un client doit-il mettre un préfixe à ses messages, selon la RFC 2812${N}?`,
      options: [`Il ne devrait pas${N}; s'il en met un, ce ne peut être que son propre pseudo`, 'Oui, toujours le sien', 'Oui, celui du serveur'],
      bonne: 0,
      explication: `«${N}Clients SHOULD NOT use a prefix when sending a message${N}». ngircd 26.1 accepte \`:alice\` venant d'alice et refuse \`:bob\` par \`ERROR\`, sans la déconnecter.`,
      revoir: 'prefixe',
    },
  ],
  defi: `Ton correcteur envoie avec \`nc -C\` une ligne de 600 caractères, puis \`PING :encore\`. Il te demande que ton serveur réponde à la longue ligne par \`417\` (\`ERR_INPUTTOOLONG\`, «${N}Input line was too long${N}»), puis \`PONG\` au \`PING\`, sans fermer la connexion. Fais-le dans ton ircserv, sans IA, et chronomètre-toi.`,
  precedent: { slug: 'deconnexions-et-sigpipe', titre: 'Déconnexions et SIGPIPE' },
  suivant: { slug: 'messages-partiels-et-tampons', titre: 'Messages en morceaux et tampons' },
}
