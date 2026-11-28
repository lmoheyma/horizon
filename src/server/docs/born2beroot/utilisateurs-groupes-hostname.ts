// Page « Utilisateurs, groupes et hostname » : matiere dans docs/ressources/born2beroot-carte.md, concept 5, §1.2 (machine et utilisateurs), §2.1 (fiche : User, Hostname), §2.3 (usermod -G sans -a, groupe sudo, hostname) et §5.C.
// Banc : image horizon-docs-verif-born2beroot:13 (Debian 13.7, arm64 natif, shadow 4.17.4, systemd 257 sans PID 1) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier). Le banc est root dans un conteneur jetable, non privilegie : useradd, groupadd, usermod, gpasswd, id, groups, getent, sudo -l -U y marchent. `hostname nom` y est refuse parce que le conteneur n'a pas CAP_SYS_ADMIN (dependance du banc : la verif `fichier-hostname` attend ce refus et changerait sous `docker run --privileged`) et hostnamectl n'a pas de systemd : le hostname persistant est en `verif: null`, avec retour en arriere.
// Ce que le banc verifie : la ligne de /etc/passwd, le repertoire cree par -m, useradd sans option (pas de repertoire, /bin/sh), -aG qui ajoute, -G qui remplace, gpasswd -a, getent group, sudo -l -U avant et apres le groupe sudo, les groupes d'un processus deja lance, /etc/hostname qui ne change pas le nom courant. Sorties qui dependent du conteneur (nom de machine, date) : par motif.
// Citations : sujet v5.2 et fiche publique de 2023 ; useradd(8) DESCRIPTION, -m, -s ; usermod(8) -a, -G ; groupadd(8) DESCRIPTION ; hostname(1) DESCRIPTION, FILES ; hostnamectl(1) « hostname [NAME] » (manpages.debian.org/trixie, absentes en anglais de l'image).
// Limite anti-corrige (carte §5.C) : valeurs jouet seulement (bob, eve, jouet42, essai42) ; jamais l'utilisateur au login de l'etudiant, ni le groupe du sujet, ni celui de la fiche ; les gestes de soutenance restent des defis.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const CREER = `groupadd jouet42
useradd -m -s /bin/bash bob
grep '^bob:' /etc/passwd
ls -ld /home/bob
id bob`

const SANS_OPTION = `exec 2>&1
useradd eve
grep '^eve:' /etc/passwd
ls -ld /home/eve`

const AJOUTER = `groupadd jouet42
useradd -m -s /bin/bash bob
usermod -aG jouet42 bob
id bob`

const REMPLACER = `groupadd jouet42
useradd -m -s /bin/bash bob
usermod -aG jouet42 bob
usermod -G sudo bob
id bob`

const GPASSWD = `exec 2>&1
groupadd jouet42
useradd -m -s /bin/bash bob
usermod -G sudo bob
gpasswd -a bob jouet42
id bob
groups bob`

const GETENT = `groupadd jouet42
useradd -m -s /bin/bash bob
useradd -m -s /bin/bash eve
usermod -aG jouet42 bob
usermod -aG jouet42 eve
getent group jouet42
getent passwd eve`

const SUDO_L = `exec 2>&1
useradd -m -s /bin/bash bob
grep '^%sudo' /etc/sudoers
sudo -l -U bob
usermod -aG sudo bob
sudo -l -U bob`

const SESSION = `exec 2>&1
groupadd jouet42
useradd -m -s /bin/bash bob
d=$(mktemp -d); chmod 777 "$d"
runuser -u bob -- sh -c "touch $d/pret; n=0; while [ ! -e $d/go ] && [ \\$n -lt 300 ]; do sleep 0.1; n=\\$((n+1)); done; id -Gn" &
n=0; while [ ! -e "$d/pret" ] && [ $n -lt 300 ]; do sleep 0.1; n=$((n+1)); done
usermod -aG jouet42 bob
touch "$d/go"
wait
runuser -u bob -- id -Gn`

const HOSTNAME_BANC = `exec 2>&1
hostname
echo essai42 > /etc/hostname
cat /etc/hostname
hostname
hostname essai42
echo "code $?"`

const LIRE_VM = `hostname
cat /etc/hostname
grep -n "$(hostname)" /etc/hosts
cat /etc/debian_version`

const CHANGER_VM = `sudo hostnamectl hostname essai42
hostname
cat /etc/hostname`

export const utilisateursGroupesHostname: DocsPage = {
  projet: 'born2beroot',
  slug: 'utilisateurs-groupes-hostname',
  titre: 'Utilisateurs, groupes et hostname',
  intro: `Après cette page, tu sauras lire une ligne de \`/etc/passwd\`, distinguer groupe principal et groupes secondaires, créer un utilisateur et un groupe, ajouter un groupe sans en retirer un autre, vérifier le résultat avec \`id\` et \`getent\`, dire pourquoi le groupe \`sudo\` donne sudo sur Debian, et changer le nom de ta machine de façon qu'il survive au redémarrage.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'machine-virtuelle-et-debian', titre: 'Machine virtuelle et Debian' },
  mans: ['man 8 useradd', 'man 8 usermod', 'man 8 groupadd', 'man 1 hostname', 'man 1 hostnamectl'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet demande' },
    {
      type: 'texte',
      texte: `Quatre phrases du sujet. Le nom de la machine${N}: «${N}The hostname of your virtual machine must be your login ending with 42 (e.g., wil42). You will have to modify this hostname during your peer review.${N}» Les comptes${N}: «${N}In addition to the root user, a user with your login as the username has to be present.${N}» puis «${N}This user has to belong to the user42 and sudo groups.${N}» Et un encadré${N}: «${N}During your peer review, you will have to create a new user and assign it to a group.${N}»`,
    },
    {
      type: 'texte',
      texte: `La fiche de correction de 2023 détaille la soutenance${N}: le correcteur crée un nouvel utilisateur, tu crées un groupe devant lui et tu y mets cet utilisateur, puis tu l'ajoutes au groupe \`sudo\`. Il change ensuite le hostname, redémarre, vérifie, et remet l'original. Tout se fait en direct, devant le correcteur${N}: cette page te donne les outils, et des noms jouets (\`bob\`, \`eve\`, \`jouet42\`, \`essai42\`) pour t'entraîner. Les noms du sujet, c'est toi qui les tapes.`,
    },

    { type: 'titre', id: 'passwd', texte: 'Un utilisateur, une ligne de /etc/passwd' },
    {
      type: 'texte',
      texte: `Pour Linux, un utilisateur est une ligne de \`/etc/passwd\`, sept champs séparés par des \`:\`. Celle de \`bob\`, créé au banc plus bas${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'bob:x', texte: `Le nom, puis \`x\`${N}: le mot de passe n'est pas ici. \`/etc/passwd\` est lisible par tous${N}; le mot de passe chiffré et ses dates d'expiration sont dans \`/etc/shadow\`, lisible par root seulement. C'est la matière de la page [Politique de mots de passe](/comprendre/born2beroot/politique-mots-de-passe).` },
        { titre: '1000:1001', texte: `L'**uid** (le numéro de l'utilisateur) et le **gid** de son groupe principal. Le noyau ne connaît que les numéros${N}; les noms sont pour toi. Sur Debian, les comptes humains commencent à 1000 (\`UID_MIN\` dans \`/etc/login.defs\`).` },
        { titre: '::/home/bob:/bin/bash', texte: `Un champ commentaire (vide ici), le répertoire personnel, et le shell lancé à la connexion.` },
      ],
    },

    { type: 'titre', id: 'groupes', texte: 'Groupe principal, groupes secondaires' },
    {
      type: 'texte',
      texte: `Un groupe est une ligne de \`/etc/group\`${N}: nom, \`x\`, gid, puis la liste des membres. Un utilisateur a **un** groupe principal (le gid de sa ligne \`passwd\`) et autant de groupes **secondaires** qu'on veut (son nom dans la dernière colonne de \`/etc/group\`). Le groupe principal donne le groupe des fichiers qu'il crée${N}; les groupes secondaires lui ouvrent les droits de ces groupes. Sur Debian, \`useradd\` crée pour chaque utilisateur un groupe principal **à son nom** (\`USERGROUPS_ENAB yes\` dans \`/etc/login.defs\`). D'où \`gid=1001(bob)\` plus bas${N}: \`bob\` a son propre groupe, et \`jouet42\`, créé avant lui, a pris le 1000. Les numéros dépendent de l'ordre de création${N}; ne les apprends pas, lis-les.`,
    },

    { type: 'titre', id: 'creer', texte: 'Créer : useradd et groupadd' },
    {
      type: 'texte',
      texte: `\`groupadd jouet42\` crée un groupe${N}: «${N}The groupadd command creates a new group account using the values specified on the command line plus the default values from the system.${N}» (\`groupadd(8)\`). \`useradd\` crée un utilisateur, et ses options comptent${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: '-m', texte: `«${N}Create the user's home directory if it does not exist.${N}» Et la suite${N}: «${N}By default, if this option is not specified and CREATE_HOME is not enabled, no home directories are created.${N}» Sans \`-m\`, la ligne \`passwd\` annonce \`/home/eve\`, mais le dossier n'existe pas.` },
        { titre: '-s /bin/bash', texte: `Le shell. Sans cette option, \`useradd\` prend la variable \`SHELL\` de \`/etc/default/useradd\`, qui vaut \`/bin/sh\` sur Debian 13 (vérifié au banc).` },
        { titre: '-G groupe', texte: `Des groupes secondaires dès la création. Le groupe doit exister${N}: crée-le d'abord.` },
      ],
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `\`useradd(8)\` le dit dès sa première phrase${N}: «${N}useradd is a low level utility for adding users. On Debian, administrators should usually use adduser(8) instead.${N}» \`adduser\` pose des questions (mot de passe, nom complet) et appelle \`useradd\` pour toi. Cette page montre \`useradd\`, parce que ses options rendent visible ce qui se passe${N}; les deux sont défendables en soutenance, à condition de savoir ce qu'ils font. Ni l'un ni l'autre ne te dispense de vérifier le résultat.`,
    },

    { type: 'titre', id: 'ajouter', texte: 'Ajouter un groupe : usermod -aG, et le piège' },
    {
      type: 'texte',
      texte: `Pour un utilisateur qui existe déjà, \`usermod\` change ses groupes secondaires. Lis bien \`usermod(8)\`, option \`-G\`${N}: «${N}A list of supplementary groups which the user is also a member of.${N}» Puis${N}: «${N}If the user is currently a member of a group which is not listed, the user will be removed from the group. This behaviour can be changed via the -a option, which appends the user to the current supplementary group list.${N}»`,
    },
    {
      type: 'texte',
      texte: `Autrement dit, \`-G\` seul **remplace** la liste${N}: tout groupe absent de la commande est retiré. \`-a\` («${N}Add the user to the supplementary group(s). Use only with the -G option.${N}») la fait **ajouter**. \`usermod -aG jouet42 bob\` ajoute \`jouet42\` sans toucher au reste. Le même ordre sans \`a\`, et \`bob\` perd tous ses autres groupes secondaires, \`sudo\` compris s'il l'avait. C'est le piège classique de la soutenance, et tu le provoques au banc. Un autre outil ajoute toujours, sans option à retenir${N}: \`gpasswd -a utilisateur groupe\`. Attention à l'ordre${N}: \`gpasswd\` prend l'utilisateur **puis** le groupe, \`usermod -aG\` le groupe **puis** l'utilisateur.`,
    },

    { type: 'titre', id: 'lire', texte: 'Lire le résultat : id, groups, getent' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'id bob', texte: `uid, groupe principal, puis tous les groupes, avec numéro et nom. C'est la preuve la plus complète en une ligne.` },
        { titre: 'groups bob', texte: `Les noms seulement, groupe principal en premier.` },
        { titre: 'getent group jouet42', texte: `La ligne du groupe, membres compris. \`getent\` interroge les bases du système (\`passwd\`, \`group\`…) comme le font les programmes${N}; sur ta VM, elles viennent surtout de \`/etc/passwd\` et \`/etc/group\` (la ligne \`passwd:\` de \`/etc/nsswitch.conf\` dit où chercher). \`getent passwd bob\` donne la ligne de l'utilisateur.` },
      ],
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `\`id\` et \`groups\` lisent ce que les fichiers disent **maintenant**. Un programme, lui, reçoit ses groupes au moment où la session s'ouvre, et les garde. Un utilisateur déjà connecté ne voit donc pas un groupe ajouté après coup${N}: il lui faut une nouvelle connexion. Le banc le montre plus bas avec un processus lancé avant l'ajout.`,
    },

    { type: 'titre', id: 'groupe-sudo', texte: 'Le groupe sudo' },
    {
      type: 'texte',
      texte: `Debian définit le groupe \`sudo\` (gid 27) d'office${N}: il fait partie des groupes de base du système (paquet \`base-passwd\`). Et le fichier \`/etc/sudoers\` livré contient, ligne 50 au banc, \`%sudo ALL=(ALL:ALL) ALL\`${N}: le \`%\` désigne un **groupe**, et la règle donne à ses membres le droit de lancer n'importe quelle commande en tant que n'importe qui. Être membre de \`sudo\`, c'est donc avoir sudo, sans ligne de plus à écrire pour cet utilisateur. \`sudo -l -U bob\`, lancé par root, affiche ce que \`bob\` a le droit de faire${N}: tu compares avant et après au banc. Le reste de la configuration de sudo (essais, message, journaux) est l'objet de la page [sudo et sudoers](/comprendre/born2beroot/sudo). Ici, retiens seulement d'où vient le droit${N}: une ligne du fichier, et l'appartenance au groupe.`,
    },

    { type: 'titre', id: 'hostname', texte: 'Le hostname : maintenant et au démarrage' },
    {
      type: 'texte',
      texte: `Le hostname est le nom de la machine. Il existe à deux endroits, et c'est tout le sujet${N}: dans le **noyau** (le nom courant, celui qu'affiche \`hostname\` et ton invite de commande) et dans le **fichier** \`/etc/hostname\` (le nom relu au démarrage). \`hostname(1)\`${N}: «${N}This file is read at boot time by the system initialization scripts to set the hostname.${N}»`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'hostname nom', texte: `Change le nom courant, pas le fichier. \`hostname(1)\`${N}: «${N}Note, that this is effective only until the next reboot. Edit /etc/hostname for permanent change.${N}» Au redémarrage, l'ancien nom revient.` },
        { titre: 'éditer /etc/hostname', texte: `Change le nom du prochain démarrage, pas le nom courant. Le banc le montre${N}: le fichier dit une chose, \`hostname\` une autre.` },
        { titre: 'hostnamectl hostname nom', texte: `L'outil de systemd. \`hostnamectl(1)\`${N}: «${N}If an optional argument NAME is provided then the command changes the system hostname to NAME. By default, this will alter the pretty, the static, and the transient hostname alike${N}». Le nom «${N}static${N}» est celui que tu configures, le «${N}transient${N}» celui du noyau${N}: la commande vise donc les deux, et tu le constates sur ta VM plus bas. Les tutoriels écrivent souvent \`hostnamectl set-hostname\`${N}; la man page de Debian 13 (systemd 257) ne documente que \`hostname\`.` },
      ],
    },
    {
      type: 'texte',
      texte: `Reste \`/etc/hosts\`, qui associe des noms à des adresses. \`hostname(1)\`${N}: «${N}Usually, this is where one sets the domain name by aliasing the host name to the FQDN.${N}» Sur une Debian installée normalement, le nom de la machine y figure souvent, sur une ligne \`127.0.1.1\`${N}; cette page ne l'a pas vérifié sur une VM Debian 13. Si ton ancien nom y reste après un changement, certains programmes (sudo, par exemple) peuvent se plaindre de ne pas résoudre le nouveau. Regarde ton fichier avant et après, et décide toi-même s'il faut le toucher.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'creer-banc', texte: 'Créer, au banc' },
    {
      type: 'texte',
      texte: `Le banc est un conteneur jetable où tu es root${N}: tu peux créer et casser des comptes, tout disparaît à la fin. Chaque commande repart de zéro et recrée ce dont elle a besoin. Le groupe \`jouet42\` est toujours créé avant \`bob\`, pour que les numéros restent les mêmes d'une commande à l'autre.`,
    },
    {
      type: 'prediction',
      id: 'creer-bob',
      terminal: 'bash',
      commande: CREER,
      placeholder: 'Quel uid pour bob ? Quel groupe principal ? Quels droits sur son répertoire ?',
      sortie: 'bob:x:1000:1001::/home/bob:/bin/bash\ndrwx------ 2 bob bob 4096 Nov  7 11:45 /home/bob\nuid=1000(bob) gid=1001(bob) groups=1001(bob)',
      surligner: ['1001(bob)', 'drwx------'],
      explication: `Premier compte humain, uid 1000. Son groupe principal porte son nom (gid 1001, puisque \`jouet42\` a pris le 1000). Il n'est encore dans aucun groupe secondaire${N}: créer un groupe n'y met personne. Le répertoire n'est ouvert qu'à \`bob\`. La date est celle du lancement.`,
      verif: { commande: CREER, attendu: '(?<![\\s\\S])bob:x:1000:1001::/home/bob:/bin/bash\\ndrwx------ 2 bob bob \\d+ .+ /home/bob\\nuid=1000\\(bob\\) gid=1001\\(bob\\) groups=1001\\(bob\\)\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'sans-option',
      terminal: 'bash',
      commande: SANS_OPTION,
      placeholder: 'Sans -m ni -s : quel shell, et le répertoire existe-t-il ?',
      sortie: "eve:x:1000:1000::/home/eve:/bin/sh\nls: cannot access '/home/eve': No such file or directory",
      surligner: ['/bin/sh', 'No such file or directory'],
      explication: `La ligne annonce \`/home/eve\`, mais rien n'a été créé${N}: c'est le défaut de \`useradd\` sur Debian. Et le shell est \`/bin/sh\`, celui de \`/etc/default/useradd\`. Un compte ainsi créé se connecte dans \`/\`, avec un shell plus pauvre${N}: vérifie toujours la ligne après coup.`,
      verif: { commande: SANS_OPTION, attendu: "(?<![\\s\\S])eve:x:1000:1000::/home/eve:/bin/sh\\nls: cannot access '/home/eve': No such file or directory\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'groupes-banc', texte: 'Ajouter, remplacer' },
    {
      type: 'prediction',
      id: 'ajouter-ag',
      terminal: 'bash',
      commande: AJOUTER,
      placeholder: 'Que montre id après usermod -aG ?',
      sortie: 'uid=1000(bob) gid=1001(bob) groups=1001(bob),1000(jouet42)',
      surligner: ['1000(jouet42)'],
      explication: `\`jouet42\` s'ajoute à la liste${N}; le groupe principal ne bouge pas.`,
      verif: { commande: AJOUTER, attendu: '(?<![\\s\\S])uid=1000\\(bob\\) gid=1001\\(bob\\) groups=1001\\(bob\\),1000\\(jouet42\\)\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Maintenant le piège. \`bob\` est dans \`jouet42\`${N}; on lui donne \`sudo\`, mais en oubliant le \`a\`. Relis la man page, puis prédis.`,
    },
    {
      type: 'prediction',
      id: 'remplacer',
      terminal: 'bash',
      commande: REMPLACER,
      placeholder: 'bob est-il encore dans jouet42 ?',
      sortie: 'uid=1000(bob) gid=1001(bob) groups=1001(bob),27(sudo)',
      surligner: ['27(sudo)'],
      explication: `\`jouet42\` a disparu, sans message ni erreur${N}: \`-G sudo\` voulait dire «${N}exactement \`sudo\`${N}». En soutenance, c'est un utilisateur qui perd un groupe qu'on vient de lui donner, ou pire, ton propre compte qui perd \`sudo\`. \`id\` après chaque modification est le réflexe qui l'attrape.`,
      verif: { commande: REMPLACER, attendu: '(?<![\\s\\S])uid=1000\\(bob\\) gid=1001\\(bob\\) groups=1001\\(bob\\),27\\(sudo\\)\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'gpasswd',
      terminal: 'bash',
      commande: GPASSWD,
      placeholder: 'Après gpasswd -a, combien de groupes secondaires ?',
      sortie: 'Adding user bob to group jouet42\nuid=1000(bob) gid=1001(bob) groups=1001(bob),27(sudo),1000(jouet42)\nbob : bob sudo jouet42',
      surligner: ['27(sudo),1000(jouet42)'],
      explication: `\`gpasswd -a\` ajoute sans retirer, et le dit. \`groups\` donne la même information que \`id\`, sans les numéros.`,
      verif: { commande: GPASSWD, attendu: '(?<![\\s\\S])Adding user bob to group jouet42\\nuid=1000\\(bob\\) gid=1001\\(bob\\) groups=1001\\(bob\\),27\\(sudo\\),1000\\(jouet42\\)\\nbob : bob sudo jouet42\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'getent',
      terminal: 'bash',
      commande: GETENT,
      placeholder: 'Que montre la ligne du groupe ? Où est jouet42 dans la ligne de eve ?',
      sortie: 'jouet42:x:1000:bob,eve\neve:x:1001:1002::/home/eve:/bin/bash',
      surligner: ['bob,eve', '1002'],
      explication: `La ligne du groupe liste ses membres **secondaires**. Celle de \`eve\` ne parle pas de \`jouet42\`${N}: \`passwd\` ne porte que le groupe principal (\`1002\`, le groupe \`eve\`). Pour la liste complète d'un utilisateur, c'est \`id\`${N}; pour les membres d'un groupe, \`getent group\`.`,
      verif: { commande: GETENT, attendu: '(?<![\\s\\S])jouet42:x:1000:bob,eve\\neve:x:1001:1002::/home/eve:/bin/bash\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'sudo-banc', texte: 'Le groupe sudo, au banc' },
    {
      type: 'prediction',
      id: 'sudo-l',
      terminal: 'bash',
      commande: SUDO_L,
      placeholder: 'Que peut faire bob avec sudo, avant et après le groupe ?',
      sortie: '%sudo\tALL=(ALL:ALL) ALL\nUser bob is not allowed to run sudo on af15874a8eac.\nMatching Defaults entries for bob on af15874a8eac:\n    env_reset, mail_badpass, secure_path=/usr/local/sbin\\:/usr/local/bin\\:/usr/sbin\\:/usr/bin\\:/sbin\\:/bin, use_pty\n\nUser bob may run the following commands on af15874a8eac:\n    (ALL : ALL) ALL',
      surligner: ['not allowed', '(ALL : ALL) ALL'],
      explication: `Avant, rien. Après, la règle \`%sudo\` s'applique à \`bob\`, telle quelle${N}: aucun fichier n'a été modifié, seule l'appartenance au groupe a changé. Le nom après «${N}on${N}» est celui du conteneur${N}; le tien sera ton hostname. Les lignes \`Matching Defaults entries\` listent les réglages par défaut de sudo sur Debian${N}; ils sont l'affaire de la page «${N}sudo et sudoers${N}».`,
      verif: { commande: SUDO_L, attendu: '(?<![\\s\\S])%sudo\\tALL=\\(ALL:ALL\\) ALL\\nUser bob is not allowed to run sudo on \\S+\\.\\nMatching Defaults entries for bob on \\S+:\\n    env_reset, mail_badpass, secure_path=[^\\n]+, use_pty\\n\\nUser bob may run the following commands on \\S+:\\n    \\(ALL : ALL\\) ALL\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Dernière expérience sur les groupes${N}: une «${N}session${N}» de \`bob\` ouverte **avant** l'ajout. \`runuser -u bob -- sh -c '…' &\` lance un shell de \`bob\` en arrière-plan, qui attend que root ait fini puis affiche ses groupes. Les deux fichiers marqueurs servent de signal${N}: \`pret\` dit «${N}la session de bob est ouverte${N}», \`go\` dit «${N}l'ajout est fait${N}» (chaque attente s'arrête au bout de 30 secondes au pire). Puis on rouvre une session.`,
    },
    {
      type: 'prediction',
      id: 'session',
      terminal: 'bash',
      commande: SESSION,
      placeholder: 'Le shell déjà lancé voit-il jouet42 ? Et le nouveau ?',
      sortie: 'bob\nbob jouet42',
      surligner: ['bob jouet42'],
      explication: `Le shell lancé avant l'ajout a gardé ses groupes${N}: \`id -Gn\` sans argument lit ceux du processus, pas le fichier. La nouvelle session voit \`jouet42\`. Sur ta VM, c'est pareil${N}: après un ajout au groupe \`sudo\`, l'utilisateur déjà connecté doit se déconnecter et se reconnecter.`,
      verif: { commande: SESSION, attendu: '(?<![\\s\\S])bob\\nbob jouet42\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'hostname-banc', texte: 'Le hostname, au banc' },
    {
      type: 'prediction',
      id: 'fichier-hostname',
      terminal: 'bash',
      commande: HOSTNAME_BANC,
      placeholder: 'Écrire /etc/hostname change-t-il le nom courant ? Et hostname essai42 ?',
      sortie: 'af15874a8eac\nessai42\naf15874a8eac\nhostname: you must be root to change the host name\ncode 1',
      surligner: ['essai42', 'code 1'],
      explication: `Le fichier dit \`essai42\`, le noyau garde son nom${N}: ce sont bien deux choses. Le fichier ne sera relu qu'au prochain démarrage. Quant à \`hostname essai42\`, il est refusé alors que tu es root${N}: le conteneur n'a pas le droit de renommer la machine (la capacité \`CAP_SYS_ADMIN\` lui manque). Le reste se fait donc sur ta VM. Le nom affiché est celui du conteneur, différent à chaque lancement.`,
      verif: { commande: HOSTNAME_BANC, attendu: '(?<![\\s\\S])(\\S+)\\nessai42\\n\\1\\nhostname: you must be root to change the host name\\ncode 1\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'sur-ta-vm', texte: 'Sur ta VM' },
    {
      type: 'texte',
      texte: `La suite se lance sur **ta machine virtuelle**. Avant tout, **note ton hostname actuel** (la première commande le donne)${N}: c'est lui que tu remettras à la fin. Le banc ne peut pas jouer ces commandes${N}: aucune sortie de VM n'est inventée ici. Ce qui suit décrit Debian 13${N}; sur une Debian 12 (\`cat /etc/debian_version\`), \`hostnamectl\` est plus ancien et sa sortie peut différer.`,
    },
    {
      type: 'prediction',
      id: 'lire-vm',
      terminal: 'ta VM',
      commande: LIRE_VM,
      placeholder: 'Le nom courant et le fichier disent-ils la même chose ? Ton nom est-il dans /etc/hosts ?',
      sortie: null,
      surligner: [],
      explication: `Les deux premières lignes devraient coïncider${N}: sinon, quelqu'un a changé l'un sans l'autre. La troisième te dit si ton nom figure dans \`/etc/hosts\`, et sur quelle ligne. Garde cette sortie${N}: c'est ton état de départ.`,
      verif: null,
      noteVerif: `À faire sur ta VM${N}: au banc, le nom est celui du conteneur et \`/etc/hosts\` est écrit par Docker, sans rapport avec une Debian installée (vérifié). Aucune sortie montrée. Commandes en lecture seule${N}: rien à défaire.`,
    },
    {
      type: 'prediction',
      id: 'changer-vm',
      terminal: 'ta VM',
      commande: CHANGER_VM,
      placeholder: 'Que disent hostname et /etc/hostname juste après ? Et après un redémarrage ?',
      sortie: null,
      surligner: [],
      explication: `Si les deux affichent \`essai42\`, le nom courant et le fichier ont changé ensemble. Ton invite de commande, elle, garde l'ancien nom jusqu'à la prochaine session. Redémarre (\`sudo reboot\`), reconnecte-toi, relance \`hostname\`${N}: c'est la vérification que fait le correcteur. Puis relance \`grep -n essai42 /etc/hosts\` et \`sudo true\`${N}: un message sur le nom te dit que \`/etc/hosts\` mérite ton attention. Pour comparer, essaie aussi \`sudo hostname essai43\` puis redémarre${N}: lequel des deux noms revient${N}?`,
      verif: null,
      noteVerif: `À faire sur ta VM${N}: au banc, \`hostname essai42\` est refusé («${N}you must be root to change the host name${N}», code 1) et \`hostnamectl\` répond «${N}System has not been booted with systemd as init system (PID 1). Can't operate.${N}» (vérifié). Aucune sortie montrée. **Retour en arrière**${N}: \`sudo hostnamectl hostname <le nom noté au départ>\`, remets \`/etc/hosts\` tel que tu l'as lu si tu l'as modifié, puis \`sudo reboot\` et vérifie avec \`hostname\` et \`cat /etc/hostname\`.`,
    },
  ],
  verifie: [
    {
      question: `\`bob\` est dans \`jouet42\`. Tu lances \`usermod -G sudo bob\`. Que devient \`jouet42\`${N}?`,
      options: [
        `\`bob\` y reste, et gagne \`sudo\``,
        `\`bob\` en est retiré${N}: sans \`-a\`, \`-G\` remplace la liste`,
        `La commande échoue tant que \`bob\` est dans un autre groupe`,
      ],
      bonne: 1,
      explication: `«${N}If the user is currently a member of a group which is not listed, the user will be removed from the group.${N}» Vu au banc, sans aucun message. \`usermod -aG\` ou \`gpasswd -a\` ajoutent sans retirer.`,
      revoir: 'ajouter',
    },
    {
      question: `Où est stocké le hostname qui reviendra au prochain démarrage${N}?`,
      options: [
        `Dans \`/etc/hosts\``,
        `Nulle part${N}: il faut relancer \`hostname\` à chaque démarrage`,
        `Dans \`/etc/hostname\``,
      ],
      bonne: 2,
      explication: `«${N}This file is read at boot time by the system initialization scripts to set the hostname.${N}» \`/etc/hosts\` associe des noms à des adresses, il ne fixe pas le nom de la machine.`,
      revoir: 'hostname',
    },
    {
      question: `Sur Debian, faut-il écrire une règle \`sudoers\` pour qu'un membre du groupe \`sudo\` puisse utiliser sudo${N}?`,
      options: [
        `Oui, une ligne par utilisateur`,
        `Non${N}: \`/etc/sudoers\` contient déjà \`%sudo ALL=(ALL:ALL) ALL\``,
        `Non, mais il faut redémarrer la machine`,
      ],
      bonne: 1,
      explication: `\`sudo -l -U bob\` est passé de «${N}not allowed${N}» à \`(ALL : ALL) ALL\` par le seul ajout au groupe. Pas besoin de redémarrer${N}; une session déjà ouverte doit seulement être rouverte.`,
      revoir: 'groupe-sudo',
    },
    {
      question: `\`bob\` est connecté. Tu l'ajoutes à \`jouet42\`, et \`id bob\` le confirme. Pourtant, dans sa session, \`bob\` n'a pas les droits du groupe. Pourquoi${N}?`,
      options: [
        `Une session reçoit ses groupes à son ouverture${N}: \`bob\` doit se reconnecter`,
        `\`usermod\` n'a pas fonctionné`,
        `Il faut aussi ajouter \`jouet42\` dans \`/etc/passwd\``,
      ],
      bonne: 0,
      explication: `\`id bob\` lit les fichiers${N}; les processus de \`bob\` gardent les groupes de leur ouverture de session. Vu au banc avec un shell lancé avant l'ajout.`,
      revoir: 'lire',
    },
    {
      question: `Tu lances \`sudo hostname essai43\` sur ta VM, puis tu redémarres. Quel nom a la machine${N}?`,
      options: [
        `\`essai43\``,
        `Celui de \`/etc/hostname\`, que \`hostname\` n'a pas modifié`,
        `Aucun, la machine démarre sans nom`,
      ],
      bonne: 1,
      explication: `«${N}Note, that this is effective only until the next reboot. Edit /etc/hostname for permanent change.${N}» \`hostnamectl hostname\` change les deux à la fois.`,
      revoir: 'hostname',
    },
  ],
  defi: `Sur ta VM, sans notes ni IA${N}: crée l'utilisateur \`bob\` avec un répertoire personnel et le shell \`/bin/bash\`, crée un groupe \`jouet42\`, mets \`bob\` dedans, puis donne-lui sudo **sans qu'il perde \`jouet42\`**. Prouve chaque étape d'une commande, et montre avec \`sudo -l -U bob\` d'où vient son droit. Ensuite, change le hostname pour \`essai42\`, redémarre, prouve-le, et remets le tien. Pour finir, défais tout${N}: \`userdel(8)\` et \`groupdel(8)\` te disent comment supprimer \`bob\`, son répertoire et \`jouet42\`, et \`getent\` te prouve qu'il ne reste rien. Question bonus${N}: pourquoi ton compte perdrait-il sudo avec un \`usermod -G\` mal tapé, et comment le verrais-tu avant de te déconnecter${N}?`,
  precedent: { slug: 'apparmor', titre: 'AppArmor' },
  suivant: { slug: 'politique-mots-de-passe', titre: 'Politique de mots de passe' },
}
