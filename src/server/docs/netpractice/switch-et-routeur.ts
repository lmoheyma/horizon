// Page « Switch et routeur » : matiere dans docs/ressources/netpractice-carte.md, concept 7, §2.3 (lignes switch contre routeur, le routeur doit relayer, adresse deja prise), §5.A.6, §5.B.1, §5.C, Annexe A (scripts SW et RB).
// Les sorties testees ici sont celles du banc (Ubuntu 22.04, iproute2 5.15, bc 1.07.1) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier), interfaces dummy, veth et bridge creees dans la commande meme, dans le seul namespace du conteneur.
// Le banc tourne sans SYS_ADMIN : `ip netns` y echoue. Les demonstrations a plusieurs machines (ping a travers un switch, doublon d'adresse, relais du routeur) sont en `verif: null` ; leurs sorties sont celles de la carte (Annexe A, switch.sh et routage-b.sh, lances par l'auteur de la carte avec SYS_ADMIN), etiquetees comme telles.
// Anti-corrige (carte 5.C) : reseaux jouets RFC 1918 seulement ; les regles de l'interface (switch traverse sans controle, router qui relaie toujours, doublon) sont lues dans son code, pas testees : la page dit « d'apres l'interface ».
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const BRIDGE = `ip link add br0 type bridge && ip link set br0 up
for i in 1 2 3 4; do ip link add p$i type veth peer name e$i && ip link set p$i master br0 && ip link set p$i up; done
ip -4 addr show dev br0 | wc -l
ip -br link show master br0 | cut -d@ -f1 | tr '\\n' ' '; echo`

const SW_PINGS = `p() { ip netns exec "$1" ping -n -c1 -W1 "$2" >/tmp/p 2>&1; echo "ping $1 -> $2 : exit $? : $(grep -oE '[0-9]+ received|Network is unreachable' /tmp/p | head -1)"; }
p H1 192.168.3.12
p H1 10.4.4.13`

const VUE_H1 = `ip link add e0 type dummy && ip link set e0 up && ip addr add 192.168.3.11/24 dev e0
ip -4 route
ip route get 192.168.3.12 | head -1
ip route get 10.4.4.13 2>&1; echo "exit $?"`

const DOUBLON = `ip -n H4 addr add 192.168.3.12/24 dev e0
ip netns exec H4 arping -D -c 2 -w 3 -I e0 192.168.3.12 >/dev/null; echo "arping -D (detection de doublon) depuis H4 : exit $?"`

const ROUTEUR = `ip link add r1 type dummy && ip link set r1 up && ip addr add 192.168.1.1/24 dev r1
ip link add r2 type dummy && ip link set r2 up && ip addr add 172.16.2.1/24 dev r2
ip -4 route
ip route get 192.168.1.10 | head -1
ip route get 172.16.2.20 | head -1`

const RELAIS = `ip netns exec R sysctl -qw net.ipv4.ip_forward=1; p A 172.16.2.20
ip netns exec R sysctl -qw net.ipv4.ip_forward=0; p A 172.16.2.20`

const EX_TROIS = `for i in 1 2 3; do ip link add r$i type dummy && ip link set r$i up; done
ip addr add 10.1.0.1/24 dev r1; ip addr add 10.2.0.1/24 dev r2; ip addr add 10.3.0.1/24 dev r3
ip -4 route | wc -l
ip route get 10.3.0.50 | head -1`

const EX_BC25 = `echo '11 - 11 % 128; 100 - 100 % 128; 200 - 200 % 128' | bc`

const EX_MASQUE = `ip link add e0 type dummy && ip link set e0 up && ip addr add 192.168.3.11/25 dev e0
ip route get 192.168.3.100 2>&1 | head -1
ip route get 192.168.3.200 2>&1 | head -1`

const EX_PLACE = `echo '2^(32-30) - 2' | bc`

