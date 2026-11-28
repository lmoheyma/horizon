// Page « Machine virtuelle et Debian » : matiere dans docs/ressources/born2beroot-carte.md, concept 2, §1.2, §1.4 (chapitre VIII), §2.3 (signature, outils absents) et §5.C.
// Banc : image horizon-docs-verif-born2beroot:13 (Debian 13.7, arm64 natif) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier). Version d'apt verifiee par motif (arm64 au banc, amd64 sur une VM du cluster).
// Citations : sujet v5.2, fiche publique de 2023, apt(8) de Debian 13 (DESCRIPTION, install, SCRIPT USAGE), aptitude(8) DESCRIPTION, FAQ Debian chapitre 8. La copie du disque se fait sur l'hote : etapes sans sortie, retour en arriere ecrit.
// Limite anti-corrige (carte §5.C) : pas de procedure d'installation ecran par ecran ; l'essai sha1sum varie celui de la Vue d'ensemble (octet remplace au milieu, taille inchangee, sha1sum -c) ; snapshots et X.org renvoyes a la Vue d'ensemble.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const APT = `apt --version
command -v aptitude || echo "aptitude absent"
dpkg -S "$(command -v apt)"`

const OCTET = `cd "$(mktemp -d)"
head -c 1048576 /dev/zero > disque.vdi
sha1sum disque.vdi > avant.sha1
cat avant.sha1
printf 'A' | dd of=disque.vdi bs=1 seek=524288 conv=notrunc status=none
wc -c < disque.vdi
sha1sum -c avant.sha1 2>/dev/null
echo "code $?"
sha1sum disque.vdi`

const SUITES = `grep -rhE '^(Suites|deb )' /etc/apt/sources.list /etc/apt/sources.list.d/ 2>/dev/null`

const SCRIPT = `apt list --installed 2>&1 >/dev/null`

const XORG = `dpkg-query -W xserver-xorg-core 2>&1
echo "code $?"`

export const machineVirtuelleEtDebian: DocsPage = {
  projet: 'born2beroot',
  slug: 'machine-virtuelle-et-debian',
  titre: 'Machine virtuelle et Debian',
  intro: `Après cette page, tu sauras ce qu'est une machine virtuelle et ce que l'hyperviseur lui prête, pourquoi son disque n'est qu'un fichier sur ton ordinateur et comment garder sa signature intacte, ce qui sépare Debian de Rocky, ce que «${N}latest stable${N}» veut dire pour apt, et répondre à la question «${N}apt ou aptitude${N}?${N}».`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  mans: ['man 8 apt', 'man 8 aptitude', 'man 1 sha1sum'],
  comprendre: [
    { type: 'titre', id: 'vm', texte: 'Une machine dans un fichier' },
    {
      type: 'texte',
      texte: `Une **machine virtuelle** est un ordinateur simulé par un logiciel, l'**hyperviseur**. Il tourne sur ton système (l'**hôte**) et prête à la machine (l'**invitée**) une part de ses ressources${N}: de la mémoire, des processeurs virtuels, une carte réseau, et un disque. Le système invité, ta Debian, croit parler à du matériel${N}; c'est l'hyperviseur qui lui répond. Le sujet impose lequel${N}: «${N}The use of VirtualBox (or UTM if you can't use VirtualBox) is mandatory.${N}»`,
    },
    {
      type: 'texte',
      texte: `Le disque de la machine n'existe pas en vrai${N}: c'est **un fichier** sur l'hôte, \`.vdi\` pour VirtualBox, \`.qcow2\` pour UTM. Quand ta Debian écrit un octet sur «${N}son${N}» disque, l'hyperviseur écrit dans ce fichier. Le sujet dit où le trouver${N}: «${N}Linux: ~/VirtualBox VMs/${N}», «${N}MacOS: ~/VirtualBox VMs/${N}», «${N}MacM1: ~/Library/Containers/com.utmapp.UTM/Data/Documents/${N}», «${N}Windows: %HOMEDRIVE%%HOMEPATH%\\VirtualBox VMs\\${N}». C'est ce fichier, et lui seul, dont tu calcules la signature.`,
    },
    {
      type: 'texte',
      texte: `La fiche de correction publique (une copie de 2023, plus ancienne que le sujet 5.2${N}: la [Vue d'ensemble](/comprendre/born2beroot/vue-ensemble) en dit les limites) demande «${N}The basic functioning of their virtual machine${N}» et «${N}The benefits of virtual machines${N}». Les avantages se déduisent de ce qui précède${N}: la machine est **isolée** de l'hôte (casser sa Debian ne casse pas ton ordinateur)${N}; elle se **copie** comme un fichier, donc on peut essayer sans risque et revenir en arrière${N}; un seul ordinateur peut faire tourner plusieurs systèmes. Le coût${N}: les ressources prêtées manquent à l'hôte, et une couche de plus sépare le système du matériel. Le [manuel de VirtualBox](https://www.virtualbox.org/manual/) et la [documentation d'UTM](https://docs.getutm.app/) détaillent le reste.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `VirtualBox ou UTM, c'est aussi une des quatre comparaisons que ton README doit faire («${N}VirtualBox vs UTM${N}»). Sur un Mac à puce Apple, UTM fait tourner une Debian compilée pour arm64${N}; sur les postes du cluster, VirtualBox fait tourner une Debian amd64. Les commandes de ces pages sont les mêmes, seules quelques sorties changent (le nom de l'architecture).`,
    },

    { type: 'titre', id: 'signature', texte: 'La signature, et comment la garder' },
    {
      type: 'texte',
      texte: `La [Vue d'ensemble](/comprendre/born2beroot/vue-ensemble) l'a montré${N}: \`sha1sum\` lit tout le fichier et un seul octet changé donne une empreinte sans rapport. Or une machine qui démarre écrit sur son disque (journaux, fichiers temporaires, horloge)${N}: «${N}your virtual machine's signature will be altered as soon as you start the virtual machine again${N}». Une soutenance commence donc avec un disque qui n'a pas tourné depuis le calcul de la signature.`,
    },
    {
      type: 'texte',
      texte: `Le sujet donne la parade${N}: «${N}you can either duplicate the virtual machine disk file, or use a snapshots for each evaluation.${N}» Dupliquer, c'est copier le fichier disque **machine éteinte**, juste après avoir calculé la signature, et garder cette copie sans jamais la démarrer. Avant chaque soutenance, tu remets la copie à la place du disque${N}: même contenu, même empreinte. Les snapshots, eux, sont encadrés par une règle que le sujet formule de deux façons${N}: la [Vue d'ensemble](/comprendre/born2beroot/vue-ensemble) cite les deux phrases, et te renvoie au staff de ton campus.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Un disque de quelques gigaoctets copié trois fois prend vite de la place sur ta session. Garde **une** copie, nomme-la clairement, et ne la démarre jamais${N}: une copie qui a tourné ne vaut plus rien comme sauvegarde de la signature.`,
    },

    { type: 'titre', id: 'debian-rocky', texte: 'Debian ou Rocky' },
    {
      type: 'texte',
      texte: `Le sujet laisse le choix${N}: «${N}either the latest stable version of Debian (no testing/unstable) or the latest stable version of Rocky. Debian is highly recommended if you are new to system administration.${N}» La fiche de 2023 demande «${N}Their choice of operating system${N}» et «${N}The basic differences between Rocky and Debian${N}», et ton README doit les comparer. Les grandes lignes${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Debian', texte: `Une distribution communautaire. Ses paquets sont des \`.deb\`, installés par \`dpkg\` et gérés par APT (\`apt\`, \`apt-get\`). Le contrôle d'accès obligatoire est **AppArmor**, que le sujet veut «${N}running at startup${N}». Le pare-feu demandé est UFW. Manuel de référence${N}: le [Debian Administrator's Handbook](https://www.debian.org/doc/manuals/debian-handbook/).` },
        { titre: 'Rocky', texte: `Une reconstruction de Red Hat Enterprise Linux, avec la même base de paquets. Ses paquets sont des \`.rpm\`, gérés par \`dnf\`. Le contrôle d'accès est **SELinux** («${N}SELinux must be running at startup and its configuration has to be adapted for the project's needs${N}»), le pare-feu firewalld. Le sujet prévient${N}: «${N}Setting up Rocky is quite complex.${N}» Documentation${N}: [docs.rockylinux.org](https://docs.rockylinux.org/).` },
        { titre: 'Ce que tu dois savoir dire', texte: `Le sujet lui-même attend «${N}the differences between aptitude and apt, or what SELinux or AppArmor is${N}». Pour Rocky, la fiche de 2023 ajoute «${N}what SELinux and DNF are${N}». AppArmor a sa [page](/comprendre/born2beroot/apparmor)${N}; apt et aptitude sont plus bas. Le reste de ces pages suit Debian.` },
      ],
    },

    { type: 'titre', id: 'stable', texte: '« latest stable » pour apt' },
    {
      type: 'texte',
      texte: `Debian publie ses versions sous deux noms. Un **nom de code**, fixe${N}: \`trixie\` pour la 13, \`forky\` pour la suivante, \`sid\` pour la branche de développement. Et un **nom de suite**, qui glisse d'une version à l'autre${N}: \`stable\`, \`testing\`, \`unstable\`. La man page d'apt distingue les deux noms quand on choisit la release d'un paquet à installer${N}: par «${N}codename (trixie, forky, sid ...) or suite name (stable, testing, unstable)${N}». Tant que la 14 n'est pas sortie, \`stable\` désigne \`trixie\` ([page de la version](https://www.debian.org/releases/trixie/)) et \`testing\` est la future \`forky\`.`,
    },
    {
      type: 'texte',
      texte: `«${N}no testing/unstable${N}» se lit donc dans les sources d'APT, le fichier qui dit à \`apt\` où chercher ses paquets. Tant que la 14 n'est pas sortie, ta machine est en stable si ses sources nomment \`trixie\` (ou \`stable\`), jamais \`forky\`, \`testing\`, \`sid\` ni \`unstable\`. Un nom de code reste sur la 13 quand la 14 sort${N}; un nom de suite \`stable\` suivrait la 14 à la prochaine mise à jour majeure (une déduction tirée de la définition, pas une règle du sujet).`,
    },

    { type: 'titre', id: 'apt-aptitude', texte: 'apt ou aptitude' },
    {
      type: 'texte',
      texte: `Le sujet te prévient que la question tombera${N}: «${N}you should know the differences between aptitude and apt${N}». Les deux sont des interfaces au-dessus du même système. En bas, \`dpkg\` installe et retire les fichiers d'un paquet \`.deb\`, sans aller chercher ses dépendances. Au-dessus, APT télécharge, résout les dépendances, puis appelle \`dpkg\`. La FAQ Debian le résume${N}: «${N}the higher level package management tools such as aptitude or synaptic rely on apt${N}» qui «${N}relies on dpkg to manage the packages in the system.${N}»`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'apt', texte: `L'outil en ligne de commande de tous les jours. Sa man page${N}: «${N}It is intended as an end user interface and enables some options better suited for interactive usage by default compared to more specialized APT tools like apt-get(8) and apt-cache(8).${N}» La [FAQ Debian](https://www.debian.org/doc/manuals/debian-faq/pkgtools.en.html) ajoute qu'il «${N}merges functionality of apt-get and apt-cache${N}», et${N}: «${N}For usage in scripts or advanced use cases, apt-get is still preferable or needed.${N}»` },
        { titre: 'aptitude', texte: `«${N}aptitude is a text-based interface to the Debian GNU/Linux package system.${N}» ([aptitude(8)](https://manpages.debian.org/trixie/aptitude/aptitude.8.en.html)). Lancé sans argument, il ouvre une interface plein écran${N}: «${N}If an action is not specified on the command-line, aptitude will start up in visual mode.${N}» Il a aussi un mode ligne de commande proche d'apt (\`aptitude install\`), et son propre résolveur de dépendances, que le [wiki Debian](https://wiki.debian.org/Aptitude) décrit comme «${N}score-based${N}» et «${N}more suitable for interactive dependency resolution${N}»${N}: devant un conflit, il propose des solutions et te laisse choisir.` },
        { titre: 'Installé ou non', texte: `\`apt\` fait partie de toute Debian. \`aptitude\` est un paquet à part${N}: il est absent du banc de ces pages, une Debian minimale. Sur ta machine, une commande te le dit (ci-dessous). Ne réponds pas «${N}aptitude est mieux${N}» ou «${N}apt est mieux${N}»${N}: dis ce que chacun fait, et lequel tu utilises.` },
      ],
    },
    {
      type: 'prediction',
      id: 'outils-apt',
      terminal: 'bash',
      commande: APT,
      placeholder: 'La version d\'apt, aptitude présent ou non, et à quel paquet appartient la commande apt',
      sortie: 'apt 3.0.4 (arm64)\naptitude absent\napt: /usr/bin/apt',
      surligner: ['aptitude absent', 'apt: /usr/bin/apt'],
      explication: `\`command -v\` ne trouve pas \`aptitude\`, et \`dpkg -S\` (une question posée à \`dpkg\`, l'étage du dessous) répond que le fichier \`/usr/bin/apt\` appartient au paquet \`apt\`. La sortie vient du banc, une Debian 13 sur arm64${N}: sur une VM du cluster, la parenthèse dit \`amd64\`, et sur une Debian 12, le numéro d'apt est plus ancien.`,
      verif: { commande: APT, attendu: '(?<![\\s\\S])apt \\d+\\.\\d+\\.\\d+ \\((?:arm64|amd64)\\)\\naptitude absent\\napt: /usr/bin/apt\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'serveur', texte: 'Un serveur, sans écran' },
    {
      type: 'texte',
      texte: `«${N}Since it is a matter of setting up a server, you will install a minimal set of services. For this reason, a graphical interface is of no use here.${N}» Un serveur se gère par sa console et, à distance, par [SSH](/comprendre/born2beroot/ssh). Chaque service installé est un programme de plus qui tourne, qui écoute peut-être sur le réseau, et qu'il faut mettre à jour${N}: moins il y en a, moins il y a à défendre. La sanction d'un serveur graphique est rappelée dans la [Vue d'ensemble](/comprendre/born2beroot/vue-ensemble)${N}: 0.`,
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Pendant l'installation, l'installateur Debian propose une liste de logiciels à ajouter, dont des environnements de bureau. C'est là que se joue la règle${N}: lis chaque case avant de valider. Ces pages ne détaillent pas l'installation écran par écran${N}; le [Debian Administrator's Handbook](https://www.debian.org/doc/manuals/debian-handbook/) le fait.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'un-octet', texte: 'Un octet au milieu du disque' },
    {
      type: 'texte',
      texte: `Un disque virtuel qui tourne remplace le plus souvent des octets déjà présents, sans changer de taille (un disque à allocation dynamique, le choix par défaut de VirtualBox, peut aussi grossir quand le système touche des blocs encore jamais écrits). Cet essai imite le premier cas. Un «${N}disque${N}» d'un mégaoctet de zéros, son empreinte enregistrée dans \`avant.sha1\`, puis \`dd\` remplace **un** octet au milieu, sans rien ajouter (\`conv=notrunc\`). \`wc -c\` donne la taille, \`sha1sum -c\` relit le fichier et compare à l'empreinte enregistrée.`,
    },
    {
      type: 'prediction',
      id: 'octet-milieu',
      terminal: 'bash',
      commande: OCTET,
      placeholder: 'La taille a-t-elle changé ? Que répond sha1sum -c ?',
      sortie: '3b71f43ff30f4b15b5cd85dd9e95ebc7e84eb5a3  disque.vdi\n1048576\ndisque.vdi: FAILED\ncode 1\n27129d5e67491bc076f1076f4757ed422ddd51ba  disque.vdi',
      surligner: ['1048576', 'FAILED', 'code 1'],
      explication: `La taille n'a pas bougé (1${N}048${N}576 octets, avant comme après), et pourtant l'empreinte n'a plus rien à voir. Ni la taille ni la date d'un \`.vdi\` ne prouvent qu'il n'a pas tourné${N}: seule l'empreinte le dit. \`sha1sum -c\` fait la comparaison à ta place et sort avec le code 1 quand elle échoue (le message «${N}WARNING: 1 computed checksum did NOT match${N}» part sur la sortie d'erreur, masquée ici). Le correcteur, lui, compare avec un \`diff\`${N}: «${N}A simple diff should allow you to compare the two signatures.${N}»`,
      verif: { commande: OCTET, attendu: '(?<![\\s\\S])3b71f43ff30f4b15b5cd85dd9e95ebc7e84eb5a3\\s+disque\\.vdi\\n1048576\\ndisque\\.vdi: FAILED\\ncode 1\\n27129d5e67491bc076f1076f4757ed422ddd51ba\\s+disque\\.vdi\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'copie-hote', texte: 'Sur ton ordinateur : une copie qui garde la signature' },
    {
      type: 'texte',
      texte: `Ces étapes se font sur l'**hôte**, pas dans la machine virtuelle, et le banc ne peut pas les faire. Elles n'ont pas de sortie montrée${N}: tes empreintes seront les tiennes. Prends une machine d'essai si tu en as une${N}; sinon, fais-le **avant** d'écrire \`signature.txt\`. Pour UTM, remplace \`.vdi\` par le \`.qcow2\` du dossier \`Images\` du paquet \`.utm\`, et \`sha1sum\` par \`shasum\` si tu es sur macOS (deux commandes que le sujet donne en exemple).`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Éteins la machine', texte: `Un arrêt complet depuis Debian, pas une mise en veille ni un état sauvegardé. Tant que la machine tourne, le fichier change sous tes yeux.` },
        { titre: 'Copie et compare', texte: `Dans le dossier de la machine, copie le \`.vdi\` sous un autre nom, hors du dossier si tu peux. Calcule \`sha1sum\` des deux fichiers. Prédis d'abord${N}: identiques ou non${N}?` },
        { titre: 'Démarre, éteins, recompare', texte: `Démarre la machine (l'originale, pas la copie), connecte-toi, éteins-la. Recalcule les deux empreintes. Laquelle a changé${N}? Laquelle correspond encore à la première mesure${N}?` },
        { titre: 'Reviens en arrière', texte: `Machine éteinte, remets la copie à la place du fichier d'origine, sous **le même nom**, puis vérifie que \`sha1sum\` redonne la première empreinte. Si c'était une machine d'essai, supprime ensuite la copie pour libérer la place.` },
      ],
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `N'ajoute pas la copie à VirtualBox tant que l'original y est enregistré${N}: un \`.vdi\` porte un identifiant (UUID) inscrit dans le fichier, une copie octet pour octet porte donc le même, et le [manuel de VirtualBox](https://www.virtualbox.org/manual/) prévient${N}: «${N}Oracle VirtualBox will refuse to work with two images that use the same number.${N}» La copie sert à **remplacer** l'original machine éteinte, pas à tourner à côté. Pour une deuxième machine, passe par l'outil de clonage de VirtualBox (\`VBoxManage clonemedium\`), dont le manuel dit${N}: «${N}Only the Universally Unique Identifier (UUID) differs between the original image and the cloned image.${N}» Un identifiant différent, ce sont des octets différents${N}: le clone n'a pas l'empreinte de l'original.`,
    },

    { type: 'titre', id: 'sources', texte: 'Ta machine est-elle en stable ?' },
    {
      type: 'prediction',
      id: 'suites',
      terminal: 'bash',
      commande: SUITES,
      placeholder: 'Quelles lignes sortent, et quels noms de version y lis-tu',
      sortie: 'Suites: trixie trixie-updates\nSuites: trixie-security',
      surligner: ['trixie'],
      explication: `Le banc nomme \`trixie\` partout${N}: la version principale, ses mises à jour, et les correctifs de sécurité. Aucun \`testing\`, aucun \`sid\`. La commande lit les deux endroits où APT range ses sources${N}: les fichiers de \`/etc/apt/sources.list.d/\`, au format en paragraphes (une ligne \`Suites:\`), et \`/etc/apt/sources.list\`, au format d'une ligne par source (des lignes qui commencent par \`deb \`, où le nom de version suit l'adresse). Le banc n'a que le premier${N}; ta VM peut avoir l'un, l'autre ou les deux, selon la façon dont elle a été installée ou mise à jour. Si rien ne sort du tout, ouvre ces fichiers à la main. Commande en lecture seule.`,
      verif: { commande: SUITES, attendu: '(?<![\\s\\S])Suites: trixie trixie-updates\\nSuites: trixie-security\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'apt-script', texte: 'apt dans un script' },
    {
      type: 'texte',
      texte: `La man page d'apt a une section «${N}SCRIPT USAGE AND DIFFERENCES FROM OTHER APT TOOLS${N}»${N}: «${N}The apt(8) commandline is designed as an end-user tool and it may change behavior between versions.${N}» Que se passe-t-il quand on lui donne une commande dont la sortie ne va pas à un humain${N}? Ici, \`2>&1 >/dev/null\` jette la sortie normale et ne garde que les messages d'erreur.`,
    },
    {
      type: 'prediction',
      id: 'apt-avertit',
      terminal: 'bash',
      commande: SCRIPT,
      placeholder: 'Ce qu\'apt écrit sur sa sortie d\'erreur',
      sortie: '\nWARNING: apt does not have a stable CLI interface. Use with caution in scripts.',
      surligner: ['Use with caution in scripts'],
      explication: `\`apt list\` a fonctionné (sa liste est partie dans \`/dev/null\`), mais apt a remarqué qu'il n'écrivait pas sur un terminal, et il prévient${N}: dans un script, prends \`apt-get\` ou \`apt-cache\`, dont le comportement ne change pas d'une version à l'autre. Une réponse concrète à «${N}apt ou apt-get${N}», et un début de réponse à «${N}apt ou aptitude${N}»${N}: chaque outil a son public.`,
      verif: { commande: SCRIPT, attendu: '(?<![\\s\\S])\\s*WARNING: apt does not have a stable CLI interface\\. Use with caution in scripts\\.\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'pas-de-x', texte: 'Pas de serveur graphique' },
    {
      type: 'prediction',
      id: 'xorg',
      terminal: 'bash',
      commande: XORG,
      placeholder: 'Le paquet du serveur X.org est-il installé ?',
      sortie: 'dpkg-query: no packages found matching xserver-xorg-core\ncode 1',
      surligner: ['no packages found'],
      explication: `\`dpkg-query -W\` demande à \`dpkg\` si un paquet est installé${N}: ici, le cœur du serveur X.org ne l'est pas, et le code de sortie vaut 1. C'est la sortie du banc${N}; relance la commande sur ta VM, elle ne modifie rien. Elle ne couvre que X.org${N}: un compositeur Wayland porte d'autres noms. \`apt list --installed\` donne la liste entière, si tu veux tout relire.`,
      verif: { commande: XORG, attendu: '(?<![\\s\\S])dpkg-query: no packages found matching xserver-xorg-core\\ncode 1\\s*(?![\\s\\S])' },
    },
  ],
  verifie: [
    {
      question: `Ton \`.vdi\` a exactement la même taille qu'au moment où tu as calculé ta signature. La signature est-elle encore bonne${N}?`,
      options: [
        `Oui${N}: si aucun octet n'a été ajouté, le contenu n'a pas changé`,
        `Pas forcément${N}: un démarrage remplace des octets sans changer la taille`,
        `Oui, si la date de modification n'a pas changé non plus`,
      ],
      bonne: 1,
      explication: `Remplacer un octet au milieu d'un mégaoctet laisse la taille à 1${N}048${N}576 et change toute l'empreinte. Seul \`sha1sum\` le dit${N}; la taille et la date ne prouvent rien.`,
      revoir: 'signature',
    },
    {
      question: `Que contient le fichier \`.vdi\` d'une machine VirtualBox${N}?`,
      options: [
        `Le disque de la machine${N}: tout ce que le système invité y a écrit`,
        `La configuration de la machine (mémoire, processeurs, réseau)`,
        `Une image de la mémoire au moment de l'arrêt`,
      ],
      bonne: 0,
      explication: `Le disque virtuel est un fichier sur l'hôte${N}; quand ta Debian écrit sur «${N}son${N}» disque, l'hyperviseur écrit dans ce fichier. C'est pour ça que sa signature change au démarrage, et c'est lui seul que le sujet fait signer.`,
      revoir: 'vm',
    },
    {
      question: `Quel contrôle d'accès obligatoire le sujet veut-il actif au démarrage, sur Debian puis sur Rocky${N}?`,
      options: [
        `SELinux sur les deux`,
        `AppArmor sur les deux`,
        `AppArmor sur Debian, SELinux sur Rocky`,
      ],
      bonne: 2,
      explication: `«${N}SELinux must be running at startup${N}» pour Rocky, «${N}AppArmor for Debian must be running at startup too.${N}» Chaque distribution a le sien, et le correcteur te demandera ce qu'est le tien.`,
      revoir: 'debian-rocky',
    },
    {
      question: `Quelle phrase sur apt et aptitude est juste${N}?`,
      options: [
        `aptitude installe les paquets sans passer par dpkg`,
        `Les deux s'appuient sur APT et dpkg${N}; aptitude ajoute une interface plein écran et son propre résolveur`,
        `apt est fait pour les scripts, aptitude pour les humains`,
      ],
      bonne: 1,
      explication: `aptitude et apt sont deux interfaces au-dessus d'APT, qui s'appuie sur dpkg. aptitude a un mode visuel et un résolveur «${N}score-based${N}». Et c'est \`apt\` lui-même qui prévient qu'il n'est pas fait pour les scripts${N}: dans un script, \`apt-get\`.`,
      revoir: 'apt-aptitude',
    },
  ],
  defi: `Sur une machine d'essai ou sur ta copie de disque, sans notes ni IA${N}: retrouve le fichier disque dans le dossier des machines, écris son empreinte dans un \`signature.txt\` jouet, puis prouve en **une** commande qu'elle correspond au disque, avec une sortie qui dit oui ou non sans que personne n'ait à lire les 40 caractères. Démarre la machine d'essai, éteins-la, relance la même commande${N}: que dit-elle, et comment remets-tu le disque dans l'état signé${N}?`,
  precedent: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  suivant: { slug: 'partitions-lvm-chiffrement', titre: 'Partitions, LUKS et LVM' },
}
