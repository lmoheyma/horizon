// Page « AppArmor » : matiere dans docs/ressources/born2beroot-carte.md, concept 4, §1.2 (encadres du systeme, captures p. 11 aa-status et sestatus), §2.1 (fiche), §5.A.8 (actif par defaut : a verifier) et §5.C.
// Banc : image horizon-docs-verif-born2beroot:13 (Debian 13.7, arm64 natif, outils et profils AppArmor 4.1.0, sans le module) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier). Le banc partage le noyau de Docker Desktop, sans AppArmor : `aa-status` y repond « apparmor not present. », code 1. `aa-status`, `systemctl` et la lecture de /etc/apparmor.d sur la VM sont en `verif: null`, en lecture seule.
// Ce que le banc verifie : les droits Unix (chmod, ls -l, runuser, root qui passe outre), le code de sortie d'aa-status sans AppArmor, et la lecture de profils livres par le paquet apparmor (lsb_release, Xorg).
// Citations : sujet v5.2 et fiche publique de 2023 ; apparmor(7) DESCRIPTION et « Complain mode » ; apparmor.d(5) DESCRIPTION, « Profile Mode », « Access Modes » ; aa-status(8) DESCRIPTION, EXIT STATUS, BUGS (image du banc).
// Limite anti-corrige (carte §5.C) : on lit des profils livres, on n'en ecrit ni n'en modifie aucun (carte : « hors sujet ») ; aucune commande qui desactive AppArmor ou change le mode d'un profil ; la comparaison AppArmor / SELinux du README reste a rediger par l'etudiant.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const DAC_REFUS = `exec 2>&1
useradd bob
useradd eve
cd "$(mktemp -d)" && chmod 755 .
echo secret > note && chown bob:bob note
runuser -u bob -- chmod 600 note
ls -l note
runuser -u eve -- cat note
runuser -u eve -- chmod 644 note`

const DAC_PROPRIO = `exec 2>&1
useradd bob
useradd eve
cd "$(mktemp -d)" && chmod 755 .
echo secret > note && chown bob:bob note
runuser -u bob -- chmod 600 note
runuser -u bob -- chmod 644 note
ls -l note
runuser -u eve -- cat note`

const ROOT = `cd "$(mktemp -d)"
echo secret > note
chmod 000 note
ls -l note
id -un
cat note`

const AA_BANC = `aa-status 2>&1
echo "code $?"`

const PROFIL = `grep -n -E '^profile|debian_version|apt-cache' /etc/apparmor.d/lsb_release`

const MODES = `grep -c 'flags=' /etc/apparmor.d/lsb_release
grep -o 'flags=([^)]*)' /etc/apparmor.d/Xorg`

const AA_VM = `sudo aa-status`

const DEMARRAGE_VM = `systemctl is-enabled apparmor
aa-enabled
cat /etc/debian_version`

const PROFILS_VM = `ls /etc/apparmor.d/
cat /etc/apparmor.d/lsb_release`

export const apparmor: DocsPage = {
  projet: 'born2beroot',
  slug: 'apparmor',
  titre: 'AppArmor',
  intro: `Après cette page, tu sauras dire ce qu'est AppArmor en une phrase, expliquer la différence entre les droits Unix (DAC) et un contrôle d'accès obligatoire (MAC), lire une règle de profil, distinguer les modes enforce et complain, lire la sortie de \`aa-status\` sur ta VM, et comparer AppArmor à SELinux.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'machine-virtuelle-et-debian', titre: 'Machine virtuelle et Debian' },
  mans: ['man 7 apparmor', 'man 5 apparmor.d', 'man 8 aa-status'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet demande' },
    {
      type: 'texte',
      texte: `Le sujet tient en deux encadrés. Le premier${N}: «${N}AppArmor for Debian must be running at startup too.${N}» Le second${N}: «${N}During the defense, you will be asked a few questions about the operating system you chose. For instance, you should know the differences between aptitude and apt, or what SELinux or AppArmor is. In short, understand what you use!${N}» La fiche de 2023 le confirme${N}: tu expliques «${N}what APPArmor is${N}». Et le README doit comparer «${N}AppArmor vs SELinux${N}». Rien à configurer, donc, mais tout à comprendre${N}: un service qui tourne, et une idée à savoir défendre.`,
    },

    { type: 'titre', id: 'dac', texte: 'Les droits Unix : le propriétaire décide' },
    {
      type: 'texte',
      texte: `Tu connais déjà le premier contrôle d'accès de Linux${N}: chaque fichier a un propriétaire, un groupe, et neuf bits \`rwx\` (lire, écrire, exécuter) pour le propriétaire, le groupe et les autres. \`ls -l\` les affiche, \`chmod\` les change. Ce modèle s'appelle **DAC**, «${N}Discretionary Access Control${N}»${N}: contrôle **discrétionnaire**, parce que c'est le propriétaire du fichier qui décide, à sa discrétion, qui peut y toucher. S'il veut ouvrir son fichier à tout le monde, personne ne l'en empêche.`,
    },
    {
      type: 'texte',
      texte: `Ce modèle a deux limites. D'abord, les droits suivent l'**utilisateur**, pas le programme${N}: tout programme que tu lances a tous tes droits, y compris celui qui a une faille. Ensuite, root passe outre les bits \`rwx\`${N}: un fichier en \`---------\` reste lisible par root (tu le vérifies plus bas). Un serveur web qui tourne en root et se fait détourner peut donc tout lire.`,
    },

    { type: 'titre', id: 'mac', texte: "AppArmor : une règle par programme, même pour root" },
    {
      type: 'texte',
      texte: `AppArmor ajoute un second contrôle, **obligatoire** (MAC, «${N}Mandatory Access Control${N}»)${N}: les règles sont fixées par l'administrateur, et le propriétaire d'un fichier ne peut pas les lever. La man page \`apparmor(7)\` commence ainsi${N}: «${N}AppArmor is a kernel enhancement to confine programs to a limited set of resources. AppArmor's unique security model is to bind access control attributes to programs rather than to users.${N}» Les règles sont attachées aux **programmes**, pas aux utilisateurs.`,
    },
    {
      type: 'texte',
      texte: `Chaque programme confiné a un **profil**, une liste de ce qu'il a le droit de faire. Les deux contrôles s'additionnent${N}: un accès doit passer les droits Unix **et** le profil. Et root n'y échappe pas. \`apparmor(7)\`${N}: «${N}AppArmor also restricts what privileged operations a confined process may execute, even if the process is running as root.${N}» C'est tout l'intérêt${N}: si un service confiné est détourné, l'attaquant hérite de son profil, pas de la machine entière.`,
    },
    {
      type: 'texte',
      texte: `Un programme sans profil est dit **unconfined**${N}: AppArmor ne le restreint pas, seuls les droits Unix s'appliquent. Le profil se pose au lancement du programme${N}: «${N}once a profile is loaded for a program, that program will be confined on the next exec${N}» (\`apparmor(7)\`). En général, ton shell et tes commandes du quotidien n'ont pas de profil${N}: AppArmor vise surtout les services exposés et les applications à risque.`,
    },

    { type: 'titre', id: 'profil', texte: 'Un profil, ligne par ligne' },
    {
      type: 'texte',
      texte: `Les profils sont des fichiers texte, rangés dans \`/etc/apparmor.d/\`, et chargés dans le noyau par \`apparmor_parser\`. \`apparmor.d(5)\`${N}: «${N}AppArmor profiles describe mandatory access rights granted to given programs${N}». Voici des lignes du profil \`lsb_release\`, livré par le paquet \`apparmor\` de Debian 13${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'profile lsb_release {', texte: `Le début du profil, et son nom. D'habitude, le nom est suivi du chemin du programme auquel il s'attache (\`profile nom /chemin/du/programme {\`). Celui-ci n'en a pas, exprès${N}: un commentaire en tête du fichier explique qu'il ne doit confiner \`lsb_release\` que lancé par un autre programme confiné.` },
        { titre: '/etc/debian_version r,', texte: `Une **règle de chemin**${N}: un chemin, des modes d'accès, et une virgule qui termine toujours la règle. \`r\` pour lire, \`w\` pour écrire, \`ix\` pour exécuter un programme qui hérite du même profil (la liste complète est dans la section «${N}Access Modes${N}» de \`apparmor.d(5)\`). Les chemins acceptent des motifs${N}: \`/usr/share/dpkg/** r,\` couvre tout ce qui est dessous.` },
        { titre: 'deny /usr/bin/apt-cache x,', texte: `Une règle de **refus**, explicite. Mais ce qui n'est pas permis est déjà refusé${N}: en mode enforce, «${N}if the profile rules do not grant permission the action will be denied${N}» (\`apparmor.d(5)\`). Un profil est une liste blanche.` },
      ],
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Le sujet ne te demande pas d'écrire de profil. Savoir en lire un suffit à répondre «${N}ce que fait un profil${N}», et c'est ce que fait cette page.`,
    },

    { type: 'titre', id: 'modes', texte: 'enforce et complain' },
    {
      type: 'texte',
      texte: `Un profil chargé a un **mode**. \`apparmor(7)\`${N}: «${N}AppArmor can operate in two modes: enforcement, and complain or learning${N}».`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'enforce', texte: `«${N}Profiles loaded in enforcement mode will result in enforcement of the policy defined in the profile as well as reporting policy violation attempts to syslogd.${N}» L'accès interdit est refusé (le programme reçoit une erreur d'accès) **et** journalisé. C'est le mode par défaut${N}: «${N}If no mode is specified the profile defaults to enforce mode${N}» (\`apparmor.d(5)\`).` },
        { titre: 'complain', texte: `«${N}Profiles loaded in complain mode will not enforce policy. Instead, it will report policy violation attempts.${N}» L'accès interdit est **permis**, et seulement journalisé. Il sert à mettre au point un profil${N}: on regarde ce que le programme fait vraiment, puis on écrit les règles. Un profil le demande par \`flags=(complain)\` sur sa ligne \`profile\`.` },
      ],
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `\`apparmor(7)\` prévient${N}: «${N}complain mode does not provide any security, only auditing, while it is enabled.${N}» Un profil en complain ne protège de rien. Les profils du paquet de Debian 13 ont d'autres modes encore (\`unconfined\`, \`kill\`…)${N}; la section «${N}Profile Mode${N}» de \`apparmor.d(5)\` les décrit tous.`,
    },

    { type: 'titre', id: 'aa-status', texte: 'aa-status, la commande du sujet' },
    {
      type: 'texte',
      texte: `Le sujet montre, en capture, la commande qui vérifie AppArmor sur Debian${N}: \`/usr/sbin/aa-status\`, dont la première ligne est «${N}apparmor module is loaded.${N}». \`aa-status(8)\`${N}: «${N}aa-status will report various aspects of the current state of AppArmor confinement.${N}» La man page donne cet exemple de sortie${N}: «${N}apparmor module is loaded. 110 profiles are loaded. 102 profiles are in enforce mode. 8 profiles are in complain mode. Out of 129 processes running: 13 processes have profiles defined.${N}…${N}» Tu y lis le module, les profils chargés, leur mode, puis les processus confinés. Les nombres de ta VM seront les tiens.`,
    },
    {
      type: 'texte',
      texte: `Deux détails de la man page. «${N}aa-status must be run as root to read the state of the loaded policy${N}»${N}: sans \`sudo\`, tu n'apprends presque rien. Et son code de sortie est un diagnostic ([aa-status(8)](https://manpages.debian.org/trixie/apparmor/aa-status.8.en.html))${N}: \`0\` si AppArmor est actif avec des profils chargés, \`1\` s'il n'est pas actif, \`2\` s'il est actif sans profil, \`4\` s'il te manque les droits (section «${N}EXIT STATUS${N}»).`,
    },
    {
      type: 'texte',
      texte: `«${N}Running at startup${N}» veut dire deux choses${N}: AppArmor tourne **maintenant**, et il reviendra **au prochain démarrage**. \`aa-status\` répond à la première. Pour la seconde, \`apparmor(7)\` dit que les profils sont chargés «${N}typically through the apparmor.service systemd unit${N}»${N}: c'est cette unité qui doit être activée au démarrage. On le dit souvent actif par défaut sur Debian (voir le [wiki Debian AppArmor](https://wiki.debian.org/AppArmor/HowToUse))${N}; ces pages ne l'ont pas vérifié sur une Debian 13 fraîche. Ne le tiens pas pour acquis${N}: vérifie-le sur ta VM, plus bas. Les outils du banc sont en version 4.1.0${N}; une Debian 12 (\`cat /etc/debian_version\`) a une version plus ancienne, dont la sortie peut différer.`,
    },

    { type: 'titre', id: 'selinux', texte: "SELinux, l'équivalent de Rocky" },
    {
      type: 'texte',
      texte: `Sur Rocky, le sujet demande l'équivalent${N}: «${N}SELinux must be running at startup and its configuration has to be adapted for the project's needs.${N}» SELinux est aussi un contrôle d'accès obligatoire, mais il ne raisonne pas pareil. AppArmor décrit ce qu'un programme peut faire avec des **chemins**${N}: \`/etc/debian_version r,\`. SELinux pose une **étiquette** (un contexte) sur chaque fichier et chaque processus, et sa politique dit quelles étiquettes peuvent agir sur quelles autres.`,
    },
    {
      type: 'texte',
      texte: `La capture Rocky du sujet montre \`sestatus\`${N}: «${N}SELinux status: enabled${N}», «${N}Current mode: enforcing${N}», «${N}Loaded policy name: targeted${N}». \`enforcing\` joue le rôle d'enforce, \`permissive\` celui de complain${N}; la politique \`targeted\`, comme son nom l'indique, vise des services ciblés. La [documentation de Rocky Linux](https://docs.rockylinux.org/) détaille SELinux. Pour le README, la comparaison est à toi${N}: ce que chacun protège, comment il décrit ses règles, et pourquoi chaque distribution a choisi le sien.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'dac-banc', texte: 'Les droits Unix au banc' },
    {
      type: 'texte',
      texte: `Deux utilisateurs jouets, \`bob\` et \`eve\`, et un fichier \`note\` qui appartient à \`bob\`. \`runuser -u bob -- commande\` lance la commande en tant que \`bob\`. \`exec 2>&1\` mêle les messages d'erreur à la sortie normale, pour les lire dans l'ordre${N}; tu le reverras plus bas. Le conteneur est jetable${N}: rien ne reste après.`,
    },
    {
      type: 'prediction',
      id: 'dac-refus',
      terminal: 'bash',
      commande: DAC_REFUS,
      placeholder: 'eve peut-elle lire note ? Changer ses droits ?',
      sortie: "-rw------- 1 bob bob 7 Nov  7 11:33 note\ncat: note: Permission denied\nchmod: changing permissions of 'note': Operation not permitted",
      surligner: ['Permission denied', 'Operation not permitted'],
      explication: `\`rw-------\`${N}: seul le propriétaire lit et écrit. \`eve\` ne peut ni lire le fichier, ni changer ses droits${N}: \`chmod\` est réservé au propriétaire (et à root). La date de la ligne \`ls\` est celle du lancement.`,
      verif: { commande: DAC_REFUS, attendu: "(?<![\\s\\S])-rw------- 1 bob bob 7 .+ note\\ncat: note: Permission denied\\nchmod: changing permissions of 'note': Operation not permitted\\s*(?![\\s\\S])" },
    },
    {
      type: 'prediction',
      id: 'dac-proprio',
      terminal: 'bash',
      commande: DAC_PROPRIO,
      placeholder: "Et si bob décide d'ouvrir son fichier ?",
      sortie: '-rw-r--r-- 1 bob bob 7 Nov  7 11:33 note\nsecret',
      surligner: ['secret'],
      explication: `\`bob\` a ouvert son fichier en lecture à tous, et personne n'a eu à l'approuver${N}: c'est le «${N}discrétionnaire${N}» de DAC. Un profil AppArmor, lui, ne se lève pas avec un \`chmod\`.`,
      verif: { commande: DAC_PROPRIO, attendu: '(?<![\\s\\S])-rw-r--r-- 1 bob bob 7 .+ note\\nsecret\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'root-passe',
      terminal: 'bash',
      commande: ROOT,
      placeholder: 'Un fichier sans aucun droit : root peut-il le lire ?',
      sortie: '---------- 1 root root 7 Nov  7 11:33 note\nroot\nsecret',
      surligner: ['secret'],
      explication: `Aucun bit \`r\`, et pourtant root lit le fichier${N}: les droits Unix ne l'arrêtent pas. C'est le trou que comble un contrôle obligatoire${N}: un programme root confiné par AppArmor ne lit que ce que son profil permet.`,
      verif: { commande: ROOT, attendu: '(?<![\\s\\S])---------- 1 root root 7 .+ note\\nroot\\nsecret\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'profils-banc', texte: 'Lire des profils, sans AppArmor' },
    {
      type: 'texte',
      texte: `Un conteneur partage le noyau de la machine qui le fait tourner, et celui du banc n'a pas AppArmor. Avant de lancer, relis les codes de sortie d'\`aa-status\`.`,
    },
    {
      type: 'prediction',
      id: 'aa-banc',
      terminal: 'bash',
      commande: AA_BANC,
      placeholder: 'Que répond aa-status, et avec quel code ?',
      sortie: 'apparmor not present.\ncode 1',
      surligner: ['code 1'],
      explication: `Code \`1\`${N}: «${N}if apparmor is not enabled/loaded${N}». C'est exactement ce que le correcteur ne doit pas voir sur ta VM. Les outils et les profils sont installés, mais le noyau ne les applique pas.`,
      verif: { commande: AA_BANC, attendu: '(?<![\\s\\S])apparmor not present\\.\\ncode 1\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Les profils, eux, sont là${N}: le paquet \`apparmor\` les a déposés dans \`/etc/apparmor.d/\`. On peut les lire. Trois lignes du profil \`lsb_release\`, avec leur numéro${N}:`,
    },
    {
      type: 'prediction',
      id: 'lire-profil',
      terminal: 'bash',
      commande: PROFIL,
      placeholder: 'Que peut faire lsb_release avec /etc/debian_version ? Avec apt-cache ?',
      sortie: '12:profile lsb_release {\n24:  /etc/debian_version r,\n41:  deny /usr/bin/apt-cache x,',
      surligner: ['r,', 'deny'],
      explication: `Lire \`/etc/debian_version\`, oui${N}; exécuter \`apt-cache\`, non, et le refus est écrit noir sur blanc. Un fichier qui n'apparaît dans aucune règle (\`/etc/shadow\`, par exemple) serait refusé aussi, sans ligne \`deny\`${N}: tout ce qui n'est pas permis est interdit.`,
      verif: { commande: PROFIL, attendu: '(?<![\\s\\S])12:profile lsb_release \\{\\n24:  /etc/debian_version r,\\n41:  deny /usr/bin/apt-cache x,\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'lire-mode',
      terminal: 'bash',
      commande: MODES,
      placeholder: 'En quel mode est chacun de ces deux profils ?',
      sortie: '0\nflags=(complain,attach_disconnected, complain)',
      surligner: ['complain'],
      explication: `\`lsb_release\` n'a aucun \`flags=\`${N}: il est en enforce, le mode par défaut. Le profil \`Xorg\` (le serveur graphique, interdit sur ta VM) est livré en complain${N}: il journalise sans rien refuser (le mot y figure deux fois, c'est le fichier tel que livré). Ce que dit le fichier n'est que l'intention${N}: le mode **chargé** se lit avec \`aa-status\`.`,
      verif: { commande: MODES, attendu: '(?<![\\s\\S])0\\nflags=\\(complain,attach_disconnected, complain\\)\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'sur-ta-vm', texte: 'Sur ta VM' },
    {
      type: 'texte',
      texte: `Les commandes suivantes se lancent sur **ta machine virtuelle**. Elles ne font que lire${N}: rien à défaire. Aucune ne change le mode d'un profil ni n'arrête AppArmor. Le banc ne peut pas les jouer${N}: aucune sortie de VM n'est inventée ici.`,
    },
    {
      type: 'prediction',
      id: 'aa-vm',
      terminal: 'ta VM',
      commande: AA_VM,
      placeholder: 'Combien de profils chargés ? Combien en enforce, en complain ? Combien de processus confinés ?',
      sortie: 'apparmor module is loaded.',
      surligner: ['apparmor module is loaded.'],
      explication: `Cette ligne est celle de la **capture du sujet** (p. 11), pas une mesure. La suite, sur ta machine, compte les profils par mode puis liste les processus qui ont un profil. Les nombres n'ont pas de bonne valeur${N}: ce qui compte, c'est le module chargé et des profils en enforce. Lance aussi \`aa-status\` **sans** \`sudo\` et \`echo $?\`${N}: quel code${N}?`,
      verif: null,
      noteVerif: `À faire sur ta VM${N}: au banc, \`aa-status\` répond «${N}apparmor not present.${N}», code 1 (vérifié ci-dessus), faute d'AppArmor dans le noyau. La sortie affichée est la première ligne de la capture du sujet v5.2 (p. 11). Commande en lecture seule${N}: rien à défaire.`,
    },
    {
      type: 'prediction',
      id: 'demarrage-vm',
      terminal: 'ta VM',
      commande: DEMARRAGE_VM,
      placeholder: 'AppArmor reviendra-t-il au prochain démarrage ?',
      sortie: null,
      surligner: [],
      explication: `\`systemctl is-enabled\` dit si l'unité \`apparmor.service\` est lancée au démarrage${N}; \`aa-enabled\` répond par oui ou non pour le noyau, maintenant. Les deux ensemble couvrent «${N}running at startup${N}». Si l'une des réponses te surprend, lis \`systemctl status apparmor\` avant de toucher à quoi que ce soit. La dernière ligne te dit sur quelle version de Debian tu lis tout ça.`,
      verif: null,
      noteVerif: `À faire sur ta VM${N}: au banc, pas de systemd (PID 1 est \`bash\`) et \`aa-enabled\` répond «${N}No - not available on this system.${N}» (vérifié). Aucune sortie montrée${N}: le sujet n'en donne pas, et l'état par défaut sur Debian 13 n'a pas été vérifié. Commandes en lecture seule${N}: rien à défaire.`,
    },
    {
      type: 'prediction',
      id: 'profils-vm',
      terminal: 'ta VM',
      commande: PROFILS_VM,
      placeholder: "Les mêmes profils qu'au banc ? Retrouves-tu les trois lignes lues plus haut ?",
      sortie: null,
      surligner: [],
      explication: `La liste dépend des paquets installés${N}: chaque paquet peut déposer son profil. Si \`lsb_release\` y est, retrouve les règles lues au banc. Puis choisis un nom de la sortie d'\`aa-status\`, cherche son fichier, et lis-en une règle de chemin à voix haute${N}: programme, chemin, droit.`,
      verif: null,
      noteVerif: `À faire sur ta VM${N}: au banc, \`/etc/apparmor.d\` contient les profils du paquet \`apparmor\` 4.1.0 (vérifié), mais la liste de ta VM dépend de ce que tu as installé. Aucune sortie montrée. Commandes en lecture seule${N}: rien à défaire.`,
    },
  ],
  verifie: [
    {
      question: `Un service tourne en root et se fait détourner. Ses droits Unix le laissent tout lire. AppArmor peut-il encore l'arrêter${N}?`,
      options: [
        `Non${N}: root passe outre tous les contrôles`,
        `Oui, si le service a un profil en enforce${N}: le profil s'applique «${N}even if the process is running as root${N}»`,
        `Oui, mais seulement si le fichier est en \`chmod 000\``,
      ],
      bonne: 1,
      explication: `C'est l'intérêt du contrôle obligatoire${N}: il s'ajoute aux droits Unix, et root confiné reste confiné. Un \`chmod 000\` n'arrête pas root (vu au banc).`,
      revoir: 'mac',
    },
    {
      question: `Pourquoi les droits \`rwx\` sont-ils dits «${N}discrétionnaires${N}»${N}?`,
      options: [
        `Parce que le propriétaire d'un fichier décide lui-même qui y accède`,
        `Parce qu'ils sont facultatifs`,
        `Parce que seul root peut les changer`,
      ],
      bonne: 0,
      explication: `\`bob\` a ouvert sa note à tous d'un \`chmod\`, sans rien demander. Un profil AppArmor est fixé par l'administrateur, pas par le propriétaire du fichier.`,
      revoir: 'dac',
    },
    {
      question: `Un profil est en mode complain. Le programme tente une lecture que le profil ne permet pas. Que se passe-t-il${N}?`,
      options: [
        `La lecture est refusée et journalisée`,
        `Le programme est tué`,
        `La lecture est permise, et journalisée`,
      ],
      bonne: 2,
      explication: `«${N}Profiles loaded in complain mode will not enforce policy. Instead, it will report policy violation attempts.${N}» Refuser et journaliser, c'est enforce. Être tué, c'est le mode \`kill\`.`,
      revoir: 'modes',
    },
    {
      question: `\`aa-status\` termine avec le code 1. Qu'est-ce que ça veut dire${N}?`,
      options: [
        `AppArmor tourne avec un seul profil`,
        `AppArmor n'est pas actif`,
        `Tu n'as pas lancé la commande avec \`sudo\``,
      ],
      bonne: 1,
      explication: `«${N}1 if apparmor is not enabled/loaded.${N}» C'est ce que répond le banc. Le manque de droits donne le code 4.`,
      revoir: 'aa-status',
    },
    {
      question: `Quelle est la différence de fond entre AppArmor et SELinux${N}?`,
      options: [
        `AppArmor est un contrôle obligatoire, SELinux discrétionnaire`,
        `AppArmor décrit les accès par chemins de fichiers, SELinux par étiquettes posées sur les fichiers et les processus`,
        `SELinux n'a pas de mode qui journalise sans refuser`,
      ],
      bonne: 1,
      explication: `Tous deux sont des MAC. AppArmor raisonne par chemins (\`/etc/debian_version r,\`), SELinux par contextes. Et SELinux a son mode qui journalise sans refuser${N}: \`permissive\`.`,
      revoir: 'selinux',
    },
  ],
  defi: `Sur ta VM, sans notes ni IA${N}: le correcteur pointe un profil au hasard dans la sortie d'\`aa-status\`. Dis-lui dans quel mode il est chargé et ce que ce mode change pour le programme, puis explique une règle de son fichier. Enfin, sans relire cette page${N}: qu'est-ce que ce profil empêche qu'un \`chmod\` ne pourrait pas empêcher, et pourquoi le même programme lancé par root resterait-il limité${N}?`,
  precedent: { slug: 'partitions-lvm-chiffrement', titre: 'Partitions, LUKS et LVM' },
  suivant: { slug: 'utilisateurs-groupes-hostname', titre: 'Utilisateurs, groupes et hostname' },
}
