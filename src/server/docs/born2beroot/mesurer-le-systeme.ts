// Page « Mesurer le système » : matiere dans docs/ressources/born2beroot-carte.md, concept 11, §1.2 (monitoring.sh, ce que le sujet ne dit pas), §5.A.4, §5.A.6, §5.A.10, §5.B.8 (atelier /proc/stat retire) et §5.C.6.
// Banc : image horizon-docs-verif-born2beroot:13 (Debian 13.7, architecture de l'hote, noyau linuxkit ; exemples tires d'un banc arm64) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier). Toutes les valeurs (memoire, disque overlay, adresse, MAC, date de demarrage, nombre de CPU, compteurs) dependent de la machine et changent a chaque conteneur : verifiees par motif, jamais par valeur. `uname -m`, `/proc/cpuinfo` et `physical id` : motifs qui passent sur arm64 et x86_64 (relecture finale I1). `who` (vide au banc) et `last` (base wtmpdb introuvable au banc) sont sur la VM (`verif: null`, lecture seule).
// Citations : sujet v5.2 ; free(1) (colonnes, « available »), nproc(1), lscpu(1) (environnements virtualises), uptime(1) (charge moyenne), who(1) (-b ; le chemin /var/run/utmp vient de la man page : au banc, le fichier est absent et `who -b` repond quand meme, coreutils 9.7 lie a libsystemd), ss(8) (-t, -a), man pages de l'image rendues par mandoc. proc(5) et proc_stat(5) ne sont pas dans l'image : paraphrasees, jamais citees, lien vers proc_stat(5) (carte R21).
// Limite anti-corrige (carte §5.C.6) : monitoring.sh n'est jamais ecrit, ni en partie ; une commande qui mesure une chose par bloc, dans un ordre different de celui du sujet ; aucun `grep -c`, `wc`, `awk` ni calcul ; aucun pourcentage calcule, aucun comptage de processeurs physiques, de connexions ou de commandes sudo (texte seul, sans renvoi vers les pages sudo ni Partitions : relecture finale I2 et I3) ; quelles colonnes combiner et quoi compter restent les choix de l'etudiant ; l'exemple de sortie du sujet n'est pas reproduit ; /proc/stat : deux lectures, « quels nombres ont bouge ? », sans formule.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const MEMINFO = 'head -n 3 /proc/meminfo'
const FREE = 'free -m'
const DF = 'df -h /'
const IP = 'ip -4 addr show eth0'
const MAC = 'cat /sys/class/net/eth0/address'
const ARCH = 'uname -m'
const DEPUIS = 'uptime -s'
const BOOT = 'who -b'
const NPROC = 'nproc'
const CPUINFO = 'head -n 8 /proc/cpuinfo'
const PHYSIQUE = `grep "physical id" /proc/cpuinfo; echo "code $?"`
const STAT = `head -n 1 /proc/stat
sleep 2
head -n 1 /proc/stat`
const CHARGE = 'cat /proc/loadavg'
const SOCKETS = 'ss -ta'
const ABSENTE = `mpstat 2>&1; echo "code $?"`

