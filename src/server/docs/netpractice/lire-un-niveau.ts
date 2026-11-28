// Page « Methode : lire un niveau » : matiere dans docs/ressources/netpractice-carte.md, concept 10, §2.3 (messages de l'interface), §5.A.4, §5.B.5, §5.C.
// Les sorties sont celles du banc (Ubuntu 22.04, iproute2 5.15, bc 1.07.1, ipcalc 0.5 (paquet 0.42-2)) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier), une seule machine par commande, interfaces dummy creees dans la commande meme, stderr ramene par `2>&1`.
// Les logs de la page sont FABRIQUES : chaque phrase est un message de l'interface tel que la carte le cite (§2.3, concept 10) ; la carte les a lus, jamais executes (§5.A.4). La ou la carte elide (« route match … », « send to gateway … through interface … »), la page garde l'ellipse. L'enchainement complet d'un log est dit « d'apres l'interface ».
// Anti-corrige (carte 5.C), relecture stricte : un seul reseau, invente par la page (RFC 1918), decrit comme l'interface decrit un niveau ; aucun niveau, aucune ressemblance annoncee. La page explique le sens de chaque ligne et pose des questions ; l'ordre propose est un ordre de lecture, en questions, pas une suite d'etapes de resolution.
// Champs blancs du reseau invente : la page n'ecrit jamais leur valeur corrigee (ni l'adresse de H2, ni celle de H3, ni la route de H3) ; les `verif` montrent l'etat casse ou une machine dont les champs sont deja ceux de l'enonce. La correction finale est laissee a l'etudiant (defi chrono).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const BC_R1 = `echo '1 - 1 % 32; 1 - 1 % 32 + 32 - 1' | bc`

const IPCALC_R1 = `ipcalc -n 192.168.77.1/27 | grep -E '^(Network|Broadcast)'`

const H1_VERS_H2 = `ip link add h1 type dummy && ip link set h1 up && ip addr add 192.168.77.10/27 dev h1
ip route add default via 192.168.77.1
ip route get 192.168.77.40 | head -1`

const R_SANS_ROUTE = `ip link add r1 type dummy && ip link set r1 up && ip addr add 192.168.77.1/27 dev r1
ip link add r2 type dummy && ip link set r2 up && ip addr add 10.12.5.1/29 dev r2
ip -4 route
ip route get 192.168.77.40 2>&1; echo "exit $?"`

const EX_BC_H2 = `echo '40 - 40 % 32; 40 - 40 % 32 + 32 - 1' | bc`

const EX_H2 = `ip link add h2 type dummy && ip link set h2 up && ip addr add 192.168.77.40/27 dev h2
ip -4 route
ip route add default via 192.168.77.1 2>&1; echo "exit $?"`

const EX_BC_H3 = `echo '7 - 7 % 8; 7 - 7 % 8 + 8 - 1' | bc`

const EX_IPCALC_H3 = `ipcalc -n 10.12.5.7/29 | grep -E '^(Network|Broadcast)'`

