// Page « MariaDB » : matiere dans docs/ressources/inception-carte.md, concept 8, pieges 2.3 (MariaDB n'ecoute que le loopback, root par le socket, datadir vide, mariadbd en root), 5.A.8, 5.A.11, 5.B.7, 5.B.10.
// Banc (Debian 12.15 arm64, MariaDB 10.11.19, --init, --network none, sans demon) : chaque `verif` est rejouee par npm run docs:verifier.
// Ruling 5.B.10 : tout ce qui demarre mariadbd (y compris l'amorcage InnoDB d'un datadir vide) est `verif: null`, sortie relevee au banc et citee, commande dans noteVerif ;
// le serveur est attendu par son pid et par mariadb-admin ping, puis arrete par la commande, sur le datadir du conteneur jetable (aucune copie, aucun --datadir).
// Anti-corrige (carte 5.C) : ni mariadb-install-db, ni CREATE DATABASE, ni CREATE USER, ni GRANT, ni IDENTIFIED BY, ni '%' ; aucune ecriture SQL : 'user'@'host' se lit sur les comptes livres et les messages d'erreur ;
// aucune valeur de bind-address a mettre (la ligne commentee 0.0.0.0 de 60-galera.cnf est filtree par '^bind-address') ; creation de la base et des comptes du projet en question.
// Aucun lien vers la page MariaDB « remote client access » (elle montre un GRANT ... IDENTIFIED BY) : sa phrase sur 127.0.0.1 est citee avec son titre, sans lien.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const BANC = `docker run --rm --init --network none horizon-docs-verif-inception:12 bash --posix -c '<commande>'`

const DEMARRE = `mariadbd --user=mysql > /tmp/mariadbd.log 2>&1 & m=$!
for i in $(seq 150); do kill -0 $m || break; mariadb-admin ping > /dev/null 2>&1 && break; sleep 0.1; done`

const ARRET = `kill $m; wait $m`

const SERVEUR = `Démarre le serveur, donc sans \`verif\`${N}: au banc, \`mariadbd\` répond d'habitude en 1 à 7 s, mais a déjà dépassé 20 s, l'alarme du vérificateur, sur une machine très chargée. Sortie relevée au banc d'Horizon (Debian 12.15, MariaDB 10.11.19, arm64) avec \`${BANC}\`, la commande lancée deux fois de suite dans le même conteneur${N}: même sortie.`

const VERSIONS = `mariadbd --version 2> /dev/null
mariadb --version`

const PREMIER_PLAN = `${DEMARRE}
mariadb-admin ping
echo "shell=$$"
ps -o ppid,comm -p $m
${ARRET}`

const DATADIR = `stat -c '%U:%G %A %n' /var/lib/mysql
ls /var/lib/mysql
ls /var/lib/mysql/mysql | grep '^global_priv\\.'`

const VIDE = `d=$(mktemp -d) && chown mysql: "$d"
timeout 15 mariadbd --user=mysql --datadir="$d" 2>&1 | grep -F '[ERROR]' | sed -E 's/^[0-9-]+ +[0-9:]+ [0-9]+ //'
echo "exit=\${PIPESTATUS[0]}"
ls "$d"
rm -rf "$d"`

const CONFIG = `grep -rn '^bind-address' /etc/mysql/
my_print_defaults mysqld | grep bind
mariadbd --help --verbose 2> /dev/null | grep '^bind-address '
mariadbd --no-defaults --help --verbose 2> /dev/null | grep '^bind-address '`

const ECOUTE = `${DEMARRE}
ss -tlnH | awk '{print $4}'
ss -xlnH | awk '{print $5}'
${ARRET}`

const COMPTES = `${DEMARRE}
mariadb -N -e "SELECT CONCAT(user, '@', host) FROM mysql.user ORDER BY user;"
mariadb -N -e 'SHOW CREATE USER root@localhost;'
echo '-- root par le socket'
mariadb -N -e 'SELECT CURRENT_USER();'
echo '-- mysql par le socket'
runuser -u mysql -- mariadb -N -e 'SELECT CURRENT_USER();'
echo '-- root par TCP, 127.0.0.1'
mariadb -h 127.0.0.1 -N -e 'SELECT CURRENT_USER();' 2>&1; echo "exit=$?"
echo '-- nobody par TCP, 127.0.0.1'
mariadb -u nobody -h 127.0.0.1 -N -e 'SELECT CURRENT_USER();' 2>&1; echo "exit=$?"
${ARRET}`