export const switchEtRouteur: DocsPage = {
  projet: 'netpractice',
  slug: 'switch-et-routeur',
  titre: 'Switch et routeur',
  intro: `Après cette page, tu sauras dire ce qu'un **switch** relie et ce qu'un **router** relie, pourquoi l'un n'a aucune adresse IP et l'autre en a une par réseau, ce que voit une machine quand on lui donne une adresse, et ce qui se passe quand deux machines prennent la même.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'decouper-en-sous-reseaux', titre: 'Découper en sous-réseaux' },
  mans: ['man 8 ip-link', 'man 8 ip-address', 'man 8 ip-route'],
  comprendre: [
    { type: 'titre', id: 'switch', texte: `Un switch relie un même réseau` },
    {
      type: 'texte',
      texte: `Un **switch** est une boîte à plusieurs prises. Il fait passer ce qui arrive sur une prise vers les autres, sans lire les adresses IP${N}: il travaille sur la couche en dessous (la couche 2, liaison). Pour relier des machines, il n'a donc **besoin d'aucune adresse IP**. Sous Linux, un switch se simule avec un **bridge**${N}: une interface virtuelle à laquelle on branche d'autres interfaces comme sur des prises. Dans le banc, on crée un bridge et on y branche quatre câbles virtuels (des paires \`veth\`). Avant de lancer${N}: quelle adresse IP aura le bridge${N}?`,
    },
    {
      type: 'prediction',
      id: 'bridge-sans-ip',
      terminal: 'bash',
      commande: BRIDGE,
      placeholder: "Nombre de lignes d'adresse de br0, puis ses prises",
      sortie: '0\np1 p2 p3 p4',
      surligner: ['0'],
      explication: `\`ip -4 addr show dev br0\` ne rend aucune ligne (0)${N}: le bridge n'a aucune adresse IPv4, et ses quatre prises \`p1\` à \`p4\` sont bien branchées. Personne ne lui en a donné, et il n'en a pas besoin pour faire passer les trames d'une prise à l'autre. D'après l'interface de NetPractice (règle lue, pas testée), un switch fait de même${N}: il transmet le paquet à toutes ses connexions sans contrôle (fin d'un message de l'interface${N}: «${N}… pass to all connections${N}»).`,
      verif: { commande: BRIDGE, attendu: '(?<![\\s\\S])0\\np1 p2 p3 p4\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Branche des machines. Trois machines \`H1\` à \`H3\` sur ce switch${N}: \`H1\` en \`192.168.3.11/24\`, \`H2\` en \`192.168.3.12/24\`, \`H3\` en \`10.4.4.13/24\`. Toutes trois sont sur le **même** switch. \`H1\` peut-elle joindre \`H2\`${N}? Et \`H3\`${N}?`,
    },
    {
      type: 'prediction',
      id: 'sw-pings',
      terminal: 'bash',
      commande: SW_PINGS,
      placeholder: 'Deux pings depuis H1',
      sortie: 'ping H1 -> 192.168.3.12 : exit 0 : 1 received\nping H1 -> 10.4.4.13 : exit 2 : Network is unreachable',
      surligner: ['1 received', 'Network is unreachable'],
      explication: `\`H1\` et \`H2\` sont dans le même réseau (\`192.168.3.0/24\`)${N}: le ping passe par le switch et revient. \`H3\` est branchée sur le même switch, au bout d'un câble identique, et pourtant \`H1\` ne lui envoie **rien**${N}: \`10.4.4.13\` n'est pas dans son réseau, et elle n'a aucune route pour y aller. Le câble ne suffit pas${N}: un switch relie des machines d'un **même** réseau IP.`,
      verif: null,
      noteVerif: `Banc sans SYS_ADMIN${N}: \`ip netns\` (une machine par namespace) n'y marche pas. Sortie de la carte (Annexe A, \`switch.sh\`, lancé par l'auteur de la carte avec \`--cap-add SYS_ADMIN\`)${N}: un bridge \`br0\` dans un namespace \`S\`, quatre namespaces \`H1\` à \`H4\` reliés par des paires veth, trois passages identiques.`,
    },

    { type: 'titre', id: 'vue-machine', texte: `Ce que voit une machine` },
    {
      type: 'texte',
      texte: `Pourquoi \`H1\` refuse-t-elle d'envoyer vers \`H3\`${N}? La réponse est dans \`H1\` elle-même, et elle tient dans une seule machine${N}: le banc peut la montrer. On donne à une interface l'adresse de \`H1\`, puis on demande au noyau ce qu'il ferait pour \`H2\` et pour \`H3\`. Prédis les trois réponses${N}:`,
    },
    {
      type: 'prediction',
      id: 'vue-h1',
      terminal: 'bash',
      commande: VUE_H1,
      placeholder: 'La table, puis deux décisions',
      sortie: '192.168.3.0/24 dev e0 proto kernel scope link src 192.168.3.11 \n192.168.3.12 dev e0 src 192.168.3.11 uid 0 \nRTNETLINK answers: Network is unreachable\nexit 2',
      surligner: ['192.168.3.0/24 dev e0', 'Network is unreachable'],
      explication: `Donner une adresse et un masque à une interface crée **une route**${N}: \`192.168.3.0/24 dev e0\`, «${N}ce réseau est au bout de \`e0\`${N}». Le noyau l'a calculée seul, avec le ET de la [page sur le réseau et le broadcast](/comprendre/netpractice/reseau-broadcast-hotes). \`192.168.3.12\` est dans ce réseau${N}: envoi direct par \`e0\`, sans intermédiaire. \`10.4.4.13\` n'est dans aucun réseau connu${N}: refus immédiat, avant même d'envoyer. C'est ce qu'a dit \`H1\` sur le switch.`,
      verif: { commande: VUE_H1, attendu: '(?<![\\s\\S])192\\.168\\.3\\.0/24 dev e0 proto kernel scope link src 192\\.168\\.3\\.11\\s*\\n192\\.168\\.3\\.12 dev e0 src 192\\.168\\.3\\.11 uid 0\\s*\\nRTNETLINK answers: Network is unreachable\\nexit 2\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Retiens la règle${N}: une machine décide **seule**, avec son adresse et son masque, si une destination est «${N}à côté${N}» (même réseau, envoi direct) ou non. Le switch n'a pas voix au chapitre. C'est pour ça que le masque compte autant${N}: avec un autre masque, la même adresse change de voisins.`,
    },

    { type: 'titre', id: 'doublon', texte: `Deux machines, une même adresse` },
    {
      type: 'texte',
      texte: `Sur un switch, rien n'empêche deux machines de prendre la même adresse. Une quatrième machine, \`H4\`, branchée sur le même switch, reçoit \`192.168.3.12/24\`, l'adresse de \`H2\`. L'outil \`arping -D\` (détection de doublon) demande sur le câble «${N}quelqu'un a-t-il déjà cette adresse${N}?${N}»${N}; il sort avec 1 si quelqu'un répond. Que rend-il depuis \`H4\`${N}?`,
    },
    {
      type: 'prediction',
      id: 'sw-doublon',
      terminal: 'bash',
      commande: DOUBLON,
      placeholder: 'Un code de sortie',
      sortie: 'arping -D (detection de doublon) depuis H4 : exit 1',
      surligner: ['exit 1'],
      explication: `Code 1${N}: \`H2\` a répondu, l'adresse est déjà prise sur ce réseau. Dans le même passage, un \`arping\` simple lancé depuis \`H1\` vers \`192.168.3.12\` reçoit des réponses de **deux** adresses matérielles (MAC) différentes (d'après la carte, non montré ici)${N}: les paquets pour cette adresse iront à l'une ou à l'autre (déduit). Le compte des MAC n'est pas une mesure fiable, deux réponses peuvent se croiser${N}; c'est le code de sortie de \`arping -D\` qui fait foi. D'après l'interface de NetPractice (lu, pas testé), deux machines qui répondent à la même destination donnent le message «${N}KO - Multiple destination hosts match${N}».`,
      verif: null,
      noteVerif: `Banc sans SYS_ADMIN${N}: deux machines demandent deux namespaces. Sortie de la carte (Annexe A, \`switch.sh\`, avec \`--cap-add SYS_ADMIN\`), ligne raccourcie${N}: la carte y ajoute «${N}(1 = adresse deja prise)${N}», retiré ici pour ne pas donner la réponse.`,
    },

    { type: 'titre', id: 'routeur', texte: `Un routeur relie des réseaux différents` },
    {
      type: 'texte',
      texte: `Pour que \`H1\` joigne une machine d'un **autre** réseau, il faut une machine qui est dans les deux${N}: un **router**. Il a **une interface par réseau**, et sur chacune une adresse **de ce réseau-là**. Voici un routeur jouet entre \`192.168.1.0/24\` et \`172.16.2.0/24\`${N}: \`192.168.1.1/24\` côté gauche, \`172.16.2.1/24\` côté droit. Deux interfaces dans une seule machine${N}: le banc peut le montrer. Combien de routes dans sa table, et par où part chaque destination${N}?`,
    },
    {
      type: 'prediction',
      id: 'routeur-deux-interfaces',
      terminal: 'bash',
      commande: ROUTEUR,
      placeholder: 'La table, puis deux décisions',
      sortie: '172.16.2.0/24 dev r2 proto kernel scope link src 172.16.2.1 \n192.168.1.0/24 dev r1 proto kernel scope link src 192.168.1.1 \n192.168.1.10 dev r1 src 192.168.1.1 uid 0 \n172.16.2.20 dev r2 src 172.16.2.1 uid 0',
      surligner: ['dev r1', 'dev r2'],
      explication: `Deux interfaces, deux réseaux, deux routes, sans rien écrire à la main. \`192.168.1.10\` est «${N}à côté${N}» par \`r1\`, \`172.16.2.20\` «${N}à côté${N}» par \`r2\`${N}: le routeur est voisin direct des deux côtés. C'est pour ça qu'il lui faut deux adresses${N}: sur chaque réseau, il doit être une machine de ce réseau, sinon ses voisins ne le verraient pas «${N}à côté${N}». Un routeur relié à trois réseaux a trois interfaces et trois adresses.`,
      verif: { commande: ROUTEUR, attendu: '(?<![\\s\\S])172\\.16\\.2\\.0/24 dev r2 proto kernel scope link src 172\\.16\\.2\\.1\\s*\\n192\\.168\\.1\\.0/24 dev r1 proto kernel scope link src 192\\.168\\.1\\.1\\s*\\n192\\.168\\.1\\.10 dev r1 src 192\\.168\\.1\\.1 uid 0\\s*\\n172\\.16\\.2\\.20 dev r2 src 172\\.16\\.2\\.1 uid 0\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Une adresse **par réseau**, et **dans** ce réseau. Une interface du routeur dont l'adresse sort du réseau de ses voisins (autre bloc, autre masque) ne sert à rien de ce côté-là${N}: refais le calcul de réseau des deux bouts de chaque lien, comme à la [page sur le découpage](/comprendre/netpractice/decouper-en-sous-reseaux).`,
    },

    { type: 'titre', id: 'relais', texte: `Le routeur relaie entre ses interfaces` },
    {
      type: 'texte',
      texte: `Avoir deux interfaces ne suffit pas${N}: il faut que la machine accepte de **faire passer** un paquet reçu sur l'une vers l'autre. Sous Linux, ce relais se règle par \`net.ipv4.ip_forward\`${N}: 1, la machine relaie${N}; 0, elle garde pour elle ce qui lui est adressé et jette le reste. Trois machines${N}: \`A\` (\`192.168.1.10/24\`), le routeur \`R\` de plus haut, \`B\` (\`172.16.2.20/24\`)${N}; \`A\` et \`B\` savent déjà qu'il faut passer par \`R\` (c'est la passerelle, page suivante). Ping de \`A\` vers \`B\`, relais allumé puis éteint${N}:`,
    },
    {
      type: 'prediction',
      id: 'rb-relais',
      terminal: 'bash',
      commande: RELAIS,
      placeholder: 'Deux pings de A vers B',
      sortie: 'ping A -> 172.16.2.20 : exit 0 : 1 received\nping A -> 172.16.2.20 : exit 1 : 0 received',
      surligner: ['1 received', '0 received'],
      explication: `Relais à 1${N}: le ping traverse \`R\` et revient. Relais à 0${N}: **0 reçu**, alors que rien d'autre n'a changé, ni adresse, ni route. Ici, \`exit 1\` (pas de réponse) et non \`exit 2\`${N}: \`A\` a bien envoyé, mais rien n'est revenu. Le code seul ne dit pas où le paquet s'est perdu${N}: une route de retour manquante sur \`B\` donnerait le même \`exit 1\`. Ici, un seul réglage a changé entre les deux pings, \`ip_forward\` sur \`R\`${N}: c'est lui la cause (déduit). D'après l'interface de NetPractice (lu, pas testé), il n'y a pas ce réglage${N}: un router y relaie toujours. Ce qui compte en soutenance, ce sont ses adresses et ses routes.`,
      verif: null,
      noteVerif: `Banc sans SYS_ADMIN${N}: trois machines demandent trois namespaces, et changer \`ip_forward\` demande de remonter \`/proc/sys\` en écriture (le banc répond «${N}Read-only file system${N}»). Sorties de la carte (Annexe A, \`routage-b.sh\`, étapes 4 et 5, avec \`--cap-add SYS_ADMIN\`)${N}; la commande affichée ajoute le réglage à 1 avant le premier ping, alors que \`routage-b.sh\` le fixe au début du script${N}; la fonction \`p\` est la même que pour le switch, la carte cite aussi «${N}Destination Host Unreachable${N}» dans son \`grep\`. La valeur par défaut d'\`ip_forward\` dépend du noyau (souvent 0 sur un Linux ordinaire, d'après la carte, à vérifier)${N}: le script la fixe.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Trois statuts sur cette page${N}: le bridge sans adresse, la table d'une machine et celle du routeur sont **testés** dans le banc. Les pings à travers le switch, le doublon et le relais viennent des scripts de la carte, **testés** par son auteur avec une capacité de plus. Ce que fait l'interface de NetPractice (switch traversé sans contrôle, router qui relaie toujours, message du doublon) est **lu** dans son code, jamais exécuté.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'ex-trois', texte: 'Un routeur, trois réseaux' },
    {
      type: 'texte',
      texte: `Un routeur jouet relié à \`10.1.0.0/24\`, \`10.2.0.0/24\` et \`10.3.0.0/24\`, une adresse en \`.1\` sur chaque interface. Combien de lignes dans sa table, et par quelle interface part \`10.3.0.50\`${N}? Réponds avant de lancer${N}:`,
    },
    {
      type: 'prediction',
      id: 'ex-trois-reseaux',
      terminal: 'bash',
      commande: EX_TROIS,
      placeholder: 'Un nombre, puis une interface',
      sortie: '3\n10.3.0.50 dev r3 src 10.3.0.1 uid 0',
      surligner: ['3', 'dev r3'],
      explication: `Trois réseaux, trois adresses, trois routes. \`10.3.0.50\` est dans \`10.3.0.0/24\`, le réseau de \`r3\`${N}: envoi direct par \`r3\`, avec \`10.3.0.1\` comme adresse source.`,
      verif: { commande: EX_TROIS, attendu: '(?<![\\s\\S])3\\n10\\.3\\.0\\.50 dev r3 src 10\\.3\\.0\\.1 uid 0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ex-masque', texte: `Même switch, même réseau${N}?` },
    {
      type: 'texte',
      texte: `Une machine en \`192.168.3.11/25\` est sur un switch avec deux autres, en \`192.168.3.100\` et \`192.168.3.200\`. Lesquelles peut-elle joindre sans routeur${N}? À la main d'abord (\`/25\`${N}: blocs de 128), puis contrôle les débuts de bloc avec \`bc\`${N}:`,
    },
    {
      type: 'prediction',
      id: 'ex-bc25',
      terminal: 'bash',
      commande: EX_BC25,
      placeholder: 'Trois débuts de bloc',
      sortie: '0\n0\n128',
      surligner: ['128'],
      explication: `11 et 100 tombent dans le bloc 0 à 127, 200 dans le bloc 128 à 255. \`192.168.3.200\` est dans un autre réseau, même branchée sur le même switch.`,
      verif: { commande: EX_BC25, attendu: '(?<![\\s\\S])0\\n0\\n128\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'ex-masque-route',
      terminal: 'bash',
      commande: EX_MASQUE,
      placeholder: 'Deux réponses du noyau',
      sortie: '192.168.3.100 dev e0 src 192.168.3.11 uid 0 \nRTNETLINK answers: Network is unreachable',
      surligner: ['Network is unreachable'],
      explication: `Le noyau fait le même calcul${N}: \`.100\` est «${N}à côté${N}», \`.200\` non. Pour joindre \`.200\`, il faudrait soit changer les masques pour que les trois machines soient dans un même réseau, soit un routeur entre deux réseaux.`,
      verif: { commande: EX_MASQUE, attendu: '(?<![\\s\\S])192\\.168\\.3\\.100 dev e0 src 192\\.168\\.3\\.11 uid 0\\s*\\nRTNETLINK answers: Network is unreachable\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ex-place', texte: `Assez de place sur le lien${N}?` },
    {
      type: 'texte',
      texte: `Un switch jouet relie trois machines et une interface de routeur, dans \`10.30.0.0/30\`. Compte les interfaces qui demandent une adresse (le switch n'en compte pas), puis le nombre de machines que permet un \`/30\`${N}:`,
    },
    {
      type: 'prediction',
      id: 'ex-place-bc',
      terminal: 'bash',
      commande: EX_PLACE,
      placeholder: 'Machines dans un /30',
      sortie: '2',
      surligner: ['2'],
      explication: `Quatre interfaces à adresser (trois machines, le routeur), deux places${N}: ça ne tient pas. Le switch ne prend pas de place, mais l'interface du routeur, si${N}: c'est une machine du réseau comme les autres.`,
      verif: { commande: EX_PLACE, attendu: '(?<![\\s\\S])2\\s*(?![\\s\\S])' },
    },
  ],
  verifie: [
    {
      question: `Un switch a-t-il besoin d'une adresse IP pour relier deux machines${N}?`,
      options: [`Oui${N}: une dans chaque réseau qu'il relie`, `Non${N}: il fait passer les trames sans lire les adresses IP`, `Oui${N}: une seule, celle de la passerelle`],
      bonne: 1,
      explication: `Le bridge du banc n'a aucune adresse et relie pourtant ses prises. C'est le routeur qui a des adresses.`,
      revoir: 'switch',
    },
    {
      question: `\`192.168.3.11/24\` et \`10.4.4.13/24\`, branchées sur le même switch, se joignent-elles${N}?`,
      options: [`Oui${N}: elles sont sur le même switch`, `Non${N}: elles sont dans deux réseaux différents, il faut un routeur`, `Oui${N}: si le switch a une adresse dans chaque réseau`],
      bonne: 1,
      explication: `Chacune décide avec son adresse et son masque${N}: l'autre n'est pas «${N}à côté${N}», et sans route, «${N}Network is unreachable${N}».`,
      revoir: 'vue-machine',
    },
    {
      question: `Combien d'adresses IP a un routeur relié à trois réseaux${N}?`,
      options: ['Une', 'Deux', 'Trois, une par interface', 'Aucune'],
      bonne: 2,
      explication: `Une interface par réseau, et une adresse de ce réseau sur chacune.`,
      revoir: 'routeur',
    },
    {
      question: `Que vérifie \`arping -D\`${N}?`,
      options: [`Si une adresse est déjà prise sur le lien`, `Si le routeur relaie`, `Si le switch a une adresse`, `Si une route existe vers la destination`],
      bonne: 0,
      explication: `Il demande sur le câble qui a cette adresse${N}; code de sortie 1 si quelqu'un répond.`,
      revoir: 'doublon',
    },
    {
      question: `Sous Linux, une machine à deux interfaces, relais à 0, reçoit un paquet pour une machine de l'autre côté. Que se passe-t-il${N}?`,
      options: [`Elle le fait passer quand même`, `Elle ne le relaie pas${N}: le ping n'a pas de réponse`, `Elle répond à la place de la destination`],
      bonne: 1,
      explication: `Sorties de la carte${N}: relais à 0, 0 reçu. D'après l'interface de NetPractice, un router y relaie toujours.`,
      revoir: 'relais',
    },
  ],
  defi: `Défi chrono${N}: en deux minutes, avec \`bc\` seulement. Un switch jouet relie quatre machines et une interface de routeur, toutes dans \`192.168.40.0/29\`. Donne une adresse à chaque interface${N}: ça tient${N}? Écris les adresses, et vérifie qu'aucune n'est le réseau ni le broadcast. Question du correcteur${N}: «${N}Pourquoi le routeur a-t-il deux adresses${N}?${N}» Réponds à voix haute, en une phrase, sans lire la page.`,
  precedent: { slug: 'decouper-en-sous-reseaux', titre: 'Découper en sous-réseaux' },
  suivant: { slug: 'passerelle-et-routage', titre: 'Passerelle et table de routage' },
}
