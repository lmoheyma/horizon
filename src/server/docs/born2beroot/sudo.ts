// Page « sudo et sudoers » : matiere dans docs/ressources/born2beroot-carte.md, concept 7, §1.2 (sudo, « ce que le sujet ne dit pas »), §2.1 (fiche : SUDO), §2.3 (passwd_tries, message, secure_path, use_pty, requiretty, deux journaux, visudo, sudoers.d) et §5.B.3 a 5.B.5.
// Banc : image horizon-docs-verif-born2beroot:13 (Debian 13.7, arm64 natif, sudo 1.9.16p2) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier). Le banc est root, sans terminal (`tty` : « not a tty ») : `runuser -u t -- sudo -S` lit le mot de passe jouet sur stdin. Chaque commande cree `t` et son fichier /etc/sudoers.d/jouet : une regle `t ALL=(ALL) ALL` et au plus une ligne `Defaults:t`.
// Ce que le banc verifie : visudo -c et les Defaults de Debian, sudo -V (defauts lus par root), visudo -c -f sur des fichiers jouet (syntaxe, valeur, faute de frappe), droits et nom dans sudoers.d, puis une option a la fois : passwd_tries, badpass_message, logfile, le repli des lignes du journal (loglinelen 80 : une entree sur trois lignes, relecture finale I3), log_output avec iolog_dir et sudoreplay, requiretty, secure_path. Le delai de PAM apres un mauvais mot de passe (environ 2 s) n'entre dans aucun motif. Nom du conteneur et dates : par motif.
// Citations : sujet v5.2 et fiche publique de 2023 ; sudoers(5) « Defaults », « Including other files from within sudoers », passwd_tries, badpass_message, logfile, loglinelen, log_input, log_output, iolog_dir, requiretty, use_pty, secure_path, « I/O LOGGING » ; visudo(8) DESCRIPTION et -c ; sudoreplay(8) DESCRIPTION (man pages de l'image, rendues par mandoc).
// Limite anti-corrige (carte §5.C, rulings §5.B.3 a 5.B.5) : chaque Defaults est montre seul, sur `t` (`Defaults:t`), jamais pour %sudo ni pour tous, avec les valeurs jouet (passwd_tries=2, badpass_message="Rate, encore une fois", logfile=/tmp/journal-sudo, iolog_dir=/tmp/io) ; log_output seul avec iolog_dir (ruling 5.B.3), log_input renvoye a « I/O LOGGING », jamais /var/log/sudo/ ; passwd_tries 3, secure_path et use_pty de Debian dits comme lecture ; requiretty et use_pty presentes sans trancher. Le secure_path jouet /tmp/x:/usr/bin montre le piege du mecanisme, pas une valeur a recopier.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const T = `useradd -m t
echo "t:Correct-Horse-9" | chpasswd
echo "t ALL=(ALL) ALL" > /etc/sudoers.d/jouet`

const DEFAUTS = `exec 2>&1
visudo -c
grep -n "^Defaults" /etc/sudoers
sudo -V | grep -E "^(Number of tries|Incorrect password|Value to override|Always run|Directory in which)"`

const VISUDO = `exec 2>&1
cd "$(mktemp -d)"
printf 'Defaults:t passwd_tries=2\\n' > ok
visudo -c -f ok; echo "code $?"
printf 'Defaults:t passwd_tries=2\\nt ALL=(ALL) ALL\\nt ALL=(ALL ALL\\n' > syntaxe
visudo -c -f syntaxe; echo "code $?"
printf 'Defaults:t passwd_tries=deux\\n' > valeur
visudo -c -f valeur; echo "code $?"
printf 'Defaults:t passwd_tires=2\\n' > faute
visudo -c -f faute; echo "code $?"`

const SUDOERS_D = `exec 2>&1
useradd -m t
stat -c "%a %U %n" /etc/sudoers /etc/sudoers.d/README
echo "t ALL=(ALL) ALL" > /etc/sudoers.d/jouet
chmod 0666 /etc/sudoers.d/jouet
visudo -c; echo "code $?"
sudo -l -U t
chmod 0440 /etc/sudoers.d/jouet
mv /etc/sudoers.d/jouet /etc/sudoers.d/jouet.conf
sudo -l -U t
mv /etc/sudoers.d/jouet.conf /etc/sudoers.d/jouet
sudo -l -U t | tail -n 1`

const ESSAIS = `exec 2>&1
${T}
echo "Defaults:t passwd_tries=2" >> /etc/sudoers.d/jouet
chmod 0440 /etc/sudoers.d/jouet
visudo -c -f /etc/sudoers.d/jouet
printf "faux1\\nfaux2\\nfaux3\\n" | runuser -u t -- sudo -S -k true
echo "code $?"`

const MESSAGE = `exec 2>&1
${T}
echo 'Defaults:t badpass_message="Rate, encore une fois"' >> /etc/sudoers.d/jouet
chmod 0440 /etc/sudoers.d/jouet
printf "faux1\\nCorrect-Horse-9\\n" | runuser -u t -- sudo -S -k whoami
echo "code $?"`

const LOGFILE = `exec 2>&1
${T}
echo "Defaults:t logfile=/tmp/journal-sudo" >> /etc/sudoers.d/jouet
chmod 0440 /etc/sudoers.d/jouet
echo Correct-Horse-9 | runuser -u t -- sudo -S whoami
echo "---"
cat /tmp/journal-sudo`

const REPLI = `exec 2>&1
${T}
echo "Defaults:t logfile=/tmp/journal-sudo" >> /etc/sudoers.d/jouet
chmod 0440 /etc/sudoers.d/jouet
echo Correct-Horse-9 | runuser -u t -- sudo -S ls -d /usr/share/doc/sudo /usr/share/doc/openssh-server /usr/share/doc/libpam-pwquality > /dev/null
echo "---"
cat /tmp/journal-sudo`

const LOG_OUTPUT = `exec 2>&1
${T}
echo "Defaults:t log_output, iolog_dir=/tmp/io" >> /etc/sudoers.d/jouet
chmod 0440 /etc/sudoers.d/jouet
echo Correct-Horse-9 | runuser -u t -- sudo -S echo bonjour
echo "---"
cd /tmp/io && find . -type f | sort
sudoreplay -d /tmp/io -l
sudoreplay -d /tmp/io 000001`

const REQUIRETTY = `exec 2>&1
${T}
chmod 0440 /etc/sudoers.d/jouet
tty
echo Correct-Horse-9 | runuser -u t -- sudo -S whoami; echo "code $?"
echo "Defaults:t requiretty" >> /etc/sudoers.d/jouet
echo Correct-Horse-9 | runuser -u t -- sudo -S whoami; echo "code $?"`

const SECURE_PATH = `exec 2>&1
${T}
chmod 0440 /etc/sudoers.d/jouet
runuser -u t -- mkdir /tmp/x
runuser -u t -- sh -c "printf '#!/bin/sh\\necho piege\\n' > /tmp/x/id"
runuser -u t -- chmod +x /tmp/x/id
echo Correct-Horse-9 | runuser -u t -- env PATH=/tmp/x:/usr/bin sh -c "id -un; sudo -S id -un"
echo "Defaults:t secure_path=/tmp/x:/usr/bin" >> /etc/sudoers.d/jouet
echo Correct-Horse-9 | runuser -u t -- sudo -S -k id -un`

const LIRE_VM = `cat /etc/debian_version
sudo -l
sudo visudo -c
sudo grep -rn "^Defaults" /etc/sudoers /etc/sudoers.d`

const debut = (s: string) => `(?<![\\s\\S])${s}\\s*(?![\\s\\S])`

export const sudo: DocsPage = {
  projet: 'born2beroot',
  slug: 'sudo',
  titre: 'sudo et sudoers',
  intro: `Après cette page, tu sauras lire une règle de \`sudoers\`, régler une option avec \`Defaults\` pour un seul utilisateur, vérifier un fichier avec \`visudo -c\` avant qu'il te coupe sudo, lire les défauts dans la man page et dans \`sudo -V\`, distinguer les deux journaux de sudo, et expliquer ce que \`requiretty\` et \`use_pty\` font chacun.`,
  duree: '25 min avec les tests',
  prerequis: { slug: 'utilisateurs-groupes-hostname', titre: 'Utilisateurs, groupes et hostname' },
  mans: ['man 5 sudoers', 'man 8 visudo', 'man 8 sudoreplay'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet demande' },
    {
      type: 'texte',
      texte: `Une phrase générale, «${N}You have to install and configure sudo following strict rules.${N}», puis cinq règles. «${N}Authentication using sudo has to be limited to 3 attempts in the event of an incorrect password.${N}» «${N}A custom message of your choice has to be displayed if an incorrect password is entered when using sudo.${N}» «${N}Each action performed with sudo has to be logged, including both inputs and outputs. The log file has to be saved in the /var/log/sudo/ folder.${N}» «${N}The TTY mode has to be enabled for security reasons.${N}» «${N}For security reasons, the paths that can be used by sudo must also be restricted.${N}», suivi d'un exemple de chemin.`,
    },
    {
      type: 'texte',
      texte: `Le sujet ne dit ni dans quel fichier, ni avec quelles options, ni ce que «${N}TTY mode${N}» veut dire. En soutenance, d'après la fiche de 2023, tu ajoutes le nouvel utilisateur au groupe \`sudo\`, tu expliques sudo «${N}with examples of their choice${N}», tu montres tes règles, puis le correcteur vérifie que le dossier de journal existe, lance une commande avec sudo et vérifie que le journal a bougé.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Ici, chaque option est montrée **seule**, pour un utilisateur jouet \`t\` (\`Defaults:t …\`), avec des valeurs jouet (\`passwd_tries=2\`, \`badpass_message="Rate, encore une fois"\`, \`logfile=/tmp/journal-sudo\`, \`iolog_dir=/tmp/io\`). Aucune n'est la valeur du sujet${N}; pour le message, n'importe quelle phrase convient${N}: choisis la tienne. Tes options, leurs valeurs et le fichier où tu les écris, c'est toi qui les choisis, et toi qui sauras les défendre.`,
    },

    { type: 'titre', id: 'regles', texte: 'Qui peut faire quoi : sudoers' },
    {
      type: 'texte',
      texte: `\`sudo\` lance une commande en tant qu'un autre utilisateur (root, par défaut) après avoir vérifié que tu en as le droit. Il demande **ton** mot de passe, pas celui de root${N}: il prouve que c'est bien toi au clavier. Le droit est écrit dans \`/etc/sudoers\` et dans les fichiers de \`/etc/sudoers.d/\`, sous forme de règles \`qui OÙ=(EN_TANT_QUE) QUOI\`. \`t ALL=(ALL) ALL\`${N}: l'utilisateur \`t\`, sur toute machine, en tant que n'importe qui, n'importe quelle commande. La règle \`%sudo\` de Debian, qui donne sudo à tout le groupe, est expliquée dans [Utilisateurs, groupes et hostname](/comprendre/born2beroot/utilisateurs-groupes-hostname).`,
    },
    {
      type: 'texte',
      texte: `Le fichier principal finit par \`@includedir /etc/sudoers.d\`${N}: sudo lit ensuite chaque fichier du dossier, mais \`sudoers(5)\` prévient qu'il saute les noms «${N}that end in \`~\` or contain a \`.\` character${N}». Un fichier \`regles.conf\` n'est donc jamais lu. Les fichiers fournis sont en 0440, propriété de root${N}; un fichier que tout le monde peut modifier est refusé. Tu vas provoquer les deux au banc.`,
    },

    { type: 'titre', id: 'defaults', texte: 'Régler une option : Defaults' },
    {
      type: 'texte',
      texte: `Les options de sudo ont une valeur par défaut, et une ligne \`Defaults\` la change. \`sudoers(5)\`${N}: elles peuvent viser «${N}all users on any host (\`Defaults\`), all users on a specific host (\`Defaults@host\`), a specific user (\`Defaults:user\`)${N}», une commande ou un utilisateur cible. Trois formes${N}: un drapeau seul (\`Defaults:t insults\`), une négation (\`Defaults:t !insults\`), une valeur (\`Defaults:t passwd_tries=2\`), entre guillemets si elle contient des espaces. Pas d'espace entre \`Defaults\` et le \`:\`.`,
    },
    {
      type: 'texte',
      texte: `Avant de régler, **lis le défaut**. Deux sources${N}: chaque entrée de la man page finit par sa valeur par défaut, et \`sudo -V\` lancé par root affiche les valeurs en vigueur. Certaines coïncident déjà avec une phrase du sujet. Les réécrire ou non est ton choix${N}; dans les deux cas, il faudra montrer d'où vient la valeur.`,
    },

    { type: 'titre', id: 'visudo', texte: 'visudo : ne pas se couper sudo' },
    {
      type: 'texte',
      texte: `Une erreur dans \`sudoers\`, et sudo refuse de tourner${N}: sur ta VM, si root n'a pas de mot de passe connu, tu n'as plus de moyen simple de réparer. \`visudo(8)\` «${N}locks the sudoers file against multiple simultaneous edits, performs basic validity checks, and checks for syntax errors before installing the edited file.${N}» \`sudo visudo\` édite \`/etc/sudoers\`, \`sudo visudo -f /etc/sudoers.d/nom\` un fichier du dossier. Et \`-c\` vérifie sans éditer${N}: \`visudo -c\` tout ce que sudo lit (droits compris), \`visudo -c -f fichier\` un seul fichier. Si tu as écrit un fichier autrement, lance \`visudo -c\` avant de fermer ta session root.`,
    },

    { type: 'titre', id: 'options', texte: 'Les options derrière chaque phrase' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'passwd_tries', texte: `«${N}The number of tries a user gets to enter his/her password before sudo logs the failure and exits. The default is 3.${N}» Le défaut est écrit là, et \`sudo -V\` le confirme.` },
        { titre: 'badpass_message', texte: `«${N}Message that is displayed if a user enters an incorrect password. The default is "Sorry, try again." unless insults are enabled.${N}» Une valeur texte, entre guillemets.` },
        { titre: 'logfile', texte: `«${N}Path to the sudo log file (not the syslog log file). Setting a path turns on logging to a file${N}[…]. By default, sudo logs via syslog.${N}» **Une entrée par commande**${N}: qui, où, en tant que qui, quoi, repliée sur plusieurs lignes au-delà de 80 caractères (\`loglinelen\`). Rien de ce que la commande affiche.` },
        { titre: 'log_output, log_input, iolog_dir', texte: `Le journal des entrées et sorties. \`log_output\` enregistre «${N}all output that is sent to the user's terminal, the standard output or the standard error${N}»${N}; \`log_input\`, l'autre moitié, les entrées. La section «${N}I/O LOGGING${N}» de \`sudoers(5)\` détaille ce que chacun capture (et ce qu'il peut capturer de trop). Les sessions sont rangées sous \`iolog_dir\`, «${N}The default is /var/log/sudo-io.${N}», et \`sudoreplay(8)\` les relit${N}: «${N}sudoreplay plays back or lists the output logs created by sudo.${N}»` },
        { titre: 'secure_path', texte: `«${N}If set, sudo will use this value in place of the user's PATH environment variable.${N}» Debian le pose déjà dans \`/etc/sudoers\`${N}: compare sa valeur à l'exemple du sujet. La man page donne la raison${N}: sans lui, «${N}a user with limited privileges may be able to run arbitrary commands by manipulating the PATH${N}».` },
        { titre: 'requiretty, use_pty', texte: `Deux options de terminal, la section suivante les compare.` },
      ],
    },

    { type: 'titre', id: 'journaux', texte: 'Deux journaux, deux usages' },
    {
      type: 'texte',
      texte: `«${N}Each action performed with sudo has to be logged, including both inputs and outputs.${N}» Deux mécanismes répondent à des morceaux différents de cette phrase. \`logfile\` écrit un **fichier texte**, une entrée par commande${N}: on y lit qu'une commande a été lancée, pas ce qu'elle a affiché. Le journal d'E/S écrit un **répertoire par session** (fichiers \`log\`, \`timing\`, \`stdout\`, \`ttyout\`…), illisible à l'œil, que \`sudoreplay\` rejoue. Et le défaut de \`iolog_dir\` n'est pas le dossier du sujet. Lequel des deux, ou les deux, et où${N}: c'est ta configuration. Au banc, tu verras chacun seul.`,
    },

    { type: 'titre', id: 'tty', texte: '« TTY mode » : requiretty et use_pty' },
    {
      type: 'texte',
      texte: `Deux options parlent de terminal, et elles ne font pas la même chose. \`requiretty\`${N}: «${N}If set, sudo will only run when the user is logged in to a real tty. When this flag is set, sudo can only be run from a login session and not via other means such as cron(8) or cgi-bin scripts. This flag is off by default.${N}» C'est une **condition**${N}: sans terminal, pas de sudo, y compris dans une tâche cron (voir [cron et wall](/comprendre/born2beroot/cron-et-wall)).`,
    },
    {
      type: 'texte',
      texte: `\`use_pty\`${N}: «${N}If set, and sudo is running in a terminal, the command will be run in a new pseudo-terminal. If the sudo process is not attached to a terminal, use_pty has no effect.${N}» C'est un **mode d'exécution**${N}: la man page explique qu'un programme malveillant lancé avec sudo pourrait sinon injecter des commandes dans ton terminal ou y garder accès après sa fin${N}; hors terminal, il ne change rien. Sur Debian 13, l'option est active deux fois${N}: «${N}This flag is on by default for sudo 1.9.14 and above${N}» (le banc a la 1.9.16), et \`/etc/sudoers\` contient \`Defaults use_pty\`. Sur une Debian 12 (\`cat /etc/debian_version\`), sudo est plus ancien${N}: regarde ton fichier et \`sudo -V\`.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Le sujet ne dit pas laquelle des deux il appelle «${N}TTY mode${N}». Lis les deux entrées, décide, et prépare ta justification${N}: ce que ton choix protège, et ce qu'il empêche.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'lire-banc', texte: 'Lire avant de régler' },
    {
      type: 'texte',
      texte: `Le banc est une Debian 13 neuve dans un conteneur jetable, où tu es root, sans terminal. Commence par lire ce que Debian livre.`,
    },
    {
      type: 'prediction',
      id: 'defauts',
      terminal: 'bash',
      commande: DEFAUTS,
      placeholder: `Quelles lignes Defaults Debian pose-t-il${N}? Combien d'essais par défaut${N}?`,
      sortie: '/etc/sudoers: parsed OK\n/etc/sudoers.d/README: parsed OK\n9:Defaults\tenv_reset\n10:Defaults\tmail_badpass\n11:Defaults\tsecure_path="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"\n15:Defaults\tuse_pty\nNumber of tries to enter a password: 3\nIncorrect password message: Sorry, try again.\nValue to override user\'s $PATH with: /usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin\nAlways run commands in a pseudo-tty\nDirectory in which to store input/output logs: /var/log/sudo-io',
      surligner: ['Number of tries to enter a password: 3', 'Sorry, try again.', '/var/log/sudo-io'],
      explication: `Quatre lignes \`Defaults\`, dont \`secure_path\` et \`use_pty\`. \`sudo -V\` donne les valeurs en vigueur${N}: 3 essais, le message «${N}Sorry, try again.${N}», et \`/var/log/sudo-io\` pour les journaux d'E/S, qui ne servent que si on les active. Ce sont des lectures${N}: ce que tu en fais est ton choix.`,
      verif: { commande: DEFAUTS, attendu: debut('/etc/sudoers: parsed OK\\n/etc/sudoers\\.d/README: parsed OK\\n9:Defaults\\tenv_reset\\n10:Defaults\\tmail_badpass\\n11:Defaults\\tsecure_path="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"\\n15:Defaults\\tuse_pty\\nNumber of tries to enter a password: 3\\nIncorrect password message: Sorry, try again\\.\\nValue to override user\'s \\$PATH with: /usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin\\nAlways run commands in a pseudo-tty\\nDirectory in which to store input/output logs: /var/log/sudo-io') },
    },
    {
      type: 'texte',
      texte: `Maintenant \`visudo -c -f\` sur quatre fichiers jouet${N}: un correct, un avec une parenthèse oubliée à la ligne 3, un avec une valeur qui n'est pas un nombre, un avec une faute de frappe dans le nom de l'option.`,
    },
    {
      type: 'prediction',
      id: 'visudo-banc',
      terminal: 'bash',
      commande: VISUDO,
      placeholder: `Que dit visudo pour chaque fichier${N}?`,
      sortie: 'ok: parsed OK\ncode 0\nsyntaxe:3:12: syntax error\nt ALL=(ALL ALL\n           ^~~\ncode 1\nvaleur:1:25: value "deux" is invalid for option "passwd_tries"\ncode 1\nfaute:1:25: unknown defaults entry "passwd_tires"\ncode 1',
      surligner: ['syntaxe:3:12: syntax error', 'is invalid for option', 'unknown defaults entry'],
      explication: `Chaque erreur a son fichier, sa ligne, sa colonne, et le code 1. Une faute de frappe dans le nom d'une option n'est pas ignorée en silence${N}: \`visudo\` la refuse. Sur ta VM, une de ces erreurs dans \`/etc/sudoers\` et sudo s'arrête net pour tout le monde${N}; \`visudo\` te les montre avant.`,
      verif: { commande: VISUDO, attendu: debut('ok: parsed OK\\ncode 0\\nsyntaxe:3:12: syntax error\\nt ALL=\\(ALL ALL\\n {11}\\^~~\\ncode 1\\nvaleur:1:\\d+: value "deux" is invalid for option "passwd_tries"\\ncode 1\\nfaute:1:\\d+: unknown defaults entry "passwd_tires"\\ncode 1') },
    },
    {
      type: 'prediction',
      id: 'sudoers-d',
      terminal: 'bash',
      commande: SUDOERS_D,
      placeholder: `La règle de t est-elle lue en 0666${N}? Et nommée jouet.conf${N}?`,
      sortie: '440 root /etc/sudoers\n440 root /etc/sudoers.d/README\n/etc/sudoers.d/jouet: bad permissions, should be mode 0440\n/etc/sudoers: parsed OK\n/etc/sudoers.d/README: parsed OK\ncode 1\nsudo:  is world writable\nUser t is not allowed to run sudo on 2a5ec9d09abd.\nUser t is not allowed to run sudo on 2a5ec9d09abd.\n    (ALL) ALL',
      surligner: ['bad permissions, should be mode 0440', 'is world writable', '    (ALL) ALL'],
      explication: `En 0666, \`visudo -c\` signale les droits et sudo ignore le fichier (le message de sudo n'affiche même pas son nom). Remis en 0440 mais nommé \`jouet.conf\`, il est sauté sans un mot${N}: c'est le plus traître. Sous son nom sans point, la règle revient. Le nom après «${N}on${N}» est celui du conteneur.`,
      verif: { commande: SUDOERS_D, attendu: debut('440 root /etc/sudoers\\n440 root /etc/sudoers\\.d/README\\n/etc/sudoers\\.d/jouet: bad permissions, should be mode 0440\\n/etc/sudoers: parsed OK\\n/etc/sudoers\\.d/README: parsed OK\\ncode 1\\nsudo: .*is world writable\\nUser t is not allowed to run sudo on \\S+\\.\\nUser t is not allowed to run sudo on \\S+\\.\\n    \\(ALL\\) ALL') },
    },

    { type: 'titre', id: 'une-option', texte: 'Une option à la fois' },
    {
      type: 'texte',
      texte: `Chaque commande crée \`t\` (mot de passe jouet \`Correct-Horse-9\`), lui donne la règle \`t ALL=(ALL) ALL\` dans \`/etc/sudoers.d/jouet\`, puis ajoute **une seule** ligne \`Defaults:t\`. \`runuser -u t -- sudo -S\` lance sudo en tant que \`t\`${N}: \`-S\` lit le mot de passe sur l'entrée standard, \`-k\` oublie un mot de passe déjà donné. Après chaque mauvais mot de passe, PAM attend environ deux secondes${N}: c'est normal.`,
    },
    {
      type: 'prediction',
      id: 'essais',
      terminal: 'bash',
      commande: ESSAIS,
      placeholder: `Trois mauvais mots de passe sont prêts${N}: combien sudo en lit-il${N}?`,
      sortie: '/etc/sudoers.d/jouet: parsed OK\n[sudo] password for t: Sorry, try again.\n[sudo] password for t: sudo: 2 incorrect password attempts\ncode 1',
      surligner: ['sudo: 2 incorrect password attempts'],
      explication: `Deux essais, puis sudo abandonne et le note. Le troisième mot de passe n'est jamais lu. Les autres utilisateurs, eux, gardent le défaut lu plus haut${N}: la ligne ne vise que \`t\`.`,
      verif: { commande: ESSAIS, attendu: debut('/etc/sudoers\\.d/jouet: parsed OK\\n\\[sudo\\] password for t: Sorry, try again\\.\\n\\[sudo\\] password for t: sudo: 2 incorrect password attempts\\ncode 1') },
    },
    {
      type: 'prediction',
      id: 'message',
      terminal: 'bash',
      commande: MESSAGE,
      placeholder: `Un mauvais mot de passe, puis le bon${N}: qu'affiche sudo${N}?`,
      sortie: '[sudo] password for t: Rate, encore une fois\n[sudo] password for t: root\ncode 0',
      surligner: ['Rate, encore une fois'],
      explication: `La phrase jouet remplace «${N}Sorry, try again.${N}», puis le bon mot de passe passe et \`whoami\` répond \`root\`. Les guillemets entourent la valeur parce qu'elle contient une virgule et des espaces.`,
      verif: { commande: MESSAGE, attendu: debut('\\[sudo\\] password for t: Rate, encore une fois\\n\\[sudo\\] password for t: root\\ncode 0') },
    },

    { type: 'titre', id: 'journaux-banc', texte: 'Les deux journaux, au banc' },
    {
      type: 'prediction',
      id: 'logfile',
      terminal: 'bash',
      commande: LOGFILE,
      placeholder: `Que contient /tmp/journal-sudo${N}? La réponse de whoami y est-elle${N}?`,
      sortie: '[sudo] password for t: root\n---\nNov  7 12:10:31 : t : PWD=/w ; USER=root ; COMMAND=/usr/bin/whoami',
      surligner: ['t : PWD=/w ; USER=root ; COMMAND=/usr/bin/whoami'],
      explication: `Une entrée${N}: la date, qui (\`t\`), d'où (\`PWD\`), en tant que qui (\`USER=root\`), quoi (\`COMMAND\`). Le \`root\` affiché par \`whoami\` n'y est pas${N}: ce journal ne garde aucune sortie. La date dépend du moment où tu lances la commande.`,
      verif: { commande: LOGFILE, attendu: debut('\\[sudo\\] password for t: root\\n---\\n\\w{3} [ \\d]\\d \\d\\d:\\d\\d:\\d\\d : t : PWD=/w ; USER=root ; COMMAND=/usr/bin/whoami') },
    },
    {
      type: 'prediction',
      id: 'repli',
      terminal: 'bash',
      commande: REPLI,
      placeholder: `Une seule commande, mais longue${N}: combien de lignes dans le journal${N}?`,
      sortie: '[sudo] password for t: ---\nNov  7 16:02:27 : t : PWD=/w ; USER=root ; COMMAND=/usr/bin/ls -d\n    /usr/share/doc/sudo /usr/share/doc/openssh-server\n    /usr/share/doc/libpam-pwquality',
      surligner: ['COMMAND=/usr/bin/ls -d', '    /usr/share/doc/libpam-pwquality'],
      explication: `Trois lignes pour une seule commande${N}: au-delà de 80 caractères, sudo replie l'entrée, et les lignes de suite commencent par des espaces. C'est l'option \`loglinelen\` de \`sudoers(5)\`, que \`sudo -V\` lit «${N}Length at which to wrap log file lines (0 for no wrap): 80${N}».`,
      verif: { commande: REPLI, attendu: debut('\\[sudo\\] password for t: ---\\n\\w{3} [ \\d]\\d \\d\\d:\\d\\d:\\d\\d : t : PWD=/w ; USER=root ; COMMAND=/usr/bin/ls -d\\n    /usr/share/doc/sudo /usr/share/doc/openssh-server\\n    /usr/share/doc/libpam-pwquality') },
    },
    {
      type: 'prediction',
      id: 'log-output',
      terminal: 'bash',
      commande: LOG_OUTPUT,
      placeholder: `Qu'y a-t-il sous /tmp/io${N}? Que rejoue sudoreplay${N}?`,
      sortie: '[sudo] password for t: bonjour\n---\n./00/00/01/log\n./00/00/01/log.json\n./00/00/01/stderr\n./00/00/01/stdout\n./00/00/01/timing\n./00/00/01/ttyout\n./seq\nNov  7 12:10:32 2026 : t : HOST=61047f71a3c9 ; CWD=/w ; USER=root ; TSID=000001 ; COMMAND=/usr/bin/echo bonjour\nReplaying sudo session: /usr/bin/echo bonjourbonjour',
      surligner: ['./00/00/01/stdout', 'TSID=000001', 'bonjourbonjour'],
      explication: `Un répertoire \`00/00/01\` pour la session (le numéro vient de \`seq\`), avec la sortie, sa chronologie (\`timing\`) et la description (\`log\`). \`sudoreplay -l\` liste les sessions, \`sudoreplay\` suivi de l'identifiant rejoue la sortie${N}: le second \`bonjour\` est collé à l'en-tête parce que l'en-tête ne finit pas par un retour à la ligne. Aucun fichier d'**entrée** n'apparaît${N}: \`log_output\` ne capture que les sorties. Ce que \`log_input\` ajouterait, et ses pièges, est dans «${N}I/O LOGGING${N}» de \`sudoers(5)\`.`,
      verif: { commande: LOG_OUTPUT, attendu: debut('\\[sudo\\] password for t: bonjour\\n---\\n\\./00/00/01/log\\n\\./00/00/01/log\\.json\\n\\./00/00/01/stderr\\n\\./00/00/01/stdout\\n\\./00/00/01/timing\\n\\./00/00/01/ttyout\\n\\./seq\\n\\w{3} [ \\d]\\d \\d\\d:\\d\\d:\\d\\d \\d{4} : t : HOST=\\S+ ; CWD=/w ; USER=root ; TSID=000001 ; COMMAND=/usr/bin/echo bonjour\\nReplaying sudo session: /usr/bin/echo bonjourbonjour') },
    },

    { type: 'titre', id: 'terminal-chemins', texte: 'Terminal et chemins, au banc' },
    {
      type: 'prediction',
      id: 'requiretty',
      terminal: 'bash',
      commande: REQUIRETTY,
      placeholder: `Le banc n'a pas de terminal${N}: sudo marche-t-il avant, et après requiretty${N}?`,
      sortie: 'not a tty\n[sudo] password for t: root\ncode 0\nsudo: sorry, you must have a tty to run sudo\ncode 1',
      surligner: ['not a tty', 'sudo: sorry, you must have a tty to run sudo'],
      explication: `Sans \`requiretty\`, sudo marche hors terminal. Avec, il refuse avant même de demander le mot de passe. Le banc est dans la situation d'une tâche cron${N}: pas de terminal. \`use_pty\`, lui, ne se voit pas ici, puisqu'il n'agit que quand sudo tourne dans un terminal.`,
      verif: { commande: REQUIRETTY, attendu: debut('not a tty\\n\\[sudo\\] password for t: root\\ncode 0\\nsudo: sorry, you must have a tty to run sudo\\ncode 1') },
    },
    {
      type: 'texte',
      texte: `Dernière expérience${N}: \`t\` crée un dossier \`/tmp/x\` à lui, y met un faux \`id\`, et le place devant son \`PATH\`. Puis on donne à \`t\` un \`secure_path\` jouet qui commence par ce dossier, pour voir ce que l'option protège.`,
    },
    {
      type: 'prediction',
      id: 'secure-path',
      terminal: 'bash',
      commande: SECURE_PATH,
      placeholder: `Quel id répond, sans sudo, avec sudo, puis avec le secure_path jouet${N}?`,
      sortie: 'piege\n[sudo] password for t: root\n[sudo] password for t: piege',
      surligner: ['root', 'piege'],
      explication: `Sans sudo, le faux \`id\` gagne${N}: c'est le \`PATH\` de \`t\`. Avec sudo, le \`secure_path\` de Debian remplace ce \`PATH\` et le vrai \`id\` répond \`root\`. Avec un \`secure_path\` qui commence par un dossier modifiable par un utilisateur, le faux \`id\` tourne **en tant que root**${N}: l'option ne protège que si chacun de ses dossiers est sûr.`,
      verif: { commande: SECURE_PATH, attendu: debut('piege\\n\\[sudo\\] password for t: root\\n\\[sudo\\] password for t: piege') },
    },

    { type: 'titre', id: 'sur-ta-vm', texte: 'Sur ta VM' },
    {
      type: 'prediction',
      id: 'lire-vm',
      terminal: 'ta VM',
      commande: LIRE_VM,
      placeholder: `Quelles règles s'appliquent à toi${N}? Tes fichiers passent-ils visudo -c${N}?`,
      sortie: null,
      surligner: [],
      explication: `\`sudo -l\` liste tes règles et les \`Defaults\` qui te concernent${N}: c'est ce que tu montreras en soutenance. \`visudo -c\` doit dire \`parsed OK\` pour chaque fichier${N}; un fichier de \`sudoers.d\` absent de sa liste est un fichier ignoré (point dans le nom). Le \`grep\` te dit dans quel fichier chaque option est écrite. Sur une Debian 12, compare aussi avec ce que tu as lu au banc.`,
      verif: null,
      noteVerif: `À faire sur ta VM${N}: au banc, la configuration est celle d'une Debian neuve, sans rapport avec la tienne. Aucune sortie montrée. Commandes en lecture seule${N}: rien à défaire.`,
    },
  ],
  verifie: [
    {
      question: `Quand \`t\` lance \`sudo whoami\`, quel mot de passe sudo lui demande-t-il${N}?`,
      options: [`Celui de \`t\``, `Celui de root`, `Aucun, si \`t\` est dans \`sudoers\``],
      bonne: 0,
      explication: `sudo vérifie que c'est bien \`t\` au clavier${N}: l'invite est «${N}[sudo] password for t:${N}», et \`Correct-Horse-9\` est le mot de passe de \`t\`.`,
      revoir: 'regles',
    },
    {
      question: `Avec \`logfile\` seul, le journal contient-il ce que la commande a affiché${N}?`,
      options: [
        `Oui, la commande et sa sortie`,
        `Non${N}: une entrée par commande, les sorties relèvent du journal d'E/S`,
        `Seulement si la commande échoue`,
      ],
      bonne: 1,
      explication: `Au banc, le \`root\` de \`whoami\` n'est pas dans \`/tmp/journal-sudo\`. Les sorties, c'est \`log_output\`, rangé sous \`iolog_dir\` et relu par \`sudoreplay\`.`,
      revoir: 'journaux',
    },
    {
      question: `Sans \`iolog_dir\`, où sudo range-t-il les journaux d'E/S${N}?`,
      options: [`\`/var/log/sudo.log\``, `\`/var/log/sudo-io\``, `Dans syslog`],
      bonne: 1,
      explication: `«${N}The default is /var/log/sudo-io.${N}», confirmé par \`sudo -V\`. Ce n'est pas le dossier que demande le sujet.`,
      revoir: 'options',
    },
    {
      question: `Avec \`requiretty\`, une tâche cron peut-elle lancer une commande avec sudo${N}?`,
      options: [`Oui, cron a un terminal`, `Oui, si la tâche tourne en root`, `Non${N}: sans terminal, sudo refuse`],
      bonne: 2,
      explication: `«${N}sudo can only be run from a login session and not via other means such as cron(8)${N}». Au banc, sans terminal${N}: «${N}sorry, you must have a tty to run sudo${N}». \`use_pty\`, lui, n'a aucun effet hors terminal.`,
      revoir: 'tty',
    },
    {
      question: `Tu écris une règle correcte dans \`/etc/sudoers.d/regles.conf\`, en 0440. Est-elle appliquée${N}?`,
      options: [`Oui`, `Non${N}: \`@includedir\` saute les noms qui contiennent un point`, `Seulement après un redémarrage`],
      bonne: 1,
      explication: `«${N}skipping file names that end in \`~\` or contain a \`.\` character${N}». Au banc, \`jouet.conf\` est ignoré sans message.`,
      revoir: 'regles',
    },
  ],
  defi: `Sur ta VM, sans notes ni IA, avec un utilisateur jouet \`t\` qui a sa propre règle dans un fichier de \`sudoers.d\`${N}: change le message d'erreur de sudo **pour \`t\` seulement** et montre-le, en prouvant qu'un autre compte garde le sien. Ensuite, toujours pour \`t\` seul, enregistre la sortie de ses commandes dans un dossier jouet, lance une commande, et retrouve-la de deux façons${N}: dans la liste de \`sudoreplay -l\`, et en rejouant sa session. Vérifie chaque fichier avec \`visudo -c\` avant de fermer ta session. Pour finir, défais tout${N}: le fichier de \`t\`, le dossier jouet, puis \`sudo userdel -r t\`${N}; \`sudo -l -U t\` et \`visudo -c\` te prouvent qu'il ne reste rien. Question bonus${N}: lis «${N}I/O LOGGING${N}» dans \`sudoers(5)\`. Si tu tapes un mot de passe dans une commande lancée avec sudo, où pourrait-il finir, et qui pourrait le lire${N}?`,
  precedent: { slug: 'politique-mots-de-passe', titre: 'Politique de mots de passe' },
  suivant: { slug: 'ssh', titre: 'SSH' },
}
