// Page « cron et wall » : matiere dans docs/ressources/born2beroot-carte.md, concept 10, §1.2 (monitoring.sh), §2.1 (fiche : Script Monitoring), §2.3 (crontab : ligne invalide, crontab de qui, */10, @reboot, wall sans terminal), §5.A.7, §5.A.9, §5.A.14, §5.B.10 et annexe A (B60 a B63, B70).
// Banc : image horizon-docs-verif-born2beroot:13 (Debian 13.7, arm64 natif, cron 3.0pl1-197, util-linux 2.41.5) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier). Le banc est root, sans terminal ni session : cron n'y execute aucune tache (§5.A.7) et `who` est vide. Il verifie l'installation et la lecture des crontabs, pas leur execution.
// Ce que le banc verifie : `crontab -` qui installe et remplace, la crontab dans /var/spool/cron/crontabs (droits, proprietaire), `-l`, `-r`, `-u` ; deux refus (quatre champs de date et commande d'un mot : « bad command » sur arm64, « bad day-of-week » sur amd64 ; pas de fin de ligne) et une ligne fausse acceptee (commande mal tapee `dtae`, meme par `crontab -n`, sur les deux architectures) ; /etc/crontab (champ utilisateur, PATH) et /etc/cron.d ; `wall` sans session (code 0, rien) et `wall -n` lance par un utilisateur ordinaire : avertissement, code 0 (« --nobanner is available only for root »). Dates des listings : par motif.
// Architecture (relecture finale, hors rapport) : avec le meme cron 3.0pl1-197, le controle de crontab differe. Sur arm64, `61 * * * * date` donne « bad command » et `61 * * * * echo x` ou `*/5 * * * date >> /tmp/heure` sont installes ; sur amd64 (banc construit en --platform linux/amd64, emulation sur Mac Apple), « bad minute » et « bad day-of-week », et ces lignes sont refusees (carte §5.A.14, a confirmer sur une vraie VM x86_64). La page ne montre donc aucune valeur hors limites ni ligne a quatre champs acceptee : le motif du premier refus accepte les deux messages, et la ligne fausse acceptee est une commande mal tapee.
// Citations : sujet v5.2 et fiche publique de 2023 ; crontab(5) DESCRIPTION (cinq champs, *, intervalles, listes, pas, %, @reboot), DIAGNOSTICS ; crontab(1) DESCRIPTION, -n, -l, -r, -i, DEBIAN SPECIFIC ; cron(8) NOTES (spool, /etc/crontab, /etc/cron.d, chaque minute, noms sans point) ; wall(1) DESCRIPTION, -n (man pages de l'image, rendues par mandoc).
// Limite anti-corrige (carte §5.C, ruling §5.B.10) : crontab jouet `*/5` seulement (date >> /tmp/heure), jamais `*/10` hors citation, jamais la ligne du sujet ni `@reboot` et `*/n` dans une meme crontab ; monitoring.sh n'est jamais ecrit ; interrompre le script : la page dit seulement « agir ailleurs que sur le script » et rappelle qu'il est lance par cron, sans nommer de piste ; aucune commande systemctl sur cron. Execution de cron et `wall` sur un terminal : sur la VM (`verif: null`, retour en arriere ecrit).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const INSTALLER = `exec 2>&1
echo "*/5 * * * * date >> /tmp/heure" | crontab -
crontab -l
ls -l /var/spool/cron/crontabs/
echo "*/5 * * * * echo jouet >> /tmp/jouet" | crontab -
crontab -l
crontab -r
crontab -l; echo "code $?"`

const REFUS = `exec 2>&1
cd "$(mktemp -d)"
echo "*/5 * * * date" | crontab -; echo "code $?"
printf "*/5 * * * * date" | crontab -; echo "code $?"
echo "*/5 * * * * dtae >> /tmp/heure" > faute
crontab -n faute; echo "code $?"
crontab faute; echo "code $?"
crontab -l`

const DE_QUI = `exec 2>&1
useradd -m bob
echo "@reboot date >> /tmp/demarrage" | crontab -u bob -
crontab -u bob -l
crontab -l
crontab -r
ls -l /var/spool/cron/crontabs/
crontab -u bob -r
crontab -u bob -l; echo "code $?"`

const SYSTEME = `grep -v "^#" /etc/crontab | grep -v "^$"
stat -c "%a %U %n" /etc/crontab /etc/cron.d
ls -A /etc/cron.d`

const WALL = `exec 2>&1
useradd -m t
who
echo "message jouet" | wall; echo "root, wall, code $?"
echo "message jouet" | wall -n; echo "root, wall -n, code $?"
echo "message jouet" | runuser -u t -- wall; echo "t, wall, code $?"
echo "message jouet" | runuser -u t -- wall -n; echo "t, wall -n, code $?"`

const LIRE_VM = `cat /etc/debian_version
pgrep -a cron
crontab -l
sudo crontab -l
ls -A /etc/cron.d`

const TACHE_VM = `date
echo "*/5 * * * * root date >> /tmp/heure" | sudo tee /etc/cron.d/jouet
ls -l /etc/cron.d/jouet
cat /tmp/heure`

const WALL_VM = `who
echo "bonjour de la part de wall" | wall
echo "essai de -n" | wall -n
echo "essai de -n" | sudo wall -n`

const debut = (s: string) => `(?<![\\s\\S])${s}\\s*(?![\\s\\S])`
const LS_SPOOL = (qui: string) => `total \\d+\\n-rw------- 1 ${qui} crontab \\d+ \\w{3} [ \\d]\\d \\d\\d:\\d\\d ${qui}`

export const cronEtWall: DocsPage = {
  projet: 'born2beroot',
  slug: 'cron-et-wall',
  titre: 'cron et wall',
  intro: `Après cette page, tu sauras lire et écrire une ligne de crontab (cinq champs, \`*/n\`, \`@reboot\`), dire quand \`*/5\` se déclenche vraiment, retrouver les quatre endroits où vivent les tâches, ce que \`crontab\` vérifie et ce qu'il laisse passer, et ce que \`wall\` fait quand personne n'est connecté.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'sudo', titre: 'sudo et sudoers' },
  mans: ['man 5 crontab', 'man 1 crontab', 'man 8 cron', 'man 1 wall'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet demande' },
    {
      type: 'texte',
      texte: `Le sujet demande un script, \`monitoring.sh\`, puis dit quand il s'affiche${N}: «${N}At server startup, the script will display the information listed below on all terminals, and every 10 minutes (take a look at wall). The banner is optional. No errors should be displayed.${N}» Et dans un encadré${N}: «${N}During your peer review, you will be asked to explain how this script works. You will also have to interrupt it without modifying it. Take a look at cron.${N}»`,
    },
    {
      type: 'texte',
      texte: `La fiche de correction publique, qui date de 2023, va plus loin${N}: expliquer «${N}What "cron" is${N}», comment le script tourne toutes les dix minutes «${N}from server launch${N}», puis le faire tourner toutes les minutes, et enfin faire en sorte qu'il ne se lance plus au démarrage sans modifier le script${N}; après un redémarrage, le correcteur vérifie que le script est au même endroit, avec les mêmes droits, non modifié.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Ici, la seule tâche jouet est \`*/5 * * * * date >> /tmp/heure\`${N}: toutes les cinq minutes, la date ajoutée à un fichier. Ce n'est ni la fréquence du sujet ni sa commande, et le script lui-même n'apparaît nulle part${N}: ce qu'il mesure est dans [Mesurer le système](/comprendre/born2beroot/mesurer-le-systeme), une commande à la fois. Ta ligne de crontab, son emplacement et sa défense sont à toi.`,
    },

    { type: 'titre', id: 'demon', texte: `cron${N}: un démon qui regarde l'heure` },
    {
      type: 'texte',
      texte: `\`cron\` est un démon, un programme qui tourne en fond depuis le démarrage. \`cron(8)\`${N}: «${N}cron then wakes up every minute, examining all stored crontabs, checking each command to see if it should be run in the current minute.${N}» Une **crontab** est une table de tâches. \`crontab(5)\`${N}: «${N}Each user has their own crontab, and commands in any given crontab will be executed as the user who owns the crontab.${N}» La tâche de \`bob\` tourne en tant que \`bob\`, celle de root en tant que root.`,
    },
    {
      type: 'texte',
      texte: `Pas besoin de relancer cron après un changement${N}: «${N}cron need not be restarted whenever a crontab file is modified.${N}» Il regarde chaque minute si un fichier a bougé. Conséquence pratique${N}: une tâche installée à 14:07:30 peut se déclencher dès 14:08 si sa ligne le dit.`,
    },

    { type: 'titre', id: 'champs', texte: `Une ligne${N}: cinq champs, puis la commande` },
    {
      type: 'texte',
      texte: `\`crontab(5)\`${N}: «${N}Each line has five time and date fields, followed by a command, followed by a newline character ('\\n').${N}» Dans l'ordre${N}: la minute (0-59), l'heure (0-23), le jour du mois, le mois, le jour de la semaine (0 et 7 sont dimanche). Une tâche part quand la minute, l'heure, le mois et les deux champs de jour correspondent, avec une exception${N}: «${N}If both fields are restricted (i.e., aren't *), the command will be run when either field matches the current time.${N}» Si aucun des deux n'est \`*\`, un seul suffit. Tout ce qui suit le cinquième champ est la commande, lancée par \`sh\`.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'L\'astérisque', texte: `«${N}A field may be an asterisk (*), which always stands for "first-last".${N}» \`*\` dans le champ des heures${N}: chaque heure.` },
        { titre: 'Intervalle et liste', texte: `\`8-11\` dans les heures${N}: 8, 9, 10 et 11, bornes comprises. \`1,2,5,9\`${N}: une liste. Les deux se combinent${N}: \`0-4,8-12\`.` },
        { titre: 'Le pas', texte: `«${N}Following a range with "/<number>" specifies skips of the number's value through the range.${N}» Puis${N}: «${N}Steps are also permitted after an asterisk, so if you want to say "every two hours", just use "*/2".${N}» \`*/5\` dans les minutes, c'est \`0-59/5\`${N}: 0, 5, 10… 55.` },
        { titre: 'Le signe %', texte: `«${N}Percent-signs (%) in the command, unless escaped with backslash (\\), will be changed into newline characters${N}». Une commande \`date +%H\` dans une crontab ne fait pas ce que tu crois${N}: il faut \`\\%\`.` },
      ],
    },

    { type: 'titre', id: 'horloge', texte: `*/n suit l'horloge, pas le démarrage` },
    {
      type: 'texte',
      texte: `\`*/5\` ne veut pas dire «${N}cinq minutes après le démarrage${N}», mais «${N}aux minutes 0, 5, 10… de l'horloge${N}». Si la machine démarre à 14:07, la tâche part à 14:10, puis 14:15, 14:20${N}: la première fois trois minutes après le démarrage, pas cinq. cron ne compte rien depuis le démarrage${N}; il compare chaque minute l'heure à la ligne.`,
    },
    {
      type: 'texte',
      texte: `Relis la phrase du sujet, «${N}At server startup […] and every 10 minutes${N}»${N}: elle parle de deux moments. Auquel des deux un pas répond, et ce qu'il ne dit pas de l'autre, c'est ce que tu sauras expliquer en soutenance.`,
    },

    { type: 'titre', id: 'reboot', texte: `@reboot${N}: au démarrage de cron` },
    {
      type: 'texte',
      texte: `À la place des cinq champs, \`crontab(5)\` accepte huit mots spéciaux, dont \`@hourly\` («${N}Run once an hour, "0 * * * *"${N}») et \`@reboot\`${N}: «${N}Run once, at startup.${N}» La man page précise aussitôt${N}: «${N}Please note that startup, as far as @reboot is concerned, is the time when the cron(8) daemon startup. In particular, it may be before some system daemons, or other facilities, were startup.${N}» Le démarrage dont parle \`@reboot\` est celui de cron, pas celui de la machine, et d'autres services peuvent ne pas être prêts.`,
    },

    { type: 'titre', id: 'emplacements', texte: 'Quatre endroits pour une tâche' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'La crontab d\'un utilisateur', texte: `Dans \`/var/spool/cron/crontabs/\`, un fichier par compte. \`crontab(1)\`${N}: «${N}they are not intended to be edited directly.${N}» On passe par la commande \`crontab\`, et la tâche tourne en tant que ce compte.` },
        { titre: 'La crontab de root', texte: `Un fichier \`root\` dans le même dossier${N}: la crontab de l'utilisateur root, ni plus ni moins. \`sudo crontab -e\` l'édite${N}; ce n'est pas la tienne, et ce n'est pas \`/etc/crontab\`.` },
        { titre: '/etc/crontab', texte: `«${N}The system crontab (/etc/crontab) uses the same format, except that the username for the command is specified after the time and date fields and before the command.${N}» **Six** champs avant la commande. Sur Debian, il lance les dossiers \`/etc/cron.hourly\`, \`cron.daily\`… On l'édite directement, sans la commande \`crontab\`.` },
        { titre: '/etc/cron.d/', texte: `\`cron(8)\`${N}: les fichiers de ce dossier suivent le format de \`/etc/crontab\` (avec l'utilisateur), appartiennent à root et «${N}cannot contain any dots${N}». Comme dans \`sudoers.d\` ([sudo et sudoers](/comprendre/born2beroot/sudo)), un \`jouet.conf\` est ignoré.` },
      ],
    },
    {
      type: 'texte',
      texte: `\`crontab -l\` ne montre que **ta** crontab. Pour savoir tout ce qui tourne sur la machine, il faut regarder chacun de ces endroits, et la crontab de chaque compte avec \`sudo crontab -u nom -l\`.`,
    },

    { type: 'titre', id: 'commande-crontab', texte: 'La commande crontab' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'crontab fichier, crontab -', texte: `Installe une crontab depuis un fichier ou, avec \`-\`, depuis l'entrée standard. Elle **remplace** toute la crontab existante, sans rien ajouter.` },
        { titre: 'crontab -l, crontab -e', texte: `\`-l\` affiche, \`-e\` ouvre un éditeur et installe à la fermeture. Sur Debian, \`-l\` n'affiche pas les trois lignes d'en-tête «${N}DO NOT EDIT THIS FILE${N}» que contient le fichier (section DEBIAN SPECIFIC).` },
        { titre: 'crontab -r', texte: `«${N}The -r option causes the current crontab to be removed.${N}» Toute la crontab, sans confirmation${N}: c'est \`-i\` qui ajoute la question. Avant un \`-r\`, regarde avec \`-l\` ce que tu vas perdre.` },
        { titre: 'crontab -u', texte: `Agit sur la crontab d'un autre compte (root seulement). Sans \`-u\`, c'est celle de qui lance la commande${N}: \`sudo crontab -l\` affiche celle de root, pas la tienne.` },
        { titre: 'crontab -n', texte: `«${N}"dry run": crontab examines "your" crontab for its syntax${N}» sans rien installer. Ce qu'il examine exactement, tu le mesures au banc.` },
      ],
    },

    { type: 'titre', id: 'verification', texte: 'Ce que crontab vérifie, et ce qu\'il laisse passer' },
    {
      type: 'texte',
      texte: `À l'installation, \`crontab\` relit la ligne et refuse certaines erreurs${N}: «${N}bad command${N}» ou «${N}bad day-of-week${N}» selon la machine, puis «${N}errors in crontab file, can't install.${N}» Le message varie d'une machine à l'autre. Il exige aussi la fin de ligne, comme le dit \`crontab(5)\`${N}: «${N}cron requires that each entry in a crontab end in a newline character.${N}» Mais une ligne acceptée n'est pas une ligne juste${N}: \`crontab\` regarde la forme des champs, pas la commande${N}; le banc te montre une commande mal tapée qui passe sans un mot. Compte tes champs toi-même, et relis avec \`crontab -l\`${N}; [crontab.guru](https://crontab.guru/) traduit une ligne en phrase.`,
    },

    { type: 'titre', id: 'environnement', texte: 'Ce que voit une tâche cron' },
    {
      type: 'texte',
      texte: `Une tâche ne tourne pas dans ton terminal. \`crontab(5)\`${N}: cron pose \`SHELL\`, et \`LOGNAME\` et \`HOME\` d'après \`/etc/passwd\`${N}; \`/etc/crontab\` fixe un \`PATH\`, valable pour ses propres lignes seulement, plus court que celui de ta session. Pas de terminal non plus${N}: un \`sudo\` avec \`requiretty\` y échoue ([sudo et sudoers](/comprendre/born2beroot/sudo)). Et ce que la tâche affiche ne va sur aucun écran${N}: «${N}any output is mailed to the owner of the crontab${N}» (\`cron(8)\`), s'il y a de quoi envoyer un courrier. Pour qu'un message apparaisse sur les terminaux, il faut un programme qui écrive dessus.`,
    },

    { type: 'titre', id: 'wall', texte: `wall${N}: écrire sur tous les terminaux` },
    {
      type: 'texte',
      texte: `\`wall(1)\`${N}: «${N}wall displays a message, or the contents of a file, or otherwise its standard input, on the terminals of all currently logged in users.${N}» Au-delà de 79 caractères, les lignes sont renvoyées à la ligne. Tous les terminaux **ouverts**${N}: sans session, personne ne reçoit rien, et \`wall\` ne signale pas d'erreur. En soutenance, il faut donc une session ouverte pour voir le message.`,
    },
    {
      type: 'texte',
      texte: `Le message commence par une bannière («${N}Broadcast message from…${N}», visible dans l'exemple du sujet), et le sujet dit «${N}The banner is optional.${N}» Pour \`-n\`, la man page dit seulement${N}: «${N}Suppress the banner.${N}» Au banc, util-linux 2.41 prévient qu'un utilisateur ordinaire n'a pas droit à \`-n\` (code 0)${N}; ce que l'option change à l'écran, tu le vérifieras sur ta VM. Sur une Debian 12 (\`cat /etc/debian_version\`), util-linux est plus ancien${N}: refais le test.`,
    },

    { type: 'titre', id: 'interrompre', texte: 'Interrompre sans modifier le script' },
    {
      type: 'texte',
      texte: `Le sujet demande d'interrompre le script «${N}without modifying it${N}», et la fiche vérifie après redémarrage qu'il n'a pas bougé. Rappelle-toi d'où vient son lancement${N}: le script ne démarre pas seul, c'est cron qui le lance, parce qu'une crontab le lui demande. Il faut donc agir **ailleurs que sur le script**. Où, comment, et comment le prouver après un redémarrage, c'est à toi de le trouver et de le défendre${N}: tout ce qu'il faut est sur cette page.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'installer', texte: 'Installer, lire, retirer' },
    {
      type: 'texte',
      texte: `Le banc est une Debian 13 neuve dans un conteneur jetable, où tu es root, sans terminal ni session. cron y est installé, mais aucune tâche n'y tourne${N}: le banc vérifie ce que \`crontab\` installe et ce qu'il refuse, pas l'exécution, qui se teste sur ta VM.`,
    },
    {
      type: 'prediction',
      id: 'installer-banc',
      terminal: 'bash',
      commande: INSTALLER,
      placeholder: `Que devient la première ligne quand tu en installes une seconde${N}?`,
      sortie: '*/5 * * * * date >> /tmp/heure\ntotal 4\n-rw------- 1 root crontab 206 Nov  7 13:01 root\n*/5 * * * * echo jouet >> /tmp/jouet\nno crontab for root\ncode 1',
      surligner: ['-rw------- 1 root crontab', '*/5 * * * * echo jouet >> /tmp/jouet', 'no crontab for root'],
      explication: `La crontab de root est un fichier nommé \`root\`, lisible par lui seul, du groupe \`crontab\`. Il pèse plus que la ligne${N}: il contient l'en-tête que \`-l\` cache. La seconde installation a **remplacé** la première, qui a disparu. Puis \`-r\` efface tout, sans question. La date dépend du moment où tu lances la commande.`,
      verif: { commande: INSTALLER, attendu: debut(`\\*/5 \\* \\* \\* \\* date >> /tmp/heure\\n${LS_SPOOL('root')}\\n\\*/5 \\* \\* \\* \\* echo jouet >> /tmp/jouet\\nno crontab for root\\ncode 1`) },
    },
    {
      type: 'texte',
      texte: `Trois lignes fausses maintenant${N}: quatre champs de date au lieu de cinq, la même sans fin de ligne (\`printf\` n'en ajoute pas), et une ligne à cinq champs dont la commande est mal tapée (\`dtae\`), passée d'abord à \`crontab -n\`.`,
    },
    {
      type: 'prediction',
      id: 'refus',
      terminal: 'bash',
      commande: REFUS,
      placeholder: `Lesquelles crontab refuse-t-il, et avec quel message${N}?`,
      sortie: '"-":1: bad command\nerrors in crontab file, can\'t install.\ncode 1\nnew crontab file is missing newline before EOF, can\'t install.\ncode 1\nThe syntax of the crontab file was successfully checked.\ncode 0\ncode 0\n*/5 * * * * dtae >> /tmp/heure',
      surligner: ['bad command', 'missing newline before EOF', 'successfully checked', '*/5 * * * * dtae >> /tmp/heure'],
      explication: `Exemple tiré du banc arm64. Dans la première, les champs se décalent${N}: \`date\` tombe dans le cinquième champ de date, et il ne reste plus de commande. Le banc arm64 répond «${N}bad command${N}»${N}; le même paquet construit pour x86_64 répond «${N}bad day-of-week${N}» (mesuré sous émulation). La deuxième est refusée pour la fin de ligne. La troisième a ses cinq champs${N}: \`crontab -n\` la déclare correcte et \`crontab\` l'installe, alors que \`dtae\` n'existe pas. Le vérificateur regarde la forme, pas ce que tu voulais dire${N}: l'erreur n'apparaîtra qu'à l'exécution.`,
      verif: { commande: REFUS, attendu: debut('"-":1: bad (command|day-of-week)\\nerrors in crontab file, can\'t install\\.\\ncode 1\\nnew crontab file is missing newline before EOF, can\'t install\\.\\ncode 1\\nThe syntax of the crontab file was successfully checked\\.\\ncode 0\\ncode 0\\n\\*/5 \\* \\* \\* \\* dtae >> /tmp/heure') },
    },

    { type: 'titre', id: 'plusieurs', texte: 'Une crontab par compte, et celle du système' },
    {
      type: 'prediction',
      id: 'de-qui',
      terminal: 'bash',
      commande: DE_QUI,
      placeholder: `Root installe une tâche pour bob, puis lance crontab -r${N}: que reste-t-il à bob${N}?`,
      sortie: '@reboot date >> /tmp/demarrage\nno crontab for root\nno crontab for root\ntotal 4\n-rw------- 1 bob crontab 206 Nov  7 13:01 bob\nno crontab for bob\ncode 1',
      surligner: ['no crontab for root', '-rw------- 1 bob crontab'],
      explication: `La tâche est dans la crontab de \`bob\`, un fichier \`bob\` qui lui appartient. Pour root, \`crontab -l\` et \`crontab -r\` répondent «${N}no crontab for root${N}»${N}: sans \`-u\`, ils ne regardent que la crontab de root, et celle de \`bob\` survit. Il faut \`-u bob -r\` pour l'effacer. Cette tâche-là tournerait au démarrage de cron, en tant que \`bob\`.`,
      verif: { commande: DE_QUI, attendu: debut(`@reboot date >> /tmp/demarrage\\nno crontab for root\\nno crontab for root\\n${LS_SPOOL('bob')}\\nno crontab for bob\\ncode 1`) },
    },
    {
      type: 'prediction',
      id: 'systeme',
      terminal: 'bash',
      commande: SYSTEME,
      placeholder: `Combien de champs avant la commande dans /etc/crontab${N}? Qu'y a-t-il dans /etc/cron.d${N}?`,
      sortie: 'SHELL=/bin/sh\nPATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin\n17 *\t* * *\troot\tcd / && run-parts --report /etc/cron.hourly\n25 6\t* * *\troot\ttest -x /usr/sbin/anacron || { cd / && run-parts --report /etc/cron.daily; }\n47 6\t* * 7\troot\ttest -x /usr/sbin/anacron || { cd / && run-parts --report /etc/cron.weekly; }\n52 6\t1 * *\troot\ttest -x /usr/sbin/anacron || { cd / && run-parts --report /etc/cron.monthly; }\n644 root /etc/crontab\n755 root /etc/cron.d\n.placeholder',
      surligner: ['root\tcd /', 'PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin', '.placeholder'],
      explication: `Deux variables, puis quatre tâches avec \`root\` entre la date et la commande${N}: six champs. Lis la première${N}: minute 17 de chaque heure. La dernière${N}: 6:52 le 1er de chaque mois. Le \`PATH\` est celui que verront ces tâches. \`/etc/cron.d\` ne contient qu'un fichier caché qui garde le dossier${N}: aucune tâche.`,
      verif: { commande: SYSTEME, attendu: debut('SHELL=/bin/sh\\nPATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin\\n17 \\*\\t\\* \\* \\*\\troot\\tcd / && run-parts --report /etc/cron\\.hourly\\n25 6\\t\\* \\* \\*\\troot\\ttest -x /usr/sbin/anacron \\|\\| \\{ cd / && run-parts --report /etc/cron\\.daily; \\}\\n47 6\\t\\* \\* 7\\troot\\ttest -x /usr/sbin/anacron \\|\\| \\{ cd / && run-parts --report /etc/cron\\.weekly; \\}\\n52 6\\t1 \\* \\*\\troot\\ttest -x /usr/sbin/anacron \\|\\| \\{ cd / && run-parts --report /etc/cron\\.monthly; \\}\\n644 root /etc/crontab\\n755 root /etc/cron\\.d\\n\\.placeholder') },
    },

    { type: 'titre', id: 'wall-banc', texte: 'wall sans personne' },
    {
      type: 'prediction',
      id: 'wall-personne',
      terminal: 'bash',
      commande: WALL,
      placeholder: `Personne n'est connecté${N}: que fait wall${N}? Et wall -n lancé par t${N}?`,
      sortie: 'root, wall, code 0\nroot, wall -n, code 0\nt, wall, code 0\nwall: --nobanner is available only for root\nt, wall -n, code 0',
      surligner: ['code 0', 'wall: --nobanner is available only for root'],
      explication: `\`who\` n'affiche rien${N}: aucune session. \`wall\` réussit (code 0) et n'affiche rien, ni chez root ni chez \`t\`${N}: il n'avait aucun terminal où écrire. Seul \`-n\` lancé par \`t\` produit un message${N}: l'option est réservée à root, et le code reste 0. Ce que voit un vrai terminal, c'est sur ta VM.`,
      verif: { commande: WALL, attendu: debut('root, wall, code 0\\nroot, wall -n, code 0\\nt, wall, code 0\\nwall: --nobanner is available only for root\\nt, wall -n, code 0') },
    },

    { type: 'titre', id: 'sur-ta-vm', texte: 'Sur ta VM' },
    {
      type: 'prediction',
      id: 'lire-vm',
      terminal: 'ta VM',
      commande: LIRE_VM,
      placeholder: `cron tourne-t-il${N}? Quelles crontabs existent déjà${N}?`,
      sortie: null,
      surligner: [],
      explication: `\`pgrep\` doit montrer le démon. Puis ta crontab, celle de root et le contenu de \`/etc/cron.d\`${N}: note ce qui existe **avant** de toucher quoi que ce soit, en particulier si une de ces crontabs contient déjà ta ligne du projet.`,
      verif: null,
      noteVerif: `À faire sur ta VM${N}: au banc, \`pgrep cron\` ne trouve rien et toutes les crontabs sont vides. Aucune sortie montrée. Commandes en lecture seule${N}: rien à défaire.`,
    },
    {
      type: 'prediction',
      id: 'tache-vm',
      terminal: 'ta VM',
      commande: TACHE_VM,
      placeholder: `Tu installes la tâche à une heure quelconque${N}: à quelles minutes la date apparaîtra-t-elle dans /tmp/heure${N}?`,
      sortie: null,
      surligner: [],
      explication: `Lance les trois premières lignes, note l'heure affichée par \`date\`, attends que l'horloge ait passé deux multiples de cinq minutes, puis lance \`cat\`. Chaque ligne de \`/tmp/heure\` doit tomber sur une minute 0, 5, 10…, quelle que soit l'heure d'installation. La tâche est dans \`/etc/cron.d\` et non dans une crontab d'utilisateur${N}: elle a son champ \`root\`, et elle ne remplace aucune crontab existante.`,
      verif: null,
      noteVerif: `À faire sur ta VM${N}: au banc, cron n'exécute aucune tâche (rien en 72 secondes, carte §5.A.7). Aucune sortie montrée. Si \`ls -A /etc/cron.d\` montrait déjà un fichier \`jouet\`, choisis un autre nom${N}: \`tee\` l'écraserait. **Retour en arrière**${N}: \`sudo rm /etc/cron.d/jouet /tmp/heure\`, puis \`ls -A /etc/cron.d\` doit redonner la liste lue juste avant. N'utilise pas \`crontab -r\` pour défaire${N}: il effacerait une crontab entière.`,
    },
    {
      type: 'prediction',
      id: 'wall-vm',
      terminal: 'ta VM',
      commande: WALL_VM,
      placeholder: `Avec deux sessions ouvertes, où le message apparaît-il${N}? Que change -n, et pour qui${N}?`,
      sortie: null,
      surligner: [],
      explication: `Ouvre deux sessions (la console de la VM et une connexion SSH, par exemple) et lance les commandes dans l'une. \`who\` doit lister les deux. Le message apparaît dans les deux terminaux, précédé de sa bannière. Compare les trois lignes${N}: avec et sans \`-n\`, puis \`-n\` sans et avec sudo. Le banc a montré l'avertissement que reçoit un utilisateur ordinaire avec \`-n\`${N}; ce que l'option retire à l'écran, c'est ce que tu observes ici.`,
      verif: null,
      noteVerif: `À faire sur ta VM${N}: au banc, \`who\` est vide et \`wall\` n'écrit nulle part. Aucune sortie montrée. \`wall\` ne fait qu'afficher des messages${N}: rien à défaire, ferme la seconde session.`,
    },
  ],
  verifie: [
    {
      question: `La machine démarre à 14:07. Avec \`*/5\` dans le champ des minutes, quand a lieu le premier lancement${N}?`,
      options: ['14:12', '14:10', '14:07'],
      bonne: 1,
      explication: `\`*/5\` vaut 0, 5, 10… sur l'horloge${N}: la première minute qui correspond après 14:07 est 14:10, trois minutes après le démarrage.`,
      revoir: 'horloge',
    },
    {
      question: `Que veut dire \`@reboot\`${N}?`,
      options: [`Une fois, au démarrage de cron`, `Une fois, au démarrage du noyau, avant tout service`, `À chaque connexion d'un utilisateur`],
      bonne: 0,
      explication: `«${N}startup, as far as @reboot is concerned, is the time when the cron(8) daemon startup${N}». D'autres services peuvent ne pas être prêts à ce moment.`,
      revoir: 'reboot',
    },
    {
      question: `Combien de champs avant la commande dans \`/etc/crontab\` et \`/etc/cron.d\`${N}?`,
      options: ['Cinq', 'Six', 'Sept'],
      bonne: 1,
      explication: `Les cinq champs de date, puis l'utilisateur. Au banc, \`root\` est entre la date et la commande sur chaque ligne de \`/etc/crontab\`.`,
      revoir: 'emplacements',
    },
    {
      question: `Root lance \`crontab -r\` sans \`-u\`. La crontab de \`bob\` est-elle touchée${N}?`,
      options: [`Oui, toutes les crontabs sont effacées`, `Non${N}: seule celle de root l'est`, `Oui, si bob est dans le groupe sudo`],
      bonne: 1,
      explication: `Sans \`-u\`, \`crontab\` agit sur la crontab de qui le lance. Au banc, celle de \`bob\` a survécu au \`-r\` de root.`,
      revoir: 'commande-crontab',
    },
    {
      question: `\`crontab\` installe ta ligne sans erreur. Est-elle forcément juste${N}?`,
      options: [`Oui, crontab vérifie aussi la commande`, `Non${N}: une commande mal tapée passe sans un mot`, `Oui, si \`crontab -n\` l'a acceptée`],
      bonne: 1,
      explication: `Au banc, \`*/5 * * * * dtae >> /tmp/heure\` passe \`crontab -n\` et s'installe${N}: \`crontab\` contrôle la forme des champs, pas la commande. Relis ta ligne, et teste la commande seule avant de la planifier.`,
      revoir: 'verification',
    },
    {
      question: `\`wall\` est lancé alors qu'aucune session n'est ouverte. Que se passe-t-il${N}?`,
      options: [`Le message attend la prochaine connexion`, `wall échoue avec un code d'erreur`, `Personne ne voit rien, et wall répond code 0`],
      bonne: 2,
      explication: `\`wall\` écrit sur les terminaux des utilisateurs connectés. Au banc, sans session, il réussit sans rien afficher.`,
      revoir: 'wall',
    },
  ],
  defi: `Sur ta VM, sans notes ni IA${N}: écris un petit script jouet, dans un dossier à toi, qui ajoute la date à un fichier de \`/tmp\`. Fais-le lancer par cron toutes les cinq minutes, prouve-le avec les heures écrites, puis fais-le tourner toutes les minutes, et prouve-le encore. Enfin, fais en sorte qu'il ne se lance plus du tout **sans modifier le script**${N}: avant, note \`ls -l\` et \`sha1sum\` du script${N}; après un redémarrage, montre qu'ils n'ont pas changé et que le fichier de \`/tmp\` ne grandit plus. Pour finir, défais tout${N}: la tâche, le script, le fichier de \`/tmp\`${N}; \`crontab -l\`, \`sudo crontab -l\` et \`ls -A /etc/cron.d\` doivent redonner ce que tu avais lu au départ. Question bonus${N}: ta machine démarre à 9:58. Avec ta tâche toutes les cinq minutes, combien de minutes après le démarrage tourne-t-elle la première fois${N}? Et si elle démarre à 10:00 pile${N}?`,
  precedent: { slug: 'pare-feu-ufw', titre: 'Le pare-feu UFW' },
  suivant: { slug: 'mesurer-le-systeme', titre: 'Mesurer le système' },
}
