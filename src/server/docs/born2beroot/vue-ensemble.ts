// Page « Vue d'ensemble » : matiere dans docs/ressources/born2beroot-carte.md, sections 1, 2 et concept 1 ; citations du sujet v5.2 (intra) et de la fiche publique de 2023.
// Banc : image horizon-docs-verif-born2beroot:13 (Debian 13.7, arm64 natif), root sans capacite ajoutee, ni systemd ni terminal ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// aa-status, ss et ufw status ne disent rien d'utile au banc (pas d'AppArmor, pas de sshd lance, pas de CAP_NET_ADMIN) : `verif: null`, sortie tiree de la capture du sujet (p. 11) et marquee comme telle.
// Limite anti-corrige (carte §5.C) : aucune ligne de configuration, aucun nom de fichier de configuration ; la table « regle, outil, commande » n'est jamais remplie ; monitoring.sh n'est ni liste ni montre.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const SIGNATURE = `cd "$(mktemp -d)"
printf 'disque' > vm.vdi
cp vm.vdi copie.vdi
sha1sum vm.vdi
touch vm.vdi
sha1sum vm.vdi
printf 'x' >> vm.vdi
sha1sum vm.vdi copie.vdi`

const VERSION = `head -n 2 /etc/os-release
cat /etc/debian_version`

const AA_STATUS = '/usr/sbin/aa-status'

export const vueDEnsemble: DocsPage = {
  projet: 'born2beroot',
  slug: 'vue-ensemble',
  titre: "Vue d'ensemble",
  intro: `Après cette page, tu sauras ce que le sujet 5.2 de Born2beroot te fait rendre (presque rien), ce qui est vraiment évalué, pourquoi la signature de ta machine est fragile, ce que le sujet dit des snapshots, ce que le correcteur te fera faire en soutenance, et dans quel ordre lire les concepts.`,
  duree: '10 min avec les tests',
  prerequis: null,
  mans: ['man 1 sha1sum'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet 5.2 demande' },
    {
      type: 'texte',
      texte: `Born2beroot ne ressemble à aucun projet C${N}: tu ne rends **pas de code**. Le sujet est explicite${N}: «${N}You only need to submit the expected README.md file, and a signature.txt file at the root of your Git repository${N}». Pas de Makefile, pas de Norme. Le fichier \`signature.txt\` contient l'empreinte du disque de ta machine virtuelle${N}: «${N}You must paste the signature of your machine's virtual disk in it.${N}»`,
    },
    {
      type: 'texte',
      texte: `Ce qui est évalué, c'est **une machine qui tourne** pendant la soutenance, et ce que tu sais en expliquer. Le sujet impose des **résultats**${N}: un service SSH sur un port donné, root interdit en SSH, un pare-feu actif, une politique de mots de passe, des règles pour sudo, un hostname. Il ne dit presque jamais **où** chaque règle se règle${N}: le trouver, le régler et savoir le montrer, c'est le projet. La seule chose que tu écris toi-même est un script, \`monitoring.sh\`${N}: «${N}It must be written in bash.${N}» Les pages [cron et wall](/comprendre/born2beroot/cron-et-wall) et [Mesurer le système](/comprendre/born2beroot/mesurer-le-systeme) donnent les outils, jamais le script.`,
    },
    {
      type: 'texte',
      texte: `Le système${N}: «${N}You must choose as your operating system either the latest stable version of Debian (no testing/unstable) or the latest stable version of Rocky. Debian is highly recommended if you are new to system administration.${N}» Le sujet ne donne pas de numéro. La v5.2 date de février 2026, après la sortie de [Debian 13 «${N}trixie${N}»](https://www.debian.org/releases/trixie/) en août 2025${N}: la «${N}latest stable${N}» est donc la 13. C'est une déduction, pas une phrase du sujet${N}; ses captures d'écran montrent d'ailleurs une Debian 10 et une Rocky 8.7, de simples illustrations.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Toutes les sorties de ces pages viennent d'une **Debian 13**. Si tu as installé ta machine avant août 2025, tu as peut-être une Debian 12, voire plus ancienne${N}: \`cat /etc/debian_version\` te le dit, et certains comportements diffèrent (les [notes de version de trixie](https://www.debian.org/releases/trixie/release-notes/issues.en.html) listent ce qui a changé). Chaque page le signale quand c'est le cas.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `«${N}It is therefore forbidden to install X.org, Wayland, or any other equivalent graphics server. Otherwise, your grade will be 0.${N}» Pas d'interface graphique, même «${N}juste pour l'installation${N}». Et le sujet prévient${N}: «${N}you should know the differences between aptitude and apt, or what SELinux or AppArmor is. In short, understand what you use!${N}»`,
    },

    { type: 'titre', id: 'signature', texte: 'La signature, un fichier fragile' },
    {
      type: 'texte',
      texte: `Tu dois «${N}retrieve the signature from the ".vdi" file (or ".qcow2" for UTM users) of your virtual machine in sha1 format${N}». \`sha1sum\` lit le fichier en entier et en calcule une empreinte de 40 caractères hexadécimaux. En soutenance, l'empreinte de \`signature.txt\` est comparée à celle du disque${N}: «${N}If the two of them are not identical, your grade will be 0.${N}» Ce petit essai remplace le disque par un fichier de six octets, le copie, puis le modifie de deux façons${N}: \`touch\` change seulement sa date, \`printf 'x' >>\` lui ajoute un octet.`,
    },
    {
      type: 'prediction',
      id: 'empreintes',
      terminal: 'bash',
      commande: SIGNATURE,
      placeholder: 'Quelles empreintes sont identiques, et lesquelles changent',
      sortie: 'da5a37abc3c1e6ca21a9bc67ba325c09de16db21  vm.vdi\nda5a37abc3c1e6ca21a9bc67ba325c09de16db21  vm.vdi\n6f3f2bb6a14a1c97b24a0e74f6649fb030ebe8b9  vm.vdi\nda5a37abc3c1e6ca21a9bc67ba325c09de16db21  copie.vdi',
      surligner: ['6f3f2bb6a14a1c97b24a0e74f6649fb030ebe8b9', 'da5a37abc3c1e6ca21a9bc67ba325c09de16db21  copie.vdi'],
      explication: `\`touch\` ne change rien à l'empreinte${N}: seule la date du fichier bouge, pas son contenu. Un seul octet ajouté, et l'empreinte n'a plus rien à voir avec la précédente. La copie, elle, garde l'empreinte d'origine. Une machine virtuelle qui démarre écrit sur son disque (journaux, fichiers temporaires)${N}: le sujet le dit, «${N}your virtual machine's signature will be altered as soon as you start the virtual machine again${N}». La page [Machine virtuelle et Debian](/comprendre/born2beroot/machine-virtuelle-et-debian) revient sur le disque virtuel et ses copies.`,
      verif: { commande: SIGNATURE, attendu: '(?<![\\s\\S])da5a37abc3c1e6ca21a9bc67ba325c09de16db21\\s+vm\\.vdi\\nda5a37abc3c1e6ca21a9bc67ba325c09de16db21\\s+vm\\.vdi\\n6f3f2bb6a14a1c97b24a0e74f6649fb030ebe8b9\\s+vm\\.vdi\\nda5a37abc3c1e6ca21a9bc67ba325c09de16db21\\s+copie\\.vdi\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Le sujet propose deux parades${N}: «${N}To allow signature verification for all your evaluations, you can either duplicate the virtual machine disk file, or use a snapshots for each evaluation.${N}» La fiche de correction ajoute, côté correcteur, «${N}As a precaution, you may duplicate the original virtual machine to keep a copy.${N}» Et le disque lui-même ne va jamais dans le dépôt${N}: «${N}It is of course FORBIDDEN to include your virtual machine in your Git repository.${N}»`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Chaque expérience que tu fais sur ta machine **après** avoir calculé la signature la rend fausse. Fais tes essais avant, ou sur une copie, et calcule la signature en dernier, machine éteinte. Le [manuel de VirtualBox](https://www.virtualbox.org/manual/) et la [documentation d'UTM](https://docs.getutm.app/) expliquent comment cloner une machine.`,
    },

    { type: 'titre', id: 'snapshots', texte: `Les snapshots${N}: le sujet se contredit` },
    {
      type: 'texte',
      texte: `Un snapshot enregistre l'état d'une machine pour y revenir plus tard. Sur ce point, la v5.2 dit trois choses. Au chapitre IV${N}: «${N}No snapshots may exist at the beginning of each evaluation.${N}» Au chapitre VIII, juste après la phrase citée plus haut qui propose «${N}a snapshots for each evaluation${N}»${N}: «${N}The use of snapshots is restricted. Each defense must start without any snapshots. A snapshot dedicated to the defense will then be created and deleted at the end of the defense. You are encouraged to make tests with the snapshot features before submitting your project.${N}»`,
    },
    {
      type: 'texte',
      texte: `La version précédente du sujet, la 5.1, disait seulement «${N}The use of snapshots is prohibited.${N}» La 5.2 permet donc un snapshot par soutenance, mais demande qu'aucun n'existe au début. Comment les deux phrases s'accordent en pratique (qui crée le snapshot, quand, qui le supprime) n'est pas écrit clairement${N}: **demande au staff de ton campus** avant ta première soutenance. Dupliquer le fichier du disque reste la parade que les deux versions acceptent.`,
    },

    { type: 'titre', id: 'fiche', texte: 'Ce que le correcteur te fera faire' },
    {
      type: 'texte',
      texte: `La seule feuille de correction publique, [une capture publique de la fiche](https://github.com/wormav/42_eval/tree/main/Cursus/Born2beroot), date de mars 2023${N}: elle précède la v5.x et ne parle ni du README, ni des snapshots, ni de la modification en soutenance. Celle de l'intra peut différer. Elle commence par la signature${N}: «${N}A simple diff should allow you to compare the two signatures.${N}» Si elles diffèrent, l'évaluation s'arrête là.`,
    },
    {
      type: 'texte',
      texte: `Ensuite, tu expliques avant de montrer${N}: le fonctionnement de ta machine virtuelle, ton choix de système, les différences entre Rocky et Debian, l'intérêt des machines virtuelles, puis apt et aptitude et ce qu'est AppArmor. Pour la politique de mots de passe, la fiche précise «${N}Normally, one or two files would have been modified.${N}» et demande son intérêt, ses avantages et ses inconvénients${N}: «${N}Of course, answering that it is because the subject requires it does not count.${N}»`,
    },
    {
      type: 'texte',
      texte: `Puis viennent des **gestes**, faits par toi ou par le correcteur, sur ta machine, en direct${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Un utilisateur et un groupe', texte: `Le correcteur crée un nouvel utilisateur, avec un mot de passe qui respecte ta politique. Tu crées un groupe au nom imposé par la fiche et tu y mets ce nouvel utilisateur, puis tu l'ajoutes au groupe qui donne sudo.` },
        { titre: 'Le hostname', texte: `Le correcteur remplace ton hostname par son login, **redémarre** la machine, vérifie que le changement a tenu, puis remet l'original.` },
        { titre: 'Les partitions', texte: `Tu montres tes partitions, que le correcteur compare à l'exemple du sujet, et tu expliques ce qu'est LVM et à quoi il sert.` },
        { titre: 'sudo', texte: `Tu montres tes règles, puis une commande lancée avec sudo doit apparaître dans le journal que le sujet impose.` },
        { titre: 'Le pare-feu', texte: `Tu listes les règles actives, tu en ajoutes une pour un autre port, tu la montres, puis tu la retires.` },
        { titre: 'SSH', texte: `Le correcteur vérifie le port, se connecte en SSH avec le nouvel utilisateur, et vérifie que root ne peut pas.` },
        { titre: 'Le script', texte: `Tu montres \`monitoring.sh\` et tu l'expliques, tu le fais tourner toutes les minutes au lieu de toutes les 10, puis tu l'empêches de se lancer au démarrage **sans le modifier**. Le correcteur redémarre la machine et vérifie que le script n'a pas bougé.` },
      ],
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Chacun de ces gestes doit se faire **à la main, sans notes et sans tutoriel**, devant quelqu'un. Les pages de concept te donnent les outils et te font essayer sur des noms jouet (\`bob\`, \`jouet42\`, port 8443), jamais la séquence sur les noms de la fiche. Entraîne-toi sur une copie de ta machine, et rends-la propre ensuite.`,
    },

    { type: 'titre', id: 'ne-dit-pas', texte: 'Ce que le sujet ne dit pas' },
    {
      type: 'texte',
      texte: `Le sujet est court, et plusieurs de ses phrases laissent un choix. Ce choix t'appartient${N}: fais-le en connaissant le mécanisme, et prépare la phrase qui le justifie. Les cas les plus fréquents${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Les tailles et le nombre de volumes', texte: `«${N}You must create at least 2 encrypted partitions using LVM.${N}» Ni nom, ni taille, ni système de fichiers imposés, et l'exemple prévient${N}: «${N}The example shows arbitrary disk sizes. You need to determine the appropriate size for each partition${N}». On compare la structure, pas les chiffres.` },
        { titre: 'Les comptes déjà créés', texte: `Le sujet ne dit pas si sa politique de mots de passe touche les comptes qui existent déjà. Il dit seulement${N}: «${N}After setting up your configuration files, you will have to change all the passwords of the accounts present on the virtual machine, including the root account.${N}» Pourquoi cette phrase est là, la page [Politique de mots de passe](/comprendre/born2beroot/politique-mots-de-passe) le montre.` },
        { titre: `«${N}The TTY mode${N}»`, texte: `Le sujet ne dit pas quelle option de sudo il entend par là. Il en existe plus d'une, qui ne font pas la même chose${N}: la page [sudo et sudoers](/comprendre/born2beroot/sudo) les présente toutes les deux, sans trancher pour toi.` },
        { titre: 'Les mesures du script', texte: `Ni ce que compte «${N}The number of physical processors${N}» dans une machine virtuelle, ni ce que sont les «${N}active connections${N}», ni où ranger le script. Choisis une définition, et sache dire pourquoi.` },
      ],
    },

    { type: 'titre', id: 'readme-bonus', texte: 'Le README, le bonus et la soutenance' },
    {
      type: 'texte',
      texte: `Le README suit les mêmes règles que pour les projets C (première ligne en italique, sections Description, Instructions et Resources, usage de l'IA), avec un ajout propre au projet${N}: «${N}A Project description section must also explain your choice of operating system (Debian or Rocky), including their respective advantages and disadvantages. It must describe the main design choices made during the setup (partitioning, security policies, user management, services installed) and provide a comparison between: Debian vs Rocky Linux, AppArmor vs SELinux, UFW vs firewalld, VirtualBox vs UTM${N}». Quatre comparaisons, donc${N}: les pages de concept te donnent de quoi les écrire avec tes mots.`,
    },
    {
      type: 'texte',
      texte: `Le chapitre VIII prévoit, si la fiche le mentionne, une petite modification pendant la soutenance${N}: «${N}a minor behaviour change, a few lines of code to write or rewrite, or an easy-to-add feature${N}», par exemple «${N}a small update to a function or script, modify a display${N}». Ici, le seul script est \`monitoring.sh\`${N}: tu dois pouvoir le modifier sans hésiter.`,
    },
    {
      type: 'texte',
      texte: `Le bonus a trois parties${N}: un partitionnement plus fin, un site WordPress avec lighttpd, MariaDB et PHP, et un service de ton choix (NGINX et Apache2 exclus), à justifier. Le partitionnement bonus est traité dans [Partitions, LUKS et LVM](/comprendre/born2beroot/partitions-lvm-chiffrement), l'ouverture d'un port supplémentaire dans [Le pare-feu UFW](/comprendre/born2beroot/pare-feu-ufw)${N}; WordPress n'a pas de page.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `«${N}The bonus part will only be assessed if the mandatory part is PERFECT.${N}» Une seule règle de l'obligatoire qui manque (un compte qui n'a pas changé son mot de passe, un ancien port SSH resté ouvert) et le bonus n'est pas regardé.`,
    },

    { type: 'titre', id: 'parcours', texte: 'Par où commencer' },
    {
      type: 'texte',
      texte: `Les concepts suivent l'ordre d'une installation${N}: la machine, le disque, la sécurité du système, puis les comptes, leurs mots de passe, sudo, l'accès à distance, le pare-feu, et enfin ce qui tourne tout seul et ce qu'on mesure. Tu les retrouves dans le menu, sous la Vue d'ensemble.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Machine virtuelle et Debian', texte: `Hyperviseur, disque virtuel, signature et snapshots, Debian ou Rocky, apt ou aptitude. [Lire la page](/comprendre/born2beroot/machine-virtuelle-et-debian).` },
        { titre: 'Partitions, LUKS et LVM', texte: `Lire un \`lsblk\`${N}: partition, couche chiffrée, volumes logiques, et pourquoi LVM. [Lire la page](/comprendre/born2beroot/partitions-lvm-chiffrement).` },
        { titre: 'AppArmor', texte: `Contrôle d'accès obligatoire, profils, et la comparaison avec SELinux. [Lire la page](/comprendre/born2beroot/apparmor).` },
        { titre: 'Utilisateurs, groupes et hostname', texte: `Créer, ajouter à un groupe sans retirer des autres, et un hostname qui survit au redémarrage. [Lire la page](/comprendre/born2beroot/utilisateurs-groupes-hostname).` },
        { titre: 'Politique de mots de passe', texte: `Expiration et qualité, comptes nouveaux et comptes existants, et le cas de root. [Lire la page](/comprendre/born2beroot/politique-mots-de-passe).` },
        { titre: 'sudo et sudoers', texte: `La syntaxe, les défauts lus dans la man page, deux journaux différents. [Lire la page](/comprendre/born2beroot/sudo).` },
        { titre: 'SSH', texte: `Client et serveur, port, root, et quelle ligne de configuration gagne. [Lire la page](/comprendre/born2beroot/ssh).` },
        { titre: 'Le pare-feu UFW', texte: `Politique par défaut, règles, tcp et udp, pare-feu actif au démarrage. [Lire la page](/comprendre/born2beroot/pare-feu-ufw).` },
        { titre: 'cron et wall', texte: `Cinq champs, l'horloge contre le démarrage, et écrire sur tous les terminaux. [Lire la page](/comprendre/born2beroot/cron-et-wall).` },
        { titre: 'Mesurer le système', texte: `Où Linux expose chaque mesure, une commande à la fois. [Lire la page](/comprendre/born2beroot/mesurer-le-systeme).` },
      ],
    },
  ],
  essaie: [
    { type: 'titre', id: 'quelle-debian', texte: `Quelle Debian as-tu${N}?` },
    {
      type: 'texte',
      texte: `La première commande que le sujet donne pour vérifier ta machine est \`head -n 2 /etc/os-release\`. \`/etc/debian_version\` donne la version précise. Les deux fichiers se lisent sans droits particuliers et ne modifient rien.`,
    },
    {
      type: 'prediction',
      id: 'version',
      terminal: 'bash',
      commande: VERSION,
      placeholder: 'Le nom de la version, et son numéro',
      sortie: 'PRETTY_NAME="Debian GNU/Linux 13 (trixie)"\nNAME="Debian GNU/Linux"\n13.7',
      surligner: ['13 (trixie)'],
      explication: `La sortie vient du banc de ces pages, une Debian 13.7. Le chiffre après le point (la «${N}point release${N}») augmente avec les mises à jour${N}: sur ta machine, il peut être différent, et c'est sans importance. Ce qui compte, c'est le 13${N}: si tu lis \`12 (bookworm)\`, ta machine n'est plus la «${N}latest stable${N}», et certaines pages te signaleront des différences. La capture du sujet, elle, affiche \`Debian GNU/Linux 10 (buster)\`${N}: une illustration ancienne, pas la version attendue.`,
      verif: { commande: VERSION, attendu: '(?<![\\s\\S])PRETTY_NAME="Debian GNU/Linux 13 \\(trixie\\)"\\nNAME="Debian GNU/Linux"\\n13\\.\\d+\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'sur-ta-vm', texte: 'Les commandes de vérification du sujet, sur ta VM' },
    {
      type: 'texte',
      texte: `Le sujet donne, en capture d'écran, les commandes qui vérifient une partie de ses exigences sur Debian${N}: \`head -n 2 /etc/os-release\`, \`/usr/sbin/aa-status\`, \`ss -tunlp\` et \`/usr/sbin/ufw status\`. Les trois dernières ne disent rien d'utile dans un conteneur (ni AppArmor, ni service SSH, ni droit de lire le pare-feu)${N}: elles se lancent sur **ta machine virtuelle**. Ce sont des commandes de lecture${N}: elles ne modifient rien, il n'y a rien à défaire. Si ton utilisateur n'est pas root, certaines peuvent demander \`sudo\` devant elles (le banc de ces pages tourne en root${N}: ce point n'y est pas vérifié).`,
    },
    {
      type: 'prediction',
      id: 'aa-status',
      terminal: 'ta VM',
      commande: AA_STATUS,
      placeholder: 'La première ligne affichée',
      sortie: 'apparmor module is loaded.',
      surligner: ['loaded'],
      explication: `Cette ligne est celle de la **capture du sujet** (p. 11), pas une mesure de ces pages. Sur ta machine, la suite liste les profils chargés et leur mode${N}; la page [AppArmor](/comprendre/born2beroot/apparmor) explique comment la lire. Lancée dans un conteneur sans AppArmor, la même commande répond \`apparmor not present.\` et sort avec le code 1. Sur ta VM, toute autre réponse que celle de la capture doit t'alerter${N}: le sujet veut AppArmor «${N}running at startup${N}». Fais de même avec \`ss -tunlp\` et \`/usr/sbin/ufw status\`${N}: compare chaque sortie à la capture du sujet, ligne par ligne, et note ce qui manque.`,
      verif: null,
      noteVerif: `À faire sur ta VM${N}: le banc n'a pas d'AppArmor (\`aa-status\` y répond \`apparmor not present.\`, code de sortie 1, vérifié), ni service SSH lancé, ni la capacité réseau qu'exige \`ufw status\`. La sortie montrée est la première ligne de la capture Debian du sujet v5.2 (p. 11). Commande en lecture seule${N}: rien à défaire.`,
    },

    { type: 'titre', id: 'ta-liste', texte: 'Ta liste des règles' },
    {
      type: 'texte',
      texte: `Avant de toucher à ta machine, fais ta propre liste. Elle te servira de fil pendant l'installation, puis de répétition avant la soutenance.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Une ligne par règle', texte: `Relis le chapitre V du sujet et recopie chaque exigence sur une ligne, avec ses mots${N}: le port SSH, root en SSH, le pare-feu, le hostname, chaque règle de mot de passe, chaque règle de sudo, chaque information du script. Tu dois arriver à plus de vingt lignes.` },
        { titre: 'Trois colonnes', texte: `À côté de chaque règle, deux colonnes vides${N}: «${N}l'outil qui la porte${N}» et «${N}la commande qui la vérifie${N}». Ne remplis la deuxième qu'**après** avoir lu la page du concept${N}: deviner un nom de fichier, c'est le meilleur moyen de régler la mauvaise chose.` },
        { titre: 'Les défauts', texte: `Pour chaque règle, note aussi ce que fait Debian **sans rien changer**. Certaines règles sont déjà le comportement par défaut, d'autres non${N}; la man page le dit, et le correcteur te demandera de montrer où c'est réglé.` },
        { titre: 'Les gestes', texte: `En bas de la liste, les sept gestes de la fiche. Pour chacun, écris de mémoire ce que tu taperais, puis teste-le sur une copie de ta machine, avec des noms jouet.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Que contient ton dépôt Git pour Born2beroot${N}?`,
      options: [
        `Le disque de la machine virtuelle et un README`,
        `\`signature.txt\` et \`README.md\`, à la racine`,
        `Tes fichiers de configuration et \`monitoring.sh\``,
      ],
      bonne: 1,
      explication: `«${N}You only need to submit the expected README.md file, and a signature.txt file at the root of your Git repository${N}». Le disque est interdit dans le dépôt («${N}It is of course FORBIDDEN${N}»)${N}: la machine est évaluée en direct, et sa signature comparée à celle de \`signature.txt\`.`,
      revoir: 'sujet',
    },
    {
      question: `Tu as calculé ta signature, puis redémarré ta machine pour vérifier un réglage. Que se passe-t-il en soutenance${N}?`,
      options: [
        `Rien${N}: la signature ne dépend que de la configuration`,
        `Rien${N}: seule la date du disque a changé, comme avec \`touch\``,
        `Les empreintes ne correspondent plus${N}: la note est 0`,
      ],
      bonne: 2,
      explication: `«${N}your virtual machine's signature will be altered as soon as you start the virtual machine again${N}»${N}: une machine qui démarre écrit sur son disque, et un seul octet changé change toute l'empreinte. «${N}If the two of them are not identical, your grade will be 0.${N}» D'où la copie du disque, ou une nouvelle signature calculée en dernier.`,
      revoir: 'signature',
    },
    {
      question: `Ta partie obligatoire a une règle de mot de passe qui manque, mais ton WordPress marche parfaitement. Ton bonus${N}?`,
      options: [
        `N'est pas évalué${N}: l'obligatoire doit être parfait`,
        `Compte à moitié${N}: il compense la règle manquante`,
        `Compte en entier${N}: le bonus est noté à part`,
      ],
      bonne: 0,
      explication: `«${N}The bonus part will only be assessed if the mandatory part is PERFECT.${N}» Une seule exigence manquante suffit pour que le bonus ne soit pas regardé.`,
      revoir: 'readme-bonus',
    },
  ],
  defi: `Sur une copie de ta machine, sans notes ni IA, chronomètre-toi${N}: ajoute un utilisateur \`bob\`, crée un groupe \`jouet42\`, mets \`bob\` dedans **sans le retirer de ses autres groupes**, puis prouve-le avec une commande que le correcteur peut lire. Ensuite, supprime \`bob\` et \`jouet42\` et vérifie qu'il n'en reste rien. Combien de commandes as-tu tapées, et saurais-tu dire ce que fait chacune${N}? Si tu l'as fait sur ta vraie machine, ta signature n'est plus bonne${N}: recalcule-la.`,
  precedent: null,
  suivant: { slug: 'machine-virtuelle-et-debian', titre: 'Machine virtuelle et Debian' },
}