const ROOT = `timeout 10 mariadbd 2>&1 | grep -v 'MAC address' | sed -E 's/^[0-9-]+ +[0-9:]+ [0-9]+ //'
echo "exit=\${PIPESTATUS[0]}"`

export const mariadb: DocsPage = {
  projet: 'inception',
  slug: 'mariadb',
  titre: 'MariaDB',
  intro: `Après cette page, tu sauras distinguer le serveur \`mariadbd\` du client \`mariadb\`, ce que fait le serveur une fois lancé, ce que contient son datadir et ce qui arrive quand il est vide, sur quelle adresse il écoute sur Debian et d'où vient cette valeur, ce qu'est un compte \`'user'@'host'\`, et pourquoi root entre sans mot de passe par le socket et pas par TCP.`,
  duree: '30 min avec les tests',
  prerequis: { slug: 'volumes-et-persistance', titre: 'Volumes et persistance' },
  mans: ['mariadbd --help --verbose', 'man my_print_defaults', 'man mariadb', 'man mariadb-admin'],
  comprendre: [
    { type: 'titre', id: 'serveur', texte: 'Un serveur, un client' },
    {
      type: 'texte',
      texte: `Le sujet, dans sa liste de la partie obligatoire${N}: «${N}A Docker container that contains MariaDB only, without nginx.${N}» et «${N}A volume that contains your WordPress database.${N}» MariaDB, ce sont deux programmes. **\`mariadbd\`** est le **serveur**${N}: il garde les données et répond aux requêtes. **\`mariadb\`** est un **client**${N}: il envoie des requêtes SQL et affiche les réponses. Le client joint le serveur de deux façons${N}: par un **socket Unix**, un fichier spécial sur le disque, qui ne sert qu'aux programmes de la même machine (du même conteneur, ici), ou par **TCP**, sur le port 3306. Au banc, les versions des paquets de Debian 12.`,
    },
    {
      type: 'prediction',
      id: 'versions',
      terminal: 'bash',
      commande: VERSIONS,
      placeholder: 'La version du serveur, puis celle du client',
      sortie: 'mariadbd  Ver 10.11.19-MariaDB-0+deb12u1 for debian-linux-gnu on aarch64 (Debian 12)\nmariadb  Ver 15.1 Distrib 10.11.19-MariaDB, for debian-linux-gnu (aarch64) using  EditLine wrapper',
      surligner: ['10.11.19-MariaDB-0+deb12u1', 'Distrib 10.11.19-MariaDB'],
      explication: `Deux programmes, une même distribution, 10.11.19, construite par Debian (\`deb12u1\`)${N}; \`aarch64\` est le processeur du banc, le tien dira sans doute \`x86_64\`. Le client a son propre numéro (15.1) et précise la version du serveur avec laquelle il a été construit. Le sujet ne fixe aucune version de MariaDB${N}: tu choisis celle de la distribution que tu as retenue.`,
      verif: { commande: VERSIONS, attendu: '(?<![\\s\\S])mariadbd  Ver 10\\.11\\.\\d+-MariaDB-\\S+ for debian-linux-gnu on \\S+ \\(Debian 12\\)\\nmariadb  Ver 15\\.1 Distrib 10\\.11\\.\\d+-MariaDB, for debian-linux-gnu \\(\\S+\\) using  EditLine wrapper\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'premier-plan', texte: 'Lancé, il reste là' },
    {
      type: 'texte',
      texte: `La page [Dockerfile et PID 1](/comprendre/inception/dockerfile-et-pid-1) pose la question pour chaque serveur${N}: se détache-t-il${N}? Au banc, \`mariadbd\` lancé depuis un shell avec \`&\`, attendu par son pid (\`kill -0\`) et par \`mariadb-admin ping\`, qui demande au serveur s'il répond, puis arrêté par \`kill\`. La commande affiche le PID du shell (\`$$\`), puis le parent (PPID) du serveur.`,
    },
    {
      type: 'prediction',
      id: 'reste-au-premier-plan',
      terminal: 'bash',
      commande: PREMIER_PLAN,
      placeholder: 'Qui est le parent de mariadbd, une fois le serveur prêt',
      sortie: 'mysqld is alive\nshell=7\n PPID COMMAND\n    7 mariadbd',
      surligner: ['mysqld is alive', '    7 mariadbd'],
      explication: `Le parent de \`mariadbd\` est toujours le shell qui l'a lancé (PPID 7, le PID du shell)${N}: aucun \`fork\` suivi d'un départ du parent, le processus lancé est celui qui sert. \`kill\` envoie SIGTERM, que le serveur traite comme une demande d'arrêt propre. Dans ton conteneur, qui lance le serveur, qui est PID 1, et qui reçoit le SIGTERM de \`docker stop\`${N}?`,
      verif: null,
      noteVerif: `${SERVEUR} Le PID du serveur, lui, change d'un lancement à l'autre${N}: la commande ne l'affiche pas.`,
    },

    { type: 'titre', id: 'datadir', texte: 'Le datadir, déjà rempli' },
    {
      type: 'texte',
      texte: `Le **datadir** est le dossier où le serveur range tout${N}: les bases, et les **tables système** de la base \`mysql\`, qui contiennent les comptes et leurs droits. Sur Debian, c'est \`/var/lib/mysql\`. Au banc, sans lancer le serveur${N}: le propriétaire et les droits du dossier, son contenu, puis les fichiers de la table \`global_priv\` dans \`mysql/\`.`,
    },
    {
      type: 'prediction',
      id: 'datadir-image',
      terminal: 'bash',
      commande: DATADIR,
      placeholder: `Le datadir est-il vide avant tout premier démarrage${N}?`,
      sortie: 'mysql:mysql drwxr-xr-x /var/lib/mysql\naria_log.00000001\naria_log_control\ndebian-10.11.flag\nib_buffer_pool\nib_logfile0\nibdata1\nmysql\nmysql_upgrade_info\nperformance_schema\nsys\nglobal_priv.MAD\nglobal_priv.MAI\nglobal_priv.frm',
      surligner: ['debian-10.11.flag', 'global_priv.MAD'],
      explication: `Personne n'a lancé le serveur dans ce conteneur, et pourtant le datadir est plein${N}: le paquet \`mariadb-server\` de Debian l'a initialisé **à l'installation** (le fichier \`debian-10.11.flag\` en garde la trace). \`ibdata1\` et \`ib_logfile0\` sont les fichiers d'InnoDB, le moteur de stockage${N}; \`mysql/\`, \`performance_schema/\` et \`sys/\` sont des bases système. \`global_priv\` est la table des comptes. Ce dossier appartient à \`mysql\`, pas à root. Ce qui est dans l'image n'est pas forcément ce que verra ton conteneur.`,
      verif: { commande: DATADIR, attendu: '(?<![\\s\\S])mysql:mysql drwxr-xr-x /var/lib/mysql\\naria_log\\.00000001\\naria_log_control\\ndebian-10\\.11\\.flag\\nib_buffer_pool\\nib_logfile0\\nibdata1\\nmysql\\nmysql_upgrade_info\\nperformance_schema\\nsys\\nglobal_priv\\.MAD\\nglobal_priv\\.MAI\\nglobal_priv\\.frm\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'datadir-vide', texte: 'Un datadir vide' },
    {
      type: 'texte',
      texte: `Et si le serveur trouve un datadir **vide**${N}? Au banc, \`mariadbd\` lancé sur un dossier temporaire vide qui appartient à \`mysql\`, avec \`timeout\` au cas où il resterait${N}; la commande garde les lignes \`[ERROR]\` du journal, sans la date, puis liste ce que le serveur a laissé dans le dossier.`,
    },
    {
      type: 'prediction',
      id: 'vide',
      terminal: 'bash',
      commande: VIDE,
      placeholder: `Le serveur démarre-t-il${N}? Que laisse-t-il dans le dossier${N}?`,
      sortie: `[ERROR] Could not open mysql.plugin table: "Table 'mysql.plugin' doesn't exist". Some plugins may be not loaded\n[ERROR] Fatal error: Can't open and lock privilege tables: Table 'mysql.db' doesn't exist\n[ERROR] Aborting\nexit=1\naria_log.00000001\naria_log_control\nib_buffer_pool\nib_logfile0\nibdata1`,
      surligner: ["Can't open and lock privilege tables", 'exit=1'],
      explication: `Le serveur crée ses fichiers InnoDB, cherche les **tables de droits** de la base \`mysql\`, ne les trouve pas, et s'arrête avec le code 1. Il ne crée pas de lui-même les comptes ni les tables système${N}: un dossier vide n'est pas un datadir. Pose-toi la question pour ta pile${N}: le datadir de ton conteneur est un volume${N}; que contient-il au tout premier lancement, et au deuxième${N}? Et que fait un conteneur avec une politique \`restart\` dont le serveur s'arrête ainsi à chaque démarrage${N}?`,
      verif: null,
      noteVerif: `Lance l'amorçage d'InnoDB (création de ses fichiers sur le disque), dont la durée suit la charge de la machine${N}: classé avec les démarrages du serveur, donc sans \`verif\`. Au banc, 1 à 2 s par lancement, trois en parallèle. Sortie relevée avec \`${BANC}\`, la commande lancée deux fois de suite dans le même conteneur${N}: même sortie.`,
    },

    { type: 'titre', id: 'bind-address', texte: `L'adresse écoutée${N}: bind-address` },
    {
      type: 'texte',
      texte: `Un serveur qui écoute en TCP choisit **sur quelle adresse** (page [Réseaux Docker](/comprendre/inception/reseaux-docker), dernière expérience). Pour \`mariadbd\`, c'est l'option \`bind-address\`. Elle peut venir de la ligne de commande ou des fichiers d'options, que \`my_print_defaults mysqld\` affiche tels que le serveur les lira. \`mariadbd --help --verbose\` liste toutes les options avec la valeur qu'elles prendront${N}; avec \`--no-defaults\` en tête, il ne lit aucun fichier. Au banc, la ligne active de la configuration de Debian, puis ces trois lectures.`,
    },
    {
      type: 'prediction',
      id: 'config-debian',
      terminal: 'bash',
      commande: CONFIG,
      placeholder: `D'où vient l'adresse d'écoute, et que vaudrait-elle sans les fichiers de Debian${N}?`,
      sortie: '/etc/mysql/mariadb.conf.d/50-server.cnf:27:bind-address            = 127.0.0.1\n--bind-address=127.0.0.1\nbind-address                                                 127.0.0.1\nbind-address                                                 (No default value)',
      surligner: ['50-server.cnf:27', '(No default value)'],
      explication: `La valeur \`127.0.0.1\` ne vient pas de MariaDB${N}: sans les fichiers d'options, \`bind-address\` n'a «${N}No default value${N}». C'est Debian qui l'ajoute, ligne 27 de \`50-server.cnf\`. La documentation de MariaDB le dit${N}: «${N}By default, for security, many MariaDB packages bind to 127.0.0.1 (localhost).${N}» (guide «${N}Configuring MariaDB for Remote Client Access${N}», qui décrit aussi \`skip-networking\`).`,
      verif: { commande: CONFIG, attendu: '(?<![\\s\\S])/etc/mysql/mariadb\\.conf\\.d/50-server\\.cnf:27:bind-address += 127\\.0\\.0\\.1\\n--bind-address=127\\.0\\.0\\.1\\nbind-address +127\\.0\\.0\\.1\\nbind-address +\\(No default value\\)\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Ce que ça donne, serveur lancé sur la configuration de Debian${N}: \`ss\` liste les sockets en écoute, en TCP (\`-t\`) puis Unix (\`-x\`).`,
    },
    {
      type: 'prediction',
      id: 'ecoute',
      terminal: 'bash',
      commande: ECOUTE,
      placeholder: `Sur quelle adresse TCP, et par quel fichier${N}?`,
      sortie: '127.0.0.1:3306\n/run/mysqld/mysqld.sock',
      surligner: ['127.0.0.1:3306', '/run/mysqld/mysqld.sock'],
      explication: `Le serveur écoute en TCP sur le port 3306, mais seulement sur la boucle locale, et sur le socket Unix \`/run/mysqld/mysqld.sock\`. Dans un conteneur, la boucle locale est celle **du conteneur**${N}: un client d'un autre conteneur arrive par l'adresse du réseau Docker, où rien n'écoute, et sa connexion est refusée. Sur quelle adresse ton serveur doit-il écouter, et où l'écris-tu${N}? C'est à toi de le décider.`,
      verif: null,
      noteVerif: SERVEUR,
    },

    { type: 'titre', id: 'comptes', texte: `Un compte${N}: 'user'@'host'` },
    {
      type: 'texte',
      texte: `Pour MariaDB, un compte n'est pas un nom seul. La page [CREATE USER](https://mariadb.com/kb/en/create-user/)${N}: «${N}Account names have both a user name component and a host name component, and are specified as 'user_name'@'host_name'.${N}» Le nom, c'est le client qui le donne${N}; l'hôte, c'est le serveur qui le constate, d'après la connexion. Le serveur cherche alors un compte qui correspond aux deux.`,
    },

    { type: 'titre', id: 'unix-socket', texte: 'root sans mot de passe, par le socket' },
    {
      type: 'texte',
      texte: `Dans le conteneur du banc, \`mariadb\` tout court entre sans mot de passe, en root. La page du plugin [unix_socket](https://mariadb.com/kb/en/authentication-plugin-unix-socket/) l'explique${N}: «${N}The unix_socket authentication plugin is installed by default, and it is used by the 'root'@'localhost' user account by default.${N}» Ce plugin demande au système quel utilisateur a ouvert la connexion par le socket, et «${N}Once it has the user name, it will authenticate the connecting user as the MariaDB account that has the same user name.${N}» Au banc, sans rien écrire${N}: les comptes livrés par Debian, la définition de root, puis quatre connexions${N}: root et l'utilisateur système \`mysql\` par le socket, root par TCP, et le nom \`nobody\` par TCP, pour lequel aucun compte n'existe.`,
    },
    {
      type: 'prediction',
      id: 'comptes-et-socket',
      terminal: 'bash',
      commande: COMPTES,
      placeholder: 'Les comptes, puis qui entre et sous quel compte, ou pourquoi il est refusé',
      sortie: "mariadb.sys@localhost\nmysql@localhost\nroot@localhost\nCREATE USER `root`@`localhost` IDENTIFIED VIA mysql_native_password USING 'invalid' OR unix_socket\n-- root par le socket\nroot@localhost\n-- mysql par le socket\nmysql@localhost\n-- root par TCP, 127.0.0.1\nERROR 1698 (28000): Access denied for user 'root'@'localhost'\nexit=1\n-- nobody par TCP, 127.0.0.1\nERROR 1045 (28000): Access denied for user 'nobody'@'localhost' (using password: NO)\nexit=1",
      surligner: ["USING 'invalid' OR unix_socket", 'ERROR 1698', "'nobody'@'localhost'"],
      explication: `Une installation neuve n'a que trois comptes, tous \`@localhost\`. Root a deux moyens d'entrer${N}: un mot de passe, dont l'empreinte est \`'invalid'\` (aucun mot de passe ne lui correspond), **ou** \`unix_socket\`. Par le socket, root du système devient le compte \`root@localhost\` sans rien taper, et l'utilisateur système \`mysql\` devient \`mysql@localhost\` de la même façon. Par TCP, le plugin n'a pas d'utilisateur système à lire, et le mot de passe est impossible${N}: refus 1698. Pour \`nobody\`, l'erreur change${N}: 1045, aucun compte \`'nobody'@'localhost'\`. Le message montre le couple que le serveur a cherché${N}: le nom donné par le client, et l'hôte, \`localhost\`, que le serveur donne lui-même à une connexion venue de la boucle locale, même par TCP. «${N}Ça marche sans mot de passe dans le conteneur${N}» ne dit donc rien de ce qu'un autre conteneur obtiendra par le réseau.`,
      verif: null,
      noteVerif: SERVEUR,
    },

    { type: 'titre', id: 'soutenance', texte: 'Se connecter en soutenance' },
    {
      type: 'texte',
      texte: `La fiche de correction, dans le bloc «${N}MariaDB and its volume${N}»${N}: «${N}The evaluated student must be able to explain you how to login into the database. Verify that the database is not empty.${N}» Expliquer, c'est répondre à ce que cette page a montré${N}: depuis quel conteneur, avec quel client, par le socket ou par TCP, sous quel compte, et pourquoi ce compte est accepté. Une installation neuve n'a que des bases système (\`information_schema\`, \`mysql\`, \`performance_schema\`, \`sys\`)${N}: «${N}not empty${N}» veut dire que la base de WordPress existe et contient des tables. Le bloc «${N}Persistence!${N}» ajoute un redémarrage de la VM, après lequel tout doit être encore là.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Cette page ne crée ni base ni compte du projet, et ne dit pas comment le faire. Les questions sont à toi. Quelle base et quels comptes WordPress attend-il, et depuis quel hôte, vu du serveur, son compte se connecte-t-il${N}? Quels droits ce compte doit-il avoir, et sur quoi${N}? Quand les crées-tu, et comment fais-tu pour que ce soit **une seule fois**, alors que le volume garde tout d'un démarrage à l'autre${N}? D'où viennent les mots de passe, sachant que le sujet interdit d'en écrire un dans un Dockerfile${N}? Et quelle adresse ton serveur écoute-t-il${N}? La réponse, c'est ton projet.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'sur-ta-vm', texte: 'Refaire sur ta VM' },
    {
      type: 'texte',
      texte: `Les commandes de cette page tournent au banc d'Horizon (Debian 12.15, sans démon Docker)${N}; les étapes plus bas portent sur ta pile, depuis ta VM. Une dernière lecture d'abord. Un conteneur tourne en root par défaut. Que fait \`mariadbd\` lancé en root, sans autre option${N}? La commande retire la date des lignes du journal.`,
    },
    {
      type: 'prediction',
      id: 'en-root',
      terminal: 'bash',
      commande: ROOT,
      placeholder: `Le serveur accepte-t-il de tourner en root${N}?`,
      sortie: 'mariadbd: Please consult the MariaDB Documentation to find out how to run mariadbd as root!\n[ERROR] Aborting\nexit=1',
      surligner: ['how to run mariadbd as root!', 'exit=1'],
      explication: `Le serveur refuse de tourner en root sans qu'on le lui demande, et s'arrête avant d'ouvrir le moindre fichier du datadir. \`mariadbd --help --verbose\` liste l'option \`user\`, que les commandes de cette page utilisent. Sous quel utilisateur tourne le serveur de ton conteneur, et à qui appartient son datadir${N}?`,
      verif: { commande: ROOT, attendu: '(?<![\\s\\S])mariadbd: Please consult the MariaDB Documentation to find out how to run mariadbd as root!\\n\\[ERROR\\] Aborting\\nexit=1\\s*(?![\\s\\S])' },
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Ton serveur',
          texte: `Dans ton conteneur MariaDB, \`ps -o pid,ppid,user,comm -e\`${N}: qui est PID 1, sous quel utilisateur tourne \`mariadbd\`, et qui est son parent${N}?`,
        },
        {
          titre: 'Ton écoute',
          texte: `Toujours dans le conteneur, sur quelle adresse et quel port ton serveur écoute-t-il, et quel fichier d'options le décide, d'après \`my_print_defaults mysqld\`${N}? Depuis le conteneur WordPress, la connexion aboutit-elle${N}?`,
        },
        {
          titre: 'Tes comptes',
          texte: `Quels comptes existent, avec quel hôte chacun${N}? Lequel sert à WordPress, et pourquoi son hôte correspond-il à ce que voit le serveur${N}? Root entre-t-il encore sans mot de passe par le socket, et est-ce ce que tu veux${N}?`,
        },
        {
          titre: 'Ton datadir',
          texte: `Que contient ton volume avant le tout premier \`make\`, et après${N}? Si tu le vides, que se passe-t-il au démarrage suivant, et ta pile s'en remet-elle sans intervention${N}?`,
        },
      ],
    },
  ],
  verifie: [
    {
      question: `Sur Debian 12, sans rien changer à la configuration du paquet, sur quelle adresse TCP \`mariadbd\` écoute-t-il${N}?`,
      options: [`\`127.0.0.1\`, la boucle locale`, `Toutes les adresses du conteneur`, `Aucune${N}: seulement le socket Unix`],
      bonne: 0,
      explication: `\`bind-address = 127.0.0.1\`, ligne 27 de \`50-server.cnf\`${N}: une valeur de Debian, pas de MariaDB, qui n'en a pas par défaut. \`skip-networking\` reste désactivé, donc le port 3306 écoute, mais sur la boucle locale seulement.`,
      revoir: 'bind-address',
    },
    {
      question: `Dans le conteneur, en root, \`mariadb\` sans option entre sans mot de passe. Pourquoi${N}?`,
      options: [
        `Root n'a pas de mot de passe sur une installation neuve`,
        `Le plugin \`unix_socket\`${N}: par le socket, root du système devient le compte \`root@localhost\``,
        `Le client lit le mot de passe dans \`50-server.cnf\``,
      ],
      bonne: 1,
      explication: `\`SHOW CREATE USER\` le montre${N}: \`USING 'invalid' OR unix_socket\`. Le mot de passe est impossible, c'est le plugin qui fait entrer root.`,
      revoir: 'unix-socket',
    },
    {
      question: `Même conteneur, même utilisateur, mais \`mariadb -h 127.0.0.1\`. Que se passe-t-il${N}?`,
      options: [`Il entre aussi, l'hôte est le même`, `Refus, Connection refused`, `Refus, ERROR 1698`],
      bonne: 2,
      explication: `Par TCP, \`unix_socket\` n'a pas d'utilisateur système à lire, et le mot de passe \`'invalid'\` ne correspond à rien${N}: «${N}Access denied for user 'root'@'localhost'${N}». Le serveur écoute bien sur \`127.0.0.1\`${N}: la connexion a lieu, c'est l'authentification qui échoue.`,
      revoir: 'unix-socket',
    },
    {
      question: `\`mariadbd\` démarre sur un datadir vide qui appartient à \`mysql\`. Que fait-il${N}?`,
      options: [
        `Il crée ses fichiers InnoDB, ne trouve pas les tables de droits et s'arrête (code 1)`,
        `Il crée les tables système et des comptes par défaut, puis attend les clients`,
        `Il attend qu'un client crée les tables système`,
      ],
      bonne: 0,
      explication: `«${N}Can't open and lock privilege tables: Table 'mysql.db' doesn't exist${N}», puis \`Aborting\`. Un dossier vide n'est pas un datadir.`,
      revoir: 'datadir-vide',
    },
    {
      question: `Dans le conteneur du serveur, \`mariadb -u nobody -h 127.0.0.1\`. Quel compte le serveur cherche-t-il${N}?`,
      options: [
        `\`'nobody'@'127.0.0.1'\`, l'adresse de la connexion`,
        `\`'nobody'@'localhost'\`${N}: le nom vient du client, l'hôte du serveur, qui nomme \`localhost\` la boucle locale`,
        `\`'root'@'localhost'\`, l'utilisateur du système`,
      ],
      bonne: 1,
      explication: `«${N}Access denied for user 'nobody'@'localhost'${N}»${N}: \`-u\` donne le nom, la connexion donne l'hôte. Aucun compte ne correspond, d'où l'ERROR 1045.`,
      revoir: 'comptes',
    },
  ],
  defi: `Ton correcteur te demande de te connecter à la base depuis le conteneur WordPress, avec le compte de WordPress, et de lister les tables de sa base. Fais-le sans IA, puis explique pourquoi ce compte est accepté depuis ce conteneur, et pas root. Ensuite, il te demande de montrer, depuis la VM, sur quelle adresse et quel port écoute ta MariaDB dans son conteneur, puis si ce port est publié sur la VM${N}: qu'est-ce qui le prouve${N}?`,
  precedent: { slug: 'nginx-et-tls', titre: 'NGINX et TLS' },
  suivant: { slug: 'wordpress-et-php-fpm', titre: 'WordPress et PHP-FPM' },
}
