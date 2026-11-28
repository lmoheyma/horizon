// Page « Partitions, LUKS et LVM » : matiere dans docs/ressources/born2beroot-carte.md, concept 3, §1.2 (image p. 8), §1.3 (image p. 15, /tmp de trixie), §2.1 (fiche), §2.3 (LVM au banc) et §5.C.
// Banc : image horizon-docs-verif-born2beroot:13 (Debian 13.7, arm64 natif) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier). LVM et LUKS n'y marchent pas (pas de device-mapper : « /dev/mapper/control: open failed: Operation not permitted ») : `lsblk`, `pvs`, `vgs`, `lvs`, `findmnt /tmp` sont en `verif: null`, a faire sur la VM, en lecture seule.
// Ce que le banc verifie : la lecture d'une transcription reduite de l'image p. 8 (cat, puis awk sans comptage : le comptage par type `sort | uniq -c` est retire, relecture finale I2), le nommage device-mapper par `dmsetup splitname` (calcul sur le nom, sans noyau ; regle citee de dmsetup(8)), l'unite tmp.mount de Debian 13 et le systeme de fichiers de / dans le conteneur.
// Citations : sujet v5.2, fiche publique de 2023, lvm(8) DESCRIPTION et « /dev/mapper », lvextend(8), dmsetup(8) splitname, lsblk(8) DESCRIPTION (image du banc) ; cryptsetup(8) LUKS EXTENSION (paquet cryptsetup-bin de trixie, hors image : lu sur manpages.debian.org) ; notes de version trixie §5.1.6.
// Limite anti-corrige (carte §5.C) : ni tailles a choisir, ni liste des volumes du bonus, ni suite de choix de l'installateur, ni pvcreate/vgcreate/lvcreate ; seule la structure est expliquee, et le sujet reste la reference.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const EXEMPLE = `NAME                  SIZE TYPE  MOUNTPOINTS
sda                     8G disk
├─sda1                487M part  /boot
├─sda2                  1K part
└─sda5                7.5G part
  └─sda5_crypt        7.5G crypt
    ├─wil--vg-root    2.8G lvm   /
    ├─wil--vg-swap_1  976M lvm   [SWAP]
    └─wil--vg-home    3.8G lvm   /home
