// Page « SSH » : matiere dans docs/ressources/born2beroot-carte.md, concept 8, §1.2 (SSH et pare-feu), §2.1 (fiche : SSH), §2.3 (root par defaut, plusieurs Port, « first obtained value », option mal ecrite, Match) et §5.C.
// Banc : image horizon-docs-verif-born2beroot:13 (Debian 13.7, arm64 natif, OpenSSH 10.0p2) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier). Toute configuration jouet est un sshd_config complet ecrit dans un `mktemp -d` et lu par `sshd -t -f` / `sshd -T -f` : /etc/ssh n'est jamais modifie. Aucun sshd n'est lance au banc : `ss -tln` n'y montre que l'en-tete (verifie par motif), l'ecoute reelle, systemctl et la connexion sont sur la VM (`verif: null`, retour en arriere ecrit). L'empreinte de la cle d'hote est generee a la construction de l'image : verifiee par motif, jamais par valeur.
// Ce que le banc verifie : l'Include et les lignes commentees de /etc/ssh/sshd_config, les defauts effectifs (sshd -T), un fichier jouet complet (defauts compiles, pas ceux de Debian), deux Port qui s'additionnent, la premiere valeur qui gagne (meme fichier et Include), les cinq valeurs de PermitRootLogin, deux erreurs (nom et valeur) avec leur code, Match et -C, le fichier d'unite ssh.service (ExecStartPre=/usr/sbin/sshd -t, KillMode=process).
// Citations : sujet v5.2 et fiche publique de 2023 ; sshd_config(5) DESCRIPTION (et la liste Debian), Include, Port, PermitRootLogin ; sshd(8) -t, -T, -C ; ss(8) -t, -l, -n (man pages de l'image, rendues par mandoc).
// Limite anti-corrige (carte §5.C) : port jouet 2222 (et 3333 pour le second), jamais 4242 hors citation ; PermitRootLogin : ses cinq valeurs lues dans la man page et au banc, sans dire laquelle le sujet attend, et jamais dans un fichier qui contient un Port ; aucun fichier jouet ne reunit deux options du sujet ; les gestes de soutenance (port unique, connexion d'un nouvel utilisateur, root refuse) restent des defis.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const DEFAUTS = `grep -nE "^#?(Include|Port|PermitRootLogin) " /etc/ssh/sshd_config
sshd -T | grep -E "^(port|permitrootlogin|x11forwarding) "`

const JOUET = `cd "$(mktemp -d)"
printf 'Port 2222\\n' > jouet
sshd -t -f jouet; echo "code $?"
sshd -T -f jouet | grep -E "^(port|listenaddress|x11forwarding) "`

const DEUX_PORTS = `cd "$(mktemp -d)"
printf 'Port 2222\\nPort 3333\\n' > jouet
sshd -T -f jouet | grep -E "^port "`

const PREMIERE = `cd "$(mktemp -d)"
printf 'X11Forwarding no\\nMaxAuthTries 2\\nX11Forwarding yes\\nMaxAuthTries 9\\n' > jouet
sshd -T -f jouet | grep -E "^(maxauthtries|x11forwarding) "`

const INCLUDE = `cd "$(mktemp -d)"
mkdir jouet.d
printf 'Port 2222\\nX11Forwarding no\\n' > jouet.d/a.conf
printf 'Include %s/jouet.d/*.conf\\nPort 3333\\nX11Forwarding yes\\n' "$PWD" > jouet
cat jouet
sshd -T -f jouet | grep -E "^(port|x11forwarding) "`

const ROOT = `cd "$(mktemp -d)"
for v in yes prohibit-password without-password forced-commands-only no; do
  printf 'PermitRootLogin %s\\n' "$v" > jouet
  printf '%s -> ' "$v"; sshd -T -f jouet | grep "^permitrootlogin "
