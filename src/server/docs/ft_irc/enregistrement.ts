// Page « Enregistrement d'un client » : carte ft_irc, concept 7, §2.3 (commande avant l'enregistrement, mauvais PASS, pseudo pris ou invalide, irssi),
// §5.B.6 (mauvais PASS : RFC 464 face a ngircd, sans recommandation), annexe A (ref-entree, ref-erreurs, irssi-001, ecoute.py). Sorties de l'image amd64
// du banc (ngircd 26.1, irssi 1.2.3, netcat-openbsd 1.218, --network none). ngircd tourne sous nobody (ss -p ne le voit pas) : attendu sur la ligne
// « ready » de son journal, kill -0 a chaque tour, arrete puis attendu (kill $G; wait $G) en fin de commande. Chaque nc vers ngircd est sous timeout 5,
// son code affiche ; un chemin qui reussit finit par QUIT, un chemin que ngircd ferme (mauvais mot de passe) n'envoie rien apres la ligne qui le fait
// fermer (des octets non lus a la fermeture font une reinitialisation qui peut perdre la reponse, carte §5.A.10). La date de 003 est masquee.
// ecoute.py (annexe A) est un faux serveur a reponses ecrites d'avance : une connexion, aucune interpretation ; attendu sur son mot « ecoute ».
// Anti-corrige (§5.C) : aucun traitement de commande, ni machine a etats de l'enregistrement, ni verification du pseudo, ni ordre des controles,
// ni en code ni en prose ; ngircd et irssi sont observes, la RFC citee, et les choix restent des questions.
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

// Une connexion par appel : $2 part d'un coup ; seuls 001, les erreurs (4xx) et ERROR sont gardes.
const ESSAIE = `essaie() {
	printf "$2" | timeout 5 nc -C 127.0.0.1 6667 > recu; echo "-- $1 : nc -> $?"
	grep -a -E ' (001|4[0-9][0-9]) |^ERROR' recu | tr -d '\\r'
}`

const BIENVENUE = `${NGIRCD}
printf 'PASS secret\\nNICK alice\\nUSER alice 0 * :Alice\\nQUIT\\n' | timeout 5 nc -C 127.0.0.1 6667 > recu; echo "nc -> $?"
grep -a -E ' 00[1-4] ' recu | tr -d '\\r' | sed 's/started .*/started <date>/'
${ARRETE}`

const ORDRE = `${NGIRCD}
${ESSAIE}
essaie 'PASS USER NICK' 'PASS secret\\nUSER bob 0 * :Bob\\nNICK bob\\nQUIT\\n'
essaie 'NICK PASS USER' 'NICK carol\\nPASS secret\\nUSER carol 0 * :Carol\\n'
${ARRETE}`

const AVANT = `${NGIRCD}
printf 'JOIN #a\\nPASS secret\\nNICK erin\\nJOIN #a\\nPING :la\\nUSER erin 0 * :Erin\\nJOIN #a\\nQUIT\\n' | timeout 5 nc -C 127.0.0.1 6667 > recu; echo "nc -> $?"
grep -a -E ' (001|451) | JOIN ' recu | tr -d '\\r'
${ARRETE}`

const MAUVAIS_PASS = `${NGIRCD}
${ESSAIE}
essaie 'PASS faux' 'PASS faux\\nNICK bob\\nPING :avant\\nUSER bob 0 * :Bob\\n'
essaie 'sans PASS' 'NICK bob\\nUSER bob 0 * :Bob\\n'
essaie 'PASS faux puis PASS secret' 'PASS faux\\nPASS secret\\nNICK bob\\nUSER bob 0 * :Bob\\n'
${ARRETE}`

// alice reste connectee (nc lit une fifo) pendant que x essaie ses pseudos ; alice est attendue sur son 001, puis part avec QUIT.
const PSEUDOS = `${NGIRCD}
mkfifo entree
timeout 10 nc -C 127.0.0.1 6667 < entree > alice & A=$!
exec 3> entree
printf 'PASS secret\\nNICK alice\\nUSER alice 0 * :Alice\\n' >&3
until grep -q ' 001 ' alice 2>/dev/null; do kill -0 $A || exit 1; sleep 0.05; done
printf 'PASS secret\\nNICK alice\\nNICK ALICE\\nNICK 1abc\\nNICK unpseudotroplong\\nNICK x2\\nUSER x 0 * :X\\nQUIT\\n' | timeout 5 nc -C 127.0.0.1 6667 > x; echo "nc de x -> $?"
grep -a -E ' (001|4[0-9][0-9]) ' x | tr -d '\\r'
printf 'QUIT\\n' >&3; exec 3>&-; wait $A; echo "nc d'alice -> $?"
${ARRETE}`