sr0                  1024M rom`

const FICHIER = `cd "$(mktemp -d)"
cat > exemple.txt <<'FIN'
${EXEMPLE}
FIN`

const TYPES = `${FICHIER}
cat exemple.txt`
const EXEMPLE_MOTIF = EXEMPLE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const MONTES = `${FICHIER}
awk 'NR > 1 && $4 != "" { print $3, $4 }' exemple.txt`

const SPLIT = `dmsetup splitname bob--vg-mes--notes`

const TMP_MOUNT = `grep -E '^(What|Where|Type)=' /usr/lib/systemd/system/tmp.mount`

const RACINE = `findmnt -n -o TARGET,FSTYPE /`

const LSBLK = `lsblk`

const LVM = `sudo pvs
sudo vgs
sudo lvs`

const TMP_VM = `findmnt /tmp
cat /etc/debian_version`

export const partitionsLvmChiffrement: DocsPage = {
  projet: 'born2beroot',
  slug: 'partitions-lvm-chiffrement',
  titre: 'Partitions, LUKS et LVM',
  intro: `Après cette page, tu sauras lire la sortie de \`lsblk\` de l'exemple du sujet de haut en bas, dire ce qu'est une partition, une couche \`crypt\` et un volume logique, expliquer pourquoi \`/boot\` reste en clair, répondre à «${N}comment marche LVM et à quoi il sert${N}?${N}», et savoir où vit \`/tmp\` sur une Debian 13.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'machine-virtuelle-et-debian', titre: 'Machine virtuelle et Debian' },
  mans: ['man 8 lsblk', 'man 8 lvm', 'man 8 lvs', 'man 8 cryptsetup'],
  comprendre: [
    { type: 'titre', id: 'exemple', texte: "L'exemple du sujet, couche par couche" },
    {
      type: 'texte',
      texte: `Le sujet demande${N}: «${N}You must create at least 2 encrypted partitions using LVM. Below is an example of a possible partitioning:${N}» Suit une capture de \`lsblk\`, la commande qui liste les périphériques de stockage. Sa man page${N}: «${N}By default, the command prints all block devices (except RAM disks) in a tree-like format.${N}» Un **arbre**${N}: chaque ligne en retrait est posée **sur** la ligne moins en retrait qui la précède. Voici cet exemple, recopié dans un fichier \`exemple.txt\` avec quatre colonnes seulement${N}: c'est une transcription de l'image, pas la capture mot pour mot (ta VM affiche aussi \`MAJ:MIN\`, \`RM\` et \`RO\`). La commande écrit le fichier${N}; tu le liras plus bas.`,
    },
    { type: 'commande', terminal: 'bash', commande: FICHIER },
    {
      type: 'etapes',
      etapes: [
        { titre: 'disk', texte: `\`sda\` est le disque entier, celui que l'hyperviseur prête à la machine (le fichier \`.vdi\` vu de l'intérieur). \`sr0\`, de type \`rom\`, est le lecteur optique virtuel, qui a servi à monter l'image d'installation.` },
        { titre: 'part', texte: `Le disque est découpé en **partitions**${N}: des zones fixes, décrites dans une table au début du disque. La présence d'une partition étendue trahit l'ancienne table «${N}MBR${N}»${N}: elle permet au plus quatre partitions **primaires**${N}; pour en avoir plus, l'une d'elles devient une partition **étendue**, une boîte qui contient des partitions **logiques**, numérotées à partir de 5. D'où \`sda2\`, «${N}1K${N}» (seule l'entrée de la boîte est vue), et \`sda5\`, la logique qui occupe presque tout le disque.` },
        { titre: 'crypt', texte: `Sur \`sda5\`, une couche de type \`crypt\`${N}: \`sda5_crypt\`. Tout ce qui est écrit dedans arrive chiffré sur \`sda5\`. C'est LUKS, détaillé plus bas.` },
        { titre: 'lvm', texte: `Dans la couche chiffrée, trois **volumes logiques**, de type \`lvm\`, montés sur \`/\`, \`/home\` et utilisés comme swap. Ce sont eux que le système voit comme des «${N}partitions${N}»${N}: ils en ont l'usage, pas la nature.` },
      ],
    },
    {
      type: 'texte',
      texte: `La dernière colonne dit où chaque volume est **monté**, c'est-à-dire à quel endroit de l'arborescence son contenu apparaît. \`[SWAP]\` n'est pas un dossier${N}: c'est la zone où le noyau range la mémoire qu'il sort de la RAM. La fiche te demandera de montrer tes partitions et de les comparer à cet exemple (au bonus, à celui de la p. 15). Le sujet prévient${N}: «${N}The example shows arbitrary disk sizes.${N}» On compare la **structure**, pas les nombres.`,
    },

    { type: 'titre', id: 'lvm', texte: 'LVM : PV, VG, LV' },
    {
      type: 'texte',
      texte: `LVM (Logical Volume Manager) ajoute un étage entre les partitions et les systèmes de fichiers. Sa man page, \`lvm(8)\`${N}: «${N}A Volume Group (VG) is a collection of one or more physical devices, each called a Physical Volume (PV). A Logical Volume (LV) is a virtual block device that can be used by the system or applications.${N}» Trois mots, donc${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'PV, volume physique', texte: `Un périphérique donné à LVM. Dans l'exemple, ce n'est pas \`sda5\` mais \`sda5_crypt\`${N}: LVM reçoit la couche déchiffrée, et ne sait même pas qu'il y a du chiffrement dessous.` },
        { titre: 'VG, groupe de volumes', texte: `Un réservoir d'espace fait d'un ou plusieurs PV. Dans l'exemple, il s'appelle \`wil-vg\`${N}: l'installateur guidé de Debian nomme souvent le VG d'après la machine, mais le nom est libre (l'image du bonus montre \`LVMGroup\`).` },
        { titre: 'LV, volume logique', texte: `Une part du réservoir, que l'on formate et monte comme une partition${N}: \`root\`, \`swap_1\`, \`home\`. «${N}Each block of data in an LV is stored on one or more PV in the VG${N}»${N}: un LV n'a pas à être d'un seul tenant, ni sur un seul disque.` },
      ],
    },
    {
      type: 'texte',
      texte: `La fiche demande «${N}a brief explanation of how LVM works and why it's beneficial${N}». Le «${N}comment${N}», ce sont les trois étages ci-dessus. Le «${N}pourquoi${N}» tient dans ce qu'une partition ne sait pas faire${N}: elle est fixée dans la table du disque, et l'agrandir demande qu'il y ait de la place libre **juste après** elle. Un LV, lui, puise dans le VG. \`lvextend(8)\`${N}: «${N}lvextend extends the size of an LV. This requires allocating logical extents from the VG's free physical extents.${N}» Plus de place dans le VG${N}? On y ajoute un PV (un nouveau disque) et on continue, sans repartitionner. Le [wiki Debian LVM](https://wiki.debian.org/LVM) détaille les commandes${N}; [lvm(8)](https://manpages.debian.org/trixie/lvm2/lvm.8.en.html) les liste toutes.`,
    },

    { type: 'titre', id: 'noms', texte: 'Pourquoi « wil--vg-root » ?' },
    {
      type: 'texte',
      texte: `Le noyau voit chaque LV sous un nom de la forme \`VG-LV\`. Mais le VG s'appelle \`wil-vg\`, avec un tiret${N}: comment savoir où s'arrête le VG${N}? La man page de \`dmsetup\` (l'outil du «${N}device-mapper${N}», la couche du noyau sur laquelle reposent LVM et le chiffrement) le dit${N}: «${N}LVM currently generates device names by concatenating the names of the Volume Group, Logical Volume and any internal Layer with a hyphen as separator. Any hyphens within the names are doubled to escape them.${N}» Un tiret seul sépare, un tiret doublé est un tiret du nom. \`wil--vg-root\`, c'est le VG \`wil-vg\` et le LV \`root\`. L'image du bonus a un \`LVMGroup-var--log\`${N}: à toi de le décoder.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Ces noms vivent dans \`/dev/mapper/\`, et \`lvm(8)\` prévient${N}: «${N}Links or nodes in /dev/mapper are intended only for internal use and the precise format and escaping might change between releases and distributions.${N}» Pour désigner un LV, préfère \`/dev/NomDuVG/NomDuLV\`, ou la forme \`VG/LV\` que comprennent les commandes LVM.`,
    },

    { type: 'titre', id: 'luks', texte: 'LUKS, et /boot en clair' },
    {
      type: 'texte',
      texte: `La couche \`crypt\` est du **LUKS**. \`cryptsetup(8)\`, l'outil qui la gère${N}: «${N}LUKS, the Linux Unified Key Setup, is a standard for disk encryption. It adds a standardized header at the start of the device, a key-slot area directly behind the header and the bulk data area behind that.${N}» Les données sont chiffrées avec une clé, elle-même protégée par ta **phrase de passe**${N}: «${N}LUKS can manage multiple passphrases that can be individually revoked or changed${N}» ([cryptsetup(8)](https://manpages.debian.org/trixie/cryptsetup-bin/cryptsetup.8.en.html), section «${N}LUKS EXTENSION${N}»). Sans la phrase, le disque n'est qu'un bruit illisible, même copié ailleurs.`,
    },
    {
      type: 'texte',
      texte: `C'est pourquoi ta machine te demande cette phrase **à chaque démarrage**, avant même l'écran de connexion. La fiche le vérifie${N}: «${N}A password will be requested before any connection attempt${N}». Et c'est pourquoi \`/boot\` reste dehors, sur \`sda1\`, sans couche \`crypt\` au-dessus${N}: il contient le noyau et le petit système de démarrage qui posent la question. Les chiffrer aussi obligerait le chargeur de démarrage à demander la phrase lui-même${N}: c'est possible dans certains cas (GRUB sait ouvrir un conteneur LUKS1), mais l'installation guidée de Debian fait le choix plus simple de laisser \`/boot\` en clair. C'est un raisonnement tiré de l'exemple${N}: le sujet ne parle pas de \`/boot\`.`,
    },
    {
      type: 'texte',
      texte: `Relis maintenant «${N}at least 2 encrypted partitions using LVM${N}» avec l'arbre sous les yeux. Le chiffrement est **sous** LVM${N}: tous les volumes logiques posés sur \`sda5_crypt\` en héritent, swap comprise. Ce que le sujet ne dit pas, il ne l'impose pas${N}: ni nom, ni nombre au-delà de deux, ni taille, ni système de fichiers. Combien de volumes, de quelle taille, pour quoi${N}: c'est ton choix, et la fiche te le fera justifier. Le [Debian Administrator's Handbook](https://www.debian.org/doc/manuals/debian-handbook/) décrit le partitionnement chiffré dans l'installateur.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `La phrase de passe LUKS n'est pas un mot de passe de compte${N}: elle se règle avec \`cryptsetup\`, pas avec les outils des comptes, et **personne ne peut la retrouver** si tu l'oublies. Pas de phrase, pas de machine, pas de soutenance. Note-la quelque part de sûr, hors de la VM.`,
    },

    { type: 'titre', id: 'tmp', texte: 'Le bonus, et /tmp sur Debian 13' },
    {
      type: 'texte',
      texte: `Le bonus demande «${N}Set up the partitions correctly so that you obtain a structure similar to the one below${N}»${N}: une deuxième image (p. 15), avec plus de volumes logiques, chacun monté sur un dossier à part. Ces pages ne la recopient pas${N}: lis-la dans le sujet, avec les mêmes questions (quel type, posé sur quoi, monté où). Là aussi, «${N}arbitrary disk sizes${N}».`,
    },
    {
      type: 'texte',
      texte: `Un de ces dossiers est \`/tmp\`, et Debian 13 a changé sa règle. Les [notes de version de trixie](https://www.debian.org/releases/trixie/release-notes/issues.en.html) (§5.1.6)${N}: «${N}From trixie, the default is for the /tmp/ directory to be stored in memory using a tmpfs(5) filesystem.${N}» Un \`tmpfs\` vit en mémoire${N}: rapide, et **vidé à chaque redémarrage**. La même note${N}: «${N}Systems with a separate /tmp partition in /etc/fstab are unaffected.${N}» Un volume \`/tmp\` déclaré dans \`/etc/fstab\` prend donc la place du tmpfs. Sur une Debian 12 (\`cat /etc/debian_version\`), \`/tmp\` est un simple dossier du disque par défaut.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'lire', texte: "Lire l'exemple, sans VM" },
    {
      type: 'texte',
      texte: `Le banc de ces pages n'a pas de device-mapper${N}: \`pvs\` et \`lvs\` y répondent «${N}/dev/mapper/control: open failed: Operation not permitted${N}», et son \`lsblk\` montre les disques de la machine qui fait tourner les conteneurs, pas une VM d'étudiant. On lit donc la transcription de l'exemple, écrite dans un fichier, d'abord à l'œil. Pour la deuxième lecture, \`awk\` découpe chaque ligne en colonnes séparées par des espaces${N}: les caractères de l'arbre restent collés au nom, et la colonne 3 est \`TYPE\`.`,
    },
    {
      type: 'prediction',
      id: 'lire-types',
      terminal: 'bash',
      commande: TYPES,
      placeholder: 'Combien de lignes de chaque type ?',
      sortie: EXEMPLE,
      surligner: ['crypt', 'lvm'],
      explication: `Compte à l'œil dans la colonne \`TYPE\`. Une seule couche \`crypt\`, et des volumes \`lvm\` au-dessus${N}: dans cet exemple, le chiffrement est sous LVM, donc tous les \`lvm\` sont chiffrés, alors qu'une seule \`part\` porte le chiffrement. C'est une lecture de l'exemple${N}: le sujet ne dit pas comment compter ses «${N}2 encrypted partitions${N}». Demande au staff ou à ton correcteur comment il compte, et sache défendre ta structure. Parmi les lignes \`part\`, il y a l'étendue \`sda2\`, qui ne contient aucune donnée à elle.`,
      verif: { commande: TYPES, attendu: `(?<![\\s\\S])${EXEMPLE_MOTIF}\\s*(?![\\s\\S])` },
    },
    {
      type: 'prediction',
      id: 'monte-ou',
      terminal: 'bash',
      commande: MONTES,
      placeholder: 'Le type de chaque ligne montée quelque part',
      sortie: 'part /boot\nlvm /\nlvm [SWAP]\nlvm /home',
      surligner: ['part /boot'],
      explication: `Un seul point de montage repose directement sur une \`part\`${N}: \`/boot\`. C'est lui que la phrase de passe ne protège pas, et c'est voulu. Tout le reste passe par \`crypt\` puis \`lvm\`. Fais la même lecture sur ton propre \`lsblk\`${N}: chaque ligne montée, sur quoi est-elle posée${N}?`,
      verif: { commande: MONTES, attendu: '(?<![\\s\\S])part /boot\\nlvm /\\nlvm \\[SWAP\\]\\nlvm /home\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'decoder', texte: 'Décoder un nom de volume' },
    {
      type: 'texte',
      texte: `\`dmsetup splitname\` fait le travail inverse du nommage${N}: il découpe un nom en VG et LV. C'est un calcul sur le texte, il marche sans LVM actif, donc au banc. Un nom jouet${N}: \`bob--vg-mes--notes\`. Prédis le VG et le LV avant de lancer.`,
    },
    {
      type: 'prediction',
      id: 'splitname',
      terminal: 'bash',
      commande: SPLIT,
      placeholder: 'Le nom du VG et celui du LV',
      sortie: 'VG     LV        LVLayer\nbob-vg mes-notes        ',
      surligner: ['bob-vg', 'mes-notes'],
      explication: `Chaque \`--\` redevient un tiret du nom, le \`-\` seul sépare${N}: VG \`bob-vg\`, LV \`mes-notes\`. La colonne \`LVLayer\` est vide${N}: elle sert aux couches internes de LVM. Essaie la commande sur \`wil--vg-swap_1\`, puis sur le nom du bonus.`,
      verif: { commande: SPLIT, attendu: '(?<![\\s\\S])VG\\s+LV\\s+LVLayer\\s*\\nbob-vg\\s+mes-notes\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'tmp-banc', texte: '/tmp en mémoire : ce que Debian 13 installe' },
    {
      type: 'texte',
      texte: `Le tmpfs de \`/tmp\` vient d'une **unité de montage** de systemd, un fichier qui décrit quoi monter et où. Le banc l'a, même si systemd n'y tourne pas${N}: on peut la lire.`,
    },
    {
      type: 'prediction',
      id: 'tmp-mount',
      terminal: 'bash',
      commande: TMP_MOUNT,
      placeholder: 'Quoi, où, et de quel type ?',
      sortie: 'What=tmpfs\nWhere=/tmp\nType=tmpfs',
      surligner: ['Type=tmpfs'],
      explication: `Un système de fichiers \`tmpfs\` monté sur \`/tmp\`. La ligne \`Options=\` du même fichier (non affichée ici) limite sa taille à la moitié de la mémoire (\`size=50%\`). Ce fichier dit ce qui **serait** monté${N}; ce qui l'est vraiment se lit sur ta VM, plus bas.`,
      verif: { commande: TMP_MOUNT, attendu: '(?<![\\s\\S])What=tmpfs\\nWhere=/tmp\\nType=tmpfs\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'racine-banc',
      terminal: 'bash',
      commande: RACINE,
      placeholder: 'Le système de fichiers de / dans le conteneur',
      sortie: '/ overlay',
      surligner: ['overlay'],
      explication: `\`findmnt\` dit ce qui est monté à un endroit. Dans un conteneur, \`/\` est un \`overlay\`, un empilement de couches fourni par Docker${N}: ni partition, ni LVM, ni chiffrement. Sur ta VM, la même commande nomme le volume logique de \`/\` et son système de fichiers (souvent \`ext4\`, celui que propose l'installateur).`,
      verif: { commande: RACINE, attendu: '(?<![\\s\\S])/\\s+overlay\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'sur-ta-vm', texte: 'Sur ta VM' },
    {
      type: 'texte',
      texte: `Les trois commandes suivantes se lancent sur **ta machine virtuelle**. Elles ne font que lire${N}: rien à défaire. Le banc ne peut pas les jouer, et ces pages n'ont pas ta machine${N}: aucune sortie n'est inventée. La première est comparée à l'exemple du sujet, les deux autres n'ont pas de sortie montrée, la tienne sera la seule qui compte.`,
    },
    {
      type: 'prediction',
      id: 'lsblk-vm',
      terminal: 'ta VM',
      commande: LSBLK,
      placeholder: 'Sortie montrée : l\'exemple du sujet, pas une mesure. Sur ta VM : quelles lignes sont part, crypt, lvm ? Sur quoi repose chaque point de montage ?',
      sortie: EXEMPLE,
      surligner: ['crypt', 'lvm'],
      explication: `La sortie montrée est **l'exemple du sujet** (p. 8), transcrit avec quatre colonnes, pas une mesure. La tienne a d'autres tailles, peut-être d'autres noms et d'autres volumes${N}: compare la structure. Un \`disk\`, une partition en clair pour \`/boot\`, une couche \`crypt\`, au moins deux \`lvm\` dessus. \`lsblk -f\` ajoute le système de fichiers de chaque ligne (\`crypto_LUKS\` sur la partition qui porte le conteneur, \`sda5\` dans l'exemple${N}; \`LVM2_member\` sur la couche déchiffrée, \`sda5_crypt\`, qui est le PV).`,
      verif: null,
      noteVerif: `À faire sur ta VM${N}: au banc, \`lsblk\` liste les disques de la machine qui fait tourner Docker (vérifié), sans rapport avec une VM d'étudiant. La sortie affichée est une transcription réduite de l'image du sujet v5.2 (p. 8). Commande en lecture seule${N}: rien à défaire.`,
    },
    {
      type: 'prediction',
      id: 'pvs-vgs-lvs',
      terminal: 'ta VM',
      commande: LVM,
      placeholder: 'Quel est ton PV ? Ton VG ? Retrouve dans lvs les noms de lsblk',
      sortie: null,
      surligner: [],
      explication: `\`pvs\` doit nommer ta couche chiffrée (un chemin en \`/dev/mapper/…_crypt\`), pas une partition nue. \`vgs\` montre ton VG, sa taille (\`VSize\`) et ce qui reste libre (\`VFree\`)${N}: c'est la réserve dans laquelle un \`lvextend\` puiserait. \`lvs\` liste tes LV avec leur VG à part${N}: remets-les ensemble, en doublant les tirets, et tu retrouves les noms de \`lsblk\`.`,
      verif: null,
      noteVerif: `À faire sur ta VM${N}: au banc, \`pvs\` et \`lvs\` échouent («${N}/dev/mapper/control: open failed: Operation not permitted${N}», vérifié), faute de device-mapper. Aucune sortie montrée${N}: le sujet n'en donne pas d'exemple. Commandes en lecture seule${N}: rien à défaire.`,
    },
    {
      type: 'prediction',
      id: 'tmp-vm',
      terminal: 'ta VM',
      commande: TMP_VM,
      placeholder: 'Que trouve findmnt sur /tmp : tmpfs, un volume logique, ou rien ?',
      sortie: null,
      surligner: [],
      explication: `Trois réponses possibles. \`tmpfs\` dans la colonne \`FSTYPE\`${N}: Debian 13 sans volume \`/tmp\`, comme le disent les notes de version. Un volume logique (\`SOURCE\` en \`/dev/mapper/…\`)${N}: un \`/tmp\` déclaré dans \`/etc/fstab\`, qui remplace le tmpfs. Rien du tout (code de sortie 1)${N}: \`/tmp\` est un dossier de \`/\`, le cas d'une Debian 12. La deuxième ligne te dit laquelle tu as.`,
      verif: null,
      noteVerif: `À faire sur ta VM${N}: au banc, \`/tmp\` est un dossier du conteneur, sans rapport avec un démarrage de Debian. Aucune sortie montrée${N}: elle dépend de ta version et de ton partitionnement. Commandes en lecture seule${N}: rien à défaire.`,
    },
  ],
  verifie: [
    {
      question: `Dans l'exemple du sujet, quelle couche demande la phrase de passe au démarrage${N}?`,
      options: [
        `\`sda5_crypt\`, la couche LUKS`,
        `\`wil--vg-root\`, le volume monté sur \`/\``,
        `\`sda1\`, la partition de \`/boot\``,
      ],
      bonne: 0,
      explication: `La couche de type \`crypt\` est le conteneur LUKS. Tant qu'elle n'est pas ouverte avec la phrase, LVM ne voit pas son PV, donc aucun des LV posés dessus.`,
      revoir: 'luks',
    },
    {
      question: `Pourquoi \`/boot\` n'est-il pas chiffré dans l'exemple${N}?`,
      options: [
        `Parce que le sujet l'interdit`,
        `Parce qu'il ne contient rien d'important`,
        `Parce que le noyau et le système de démarrage, qui demandent la phrase de passe, doivent pouvoir être lus avant qu'elle soit donnée`,
      ],
      bonne: 2,
      explication: `Le sujet ne parle pas de \`/boot\`. Mais ce qui pose la question de la phrase doit pouvoir se lancer avant qu'elle soit donnée${N}: l'installation guidée de Debian le laisse sur une partition en clair. Chiffrer \`/boot\` est possible (GRUB sait ouvrir un conteneur LUKS1), mais plus compliqué.`,
      revoir: 'luks',
    },
    {
      question: `Que veut dire \`--\` dans \`LVMGroup-var--log\`${N}?`,
      options: [
        `Un séparateur entre deux VG`,
        `Un tiret dans le nom du LV, doublé par device-mapper${N}: VG \`LVMGroup\`, LV \`var-log\``,
        `Un volume vide`,
      ],
      bonne: 1,
      explication: `«${N}Any hyphens within the names are doubled to escape them.${N}» Le tiret seul sépare le VG du LV${N}; \`dmsetup splitname\` fait le découpage pour toi.`,
      revoir: 'noms',
    },
    {
      question: `Ton \`/home\` est plein. Qu'est-ce que LVM permet qu'une partition classique ne permet pas facilement${N}?`,
      options: [
        `Agrandir le LV en puisant dans l'espace libre du VG, ou dans un disque ajouté au VG, sans repartitionner`,
        `Compresser les fichiers de \`/home\``,
        `Rien${N}: il faut réinstaller dans les deux cas`,
      ],
      bonne: 0,
      explication: `Une partition est fixée dans la table du disque. Un LV est une part du VG${N}: \`lvextend\` lui alloue des blocs libres du VG, où qu'ils soient. C'est le «${N}why it's beneficial${N}» de la fiche.`,
      revoir: 'lvm',
    },
    {
      question: `Faut-il reproduire les tailles de l'exemple du sujet${N}?`,
      options: [
        `Oui, au mégaoctet près`,
        `Oui pour \`/boot\`, non pour le reste`,
        `Non${N}: «${N}arbitrary disk sizes${N}», à toi de les choisir et de les justifier`,
      ],
      bonne: 2,
      explication: `«${N}You need to determine the appropriate size for each partition to ensure proper operation while avoiding unnecessary disk usage.${N}» Le correcteur compare la structure.`,
      revoir: 'exemple',
    },
  ],
  defi: `Sur ta VM, sans notes ni IA${N}: lance \`lsblk\` et explique chaque ligne au correcteur imaginaire, de \`sda\` jusqu'au dernier volume${N}: son type, sur quoi elle repose, où elle est montée, et pourquoi \`/boot\` est à part. Puis réponds en **une** commande${N}: combien d'espace reste libre dans ton VG, et quel volume pourrais-tu agrandir avec${N}?`,
  precedent: { slug: 'machine-virtuelle-et-debian', titre: 'Machine virtuelle et Debian' },
  suivant: { slug: 'apparmor', titre: 'AppArmor' },
}