done`

const ERREURS = `exec 2>&1
cd "$(mktemp -d)"
printf 'MaxAuthTrys 2\\n' > jouet
sshd -t -f jouet; echo "code $?"
printf 'PermitRootLogin peutetre\\n' > jouet
sshd -t -f jouet; echo "code $?"`

const MATCH = `cd "$(mktemp -d)"
printf 'Port 2222\\nMatch User bob\\n    PasswordAuthentication no\\n' > jouet
sshd -T -f jouet -C user=bob,host=x,addr=10.0.0.1 | grep "^passwordauthentication "
sshd -T -f jouet -C user=eve,host=x,addr=10.0.0.1 | grep "^passwordauthentication "`

const UNITE = `grep -E "^(ExecStartPre|ExecStart|ExecReload|KillMode)=" /usr/lib/systemd/system/ssh.service`

const ECOUTE = `sshd -t; echo "code $?"
ss -tln`

const EMPREINTE = `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`

const LIRE_VM = `systemctl is-enabled ssh
systemctl is-active ssh
ss -tln
sudo sshd -T | grep -E "^(port|listenaddress) "`

const CONNEXION_VM = `sudo useradd -m -s /bin/bash bob
sudo passwd bob
ssh -p PORT bob@localhost
ssh -p PORT root@localhost`

export const ssh: DocsPage = {
  projet: 'born2beroot',
  slug: 'ssh',
  titre: 'SSH',
  intro: `Après cette page, tu sauras ce que font le client et le serveur SSH, lire \`sshd_config\` et ses fichiers inclus, dire quelle ligne gagne quand une option est écrite deux fois (et pourquoi \`Port\` fait exception), expliquer chaque valeur de \`PermitRootLogin\`, vérifier une configuration avec \`sshd -t\` et \`sshd -T\` sans rien redémarrer, et prouver avec \`ss\` sur quel port ton service écoute vraiment.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'utilisateurs-groupes-hostname', titre: 'Utilisateurs, groupes et hostname' },
  mans: ['man 5 sshd_config', 'man 8 sshd', 'man 8 ss'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet demande' },
    {
      type: 'texte',
      texte: `Deux phrases et un encadré${N}: «${N}An SSH service must be running on port 4242 in your virtual machine. For security reasons, it must not be possible to connect using SSH as root.${N}» puis «${N}The use of SSH will be tested during the defense by setting up a new account. You must therefore understand how it works.${N}» La fiche de 2023 détaille${N}: le service tourne, tu l'expliques, le correcteur vérifie «${N}that the SSH service uses only port 4242${N}», se connecte avec le nouvel utilisateur (clé ou mot de passe), puis vérifie que root ne peut pas.`,
    },
    {
      type: 'texte',
      texte: `Cette page s'entraîne sur le port **2222** (et 3333 quand il en faut un second). Les valeurs du sujet, c'est toi qui les écris, dans tes fichiers${N}: le but est que tu saches **prouver** ce que ton service fait, pas recopier une ligne.`,
    },

    { type: 'titre', id: 'client-serveur', texte: 'Un client, un serveur' },
    {
      type: 'texte',
      texte: `SSH, ce sont deux programmes. Le **serveur**, \`sshd\`, tourne sur ta VM et **écoute** sur un port TCP (22 par défaut). Le **client**, \`ssh\`, tourne là où tu tapes, et ouvre une connexion vers ce port${N}: \`ssh -p 2222 bob@machine\`. Tout ce qui passe ensuite est chiffré.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Le serveur se présente', texte: `À la première connexion, le client affiche l'**empreinte** de la clé d'hôte du serveur et te demande si tu lui fais confiance. Il la range ensuite dans ton \`~/.ssh/known_hosts\`, et se plaindra si elle change un jour. L'empreinte se lit aussi côté serveur, au banc plus bas.` },
        { titre: 'Tu t\'authentifies', texte: `Par **mot de passe** (celui du compte sur la VM), ou par **clé**${N}: une paire dont la partie privée reste chez toi et la partie publique est copiée dans \`~/.ssh/authorized_keys\` du compte, sur le serveur. La fiche accepte l'un ou l'autre.` },
        { titre: 'Le serveur décide', texte: `Avant d'ouvrir la session, \`sshd\` applique ses règles${N}: quels utilisateurs, quelles méthodes, et ce qu'il fait de root. Ces règles sont dans sa configuration, pas dans le client.` },
      ],
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Ta VM n'est pas forcément joignable depuis ton poste${N}: en réseau NAT (le défaut de VirtualBox), il faut une redirection de port dans l'hyperviseur. Le [manuel de VirtualBox](https://www.virtualbox.org/manual/) et la [documentation d'UTM](https://docs.getutm.app/) l'expliquent. Pour t'entraîner, tu peux aussi te connecter de la VM à elle-même, sur \`localhost\`${N}: c'est ce que fait l'essai sur ta VM plus bas.`,
    },

    { type: 'titre', id: 'sshd-config', texte: 'sshd_config et sshd_config.d' },
    {
      type: 'texte',
      texte: `\`sshd\` lit \`/etc/ssh/sshd_config\`${N}: une option par ligne, un mot-clé puis sa valeur, \`#\` pour un commentaire. Sur Debian, presque tout y est commenté, et les lignes commentées montrent souvent le **défaut**${N}: \`#Port 22\`, \`#PermitRootLogin prohibit-password\`. Une ligne commentée ne règle rien${N}; elle rappelle ce qui s'applique quand personne ne règle l'option.`,
    },
    {
      type: 'texte',
      texte: `La première ligne active du fichier, sur Debian 13, est \`Include /etc/ssh/sshd_config.d/*.conf\`. \`sshd_config(5)\`${N}: «${N}Include the specified configuration file(s). Multiple pathnames may be specified and each pathname may contain glob(7) wildcards that will be expanded and processed in lexical order.${N}» Le dossier est vide après l'installation. Tu peux écrire tes réglages dans le fichier principal ou dans un \`.conf\` de ce dossier${N}: les deux se défendent, mais l'ordre de lecture change le résultat, et c'est la section suivante.`,
    },

    { type: 'titre', id: 'premiere-valeur', texte: `Quelle ligne gagne${N}?` },
    {
      type: 'texte',
      texte: `La règle est dans la première phrase de \`sshd_config(5)\`${N}: «${N}Unless noted otherwise, for each keyword, the first obtained value will be used.${N}» La **première** valeur lue gagne, pas la dernière. C'est l'inverse de ce qu'on suppose souvent, et l'inverse de beaucoup d'autres fichiers de configuration. Une ligne ajoutée en bas du fichier, pour une option déjà réglée plus haut, ne change donc rien, sans aucun message.`,
    },
    {
      type: 'texte',
      texte: `Et l'\`Include\` est lu **là où il est écrit**, en tête du fichier. La man page de Debian le dit${N}: «${N}/etc/ssh/sshd_config.d/*.conf files are included at the start of the configuration file, so options set there will override those in /etc/ssh/sshd_config.${N}» Un \`.conf\` oublié dans ce dossier (laissé par un essai, ou par un paquet) passe donc avant tout ce que tu écris dans le fichier principal. Les fichiers inclus sont lus dans l'ordre alphabétique de leur nom.`,
    },

    { type: 'titre', id: 'plusieurs-ports', texte: `Port${N}: l'exception qui s'additionne` },
    {
      type: 'texte',
      texte: `«${N}Unless noted otherwise${N}»${N}: certaines options font exception, et \`Port\` en est une. \`sshd_config(5)\`${N}: «${N}Specifies the port number that sshd(8) listens on. The default is 22. Multiple options of this type are permitted.${N}» Chaque ligne \`Port\` **ajoute** un port${N}: deux lignes, deux ports écoutés. Un ancien \`Port\` resté dans un \`.conf\` du dossier, et ton service écoute sur deux ports. Or la fiche vérifie un port **unique**${N}: seul \`sshd -T\`, puis \`ss\`, te le prouvent.`,
    },

    { type: 'titre', id: 'root', texte: 'PermitRootLogin, valeur par valeur' },
    {
      type: 'texte',
      texte: `\`sshd_config(5)\`${N}: «${N}Specifies whether root can log in using ssh(1). The argument must be yes, prohibit-password, forced-commands-only, or no. The default is prohibit-password.${N}» Ce que fait chaque valeur, d'après la même page${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'yes', texte: `Root se connecte comme n'importe quel compte, par mot de passe ou par clé.` },
        { titre: 'prohibit-password (le défaut)', texte: `«${N}password and keyboard-interactive authentication are disabled for root.${N}» Le mot de passe est refusé, mais une **clé** passe. Son ancien nom, «${N}its deprecated alias, without-password${N}», est encore accepté, et c'est lui que \`sshd -T\` affiche (vérifié au banc).` },
        { titre: 'forced-commands-only', texte: `Root entre par clé seulement, et seulement si la clé est liée à une commande imposée dans \`authorized_keys\`${N}: «${N}All other authentication methods are disabled for root.${N}» Utile pour une sauvegarde automatique.` },
        { titre: 'no', texte: `«${N}If this option is set to no, root is not allowed to log in.${N}»` },
      ],
    },
    {
      type: 'texte',
      texte: `Retiens surtout le défaut${N}: sur Debian 13 sans rien changer, **root peut se connecter en SSH avec une clé**. Quelle valeur correspond à la phrase du sujet, c'est ta lecture${N}: relis-la mot à mot, puis chaque valeur, et prépare la phrase qui justifie ton choix. Et vu du client, un refus ressemble à un mauvais mot de passe («${N}Permission denied${N}»), quelle que soit la règle qui l'a causé${N}: pour montrer **quelle** règle s'applique, c'est \`sshd -T\`.`,
    },

    { type: 'titre', id: 'appliquer', texte: 'Vérifier, puis appliquer' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'sshd -t', texte: `«${N}Test mode. Only check the validity of the configuration file and sanity of the keys.${N}» Silencieux si tout va bien${N}; sinon un message avec le fichier et la ligne, et le code de sortie 255.` },
        { titre: 'sshd -T', texte: `«${N}Extended test mode. Check the validity of the configuration file, output the effective configuration to stdout and then exit.${N}» Toutes les options, en minuscules, avec leur valeur **effective**, défauts compris${N}: après l'\`Include\`, la première valeur et les \`Port\` additionnés. C'est la réponse à «${N}quelle ligne gagne${N}?${N}».` },
        { titre: 'sshd -T -C', texte: `«${N}If provided, any Match directives in the configuration file that would apply are applied before the configuration is written to standard output.${N}» Un bloc \`Match User bob\` règle des options pour \`bob\` seul${N}; \`-C user=bob,…\` simule sa connexion sans te connecter.` },
        { titre: 'Redémarrer le service', texte: `\`sshd\` lit sa configuration **au démarrage**${N}: tant que le service n'est pas relancé (\`sudo systemctl restart ssh\`, ou \`reload\`), il garde l'ancienne, même si \`sshd -T\` affiche la nouvelle. Le fichier \`ssh.service\` de Debian lance lui-même \`sshd -t\` avant de démarrer${N}: une configuration fausse, et le service ne repart pas.` },
      ],
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Si tu es connecté en SSH quand tu relances le service, ta session tient normalement (\`KillMode=process\` dans \`ssh.service\`${N}: seul le processus qui écoute est arrêté${N}; PAM et logind jouent aussi). Mais si la nouvelle configuration est fausse ou si le pare-feu bloque le nouveau port, la **prochaine** connexion échoue. Garde une session ouverte (ou la console de la VM) jusqu'à avoir réussi à te reconnecter. Le pare-feu est l'objet de la page [Le pare-feu UFW](/comprendre/born2beroot/pare-feu-ufw).`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'defauts-banc', texte: 'Ce que Debian règle, au banc' },
    {
      type: 'texte',
      texte: `Le banc est un conteneur Debian 13 où \`openssh-server\` est installé, sans service lancé. On y lit le fichier livré, puis la configuration effective.`,
    },
    {
      type: 'prediction',
      id: 'defauts',
      terminal: 'bash',
      commande: DEFAUTS,
      placeholder: `Quel port, et root peut-il entrer${N}?`,
      sortie: '12:Include /etc/ssh/sshd_config.d/*.conf\n14:#Port 22\n33:#PermitRootLogin prohibit-password\nport 22\npermitrootlogin without-password\nx11forwarding yes',
      surligner: ['#Port 22', 'permitrootlogin without-password'],
      explication: `Les lignes 14 et 33 sont commentées${N}: elles ne règlent rien, et \`sshd -T\` donne bien les défauts qu'elles annoncent. \`without-password\` est l'ancien nom de \`prohibit-password\`${N}: root peut entrer avec une clé. \`x11forwarding yes\` vient d'une ligne active du fichier Debian (ligne 92)${N}: le défaut d'OpenSSH est \`no\`, et la liste des options que Debian change est au début de \`sshd_config(5)\`.`,
      verif: { commande: DEFAUTS, attendu: '(?<![\\s\\S])12:Include /etc/ssh/sshd_config\\.d/\\*\\.conf\\n14:#Port 22\\n33:#PermitRootLogin prohibit-password\\nport 22\\npermitrootlogin without-password\\nx11forwarding yes\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Pour essayer sans toucher à \`/etc/ssh\`, \`-f\` fait lire à \`sshd\` un autre fichier à la place de \`sshd_config\`${N}: «${N}sshd(8) reads configuration data from /etc/ssh/sshd_config (or the file specified with -f on the command line).${N}» Chaque essai écrit un fichier jouet complet dans un dossier temporaire.`,
    },
    {
      type: 'prediction',
      id: 'jouet',
      terminal: 'bash',
      commande: JOUET,
      placeholder: `Sur quelles adresses écoute-t-il${N}? Et x11forwarding${N}?`,
      sortie: 'code 0\nport 2222\nlistenaddress [::]:2222\nlistenaddress 0.0.0.0:2222\nx11forwarding no',
      surligner: ['port 2222', 'x11forwarding no'],
      explication: `Un port, deux adresses${N}: toutes les adresses IPv6 (\`[::]\`) et IPv4 (\`0.0.0.0\`). Et \`x11forwarding\` est repassé à \`no\`${N}: le fichier jouet **remplace** \`sshd_config\`, les réglages de Debian ne sont plus lus, il ne reste que les défauts d'OpenSSH. C'est pourquoi chaque essai suivant écrit tout ce qu'il teste.`,
      verif: { commande: JOUET, attendu: '(?<![\\s\\S])code 0\\nport 2222\\nlistenaddress \\[::\\]:2222\\nlistenaddress 0\\.0\\.0\\.0:2222\\nx11forwarding no\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'qui-gagne', texte: `Qui gagne${N}? Au banc` },
    {
      type: 'prediction',
      id: 'premiere',
      terminal: 'bash',
      commande: PREMIERE,
      placeholder: `Les premières valeurs, ou les dernières${N}?`,
      sortie: 'maxauthtries 2\nx11forwarding no',
      surligner: ['maxauthtries 2', 'x11forwarding no'],
      explication: `Les premières${N}: «${N}the first obtained value will be used${N}». Les lignes 3 et 4 sont lues, valides, et ignorées, sans un mot. (\`sshd -T\` range ses options dans son propre ordre, pas dans celui du fichier.)`,
      verif: { commande: PREMIERE, attendu: '(?<![\\s\\S])maxauthtries 2\\nx11forwarding no\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'deux-ports',
      terminal: 'bash',
      commande: DEUX_PORTS,
      placeholder: `Si la première valeur gagne, combien de ports${N}?`,
      sortie: 'port 2222\nport 3333',
      surligner: ['port 3333'],
      explication: `Deux${N}: «${N}Multiple options of this type are permitted.${N}» La règle de la première valeur ne s'applique pas à \`Port\`. Pour revenir à un seul port, il faut **retirer** une ligne, pas en écrire une autre.`,
      verif: { commande: DEUX_PORTS, attendu: '(?<![\\s\\S])port 2222\\nport 3333\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Maintenant les deux règles ensemble, avec un \`Include\` en tête comme sur Debian. Le fichier inclus dit \`Port 2222\` et \`X11Forwarding no\`${N}; le fichier principal, après l'\`Include\`, dit \`Port 3333\` et \`X11Forwarding yes\`.`,
    },
    {
      type: 'prediction',
      id: 'include',
      terminal: 'bash',
      commande: INCLUDE,
      placeholder: `Quels ports, et quel x11forwarding${N}?`,
      sortie: 'Include /tmp/tmp.a3fRnap42x/jouet.d/*.conf\nPort 3333\nX11Forwarding yes\nport 2222\nport 3333\nx11forwarding no',
      surligner: ['port 3333', 'x11forwarding no'],
      explication: `Les ports s'additionnent, d'où qu'ils viennent. Pour \`X11Forwarding\`, le fichier inclus est lu en premier, donc il gagne, alors que la ligne du fichier principal est écrite **après**. Sur ta VM, c'est le même jeu entre \`sshd_config.d/*.conf\` et \`sshd_config\`. Le nom du dossier temporaire change à chaque lancement.`,
      verif: { commande: INCLUDE, attendu: '(?<![\\s\\S])Include /tmp/\\S+/jouet\\.d/\\*\\.conf\\nPort 3333\\nX11Forwarding yes\\nport 2222\\nport 3333\\nx11forwarding no\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'root-banc', texte: 'PermitRootLogin et les erreurs, au banc' },
    {
      type: 'prediction',
      id: 'root-valeurs',
      terminal: 'bash',
      commande: ROOT,
      placeholder: `Que montre sshd -T pour chacune des cinq${N}?`,
      sortie: 'yes -> permitrootlogin yes\nprohibit-password -> permitrootlogin without-password\nwithout-password -> permitrootlogin without-password\nforced-commands-only -> permitrootlogin forced-commands-only\nno -> permitrootlogin no',
      surligner: ['prohibit-password -> permitrootlogin without-password'],
      explication: `Les cinq orthographes sont acceptées, et deux donnent la même valeur${N}: \`sshd -T\` affiche l'ancien nom, \`without-password\`, pour \`prohibit-password\`. Ne t'en étonne pas en soutenance. Le banc lit la configuration${N}; ce que chaque valeur fait à une vraie connexion de root, tu le constates sur ta VM.`,
      verif: { commande: ROOT, attendu: '(?<![\\s\\S])yes -> permitrootlogin yes\\nprohibit-password -> permitrootlogin without-password\\nwithout-password -> permitrootlogin without-password\\nforced-commands-only -> permitrootlogin forced-commands-only\\nno -> permitrootlogin no\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'erreurs',
      terminal: 'bash',
      commande: ERREURS,
      placeholder: `Un nom mal écrit, une valeur inventée${N}: que dit sshd -t${N}?`,
      sortie: 'jouet: line 1: Bad configuration option: MaxAuthTrys\njouet: terminating, 1 bad configuration options\ncode 255\njouet line 1: unsupported option "peutetre".\ncode 255',
      surligner: ['Bad configuration option', 'unsupported option', 'code 255'],
      explication: `Les deux erreurs sont refusées, avec le fichier et la ligne. Comme \`ssh.service\` lance \`sshd -t\` avant de démarrer, l'une ou l'autre dans ton vrai fichier empêcherait le service de repartir. D'où le réflexe${N}: \`sudo sshd -t\` après **chaque** modification, avant de relancer.`,
      verif: { commande: ERREURS, attendu: '(?<![\\s\\S])jouet: line 1: Bad configuration option: MaxAuthTrys\\r?\\njouet: terminating, 1 bad configuration options\\r?\\ncode 255\\njouet line 1: unsupported option "peutetre"\\.\\r?\\ncode 255\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'match',
      terminal: 'bash',
      commande: MATCH,
      placeholder: `Pour bob, puis pour eve${N}?`,
      sortie: 'passwordauthentication no\npasswordauthentication yes',
      surligner: ['passwordauthentication no'],
      explication: `Le bloc \`Match User bob\` ne s'applique qu'à \`bob\`${N}; \`eve\` garde le défaut. \`-C\` a simulé deux connexions sans que personne ne se connecte, ni que les comptes existent. Tout ce qui suit un \`Match\` lui appartient jusqu'au \`Match\` suivant ou à la fin du fichier${N}: écris-le en dernier.`,
      verif: { commande: MATCH, attendu: '(?<![\\s\\S])passwordauthentication no\\npasswordauthentication yes\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ecoute-banc', texte: 'Configuré n\'est pas lancé' },
    {
      type: 'prediction',
      id: 'ecoute',
      terminal: 'bash',
      commande: ECOUTE,
      placeholder: `La configuration est valide. Quelque chose écoute-t-il${N}?`,
      sortie: 'code 0\nState Recv-Q Send-Q Local Address:Port Peer Address:Port',
      surligner: ['Local Address:Port'],
      explication: `Rien${N}: l'en-tête, et aucune ligne. \`ss\` liste les sockets${N}: \`-t\` «${N}Display TCP sockets${N}», \`-l\` «${N}Display only listening sockets${N}», \`-n\` garde les numéros de port au lieu des noms. Une configuration valide n'est pas un service qui tourne, et c'est \`ss\`, pas \`sshd -T\`, qui dit sur quel port ton service écoute **maintenant**. La commande du sujet, \`ss -tunlp\`, ajoute l'UDP (\`-u\`) et le processus (\`-p\`).`,
      verif: { commande: ECOUTE, attendu: '(?<![\\s\\S])code 0\\nState\\s+Recv-Q\\s+Send-Q\\s+Local Address:Port\\s+Peer Address:Port\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'unite',
      terminal: 'bash',
      commande: UNITE,
      placeholder: `Que lance systemd avant sshd${N}?`,
      sortie: 'ExecStartPre=/usr/sbin/sshd -t\nExecStart=/usr/sbin/sshd -D $SSHD_OPTS\nExecReload=/usr/sbin/sshd -t\nExecReload=/bin/kill -HUP $MAINPID\nKillMode=process',
      surligner: ['ExecStartPre=/usr/sbin/sshd -t', 'KillMode=process'],
      explication: `Le fichier qui décrit le service à systemd. Avant chaque démarrage et chaque rechargement, \`sshd -t\`${N}: s'il échoue, \`sshd\` n'est pas lancé, ni rechargé (\`kill -HUP\` lui fait relire sa configuration). \`-D\` le garde au premier plan, sous le contrôle de systemd. \`KillMode=process\` demande à systemd de n'arrêter que le processus principal${N}: c'est ce qui laisse en place les sessions ouvertes (PAM et logind, qui rangent chaque session à part, y contribuent aussi).`,
      verif: { commande: UNITE, attendu: '(?<![\\s\\S])ExecStartPre=/usr/sbin/sshd -t\\nExecStart=/usr/sbin/sshd -D \\$SSHD_OPTS\\nExecReload=/usr/sbin/sshd -t\\nExecReload=/bin/kill -HUP \\$MAINPID\\nKillMode=process\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'empreinte',
      terminal: 'bash',
      commande: EMPREINTE,
      placeholder: `Que verra le client à la première connexion${N}?`,
      sortie: '256 SHA256:Io6RS1j1E920OF4NYWxmoTIR3JYuu05M3mu/De5Ly+A root@buildkitsandbox (ED25519)',
      surligner: ['SHA256:'],
      explication: `Exemple tiré du banc${N}: l'empreinte de la clé d'hôte ED25519 du serveur (la valeur et \`root@buildkitsandbox\` changent d'une machine à l'autre), celle que le client t'affiche à la première connexion. La clé est créée à l'installation d'\`openssh-server\`${N}: la tienne est différente, et c'est tout l'intérêt. Lance la même commande sur ta VM et compare-la à ce que ton client affiche.`,
      verif: { commande: EMPREINTE, attendu: '(?<![\\s\\S])256 SHA256:[A-Za-z0-9+/]{43} \\S+ \\(ED25519\\)\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'sur-ta-vm', texte: 'Sur ta VM' },
    {
      type: 'texte',
      texte: `La suite se lance sur **ta machine virtuelle**${N}: le banc n'a ni systemd ni service lancé. Aucune sortie n'est montrée${N}: ce serait inventer celle de ta machine. Cette page a été vérifiée sur Debian 13 (OpenSSH 10.0)${N}; sur une Debian 12 (\`cat /etc/debian_version\`), OpenSSH est plus ancien${N}: relis l'en-tête de ton \`sshd_config\` et ta man page plutôt que de supposer. Rappel${N}: tout essai sur ta VM après le calcul de la signature la rend fausse.`,
    },
    {
      type: 'prediction',
      id: 'lire-vm',
      terminal: 'ta VM',
      commande: LIRE_VM,
      placeholder: `Les ports de sshd -T et ceux de ss sont-ils les mêmes${N}?`,
      sortie: null,
      surligner: [],
      explication: `\`enabled\`${N}: le service démarrera au prochain démarrage${N}; \`active\`${N}: il tourne maintenant. La fiche vérifie le second. Compare ensuite les ports de \`ss -tln\` à ceux de \`sshd -T\`${N}: s'ils diffèrent, tu as modifié la configuration sans relancer le service. Et s'il y a plus d'un port, cherche la ligne en trop, dans \`sshd_config\` **et** dans \`sshd_config.d\`.`,
      verif: null,
      noteVerif: `À faire sur ta VM${N}: au banc, \`systemctl is-active ssh\` répond «${N}System has not been booted with systemd as init system (PID 1). Can't operate.${N}», code 1, et \`ss -tln\` n'affiche que l'en-tête (vérifié). Aucune sortie montrée. Commandes en lecture seule${N}: rien à défaire.`,
    },
    {
      type: 'prediction',
      id: 'connexion-vm',
      terminal: 'ta VM',
      commande: CONNEXION_VM,
      placeholder: `bob entre-t-il${N}? Et root, avec son bon mot de passe${N}?`,
      sortie: null,
      surligner: [],
      explication: `Remplace \`PORT\` par le port que \`sshd -T\` affiche. Le mot de passe de \`bob\` doit respecter ta politique. À la première connexion, compare l'empreinte affichée à \`ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub\`, puis tape \`whoami\` et \`exit\`. Pour root, prédis d'abord avec ta valeur de \`PermitRootLogin\` et la liste de la section «${N}PermitRootLogin, valeur par valeur${N}»${N}: par mot de passe, puis, si tu veux aller plus loin, par clé. Un refus s'affiche comme un mauvais mot de passe.`,
      verif: null,
      noteVerif: `À faire sur ta VM${N}: le banc n'a pas de service SSH lancé ni de seconde machine. Aucune sortie montrée. **Retour en arrière**${N}: \`sudo userdel -r bob\` (compte et répertoire), \`ssh-keygen -R "[localhost]:PORT"\` pour retirer la clé d'hôte de ton \`~/.ssh/known_hosts\`, puis \`getent passwd bob\` qui ne doit rien afficher.`,
    },
  ],
  verifie: [
    {
      question: `Sur Debian 13, sans rien changer à la configuration, root peut-il se connecter en SSH${N}?`,
      options: [
        `Non, jamais`,
        `Oui, avec une clé, mais pas avec un mot de passe`,
        `Oui, avec son mot de passe`,
      ],
      bonne: 1,
      explication: `Le défaut est \`prohibit-password\` («${N}password and keyboard-interactive authentication are disabled for root${N}»), affiché \`without-password\` par \`sshd -T\`. Une clé dans \`/root/.ssh/authorized_keys\` suffit pour entrer.`,
      revoir: 'root',
    },
    {
      question: `\`Port 2222\` est dans \`sshd_config.d/a.conf\`, \`Port 3333\` plus bas dans \`sshd_config\`. Sur quels ports \`sshd\` écoute-t-il après redémarrage${N}?`,
      options: [
        `2222 seulement${N}: la première valeur gagne`,
        `3333 seulement${N}: le fichier principal gagne`,
        `2222 et 3333`,
      ],
      bonne: 2,
      explication: `«${N}Multiple options of this type are permitted.${N}» \`Port\` est l'exception à la règle de la première valeur${N}: chaque ligne ajoute un port. Vu au banc avec \`sshd -T\`.`,
      revoir: 'plusieurs-ports',
    },
    {
      question: `Un \`.conf\` de \`sshd_config.d\` dit \`MaxAuthTries 2\`, et tu ajoutes \`MaxAuthTries 9\` à la fin de \`sshd_config\`. Quelle valeur s'applique${N}?`,
      options: [
        `2${N}: le fichier inclus est lu en premier, et la première valeur gagne`,
        `9${N}: la dernière ligne écrite gagne`,
        `Aucune${N}: \`sshd -t\` refuse une option écrite deux fois`,
      ],
      bonne: 0,
      explication: `L'\`Include\` est en tête de \`sshd_config\`, et «${N}the first obtained value will be used${N}». La ligne ajoutée est valide, et ignorée sans message${N}; \`sshd -T\` le montre.`,
      revoir: 'premiere-valeur',
    },
    {
      question: `Tu viens de changer \`Port\` dans ta configuration. \`sudo sshd -T\` affiche le nouveau port. Que montre \`ss -tln\` si tu n'as rien relancé${N}?`,
      options: [
        `Le nouveau port${N}: \`sshd\` relit son fichier en continu`,
        `L'ancien port${N}: le service lit sa configuration à son démarrage`,
        `Aucun port${N}: le service s'arrête quand son fichier change`,
      ],
      bonne: 1,
      explication: `\`sshd -T\` lit le fichier maintenant${N}; le service tourne avec ce qu'il a lu au démarrage. \`sudo sshd -t\`, puis \`sudo systemctl restart ssh\`, puis \`ss -tln\` pour le prouver.`,
      revoir: 'appliquer',
    },
    {
      question: `\`ssh root@localhost\` avec le bon mot de passe de root répond «${N}Permission denied${N}». Peux-tu en conclure que root ne peut pas se connecter du tout${N}?`,
      options: [
        `Oui${N}: le mot de passe était bon, donc root est interdit`,
        `Oui, si \`ss -tln\` montre le bon port`,
        `Non${N}: \`prohibit-password\` refuse aussi le mot de passe et laisse passer une clé${N}; \`sshd -T\` dit quelle règle s'applique`,
      ],
      bonne: 2,
      explication: `Vu du client, plusieurs valeurs de \`PermitRootLogin\` donnent le même refus par mot de passe. Ce qui les distingue, c'est ce qu'elles font d'une clé, et \`sshd -T\` l'affiche.`,
      revoir: 'root',
    },
  ],
  defi: `Sur ta VM, sans notes ni IA${N}: fais écouter SSH **aussi** sur le port 2222, avec un fichier \`jouet.conf\` dans \`sshd_config.d\`. Prouve-le avec \`sudo sshd -T\`, puis avec \`ss -tln\` après avoir relancé le service, et connecte-toi sur ce port depuis la VM (\`localhost\`). Ensuite, sans toucher à ce fichier, interdis la connexion par mot de passe au seul utilisateur \`bob\` et prouve-le avec \`sshd -T -C\` pour \`bob\` et pour toi. Pour finir, défais tout${N}: supprime \`jouet.conf\` et le bloc \`Match\`, \`sudo sshd -t\`, relance, et montre que \`ss -tln\` n'a plus que ton port d'origine. Question bonus${N}: si tu avais écrit \`Port 2222\` en bas de \`sshd_config\` plutôt que dans \`sshd_config.d\`, le résultat aurait-il changé${N}? Et pour une option qui n'est pas \`Port\`${N}?`,
  precedent: { slug: 'sudo', titre: 'sudo et sudoers' },
  suivant: { slug: 'pare-feu-ufw', titre: 'Le pare-feu UFW' },
}