// Faux serveur de la carte (annexe A, ecoute.py) : il lit jusqu'a USER, envoie un 001 et rien d'autre, puis lit jusqu'a MODE alice et s'arrete.
const IRSSI = `${NETTOIE}
cd "$(mktemp -d)" && cat > ecoute.py <<'EOF'
# Faux serveur a reponses ecrites d'avance (pas un serveur IRC) : accepte UNE connexion sur
# 127.0.0.1:6667, lit les lignes jusqu'a celle qui contient le premier motif, envoie la
# premiere reponse telle quelle, lit jusqu'au motif suivant, etc. Affiche les lignes recues (repr).
import socket, sys
etapes = [a.encode().decode("unicode_escape").encode("latin-1") for a in sys.argv[1:]]
s = socket.socket()
s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
s.bind(("127.0.0.1", 6667))
s.listen(1)
print("ecoute", flush=True)
c, _ = s.accept()
f = c.makefile("rb")
for i, e in enumerate(etapes):
    if i % 2:
        c.sendall(e)
        continue
    for l in iter(f.readline, b""):
        print(repr(l), flush=True)
        if e in l:
            break
EOF
export TERM=xterm HOME="$PWD"
timeout 12 python3 ecoute.py USER ':irc.banc.test 001 alice :Welcome alice\\r\\n' 'MODE alice' > recu & P=$!
until grep -q ecoute recu 2>/dev/null; do kill -0 $P || exit 1; sleep 0.05; done
script -qfc 'irssi --connect=127.0.0.1 --port=6667 --password=secret --nick=alice' /dev/null > /dev/null 2>&1 & C=$!
wait $P; echo "ecoute.py -> $?"; kill $C; wait $C
tail -n +2 recu`

const APRES = `${NGIRCD}
printf 'PASS secret\\nNICK alice\\nUSER alice\\nUSER alice 0 * :Alice\\nUSER alice 0 * :Alice\\nPASS secret\\nNICK\\nNICK alicia\\nQUIT\\n' | timeout 5 nc -C 127.0.0.1 6667 > recu; echo "nc -> $?"
grep -a -E ' (001|4[0-9][0-9]) | NICK ' recu | tr -d '\\r'
${ARRETE}`