export const lireUnNiveau: DocsPage = {
  projet: 'netpractice',
  slug: 'lire-un-niveau',
  titre: `Méthode${N}: lire un niveau`,
  intro: `Après cette page, tu sauras lire un schéma de NetPractice comme un énoncé (objectifs, champs grisés, champs blancs), dire ce que veut dire chaque ligne des logs, et retrouver, à partir de la ligne où un paquet s'arrête, la notion à revoir. Tout se fait sur **un réseau inventé par cette page**, jamais sur un niveau${N}; la page pose les questions, elle ne donne pas la correction.`,
  duree: '25 min avec les tests',
  prerequis: { slug: 'internet-et-retour', titre: 'Internet et chemin de retour' },
  mans: ['man 8 ip-route', 'man 1 bc'],
  comprendre: [
    { type: 'titre', id: 'reseau', texte: 'Un réseau inventé pour cette page' },
    {
      type: 'texte',
      texte: `Le réseau qui suit n'existe dans aucun niveau${N}: il est inventé pour cette page, avec des adresses privées (RFC 1918). Il est décrit comme l'interface décrit un niveau (voir la [Vue d'ensemble](/comprendre/netpractice/vue-ensemble))${N}: des machines, leurs interfaces avec les champs \`IP\` et \`Mask\`, un bloc Routes par machine, des champs **grisés** (fixes, ils font partie de l'énoncé) et des champs **blancs** (modifiables). Les valeurs des champs blancs sont celles «${N}de départ${N}»${N}: certaines sont fausses, et c'est à toi de dire lesquelles.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Host H1', texte: `Interface \`h1\`${N}: IP \`192.168.77.10\` (blanc), Mask \`255.255.255.224\` (blanc). Routes${N}: \`default => 192.168.77.1\` (blanc).` },
        { titre: 'Host H2', texte: `Interface \`h2\`${N}: IP \`192.168.77.40\` (blanc), Mask \`255.255.255.224\` (**grisé**). Routes${N}: \`default => 192.168.77.1\` (blanc).` },
        { titre: 'Switch S', texte: `Relie \`h1\`, \`h2\` et l'interface \`r1\` du routeur. Pas de champ${N}: un switch n'a pas d'adresse IP (page [Switch et routeur](/comprendre/netpractice/switch-et-routeur)).` },
        { titre: 'Router R', texte: `Interface \`r1\`${N}: IP \`192.168.77.1\`, Mask \`255.255.255.224\`, les deux **grisés**. Interface \`r2\`${N}: IP \`10.12.5.1\`, Mask \`255.255.255.248\`, les deux **grisés**. Routes${N}: aucune ligne (blanc).` },
        { titre: 'Host H3', texte: `Interface \`h3\`, reliée directement à \`r2\`${N}: IP \`10.12.5.7\` (blanc), Mask \`255.255.255.248\` (blanc). Routes${N}: aucune ligne (blanc).` },
        { titre: 'Objectifs', texte: `«${N}Goal 1: host H1 needs to communicate with host H3${N}», «${N}Goal 2: host H2 needs to communicate with host H3${N}», «${N}Goal 3: host H1 needs to communicate with host H2${N}». Les trois sont en \`KO\`.` },
      ],
    },

    { type: 'titre', id: 'lire', texte: `Quoi regarder d'abord${N}: des questions` },
    {
      type: 'texte',
      texte: `Avant de toucher un champ, un niveau se **lit**. Ce qui suit est un ordre de lecture, pour comprendre ce que le schéma demande${N}; ce n'est pas une recette, et aucune liste ne remplace le calcul. Les questions, dans l'ordre où elles aident${N}: **qui doit joindre qui**, et par quelles machines passent l'aller et le retour de chaque objectif${N}? **Quels champs sont grisés**, et quel réseau chacun impose-t-il à son lien${N}? Ensuite seulement, les champs blancs${N}: chacun est-il compatible avec ce que les grisés imposent${N}? Et quand le log s'arrête${N}: **sur quelle machine**, **dans quel sens**, et le message parle-t-il d'une adresse, d'une route ou d'un paquet${N}?`,
    },
    {
      type: 'texte',
      texte: `Sur le réseau inventé${N}: l'objectif 3 relie deux machines branchées sur le **même** switch. Est-ce une raison suffisante pour qu'elles se joignent sans routeur${N}? La [page Switch et routeur](/comprendre/netpractice/switch-et-routeur) a déjà répondu${N}: non, il faut aussi qu'elles soient dans le même réseau. L'objectif 1 traverse \`S\` et \`R\`${N}; son retour, de \`H3\` vers \`H1\`, demande à \`H3\` de savoir où envoyer une réponse. Qu'en dit le bloc Routes de \`H3\`${N}?`,
    },

    { type: 'titre', id: 'grises', texte: 'Ce que les champs grisés imposent' },
    {
      type: 'texte',
      texte: `Un champ grisé ne se discute pas${N}: il fixe un réseau, et tout le reste du lien doit s'y plier. \`r1\` est en \`192.168.77.1\` avec \`255.255.255.224\`, soit \`/27\`, des blocs de 32 dans le dernier octet. À la main d'abord${N}: dans quel bloc tombe \`.1\`, et où ce bloc finit-il${N}? Puis avec \`bc\`${N}:`,
    },
    {
      type: 'prediction',
      id: 'bc-r1',
      terminal: 'bash',
      commande: BC_R1,
      placeholder: 'Début et fin du bloc',
      sortie: '0\n31',
      surligner: ['0', '31'],
      explication: `Le lien du switch est donc \`192.168.77.0/27\`${N}: de \`.0\` à \`.31\`. Quelles adresses une interface branchée sur \`S\` peut-elle prendre, et lesquelles lui sont interdites${N}? La [page sur le réseau et le broadcast](/comprendre/netpractice/reseau-broadcast-hotes) a la réponse.`,
      verif: { commande: BC_R1, attendu: '(?<![\\s\\S])0\\n31\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Chez toi, hors soutenance, \`ipcalc\` contrôle le même calcul${N}:`,
    },
    {
      type: 'prediction',
      id: 'ipcalc-r1',
      terminal: 'bash',
      commande: IPCALC_R1,
      placeholder: 'Réseau et broadcast',
      sortie: 'Network:   192.168.77.0/27      11000000.10101000.01001101.000 00000\nBroadcast: 192.168.77.31        11000000.10101000.01001101.000 11111',
      surligner: ['192.168.77.0/27', '192.168.77.31'],
      explication: `Même résultat. L'espace dans la colonne binaire tombe après le 27ᵉ bit${N}: à gauche, la partie réseau, imposée par le grisé${N}; à droite, les cinq bits de machine, les seuls que les champs blancs du lien peuvent faire varier.`,
      verif: { commande: IPCALC_R1, attendu: '(?<![\\s\\S])Network:\\s+192\\.168\\.77\\.0/27\\s+11000000\\.10101000\\.01001101\\.000 00000\\s*\\nBroadcast:\\s+192\\.168\\.77\\.31\\s+11000000\\.10101000\\.01001101\\.000 11111\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `\`ipcalc\` est interdit en soutenance${N}: «${N}The use of a simple calculator such as bc is tolerated, but it will be the limit.${N}» Il sert à vérifier, chez toi, un calcul que tu as déjà fait à la main et avec \`bc\`.`,
    },
    {
      type: 'texte',
      texte: `Le second lien a aussi ses deux champs grisés côté routeur${N}: \`r2\` en \`10.12.5.1\` avec \`255.255.255.248\`. Quel bloc impose-t-il au lien avec \`H3\`${N}? Le même calcul s'y applique${N}; un exercice plus bas le fait.`,
    },

    { type: 'titre', id: 'log-ligne', texte: 'Un log, ligne par ligne' },
    {
      type: 'texte',
      texte: `Un clic sur «${N}Check again${N}» fait parler l'interface. Voici le log de l'objectif 3, tel que l'interface l'écrirait pour ce réseau. Il est **fabriqué** pour la page${N}: chaque phrase est un message de l'interface, mais leur enchaînement exact est «${N}d'après l'interface${N}» (lu dans son code, jamais exécuté), et les morceaux que la page ne cite pas mot pour mot sont remplacés par «${N}…${N}». Une ligne par étape${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Forward way: H1 -> H2 (192.168.77.40)', texte: `Le trajet **aller** de l'objectif 3${N}: de la machine qui envoie vers l'adresse visée, celle de l'interface de \`H2\`. Un log se lit objectif par objectif${N}: cette ligne dit lequel tu lis.` },
        { titre: 'on H1: destination does not match any interface. pass through routing table', texte: `Ce n'est **pas** une erreur. \`H1\` constate que \`192.168.77.40\` n'est dans le réseau d'aucune de ses interfaces, et consulte sa table de routage. Question${N}: pourquoi, alors que \`H2\` est sur le même switch${N}? Calcule le bloc de \`H1\` avec son masque.` },
        { titre: 'on H1: route match …', texte: `Une ligne de la table de \`H1\` contient la destination${N}: ici, \`default\`, la seule. Sur la règle qui choisit la ligne, voir [Passerelle et table de routage](/comprendre/netpractice/passerelle-et-routage).` },
        { titre: 'on H1: send to gateway … through interface …', texte: `\`H1\` confie le paquet à la passerelle de cette ligne, \`192.168.77.1\`, par son interface \`h1\`. La passerelle est dans le réseau de \`h1\`${N}: l'envoi est possible.` },
        { titre: 'on switch S: pass to all connections', texte: `Le switch transmet à tout ce qui lui est branché, sans regarder les adresses IP. Ce n'est jamais lui qui «${N}refuse${N}».` },
        { titre: 'on R: packet accepted', texte: `\`R\` prend le paquet${N}: il arrive sur \`r1\`, dont l'adresse est bien la passerelle choisie par \`H1\`. Le contraire serait «${N}packet not for me${N}».` },
        { titre: 'on R: destination does not match any interface. pass through routing table', texte: `Même ligne que sur \`H1\`, sur une autre machine${N}: \`192.168.77.40\` n'est dans aucun des deux réseaux de \`R\`. \`R\` consulte sa table.` },
        { titre: 'on R: destination does not match any route', texte: `Le paquet s'arrête ici, en rouge${N}: la table de \`R\` est vide, aucune ligne ne contient la destination. L'objectif 3 reste en \`KO\`.` },
      ],
    },
    {
      type: 'texte',
      texte: `Le noyau Linux d'une machine jouette configurée comme \`H1\` fait-il le même choix${N}? Prédis sa décision pour \`192.168.77.40\`${N}:`,
    },
    {
      type: 'prediction',
      id: 'h1-vers-h2',
      terminal: 'bash',
      commande: H1_VERS_H2,
      placeholder: 'Une décision',
      sortie: '192.168.77.40 via 192.168.77.1 dev h1 src 192.168.77.10 uid 0',
      surligner: ['via 192.168.77.1'],
      explication: `\`via 192.168.77.1\`${N}: \`H1\` passe par la passerelle, comme dans le log, parce que \`.40\` est hors de son bloc \`.0\` à \`.31\`. Le switch commun n'y change rien${N}: c'est le masque qui décide qui est «${N}à côté${N}».`,
      verif: { commande: H1_VERS_H2, attendu: '(?<![\\s\\S])192\\.168\\.77\\.40 via 192\\.168\\.77\\.1 dev h1 src 192\\.168\\.77\\.10 uid 0\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Et une machine jouette configurée comme \`R\`, avec ses deux interfaces grisées et aucune route${N}? Prédis sa table, puis sa réponse pour \`192.168.77.40\`${N}:`,
    },
    {
      type: 'prediction',
      id: 'r-sans-route',
      terminal: 'bash',
      commande: R_SANS_ROUTE,
      placeholder: 'Deux lignes de table, puis une réponse',
      sortie: '10.12.5.0/29 dev r2 proto kernel scope link src 10.12.5.1 \n192.168.77.0/27 dev r1 proto kernel scope link src 192.168.77.1 \nRTNETLINK answers: Network is unreachable\nexit 2',
      surligner: ['Network is unreachable'],
      explication: `Deux réseaux connectés, ni l'un ni l'autre ne contient \`.40\`${N}: refus, la version Linux de «${N}destination does not match any route${N}». Le message apparaît sur \`R\`. Mais est-ce \`R\` qu'il faut changer${N}? Si \`R\` avait une ligne pour \`.40\`, vers quel voisin l'enverrait-il${N}? Aucune de ses interfaces n'a ce voisin dans son réseau. Ce qui est faux est ailleurs${N}: l'exercice «${N}H2 et son bloc${N}», plus bas, cherche où.`,
      verif: { commande: R_SANS_ROUTE, attendu: '(?<![\\s\\S])10\\.12\\.5\\.0/29 dev r2 proto kernel scope link src 10\\.12\\.5\\.1\\s*\\n192\\.168\\.77\\.0/27 dev r1 proto kernel scope link src 192\\.168\\.77\\.1\\s*\\nRTNETLINK answers: Network is unreachable\\nexit 2\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `La machine où le log s'arrête n'est pas forcément celle qu'il faut changer. Le log dit **où** le paquet n'a plus de chemin${N}; la cause peut être un champ d'une autre machine, quelques lignes plus haut. Devant la dernière ligne, demande-toi${N}: qu'est-ce qui a amené le paquet ici, et était-ce normal${N}?`,
    },

    { type: 'titre', id: 'messages', texte: 'Les messages rouges, et la notion derrière' },
    {
      type: 'texte',
      texte: `Les messages rouges de l'interface, tels que la carte de ce projet les a lus dans son code (d'après l'interface, aucun n'a été exécuté). Pour chacun${N}: ce qu'il constate, et la question qu'il pose. Ce n'est pas une table de corrections${N}: un même message peut avoir plusieurs causes. Ils sont rangés selon la question de la lecture${N}: le message parle-t-il d'une adresse, d'une route, ou d'un paquet${N}?`,
    },
    {
      type: 'texte',
      texte: `**Une adresse.** «${N}invalid IP address${N}»${N}: une interface a une adresse que l'interface refuse${N}: ce n'est pas une adresse (quatre nombres de 0 à 255), ou bien, avec **ce** masque, c'est l'adresse de réseau ou de broadcast, ou bien son premier octet dépasse 223. Avec \`/31\` ou \`/32\`, toute adresse tombe dans le cas réseau ou broadcast (déduit). Calcule le bloc avant de dire «${N}elle a l'air normale${N}». Pages [Une adresse IPv4, c'est 32 bits](/comprendre/netpractice/ipv4-et-binaire), [Réseau, broadcast et nombre d'hôtes](/comprendre/netpractice/reseau-broadcast-hotes) et [Adresses privées et réservées](/comprendre/netpractice/plages-privees-reservees). «${N}loopback address detected on outside interface${N}»${N}: une adresse en 127 sur une interface${N}: elle désigne toujours la machine elle-même. Page [Adresses privées et réservées](/comprendre/netpractice/plages-privees-reservees). «${N}error on destination ip - multiple interface match${N}»${N}: deux interfaces d'une même machine sont dans le même réseau (la variante «${N}error on gate ip …${N}» parle de la passerelle). Deux liens, deux réseaux${N}: page [Découper en sous-réseaux](/comprendre/netpractice/decouper-en-sous-reseaux). «${N}duplicate IP${N}»${N}: la destination ou la passerelle est une adresse de la machine qui envoie. La destination visée, ou une passerelle de sa table, est-elle une de ses propres adresses${N}? Page [Passerelle et table de routage](/comprendre/netpractice/passerelle-et-routage).`,
    },
    {
      type: 'texte',
      texte: `**Une route.** «${N}route match but no interface for gateway${N}»${N}: une ligne de route correspond, mais son next hop n'est dans le réseau d'aucune interface de la machine. Le next hop est-il faux${N}? Ou est-ce l'adresse ou le masque de la machine qui la sortent du bon réseau${N}? Page [Passerelle et table de routage](/comprendre/netpractice/passerelle-et-routage). «${N}destination does not match any route${N}»${N}: aucune ligne de la table ne contient la destination. Sur quelle machine, et dans quel sens${N}? Sur l'aller, le retour, ou un nœud Internet${N}? Pages [Passerelle et table de routage](/comprendre/netpractice/passerelle-et-routage) et [Internet et chemin de retour](/comprendre/netpractice/internet-et-retour). «${N}invalid route on host${N}»${N}: une destination de route mal écrite${N}: d'après l'interface, seulement \`adresse/n\` ou \`default\`, jamais un masque pointé. Page [Le masque et la notation /n](/comprendre/netpractice/masque-et-cidr). «${N}private subnets not routed over internet${N}»${N}: une destination privée sur le nœud Internet. Page [Internet et chemin de retour](/comprendre/netpractice/internet-et-retour), comme pour le message suivant. «${N}invalid default route on internet${N}»${N}: une ligne \`default\` sur le nœud Internet. Pourquoi Internet ne peut-il pas avoir de sortie «${N}par défaut${N}»${N}?`,
    },
    {
      type: 'texte',
      texte: `**Un paquet et son trajet.** «${N}packet not for me${N}»${N}: le paquet arrive sur une interface dont l'adresse n'est pas le next hop choisi par la machine précédente. Ce next hop est-il l'adresse du routeur **de ce côté**${N}? Page [Passerelle et table de routage](/comprendre/netpractice/passerelle-et-routage). «${N}KO - Multiple destination hosts match${N}»${N}: deux machines répondent à la même adresse. Page [Switch et routeur](/comprendre/netpractice/switch-et-routeur), section sur les doublons. «${N}Correct IP reached but wrong host${N}»${N}: l'adresse visée est atteinte, mais sur une autre machine que celle que nomme l'objectif. L'objectif nomme une machine, pas une adresse. «${N}loop detected${N}»${N}: le paquet repasse par une machine déjà traversée${N}: deux machines se le renvoient. Quelle ligne de chacune le renvoie vers l'autre${N}? «${N}KO - No reverse way, try again...${N}»${N}: l'aller arrive, la réponse ne revient pas. Le trajet à relire est celui de la réponse, depuis la destination.`,
    },

    { type: 'titre', id: 'premier', texte: 'Un KO ne montre que le premier problème' },
    {
      type: 'texte',
      texte: `D'après l'interface, la vérification d'un objectif s'arrête au **premier** problème trouvé. Sur le réseau inventé, l'objectif 1 bute sur l'adresse de \`H3\` (un exercice plus bas dit pourquoi${N}; la page ne montre pas à quelle ligne du log l'interface l'écrit). Suppose qu'on donne à \`h3\` une adresse acceptée de son bloc, sans rien changer d'autre${N}: la page ne dit pas laquelle. Le log devient, une fois passées les lignes de \`H1\`, \`S\` et \`R\` vues plus haut (fabriqué, d'après l'interface)${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'on H3: packet accepted', texte: `Le paquet entre dans \`H3\`${N}: il lui est destiné.` },
        { titre: 'on H3: destination IP reached', texte: `En vert${N}: l'**aller** est complet. Un nouveau problème n'est pas une régression${N}: c'est le suivant, que le premier cachait.` },
        { titre: 'Reverse way: H3 -> H1 (192.168.77.10)', texte: `Le trajet de la **réponse** commence${N}: d'autres destinations, d'autres tables.` },
        { titre: 'on H3: destination does not match any interface. pass through routing table', texte: `\`192.168.77.10\` n'est pas dans le réseau de \`h3\`${N}: \`H3\` consulte sa table.` },
        { titre: 'on H3: destination does not match any route', texte: `Le bloc Routes de \`H3\` est vide.` },
        { titre: 'KO - No reverse way, try again...', texte: `Le verdict de l'objectif. Questions${N}: quelle ligne manque à \`H3\`, et quel voisin de \`H3\` peut servir de next hop${N}? La [page Internet et chemin de retour](/comprendre/netpractice/internet-et-retour) a posé la même question sur un autre réseau.` },
      ],
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Trois statuts sur cette page. Les blocs (\`bc\`, \`ipcalc\`) et les décisions de \`H1\` et de \`R\` sont **testés** dans le banc, sur des machines jouettes. Les logs sont **fabriqués** à partir des messages de l'interface${N}; les règles qui les produisent sont **lues** dans son code, jamais exécutées. En soutenance, c'est l'interface qui juge.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'ex-h2', texte: 'H2 et son bloc' },
    {
      type: 'texte',
      texte: `Le log de l'objectif 2, fabriqué comme les autres, une fois \`h3\` dotée d'une adresse acceptée (la page ne dit pas laquelle), pour qu'un seul défaut reste sur le trajet${N}: «${N}Forward way: H2 -> H3 (<adresse de H3>)${N}», «${N}on H2: destination does not match any interface. pass through routing table${N}», puis «${N}on H2: route match but no interface for gateway${N}». La passerelle de \`H2\` est \`192.168.77.1\`, celle de \`H1\`. Pourquoi refusée ici${N}? Le masque de \`H2\` est grisé${N}: \`/27\`. Le bloc de \`.40\`, à la main, puis avec \`bc\`${N}:`,
    },
    {
      type: 'prediction',
      id: 'ex-bc-h2',
      terminal: 'bash',
      commande: EX_BC_H2,
      placeholder: 'Début et fin du bloc',
      sortie: '32\n63',
      surligner: ['32', '63'],
      explication: `\`H2\` se croit dans \`192.168.77.32/27\`, de \`.32\` à \`.63\`. Le switch, lui, porte \`192.168.77.0/27\`, imposé par \`r1\`. \`.1\` n'est pas dans le bloc de \`H2\`.`,
      verif: { commande: EX_BC_H2, attendu: '(?<![\\s\\S])32\\n63\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'ex-h2-linux',
      terminal: 'bash',
      commande: EX_H2,
      placeholder: 'Une ligne de table, puis un essai',
      sortie: '192.168.77.32/27 dev h2 proto kernel scope link src 192.168.77.40 \nError: Nexthop has invalid gateway.\nexit 2',
      surligner: ['192.168.77.32/27', 'Nexthop has invalid gateway'],
      explication: `Linux refuse la même passerelle, pour la même raison. Le log accuse la route, la cause est l'adresse${N}: une même erreur explique les objectifs 2 et 3. Questions sans banc${N}: parmi les champs de \`H2\`, lesquels peux-tu changer${N}? Quelles valeurs le bloc du switch laisse-t-il à \`H2\`${N}?`,
      verif: { commande: EX_H2, attendu: '(?<![\\s\\S])192\\.168\\.77\\.32/27 dev h2 proto kernel scope link src 192\\.168\\.77\\.40\\s*\\nError: Nexthop has invalid gateway\\.\\nexit 2\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ex-h3', texte: `L'adresse de H3` },
    {
      type: 'texte',
      texte: `\`h3\` est en \`10.12.5.7\` avec \`255.255.255.248\`, soit \`/29\`, des blocs de 8. Le message attendu sur cette interface, d'après l'interface, est «${N}invalid IP address${N}». Pourquoi${N}? Le bloc de \`.7\` à la main, puis avec \`bc\`${N}:`,
    },
    {
      type: 'prediction',
      id: 'ex-bc-h3',
      terminal: 'bash',
      commande: EX_BC_H3,
      placeholder: 'Début et fin du bloc',
      sortie: '0\n7',
      surligner: ['7'],
      explication: `Le bloc va de \`.0\` à \`.7\`${N}: \`.7\` en est la **fin**, l'adresse de broadcast. Linux l'accepterait sur une interface${N}; l'interface de NetPractice, non.`,
      verif: { commande: EX_BC_H3, attendu: '(?<![\\s\\S])0\\n7\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'ex-ipcalc-h3',
      terminal: 'bash',
      commande: EX_IPCALC_H3,
      placeholder: 'Réseau et broadcast',
      sortie: 'Network:   10.12.5.0/29         00001010.00001100.00000101.00000 000\nBroadcast: 10.12.5.7            00001010.00001100.00000101.00000 111',
      surligner: ['10.12.5.7'],
      explication: `Contrôle chez toi${N}: les trois bits de machine de \`.7\` sont tous à 1. Questions sans banc${N}: ce bloc est-il celui que \`r2\` impose${N}? Combien d'adresses y restent pour \`h3\`${N}? Et une fois \`h3\` corrigée, quel message de l'interface t'attend sur l'objectif 1 (section «${N}Un KO ne montre que le premier problème${N}»)${N}?`,
      verif: { commande: EX_IPCALC_H3, attendu: '(?<![\\s\\S])Network:\\s+10\\.12\\.5\\.0/29\\s+00001010\\.00001100\\.00000101\\.00000 000\\s*\\nBroadcast:\\s+10\\.12\\.5\\.7\\s+00001010\\.00001100\\.00000101\\.00000 111\\s*(?![\\s\\S])' },
    },
  ],
  verifie: [
    {
      question: `«${N}destination does not match any interface. pass through routing table${N}»${N}: est-ce une erreur${N}?`,
      options: [`Oui${N}: la machine ne trouve pas la destination`, `Non${N}: la destination n'est pas dans ses réseaux, elle consulte sa table de routage`, `Oui${N}: l'adresse de l'interface est invalide`],
      bonne: 1,
      explication: `C'est une étape normale du trajet${N}: sur le réseau inventé, \`H1\` et \`R\` l'écrivent tous deux avant de choisir une ligne.`,
      revoir: 'log-ligne',
    },
    {
      question: `Le log dit «${N}packet not for me${N}». Que regarder${N}?`,
      options: [`Le masque de la machine qui reçoit`, `Le bloc Routes de la destination`, `Le next hop de la machine précédente${N}: est-ce l'adresse de l'interface du routeur de ce côté${N}?`],
      bonne: 2,
      explication: `Le paquet arrive sur une interface dont l'adresse n'est pas le next hop choisi (d'après l'interface).`,
      revoir: 'messages',
    },
    {
      question: `«${N}invalid IP address${N}» sur une adresse qui a l'air normale, comme \`10.12.5.7\` en \`/29\`${N}?`,
      options: [`Avec ce masque, c'est peut-être l'adresse de réseau ou de broadcast`, `L'adresse est privée`, `Le routeur n'a pas de route`],
      bonne: 0,
      explication: `\`.7\` est la fin du bloc \`.0\` à \`.7\`${N}: le broadcast. Les autres causes${N}: pas quatre nombres de 0 à 255, ou premier octet au-delà de 223${N}; un premier octet 127 a son message propre.`,
      revoir: 'messages',
    },
    {
      question: `Par quoi commencer la lecture d'un schéma${N}?`,
      options: [`Les champs blancs, puisque ce sont les seuls modifiables`, `Les objectifs, puis les champs grisés et les réseaux qu'ils imposent`, `Les logs, avant même de regarder le schéma`],
      bonne: 1,
      explication: `Les objectifs disent qui doit joindre qui${N}; les grisés fixent les réseaux auxquels les champs blancs doivent se plier.`,
      revoir: 'lire',
    },
    {
      question: `Le log de l'objectif 3 s'arrête sur \`R\` («${N}destination does not match any route${N}»). Faut-il changer \`R\`${N}?`,
      options: [`Oui${N}: c'est sur \`R\` que le paquet s'arrête`, `Non, pas forcément${N}: \`.40\` n'est pas dans le réseau du switch, \`H1\` n'aurait pas dû passer par \`R\``, `Oui${N}: il faut ajouter une route \`default\` sur \`R\``],
      bonne: 1,
      explication: `\`R\` n'a aucun voisin vers qui envoyer \`.40\`. Le log dit où le paquet s'arrête, pas quel champ est faux.`,
      revoir: 'log-ligne',
    },
    {
      question: `Tu corriges un champ, et l'objectif reste en KO avec un autre message. Que s'est-il passé${N}?`,
      options: [`La correction a cassé autre chose`, `L'interface montre le premier problème trouvé${N}: le suivant était caché derrière`, `Il faut recharger le niveau`],
      bonne: 1,
      explication: `D'après l'interface, la vérification s'arrête au premier problème. Un message nouveau, plus loin dans le trajet, est souvent un progrès.`,
      revoir: 'premier',
    },
  ],
  defi: `Défi chrono${N}: en cinq minutes, avec un papier et \`bc\` seulement, sur le réseau inventé de cette page. Écris une valeur pour chaque champ blanc qu'il faut changer, de quoi faire passer les trois objectifs, puis, pour l'objectif 2, le log que tu attends, aller et retour, ligne par ligne. La page ne donne pas la réponse${N}: chaque valeur doit se justifier par un bloc calculé. Question du correcteur${N}: «${N}Explique chaque ligne de ce log.${N}» Prends un des logs de la page et réponds à voix haute, ligne par ligne, sans lire les explications.`,
  precedent: { slug: 'internet-et-retour', titre: 'Internet et chemin de retour' },
  suivant: null,
}