export const mesurerLeSysteme: DocsPage = {
  projet: 'born2beroot',
  slug: 'mesurer-le-systeme',
  titre: 'Mesurer le système',
  intro: `Après cette page, tu sauras où Linux range l'état de ta machine (\`/proc\` et \`/sys\`), quelle commande lit quoi, ce que veulent dire «${N}libre${N}» et «${N}disponible${N}», processeur logique et processeur physique, compteur et pourcentage, et pourquoi une commande absente casse la règle «${N}No errors should be displayed${N}». Elle ne t'écrit pas \`monitoring.sh\`${N}: elle te donne de quoi l'écrire, et l'expliquer.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'cron-et-wall', titre: 'cron et wall' },
  mans: ['man 5 proc', 'man 5 proc_stat', 'man 1 free', 'man 1 nproc', 'man 1 lscpu', 'man 1 uptime', 'man 1 who', 'man 8 ss', 'man 8 ip'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet demande' },
    {
      type: 'texte',
      texte: `«${N}Finally, you have to create a simple script called monitoring.sh. It must be written in bash.${N}» Puis «${N}Your script must always be able to display the following information:${N}», suivi d'une liste d'une douzaine de mesures, à relire dans le sujet. Quand et comment le script s'affiche (au démarrage, toutes les 10 minutes, sur tous les terminaux), c'est la page [cron et wall](/comprendre/born2beroot/cron-et-wall). Ici, une seule question${N}: **où** Linux expose chaque mesure.`,
    },
    {
      type: 'texte',
      texte: `Cette page ne suit pas l'ordre du sujet, ne montre ni script, ni format de sortie, ni l'exemple du sujet. Chaque bloc lance **une** commande qui mesure **une** chose, et tu lis ce qu'elle affiche. Choisir la mesure, l'extraire et la mettre en forme, c'est ton script, et la fiche te demandera d'en expliquer chaque ligne.`,
    },

    { type: 'titre', id: 'pseudo-fichiers', texte: `/proc et /sys${N}: des fichiers qui n'existent pas` },
    {
      type: 'texte',
      texte: `\`/proc\` et \`/sys\` ne sont pas sur ton disque. Ce sont des systèmes de fichiers que le **noyau** fabrique à la volée${N}: quand tu lis \`/proc/meminfo\`, il écrit son contenu à ce moment-là. Deux lectures à une seconde d'écart peuvent donner deux textes différents. \`/proc\` décrit surtout les processus, la mémoire, le temps et les processeurs (\`man 5 proc\`)${N}; \`/sys\` décrit le matériel vu par le noyau, dont les cartes réseau.`,
    },
    {
      type: 'texte',
      texte: `Les commandes que tu connais lisent ces fichiers et les mettent en forme. \`free(1)\` le dit${N}: «${N}The information is gathered by parsing /proc/meminfo.${N}» Lire le fichier brut, puis la commande, c'est le moyen le plus sûr de savoir ce qu'une colonne veut dire${N}: c'est le chemin que suivent les essais de cette page.`,
    },

    { type: 'titre', id: 'temps', texte: 'Le temps depuis le démarrage' },
    {
      type: 'texte',
      texte: `Le noyau compte le temps écoulé depuis le démarrage, en secondes, dans \`/proc/uptime\`. \`uptime -s\` en tire une date${N}: «${N}system up since, in yyyy-mm-dd HH:MM:SS format${N}». \`who -b\` donne la même information autrement${N}: «${N}time of last system boot${N}». Sa man page dit lire le fichier des sessions, \`/var/run/utmp\`${N}; sur Debian 13, ce fichier n'existe plus forcément${N}: \`who\` y est lié à systemd et répond quand même (vérifié au banc, où le fichier est absent). Une Debian 12 (\`cat /etc/debian_version\`) lit probablement encore le fichier${N}: non vérifié ici. Deux commandes, deux formats, et rien ne garantit qu'elles lisent des sources indépendantes.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Debian 13.** \`last\` (l'historique des connexions et des démarrages) lit désormais une base \`wtmpdb\`, et non plus le fichier \`/var/log/wtmp\` des tutoriels écrits pour Debian 11 ou 12${N}: les [notes de version de trixie](https://www.debian.org/releases/trixie/release-notes/issues.en.html) l'annoncent, et [\`wtmpdb(8)\`](https://manpages.debian.org/trixie/wtmpdb/wtmpdb.8.en.html) la décrit. Sur une Debian 12 (\`cat /etc/debian_version\`), c'est l'ancien fichier.`,
    },

    { type: 'titre', id: 'memoire', texte: `Libre n'est pas disponible` },
    {
      type: 'texte',
      texte: `Linux remplit la mémoire inutilisée avec des copies de fichiers lus récemment (le cache), qu'il rend dès qu'un programme en a besoin. D'où deux mesures différentes, que \`free(1)\` définit${N}: \`free\`, «${N}Unused memory${N}», et \`available\`, «${N}Estimation of how much memory is available for starting new applications, without swapping.${N}» Et \`used\` n'est pas lu, il est déduit${N}: «${N}calculated as total - available${N}».`,
    },
    {
      type: 'texte',
      texte: `Sur une machine qui tourne depuis un moment, \`free\` est souvent petit et \`available\` grand${N}: la mémoire n'est pas «${N}pleine${N}», elle sert de cache. Le sujet parle de «${N}currently available RAM${N}» et d'un taux d'utilisation. Quelles colonnes y répondent, c'est ta lecture${N}: relis les définitions, choisis, et prépare la phrase qui justifie ton choix.`,
    },

    { type: 'titre', id: 'reseau', texte: 'Interfaces, adresse et MAC' },
    {
      type: 'texte',
      texte: `Chaque carte réseau a un dossier dans \`/sys/class/net\`, à son nom. Ce nom change d'une machine à l'autre${N}: \`eth0\` au banc, autre chose sur ta VM${N}; \`ls /sys/class/net\` te le donne. \`lo\` est l'interface locale (\`127.0.0.1\`), présente partout. L'adresse **MAC** est celle de la carte, fixée par l'hyperviseur pour une VM${N}: elle est dans le fichier \`address\` du dossier de l'interface. L'adresse **IPv4** est attribuée au système (par DHCP, le plus souvent)${N}: \`ip addr\` l'affiche après \`inet\` (\`inet6\` pour l'IPv6, \`link/ether\` pour la MAC).`,
    },

    { type: 'titre', id: 'disque', texte: 'Le disque, système de fichiers par système de fichiers' },
    {
      type: 'texte',
      texte: `\`df\` «${N}displays the amount of space available on the file system containing each file name argument${N}»${N}: une ligne par système de fichiers monté, pas par disque. Sur ta VM, chaque volume logique monté (\`/\`, \`/home\`, et d'autres avec le bonus) a sa ligne${N}; le swap n'en a pas. «${N}The currently available storage on your server${N}»${N}: un système de fichiers, ou tous${N}? Le sujet ne le dit pas. Décide, et sache le défendre.`,
    },

    { type: 'titre', id: 'connexions', texte: 'Connexions et sessions' },
    {
      type: 'texte',
      texte: `\`ss\` liste les **sockets**, les extrémités de communication du système. \`-t\` «${N}Display TCP sockets.${N}», \`-a\` «${N}Display both listening and non-listening (for TCP this means established connections) sockets.${N}» Chaque ligne a un état${N}: \`LISTEN\` (un service attend), \`ESTAB\` (une connexion établie), d'autres encore pendant l'ouverture ou la fermeture. Ce que le sujet appelle «${N}active connections${N}» n'est pas défini${N}: quels états comptent, c'est ta définition.`,
    },
    {
      type: 'texte',
      texte: `\`who\` liste autre chose${N}: les **sessions** ouvertes (une console, une connexion SSH), celles que le système a enregistrées (la man page parle de \`/var/run/utmp\`${N}; sur Debian 13, \`who\` passe par systemd). Un même utilisateur connecté deux fois a deux lignes. «${N}The number of users using the server${N}»${N}: des sessions, ou des personnes${N}? Même conseil.`,
    },

    { type: 'titre', id: 'processeurs', texte: 'Processeurs logiques, processeurs physiques' },
    {
      type: 'texte',
      texte: `Trois mots à ne pas confondre. Un **socket** est l'emplacement d'une puce sur la carte mère. Une puce contient plusieurs **cœurs**. Un cœur peut exécuter un ou deux **fils** à la fois (l'hyperthreading). Le noyau, lui, voit des processeurs **logiques**${N}: un par fil. \`nproc\` les compte${N}: «${N}Print the number of processing units available to the current process, which may be less than the number of online processors${N}». \`/proc/cpuinfo\` décrit chacun d'eux dans un paragraphe qui commence par \`processor\`.`,
    },
    {
      type: 'texte',
      texte: `Dans une VM, rien de tout cela n'est réel${N}: c'est l'**hyperviseur** qui décide quels processeurs l'invité voit, et comment ils sont rangés. \`lscpu(1)\` prévient${N}: «${N}In virtualized environments, the CPU architecture information displayed reflects the configuration of the guest operating system which is typically different from the physical (host) system.${N}» Et, plus bas${N}: «${N}On virtual hardware the number of cores per socket, etc. can be wrong.${N}»`,
    },
    {
      type: 'texte',
      texte: `Sur un processeur x86, comme une VM VirtualBox du cluster, \`/proc/cpuinfo\` porte des champs de topologie (\`physical id\`, \`core id\`, \`cpu cores\`, \`siblings\`)${N}; sur l'arm64 du banc, ils n'existent pas, et \`lscpu\` y affiche \`Socket(s): -\`, le tiret qui veut dire «${N}inconnu${N}». Ce que le sujet appelle «${N}The number of physical processors${N}» dans une machine virtuelle n'est écrit nulle part${N}: regarde ce que **ta** VM expose, choisis ce que tu comptes, et sache dire pourquoi.`,
    },

    { type: 'titre', id: 'cpu-occupe', texte: 'Compteurs et pourcentages' },
    {
      type: 'texte',
      texte: `La première ligne de \`/proc/stat\` commence par \`cpu\` et aligne des nombres${N}: le temps passé par l'ensemble des processeurs dans chaque état (\`user\`, \`nice\`, \`system\`, \`idle\`, \`iowait\`, et d'autres), en petites unités de temps, **depuis le démarrage**. Ce sont des **compteurs** qui ne font que grandir, pas des pourcentages. La liste et l'ordre des colonnes sont dans [\`proc_stat(5)\`](https://manpages.debian.org/trixie/manpages/proc_stat.5.en.html). Le sujet veut un taux «${N}current${N}»${N}: une lecture seule raconte toute la vie de la machine. Que faire de ces compteurs, à toi de le raisonner.`,
    },
    {
      type: 'texte',
      texte: `\`/proc/loadavg\` n'est pas non plus un pourcentage. Ses trois premiers nombres sont la **charge moyenne** sur 1, 5 et 15 minutes, que \`uptime(1)\` définit${N}: «${N}the average number of processes that are either in a runnable or uninterruptable state.${N}» Et elle ajoute${N}: «${N}Load averages are not normalized for the number of CPUs in a system${N}». Une charge de 2 ne dit rien sans le nombre de processeurs.`,
    },

    { type: 'titre', id: 'ailleurs', texte: 'Deux mesures que le sujet ne définit pas' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'LVM', texte: `«${N}Whether LVM is active or not${N}»${N}: le sujet ne dit pas ce que «${N}active${N}» veut dire ici. Ce que tu vérifies, et pourquoi, c'est ta définition, à défendre.` },
        { titre: 'Les commandes sudo', texte: `sudo garde une trace de ses commandes, à l'endroit que **ta** configuration choisit. Le sujet ne dit ni où lire ce nombre, ni ce qui compte pour une commande${N}: c'est ta définition, à défendre.` },
      ],
    },

    { type: 'titre', id: 'sans-erreur', texte: `«${N}No errors should be displayed${N}»` },
    {
      type: 'texte',
      texte: `Beaucoup de tutoriels utilisent \`mpstat\`, \`netstat\` ou \`ifconfig\`. Aucun n'est installé sur une Debian minimale${N}: le script affiche alors une erreur, et la phrase du sujet n'est plus respectée. Avant d'utiliser une commande, vérifie qu'elle existe sur ta VM (\`command -v nom\`), et sache de quel paquet elle vient si tu l'installes. Même chose pour une commande qui lit un fichier absent, ou qui demande des droits que le script n'a pas.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Le script doit marcher sur **ta** machine, pas sur celle du tutoriel. Le nom de l'interface réseau, les champs de \`/proc/cpuinfo\`, le nombre de volumes${N}: tout ce qui change d'une machine à l'autre doit être lu, pas recopié. Et la fiche demande de voir le script tourner avec des valeurs qui changent${N}: un nombre écrit en dur se repère tout de suite.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'banc', texte: 'Au banc, une commande à la fois' },
    {
      type: 'texte',
      texte: `Le banc est un conteneur Debian 13${N}; les exemples ci-dessous viennent d'un banc arm64. Ses valeurs ne sont pas celles de ta VM${N}: la mémoire, le disque, l'adresse ou la date changent même d'un lancement à l'autre. Prédis la **forme** de la sortie (quelles colonnes, quelles unités), pas les nombres. Puis relance chaque commande sur ta VM, et compare.`,
    },
    {
      type: 'prediction', id: 'architecture', terminal: 'bash', commande: ARCH,
      placeholder: `Et sur une VM VirtualBox du cluster${N}?`,
      sortie: 'aarch64', surligner: ['aarch64'],
      explication: `Exemple tiré du banc, qui tournait sur un processeur ARM 64 bits${N}; sur un poste x86, le même banc répond \`x86_64\`. Une VM VirtualBox sur un poste du cluster répond très probablement \`x86_64\`. \`uname\` a d'autres options, dont la version du noyau${N}: \`man 1 uname\`.`,
      verif: { commande: ARCH, attendu: '(?<![\\s\\S])(aarch64|x86_64)\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction', id: 'depuis', terminal: 'bash', commande: DEPUIS,
      placeholder: 'Quel format de date',
      sortie: '2026-11-07 09:35:41', surligner: ['2026-11-07 09:35:41'],
      explication: `Exemple tiré du banc${N}: le format de la man page, \`yyyy-mm-dd HH:MM:SS\`. Un conteneur partage le noyau de sa machine hôte${N}: la date est celle du démarrage de l'hôte, pas du conteneur. Sur ta VM, c'est celle de son dernier démarrage.`,
      verif: { commande: DEPUIS, attendu: '(?<![\\s\\S])\\d{4}-\\d{2}-\\d{2} \\d{2}:\\d{2}:\\d{2}\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction', id: 'boot', terminal: 'bash', commande: BOOT,
      placeholder: `La même date${N}? Le même format${N}?`,
      sortie: '         system boot  Nov  7 09:35', surligner: ['system boot'],
      explication: `La même minute, dans un autre format, sans les secondes. Que les deux commandes s'accordent ne prouve rien${N}: elles peuvent très bien partir de la même horloge du noyau. Au banc, \`/var/run/utmp\` n'existe même pas, et \`who -b\` répond quand même. Choisis ta source en sachant d'où elle tire sa date.`,
      verif: { commande: BOOT, attendu: '(?<![\\s\\S])\\s*system boot\\s+[A-Z][a-z]{2}\\s+\\d{1,2} \\d{2}:\\d{2}\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction', id: 'meminfo', terminal: 'bash', commande: MEMINFO,
      placeholder: 'Quelle unité, et lequel est le plus grand',
      sortie: 'MemTotal:        4012528 kB\nMemFree:          940656 kB\nMemAvailable:    3190920 kB', surligner: ['MemFree', 'MemAvailable'],
      explication: `Exemple tiré du banc, en kilo-octets. \`MemAvailable\` est bien plus grand que \`MemFree\`${N}: la différence, c'est surtout du cache que le noyau rendrait. C'est ce fichier que \`free\` lit.`,
      verif: { commande: MEMINFO, attendu: '(?<![\\s\\S])MemTotal:\\s+\\d+ kB\\nMemFree:\\s+\\d+ kB\\nMemAvailable:\\s+\\d+ kB\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction', id: 'free', terminal: 'bash', commande: FREE,
      placeholder: `Retrouves-tu les nombres de /proc/meminfo${N}?`,
      sortie: '               total        used        free      shared  buff/cache   available\nMem:            3918         764         957           0        2380        3154\nSwap:           1023           0        1023', surligner: ['free', 'available'],
      explication: `Exemple tiré du banc, en mébioctets avec \`-m\`. Les mêmes mesures, mises en colonnes, à quelques arrondis près (deux conteneurs, deux instants). Repère \`free\` et \`available\`, et relis la définition de \`used\`. La ligne \`Swap\` a ses propres colonnes.`,
      verif: { commande: FREE, attendu: '(?<![\\s\\S])\\s+total\\s+used\\s+free\\s+shared\\s+buff/cache\\s+available\\nMem:(\\s+\\d+){6}\\nSwap:(\\s+\\d+){3}\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction', id: 'ip', terminal: 'bash', commande: IP,
      placeholder: `Où est l'adresse IPv4${N}?`,
      sortie: '11: eth0@if20691: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 65535 qdisc noqueue state UP group default  link-netnsid 0\n    inet 172.17.0.2/16 brd 172.17.255.255 scope global eth0\n       valid_lft forever preferred_lft forever', surligner: ['inet 172.17.0.2/16'],
      explication: `Exemple tiré du banc${N}: l'adresse suit \`inet\`, avec la taille du réseau après le \`/\`. \`-4\` ne garde que l'IPv4. Sur ta VM, remplace \`eth0\` par le nom que donne \`ls /sys/class/net\`.`,
      verif: { commande: IP, attendu: '(?<![\\s\\S])\\d+: eth0@if\\d+: <[A-Z_,]+> mtu \\d+ .*\\n\\s+inet \\d+\\.\\d+\\.\\d+\\.\\d+/\\d+ brd \\S+ scope global eth0\\n\\s+valid_lft forever preferred_lft forever\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction', id: 'mac', terminal: 'bash', commande: MAC,
      placeholder: 'Combien de groupes, et en quelle base',
      sortie: '06:24:63:7f:17:df', surligner: ['06:24:63:7f:17:df'],
      explication: `Six octets en hexadécimal. Celle du banc change à chaque conteneur (Docker en invente une)${N}; celle de ta VM est fixée par l'hyperviseur, dans les réglages réseau de la machine. \`ip link\` l'affiche aussi, après \`link/ether\`.`,
      verif: { commande: MAC, attendu: '(?<![\\s\\S])[0-9a-f]{2}(:[0-9a-f]{2}){5}\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction', id: 'stat', terminal: 'bash', commande: STAT,
      placeholder: `Quels nombres ont bougé en deux secondes${N}?`,
      sortie: 'cpu  2725768 0 860023 5152440 110473 0 191796 0 0 0\ncpu  2726022 0 860098 5153570 110473 0 191884 0 0 0', surligner: ['2726022', '860098', '5153570'],
      explication: `Exemple tiré du banc. Certains nombres ont grandi, d'autres pas du tout${N}; aucun n'a baissé. Associe chaque colonne à son nom avec [\`proc_stat(5)\`](https://manpages.debian.org/trixie/manpages/proc_stat.5.en.html), puis demande-toi${N}: que disent ces nombres de la machine **pendant** ces deux secondes, et que dit une seule des deux lignes${N}? Relance l'essai sur ta VM pendant qu'elle travaille (une mise à jour, une compilation), puis au repos.`,
      verif: { commande: STAT, attendu: '(?<![\\s\\S])cpu(\\s+\\d+){10}\\ncpu(\\s+\\d+){10}\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction', id: 'nproc', terminal: 'bash', commande: NPROC,
      placeholder: 'Logiques ou physiques',
      sortie: '8', surligner: ['8'],
      explication: `Exemple tiré du banc${N}: huit processeurs **logiques**, ceux que l'hôte prête au conteneur. Sur ta VM, c'est le nombre de processeurs que tu as donnés à la machine dans l'hyperviseur.`,
      verif: { commande: NPROC, attendu: '(?<![\\s\\S])\\d+\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction', id: 'cpuinfo', terminal: 'bash', commande: CPUINFO,
      placeholder: 'Quels champs décrivent un processeur',
      sortie: 'processor\t: 0\nBogoMIPS\t: 48.00\nFeatures\t: fp asimd evtstrm aes pmull sha1 sha2 crc32 atomics fphp asimdhp cpuid asimdrdm jscvt fcma lrcpc dcpop sha3 asimddp sha512 asimdfhm dit uscat ilrcpc flagm sb paca pacg dcpodp flagm2 frint\nCPU implementer\t: 0x61\nCPU architecture: 8\nCPU variant\t: 0x0\nCPU part\t: 0x000\nCPU revision\t: 0', surligner: ['processor\t: 0'],
      explication: `Le premier paragraphe, celui du processeur logique 0, tel que l'arm64 du banc le décrit${N}: aucun champ n'y parle de socket ni de cœur. Sur une machine x86, comme ta VM, le paragraphe est plus long et ses champs sont différents${N}: lis-le en entier avant de décider ce qu'il te dit.`,
      verif: { commande: CPUINFO, attendu: '(?<![\\s\\S])processor\\s*: 0(\\n[^\\n:]+:.*){7}\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction', id: 'physique', terminal: 'bash', commande: PHYSIQUE,
      placeholder: `Ce champ existe-t-il au banc${N}?`,
      sortie: 'code 1', surligner: ['code 1'],
      explication: `Au banc arm64${N}: aucune ligne, et \`grep\` sort avec le code 1, «${N}rien trouvé${N}». Le champ n'existe pas sur cette architecture${N}; sur x86, il existe, et \`grep\` sort avec le code 0. Un script qui compte sur lui afficherait ici un résultat faux, ou rien. Lance la même commande sur ta VM, puis lis \`lscpu\` en entier, et rappelle-toi la phrase de sa man page sur le matériel virtuel.`,
      verif: { commande: PHYSIQUE, attendu: '(?<![\\s\\S])((physical id\\s*: \\d+\\n)+code 0|code 1)\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction', id: 'disque-banc', terminal: 'bash', commande: DF,
      placeholder: `Quel système de fichiers porte la racine${N}?`,
      sortie: 'Filesystem      Size  Used Avail Use% Mounted on\noverlay         224G   17G  196G   8% /', surligner: ['overlay'],
      explication: `Exemple tiré du banc${N}: \`overlay\`, le système de fichiers des conteneurs Docker, posé sur le disque de l'hôte. Sur ta VM, la racine est sur un volume logique (\`/dev/mapper/…\`)${N}; \`df -h\` sans argument montre tous les systèmes de fichiers montés, y compris des \`tmpfs\` en mémoire. \`-h\` choisit l'unité ligne par ligne${N}: pratique à lire, pas à comparer.`,
      verif: { commande: DF, attendu: '(?<![\\s\\S])Filesystem\\s+Size\\s+Used\\s+Avail\\s+Use%\\s+Mounted on\\noverlay\\s+\\S+\\s+\\S+\\s+\\S+\\s+\\d+%\\s+/\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction', id: 'sockets', terminal: 'bash', commande: SOCKETS,
      placeholder: `Combien de lignes sous l'en-tête${N}?`,
      sortie: 'State Recv-Q Send-Q Local Address:Port Peer Address:Port', surligner: ['State'],
      explication: `Aucune${N}: le banc n'a ni service qui écoute, ni connexion. Sur ta VM, tu verras au moins ton service SSH en \`LISTEN\`, et une ligne \`ESTAB\` par connexion SSH ouverte. Connecte-toi en SSH, relance, et compare.`,
      verif: { commande: SOCKETS, attendu: '(?<![\\s\\S])State\\s+Recv-Q\\s+Send-Q\\s+Local Address:Port\\s+Peer Address:Port\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction', id: 'charge', terminal: 'bash', commande: CHARGE,
      placeholder: `Les trois premiers nombres sont-ils des pourcentages${N}?`,
      sortie: '6.80 13.65 15.97 4/292 5', surligner: ['6.80 13.65 15.97'],
      explication: `Exemple tiré du banc. Non${N}: la charge moyenne sur 1, 5 et 15 minutes, ici sur une machine de 8 processeurs logiques. Le quatrième champ donne les tâches prêtes à tourner sur le nombre total, le dernier l'identifiant du processus le plus récent (\`man 5 proc\`).`,
      verif: { commande: CHARGE, attendu: '(?<![\\s\\S])\\d+\\.\\d{2} \\d+\\.\\d{2} \\d+\\.\\d{2} \\d+/\\d+ \\d+\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction', id: 'absente', terminal: 'bash', commande: ABSENTE,
      placeholder: 'Que verrait un terminal',
      sortie: 'bash: line 1: mpstat: command not found\ncode 127', surligner: ['command not found', 'code 127'],
      explication: `Le message d'erreur, et le code 127 qui veut dire «${N}commande introuvable${N}». Dans un script lancé par cron et affiché sur tous les terminaux, c'est exactement ce que le sujet interdit. \`mpstat\` vient du paquet \`sysstat\`, absent d'une installation minimale.`,
      verif: { commande: ABSENTE, attendu: '(?<![\\s\\S])bash: line \\d+: mpstat: command not found\\ncode 127\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'sur-ta-vm', texte: 'Sur ta VM' },
    {
      type: 'texte',
      texte: `Relance chaque essai du banc sur ta VM, avec le nom de ton interface, et note ce qui diffère${N}: l'architecture, les champs de \`/proc/cpuinfo\`, les systèmes de fichiers de \`df -h\`, les lignes de \`ss -ta\`. Ces commandes lisent sans rien modifier${N}: il n'y a rien à défaire. Il reste deux commandes que le banc ne peut pas montrer, faute de session ouverte.`,
    },
    {
      type: 'prediction', id: 'who-vm', terminal: 'ta VM', commande: 'who',
      placeholder: `Combien de lignes, avec une console et une connexion SSH ouvertes${N}?`,
      sortie: null, surligner: [],
      explication: `Une ligne par session${N}: le compte, le terminal (\`tty1\` pour la console, \`pts/0\` pour une connexion SSH), la date d'ouverture. Ouvre une deuxième session avec le même compte, relance, puis ferme-la${N}: que devient la liste${N}?`,
      verif: null,
      noteVerif: `À faire sur ta VM${N}: au banc, aucune session n'est ouverte, \`who\` n'affiche rien (code 0, vérifié). Aucune sortie montrée. Lecture seule${N}: rien à défaire.`,
    },
    {
      type: 'prediction', id: 'last-vm', terminal: 'ta VM', commande: 'last',
      placeholder: `Les démarrages y apparaissent-ils${N}?`,
      sortie: null, surligner: [],
      explication: `L'historique des sessions et des démarrages, du plus récent au plus ancien. Compare la date du dernier démarrage à celles de \`uptime -s\` et \`who -b\`. Sur Debian 13, \`last\` lit la base \`wtmpdb\`${N}; sur Debian 12, \`/var/log/wtmp\`.`,
      verif: null,
      noteVerif: `À faire sur ta VM${N}: au banc, \`last\` répond «${N}open_database_ro: Cannot open database (/var/log/wtmp.db): unable to open database file${N}», code 1 (vérifié)${N}: la base n'existe que sur un système démarré. Aucune sortie montrée. Lecture seule${N}: rien à défaire.`,
    },
  ],
  verifie: [
    {
      question: `\`nproc\` répond 8. Que compte-t-il${N}?`,
      options: [
        `Des sockets, une puce par emplacement`,
        `Des processeurs logiques disponibles pour le processus`,
        `Des cœurs physiques, sans l'hyperthreading`,
      ],
      bonne: 1,
      explication: `«${N}Print the number of processing units available to the current process${N}». Dans une VM, ce sont les processeurs que l'hyperviseur donne à l'invité, quelle que soit la puce réelle.`,
      revoir: 'processeurs',
    },
    {
      question: `Dans \`free\`, quelle colonne estime ce qu'un nouveau programme peut encore obtenir sans swap${N}?`,
      options: [`\`free\``, `\`buff/cache\``, `\`available\``],
      bonne: 2,
      explication: `«${N}Estimation of how much memory is available for starting new applications, without swapping.${N}» \`free\` ne compte que la mémoire inutilisée${N}: le cache, que le noyau rendrait, n'y est pas.`,
      revoir: 'memoire',
    },
    {
      question: `La ligne \`cpu\` de \`/proc/stat\` donne-t-elle un pourcentage d'utilisation${N}?`,
      options: [
        `Oui, colonne par colonne`,
        `Non${N}: des compteurs de temps cumulés depuis le démarrage`,
        `Oui, mais seulement pour le premier processeur`,
      ],
      bonne: 1,
      explication: `Des compteurs qui ne font que grandir, vus à l'essai${N}: deux lectures à deux secondes d'écart ne donnent pas les mêmes nombres. Ce qu'ils racontent de «${N}maintenant${N}», c'est à toi de le raisonner.`,
      revoir: 'cpu-occupe',
    },
    {
      question: `\`/proc/loadavg\` commence par \`2.00\`. La machine est-elle occupée à 200${N}%${N}?`,
      options: [
        `Oui${N}: deux fois sa capacité`,
        `On ne peut rien dire sans le nombre de processeurs${N}: c'est une charge moyenne, pas un pourcentage`,
        `Non${N}: elle est occupée à 2${N}%`,
      ],
      bonne: 1,
      explication: `«${N}Load averages are not normalized for the number of CPUs in a system${N}»${N}: une charge de 2 sature une machine à un processeur, et laisse une machine à huit processeurs largement au repos.`,
      revoir: 'cpu-occupe',
    },
    {
      question: `Ton script utilise \`mpstat\` et tourne bien chez un ami. Sur ta Debian minimale, que se passe-t-il${N}?`,
      options: [
        `Rien${N}: \`mpstat\` fait partie de bash`,
        `«${N}command not found${N}» s'affiche, ce que le sujet interdit`,
        `\`apt\` l'installe automatiquement au premier appel`,
      ],
      bonne: 1,
      explication: `\`mpstat\` vient du paquet \`sysstat\`, absent d'une installation minimale (vu au banc, code 127). «${N}No errors should be displayed.${N}» Vérifie chaque commande sur **ta** VM.`,
      revoir: 'sans-erreur',
    },
  ],
  defi: `Sur ta VM, sans notes ni IA${N}: pour chaque mesure de la liste du sujet, écris la commande ou le fichier où **ta** machine l'expose, et une phrase qui dit ce que tu comptes et pourquoi (processeur physique, connexion active, utilisateur, stockage disponible). Ensuite, ajoute à **ton** script une information de plus, par exemple la quantité de swap utilisée, et explique d'où vient le nombre. En soutenance, la fiche te demandera d'expliquer chaque ligne du script et de le voir tourner avec des valeurs qui changent${N}: saurais-tu dire, pour chaque nombre affiché, quel fichier de \`/proc\` ou de \`/sys\` il vient lire${N}? Si tu as fait tes essais sur ta vraie machine, ta signature n'est plus bonne${N}: recalcule-la.`,
  precedent: { slug: 'cron-et-wall', titre: 'cron et wall' },
  suivant: null,
}