const SORTIE_BIENVENUE = 'nc -> 0\n:irc.banc.test 001 alice :Welcome to the Internet Relay Network alice!~alice@127.0.0.1\n:irc.banc.test 002 alice :Your host is irc.banc.test, running version ngircd-26.1 (x86_64/pc/linux-gnu)\n:irc.banc.test 003 alice :This server has been started <date>\n:irc.banc.test 004 alice irc.banc.test ngircd-26.1 abBcCFiIoqrRswx abehiIklmMnoOPqQrRstvVz'
const SORTIE_ORDRE = '-- PASS USER NICK : nc -> 0\n:irc.banc.test 001 bob :Welcome to the Internet Relay Network bob!~bob@127.0.0.1\nERROR :Closing connection\n-- NICK PASS USER : nc -> 0\n:irc.banc.test 462 carol :Connection already registered\nERROR :Access denied: Bad password?'
const SORTIE_AVANT = 'nc -> 0\n:irc.banc.test 451 * :Connection not registered\n:irc.banc.test 451 erin :Connection not registered\n:irc.banc.test 451 erin :Connection not registered\n:irc.banc.test 001 erin :Welcome to the Internet Relay Network erin!~erin@127.0.0.1\n:erin!~erin@127.0.0.1 JOIN :#a'
const SORTIE_MAUVAIS_PASS = '-- PASS faux : nc -> 0\n:irc.banc.test 451 bob :Connection not registered\nERROR :Access denied: Bad password?\n-- sans PASS : nc -> 0\nERROR :Access denied: Bad password?\n-- PASS faux puis PASS secret : nc -> 0\n:irc.banc.test 462 * :Connection already registered\nERROR :Access denied: Bad password?'
const SORTIE_PSEUDOS = "nc de x -> 0\n:irc.banc.test 433 * alice :Nickname already in use\n:irc.banc.test 433 * ALICE :Nickname already in use\n:irc.banc.test 432 * 1abc :Erroneous nickname\n:irc.banc.test 432 * unpseudotroplong :Nickname too long, max. 9 characters\n:irc.banc.test 001 x2 :Welcome to the Internet Relay Network x2!~x@127.0.0.1\nnc d'alice -> 0"
const SORTIE_IRSSI = "ecoute.py -> 0\nb'CAP LS\\r\\n'\nb'PASS secret\\r\\n'\nb'NICK alice\\r\\n'\nb'USER root root 127.0.0.1 :root\\r\\n'\nb'MODE alice +i\\r\\n'"
const SORTIE_APRES = 'nc -> 0\n:irc.banc.test 461 alice USER :Syntax error\n:irc.banc.test 001 alice :Welcome to the Internet Relay Network alice!~alice@127.0.0.1\n:irc.banc.test 462 alice :Connection already registered\n:irc.banc.test 462 alice :Connection already registered\n:irc.banc.test 461 alice NICK :Syntax error\n:alice!~alice@127.0.0.1 NICK :alicia'

export const enregistrement: DocsPage = {
  projet: 'ft_irc',
  slug: 'enregistrement',
  titre: "Enregistrement d'un client",
  intro: `Après cette page, tu sauras ce que la RFC 2812 attend de \`PASS\`, \`NICK\` et \`USER\`, ce que ngircd 26.1 répond quand l'ordre change, quand une commande arrive trop tôt, quand le mot de passe est faux ou le pseudo pris, et ce qui suffit à irssi pour se croire connecté.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'protocole-irc', titre: 'Le protocole IRC' },
  mans: ['man 1 nc', 'man 1 script'],
  comprendre: [
    { type: 'titre', id: 'trois-commandes', texte: 'Trois commandes, puis 001' },
    {
      type: 'texte',
      texte: `Le sujet en dit deux choses. Le mot de passe passé à \`ircserv\` «${N}will be needed by any IRC client that tries to connect to your server${N}», et avec ton client de référence «${N}You must be able to authenticate, set a nickname, a username${N}». Le reste vient de la RFC 2812, §3.1${N}: «${N}A "PASS" command is not required for a client connection to be registered, but it MUST precede the latter of the NICK/USER combination${N}». Elle recommande l'ordre \`PASS\`, \`NICK\`, \`USER\`, puis${N}: «${N}Upon success, the client will receive an RPL_WELCOME (for users) or RPL_YOURESERVICE (for services) message indicating that the connection is now registered${N}», et «${N}The reply message MUST contain the full client identifier upon which it was registered.${N}» Note l'écart${N}: pour la RFC, \`PASS\` est facultatif${N}; pour le sujet, il ne l'est pas.`,
    },
    {
      type: 'texte',
      texte: `Les trois commandes, §3.1.1 à §3.1.3${N}: \`PASS <password>\`, \`NICK <nickname>\`, \`USER <user> <mode> <unused> <realname>\`, où «${N}The <realname> may contain space characters.${N}» C'est donc un \`trailing\` (page [Le protocole IRC](/comprendre/ft_irc/protocole-irc)), comme dans l'exemple de la RFC, \`USER guest 0 * :Ronnie Reagan\`. La RFC 1459 (§4.1.3) avait une autre forme, \`<username> <hostname> <servername> <realname>\`${N}: même nombre de paramètres, autre sens pour les deux du milieu. Les deux formes circulent encore, tu verras celle d'irssi plus bas. Ici, ngircd 26.1 tourne sur \`127.0.0.1:6667\`, mot de passe \`secret\`${N}; alice envoie les trois commandes dans l'ordre recommandé, puis \`QUIT\`. La commande garde \`001\` à \`004\` et masque la date de \`003\`.`,
    },
    {
      type: 'prediction',
      id: 'bienvenue',
      terminal: 'bash',
      commande: BIENVENUE,
      placeholder: `Que contient la ligne 001${N}?`,
      sortie: SORTIE_BIENVENUE,
      surligner: ['001 alice', 'alice!~alice@127.0.0.1'],
      explication: `La RFC 2812, §5.1${N}: «${N}The server sends Replies 001 to 004 to a user upon successful registration.${N}» \`001\` est \`RPL_WELCOME\`, \`"Welcome to the Internet Relay Network <nick>!<user>@<host>"\`${N}: l'identifiant complet que demande le §3.1. Le \`~\` devant \`alice\` est la marque de ngircd pour un nom d'utilisateur qu'aucun service n'a confirmé. \`002\` donne le nom et la version du serveur, \`004\` les mêmes puis les modes d'utilisateur et de canal qu'il connaît. Écart${N}: la RFC écrit \`003\` «${N}This server was created <date>${N}», ngircd «${N}This server has been started${N}». Après \`004\`, ngircd envoie encore une douzaine de lignes (\`005\`, \`251\` à \`266\`, le message du jour), que la page [Vue d'ensemble](/comprendre/ft_irc/vue-ensemble) a montrées. Lesquelles ton serveur enverra-t-il, et pourquoi celles-là${N}?`,
      verif: { commande: BIENVENUE, attendu: exacte(SORTIE_BIENVENUE) },
    },
    { type: 'titre', id: 'ordre', texte: 'Dans quel ordre' },
    {
      type: 'texte',
      texte: `La RFC 2812 se lit de deux façons. Au §3.1, \`PASS\` «${N}MUST precede the latter of the NICK/USER combination${N}»${N}: avant la dernière des deux, donc \`NICK\`, \`PASS\`, \`USER\` est permis à la lettre. Au §3.1.1${N}: «${N}Currently this requires that user send a PASS command before sending the NICK/USER combination.${N}» Et rien n'impose \`NICK\` avant \`USER\`. Deux clients essaient deux ordres sur ngircd 26.1${N}: bob envoie \`PASS\`, \`USER\`, \`NICK\`${N}; carol envoie \`NICK\`, \`PASS\`, \`USER\`. Chaque connexion part d'un coup${N}; la commande garde \`001\`, les erreurs et \`ERROR\`, et \`nc -> 0\` dit que ngircd a fermé lui-même la connexion.`,
    },
    {
      type: 'prediction',
      id: 'deux-ordres',
      terminal: 'bash',
      commande: ORDRE,
      placeholder: `bob et carol sont-ils enregistrés${N}?`,
      sortie: SORTIE_ORDRE,
      surligner: ['001 bob', '462 carol', 'ERROR :Access denied'],
      explication: `bob est enregistré${N}: pour ngircd, \`USER\` peut venir avant \`NICK\` (son \`ERROR :Closing connection\` répond à \`QUIT\`). carol ne l'est pas. ngircd refuse son \`PASS\` arrivé après \`NICK\` par \`462\`, «${N}Connection already registered${N}», alors que carol n'a pas reçu de \`001\`${N}; puis, à \`USER\`, il la juge sans mot de passe et ferme. **Écart**${N}: dans la RFC, \`462\` (\`ERR_ALREADYREGISTRED\`, \`":Unauthorized command (already registered)"\`) vise un client qui «${N}tries to change part of the registered details${N}», et l'ordre de carol suit le §3.1 à la lettre. ngircd applique la lecture stricte du §3.1.1. Les deux se défendent. Quels ordres ton serveur accepte-t-il${N}? Que doit-il savoir d'un client entre sa connexion et son \`001\`${N}? Le client de référence, lui, envoie les trois dans un seul ordre${N}: lequel${N}?`,
      verif: { commande: ORDRE, attendu: exacte(SORTIE_ORDRE) },
    },
    { type: 'titre', id: 'avant-001', texte: 'Une commande avant 001' },
    {
      type: 'texte',
      texte: `Un client peut envoyer n'importe quoi avant d'avoir fini. La RFC 2812 prévoit \`451\`, \`ERR_NOTREGISTERED\`, \`":You have not registered"\`${N}: «${N}Returned by the server to indicate that the client MUST be registered before the server will allow it to be parsed in detail.${N}» Sur ngircd 26.1, erin envoie \`JOIN #a\` avant tout, puis \`PASS\`, puis \`NICK\`, puis \`JOIN #a\` et \`PING :la\`, puis \`USER\`, puis \`JOIN #a\` une dernière fois. La commande garde \`001\`, \`451\` et les \`JOIN\` renvoyés.`,
    },
    {
      type: 'prediction',
      id: 'trop-tot',
      terminal: 'bash',
      commande: AVANT,
      placeholder: `Combien de 451, et pour qui${N}?`,
      sortie: SORTIE_AVANT,
      surligner: ['451 * :', '451 erin', 'JOIN :#a'],
      explication: `Trois \`451\`${N}: le premier \`JOIN\`, le deuxième, et le \`PING\`. Le destinataire change${N}: \`*\` tant que ngircd ne connaît pas de pseudo, \`erin\` dès qu'il a reçu \`NICK\`. Un pseudo ne suffit donc pas${N}: erin n'est pas enregistrée tant que \`USER\` n'est pas arrivé. Après \`001\`, le même \`JOIN #a\` passe (les \`353\` et \`366\` qui le suivent ne sont pas affichés). ngircd refuse aussi \`PING\` avant l'enregistrement. \`451\` n'apparaît dans la liste d'aucune commande de la RFC 2812${N}: c'est sa définition générale (§5.2) qui s'applique. Pour \`PING\`, la RFC demande un \`PONG\` «${N}as soon as possible${N}» (§3.7.2), sans parler d'enregistrement. Le texte de \`451\` est celui de ngircd, pas celui de la RFC. Quelles commandes ton serveur accepte-t-il avant \`001\`${N}? Et \`QUIT\`${N}? Et \`CAP\`, qu'irssi envoie en premier (plus bas)${N}?`,
      verif: { commande: AVANT, attendu: exacte(SORTIE_AVANT) },
    },
    { type: 'titre', id: 'mot-de-passe', texte: 'Un mauvais PASS' },
    {
      type: 'texte',
      texte: `La page [Vue d'ensemble](/comprendre/ft_irc/vue-ensemble) a montré la réponse de ngircd 26.1 à \`PASS faux\`${N}: une ligne \`ERROR\`, puis la fermeture. Reste à voir **quand** elle arrive. bob envoie \`PASS faux\`, \`NICK\`, un \`PING\`, puis \`USER\`${N}; un deuxième bob n'envoie pas de \`PASS\`${N}; un troisième envoie \`PASS faux\` puis \`PASS secret\`. Aucun des trois n'envoie rien après \`USER\`, pas même \`QUIT\`. La RFC 1459 (§4.1.1) prévoyait le troisième cas${N}: «${N}It is possible to send multiple PASS commands before registering but only the last one sent is used for verification and it may not be changed once registered.${N}» La RFC 2812 a retiré cette phrase.`,
    },
    {
      type: 'prediction',
      id: 'mauvais-pass',
      terminal: 'bash',
      commande: MAUVAIS_PASS,
      placeholder: `À quelle ligne ngircd répond-il ERROR${N}?`,
      sortie: SORTIE_MAUVAIS_PASS,
      surligner: ['451 bob', '462 * :', 'ERROR :Access denied: Bad password?'],
      explication: `Dans le premier cas, \`PASS faux\` ne reçoit rien${N}: le \`PING\` qui suit reçoit encore \`451\`, et \`ERROR\` n'arrive qu'à \`USER\`, suivi de la fermeture. ngircd 26.1 ne juge le mot de passe qu'au moment où l'enregistrement se termine. Sans \`PASS\`, même fin, au même moment. Le second \`PASS\` reçoit \`462\` et le premier reste${N}: ngircd n'applique pas la règle de la RFC 1459. Ni \`ERROR\` ni la fermeture ne sont des numériques${N}; voir l'encadré.`,
      verif: { commande: MAUVAIS_PASS, attendu: exacte(SORTIE_MAUVAIS_PASS) },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Deux lectures, et le sujet ne tranche pas. La RFC 2812 prévoit \`464\`, \`ERR_PASSWDMISMATCH\`, \`":Password incorrect"\`, «${N}Returned to indicate a failed attempt at registering a connection for which a password was required and was either not given or incorrect.${N}», sans dire si la connexion reste ouverte ensuite. ngircd 26.1 n'envoie pas \`464\`${N}: il envoie \`ERROR\` et ferme. Questions pour ton serveur${N}: à quel moment juges-tu le mot de passe, à \`PASS\` ou à la fin de l'enregistrement${N}? Le client a-t-il une seconde chance${N}? Que fais-tu d'un client qui n'envoie jamais \`PASS\`${N}? Et qu'affiche ton client de référence dans chaque cas${N}? Teste-le avant de choisir, et sache défendre ton choix.`,
    },
    { type: 'titre', id: 'pseudo', texte: 'Pseudo pris, pseudo invalide' },
    {
      type: 'texte',
      texte: `La RFC 2812 (§2.3.1) définit un pseudo${N}: \`nickname = ( letter / special ) *8( letter / digit / special / "-" )\`, avec \`special = %x5B-60 / %x7B-7D\`, soit les crochets, l'antislash, l'accent grave, le souligné, l'accent circonflexe, les accolades et la barre verticale. Elle prévoit deux refus${N}: \`432\`, \`ERR_ERRONEUSNICKNAME\`, \`"<nick> :Erroneous nickname"\`, et \`433\`, \`ERR_NICKNAMEINUSE\`, \`"<nick> :Nickname is already in use"\`. alice est connectée à ngircd 26.1 et y reste. x arrive et essaie \`alice\`, \`ALICE\`, \`1abc\` et \`unpseudotroplong\`, puis \`x2\`, et termine par \`USER\`.`,
    },
    {
      type: 'prediction',
      id: 'pseudos',
      terminal: 'bash',
      commande: PSEUDOS,
      placeholder: `Quels pseudos ngircd refuse-t-il, et x est-il encore là à la fin${N}?`,
      sortie: SORTIE_PSEUDOS,
      surligner: ['433 * ALICE', '432 * 1abc', '001 x2'],
      explication: `\`ALICE\` est refusé comme \`alice\`${N}: ngircd compare les pseudos sans la casse (page [Le protocole IRC](/comprendre/ft_irc/protocole-irc)). \`1abc\` commence par un chiffre, ce que la grammaire n'admet pas. \`unpseudotroplong\` a 16 caractères pour 9 au plus${N}: même numéro, autre texte, propre à ngircd. Aucun refus ne ferme la connexion${N}: x essaie encore, et \`x2\` est accepté. Comme le premier \`451\`, tant qu'aucun pseudo n'est accepté, chaque refus porte \`*\` pour destinataire. Écart de texte${N}: «${N}Nickname already in use${N}» pour «${N}Nickname is already in use${N}». Que fait ton serveur de \`NICK alice\` envoyé par alice elle-même${N}? D'un pseudo de 200 caractères${N}? Et si deux clients demandent le même pseudo libre presque en même temps${N}?`,
      verif: { commande: PSEUDOS, attendu: exacte(SORTIE_PSEUDOS) },
    },
    { type: 'titre', id: 'client-connecte', texte: `Ce qui fait qu'un client se croit connecté` },
    {
      type: 'texte',
      texte: `Côté client, quelle ligne compte${N}? Pour le savoir, irssi 1.2.3 se connecte à un faux serveur, \`ecoute.py\`, à réponses écrites d'avance${N}: il accepte **une** connexion, n'interprète rien, affiche chaque ligne reçue et répond quand un motif arrive. Ici, il attend la ligne qui contient \`USER\`, envoie une seule ligne, \`:irc.banc.test 001 alice :Welcome alice\`, puis attend une ligne qui contient \`MODE alice\`${N}: il ne s'arrête que si irssi l'envoie. Pas de \`002\` à \`004\`, pas de message du jour, et un texte de bienvenue sans l'identifiant complet que demande la RFC. irssi tourne dans un pseudo-terminal (\`script\`), et la commande l'arrête quand \`ecoute.py\` a fini.`,
    },
    {
      type: 'prediction',
      id: 'irssi-001',
      terminal: 'bash',
      commande: IRSSI,
      placeholder: `Quelles lignes irssi envoie-t-il avant 001, et dans quel ordre${N}?`,
      sortie: SORTIE_IRSSI,
      surligner: ["b'CAP LS\\r\\n'", "b'MODE alice +i\\r\\n'"],
      explication: `Quatre lignes avant \`001\`. La première, \`CAP LS\`, vient d'IRCv3 (négociation de capacités)${N}: ni le sujet ni la RFC 2812 n'en parlent, et irssi n'a reçu aucune réponse à \`CAP\`. \`USER root root 127.0.0.1 :root\` est la forme de la RFC 1459${N}; \`root\` est le compte du conteneur. Puis, dès \`001\`, irssi envoie \`MODE alice +i\`${N}: il se considère connecté, sans \`002\` à \`004\` ni rien d'autre. Pour irssi 1.2.3, c'est donc \`001\` qui fait la connexion. Ce qu'il fait d'un \`005\` absent ou d'un message du jour manquant n'est pas montré ici, et rien n'est dit de WeeChat. Si ton serveur envoie \`001\` à un client dont le mot de passe est faux, que croit ce client${N}? Si \`001\` porte un autre pseudo que celui de \`NICK\`${N}? Et \`MODE alice +i\`, un mode **utilisateur**, que ton serveur en fait-il${N}?`,
      verif: { commande: IRSSI, attendu: exacte(SORTIE_IRSSI) },
    },
  ],
  essaie: [
    { type: 'titre', id: 'apres', texte: 'Après 001' },
    {
      type: 'texte',
      texte: `L'enregistrement fini, les mêmes commandes reviennent-elles${N}? Sur ngircd 26.1, alice envoie \`USER alice\` incomplet, puis les trois commandes, puis un deuxième \`USER\`, un deuxième \`PASS\`, un \`NICK\` sans paramètre et \`NICK alicia\`. La commande garde \`001\`, les erreurs et les lignes \`NICK\`. Prédis chaque ligne avant de lancer.`,
    },
    {
      type: 'prediction',
      id: 'apres-001',
      terminal: 'bash',
      commande: APRES,
      placeholder: 'Une réponse par commande, ou moins',
      sortie: SORTIE_APRES,
      surligner: ['461 alice USER', '462 alice', '461 alice NICK', 'NICK :alicia'],
      explication: `ngircd 26.1 répond \`461\` à \`USER alice\`, sans ses quatre paramètres${N}: la RFC le prévoit (\`ERR_NEEDMOREPARAMS\`), avec un autre texte. Le deuxième \`USER\` et le deuxième \`PASS\` reçoivent \`462\`, le cas exact de la RFC. \`NICK\` sans paramètre reçoit \`461\`${N}; **écart**${N}: la RFC 2812 prévoit \`431\`, \`ERR_NONICKNAMEGIVEN\`, \`":No nickname given"\`. \`NICK alicia\`, enfin, ne reçoit pas de numérique mais un message, au préfixe de l'**ancien** pseudo, comme l'exemple du §3.1.2${N}: \`:WiZ!jto@tolsun.oulu.fi NICK Kilroy\`. Qui d'autre que l'intéressée doit recevoir cette ligne${N}? La page [Canaux et messages](/comprendre/ft_irc/canaux-et-messages) pose la question des voisins.`,
      verif: { commande: APRES, attendu: exacte(SORTIE_APRES) },
    },
    { type: 'titre', id: 'ton-serveur', texte: 'Sur ton serveur' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Les ordres', texte: `Avec \`nc -C\`, rejoue les ordres de bob et de carol, puis \`USER\` seul suivi de \`QUIT\`. Compare avec ngircd et sache dire, pour chaque écart, quelle lecture de la RFC ton serveur suit.` },
        { titre: 'Le mot de passe', texte: `\`PASS faux\`, pas de \`PASS\`, deux \`PASS\`. Que reçoit le client, et quand${N}? Refais les trois avec ton client de référence, mot de passe faux${N}: que t'affiche-t-il${N}?` },
        { titre: 'Les pseudos', texte: `Deux \`nc -C\` en même temps${N}: le second demande le pseudo du premier, en majuscules, puis un pseudo de 10 caractères, puis un pseudo valide. Le second est-il encore connecté${N}? Le premier a-t-il vu quelque chose${N}?` },
        { titre: 'Le client muet', texte: `Connecte un \`nc\` et n'envoie rien, ou seulement \`NICK bob\`. Combien de temps reste-t-il connecté, et que garde ton serveur pour lui pendant ce temps${N}? Un autre client peut-il prendre \`bob\`${N}?` },
        { titre: 'Ton client de référence', texte: `Ouvre son journal brut (irssi${N}: \`/rawlog\`, WeeChat${N}: le tampon \`irc_raw\`). Quelles lignes envoie-t-il avant \`001\`${N}? Que fait ton serveur de chacune${N}?` },
      ],
    },
  ],
  verifie: [
    {
      question: `Quelle réponse dit au client que son enregistrement a réussi${N}?`,
      options: ['`004`', '`001`', '`376`, la fin du message du jour'],
      bonne: 1,
      explication: `\`001\`, \`RPL_WELCOME\`, avec l'identifiant complet \`<nick>!<user>@<host>\` (RFC 2812, §3.1 et §5.1). irssi 1.2.3 se croit connecté dès \`001\`, sans \`002\` à \`004\`.`,
      revoir: 'trois-commandes',
    },
    {
      question: `Un client envoie \`NICK erin\` puis \`JOIN #a\`, sans \`USER\`. Quel numéro prévoit la RFC 2812${N}?`,
      options: ['`451`', '`403`', 'Aucun, le `JOIN` passe'],
      bonne: 0,
      explication: `\`451\`, \`ERR_NOTREGISTERED\`${N}: \`NICK\` seul n'enregistre pas. ngircd 26.1 répond \`451 erin :Connection not registered\`.`,
      revoir: 'avant-001',
    },
    {
      question: `\`NICK alice\` alors qu'alice est déjà connectée${N}: ngircd 26.1 ferme-t-il la connexion${N}?`,
      options: [`Oui, avec \`ERROR\``, `Non${N}: \`433\`, et le client peut essayer un autre pseudo`, `Non, il accepte et renomme l'ancienne alice`],
      bonne: 1,
      explication: `\`433 * alice :Nickname already in use\`, puis \`NICK x2\` passe sur la même connexion. Même réponse pour \`ALICE\`.`,
      revoir: 'pseudo',
    },
    {
      question: `ngircd 26.1 envoie-t-il \`464\` pour un mauvais mot de passe${N}?`,
      options: [`Oui, puis il ferme`, `Oui, et la connexion reste ouverte`, `Non${N}: \`ERROR\`, puis il ferme, au moment où l'enregistrement se termine`],
      bonne: 2,
      explication: `\`ERROR :Access denied: Bad password?\`, sans numérique, quand l'enregistrement se termine. La RFC 2812 prévoit \`464\`${N}; les deux lectures se défendent.`,
      revoir: 'mot-de-passe',
    },
    {
      question: `\`NICK carol\`, \`PASS secret\`, \`USER carol 0 * :Carol\`${N}: que dit le §3.1 de la RFC 2812, et que fait ngircd 26.1${N}?`,
      options: [`La RFC le permet (\`PASS\` avant la dernière des deux)${N}; ngircd le refuse`, 'La RFC et ngircd le refusent', 'La RFC et ngircd le permettent'],
      bonne: 0,
      explication: `«${N}it MUST precede the latter of the NICK/USER combination${N}». ngircd suit la lecture du §3.1.1${N}: \`462\` au \`PASS\`, puis \`ERROR\` à \`USER\`.`,
      revoir: 'ordre',
    },
  ],
  defi: `Ton correcteur te demande que ton serveur refuse par \`432\` tout pseudo de plus de 9 caractères, sans fermer la connexion, et qu'il accepte ensuite un pseudo valide sur la même connexion. Fais-le dans ton ircserv, sans IA, et chronomètre-toi.`,
  precedent: { slug: 'messages-partiels-et-tampons', titre: 'Messages en morceaux et tampons' },
  suivant: { slug: 'canaux-et-messages', titre: 'Canaux et messages' },
}
