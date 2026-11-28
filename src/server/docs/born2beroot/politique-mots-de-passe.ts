// Page « Politique de mots de passe » : matiere dans docs/ressources/born2beroot-carte.md, concept 6, §1.2 (politique de mots de passe, « ce que le sujet ne dit pas »), §2.1 (fiche : User), §2.3 (login.defs et comptes existants, crédits, root, difok, dictionnaire) et §5.C.
// Banc : image horizon-docs-verif-born2beroot:13 (Debian 13.7, arm64 natif, passwd 4.17.4, libpwquality 1.4.5, cracklib-runtime 2.9.6) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier). Le banc est root dans un conteneur jetable : useradd, chage, chpasswd, pwscore et `runuser -u t -- passwd` (mots de passe sur stdin) y marchent ; chaque commande ecrit son propre pwquality.conf ou login.defs jouet.
// Ce que le banc verifie : les defauts (login.defs, commentaires de pwquality.conf, ligne pam_pwquality de common-password), login.defs qui ne touche que les comptes crees ensuite (chage -l), chage sur un compte existant, pwscore sans regle puis une option a la fois (minlen, dcredit, ocredit, usercheck avec bob, anna et reject_username), root averti mais non bloque par defaut, difok pour un utilisateur et pour root. enforce_for_root : nomme et decrit (pam_pwquality(8)), jamais ecrit dans un fichier (relecture finale I4, a trancher par l'auteur). Dates de chage et de /etc/shadow : par motif. passwd en pipe ecrit « Changing password for t. » en dernier (stdout tamponne) : ordre du banc garde, dit dans l'explication.
// Citations : sujet v5.2 et fiche publique de 2023 ; login.defs(5) PASS_MAX_DAYS, « only used at the time of account creation » ; chage(1) DESCRIPTION ; pam_pwquality(8) DESCRIPTION et « module arguments override » ; pwquality.conf(5) usercheck, enforce_for_root ; pwscore(1) DESCRIPTION ; commentaires de /etc/security/pwquality.conf (tous lus dans l'image, man pages presentes).
// Limite anti-corrige (carte §5.C) : valeurs jouet seulement (minlen 14, dcredit 1, ocredit -2, difok 5, PASS_MAX_DAYS 60, chage -M 60 -m 1 -W 5), une option par fichier jouet, jamais les valeurs du sujet ni deux options du sujet ensemble ; PASS_WARN_AGE 7 et usercheck 1 dits comme lecture des defauts ; chage -d 0 et maxclassrepeat gardes pour le defi.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const AGE_DEFAUTS = `useradd -m bob
grep "^PASS_" /etc/login.defs
chage -l bob`

const LOGIN_DEFS = `useradd -m bob
sed -i "s/^PASS_MAX_DAYS.*/PASS_MAX_DAYS\\t60/" /etc/login.defs
grep "^PASS_MAX_DAYS" /etc/login.defs
useradd -m eve
chage -l bob | grep Maximum
chage -l eve | grep Maximum
chage -l root | grep Maximum`

const CHAGE = `useradd -m bob
chage -M 60 -m 1 -W 5 bob
chage -l bob
grep "^bob:" /etc/shadow | cut -d: -f3-6`


const QUALITE_DEFAUTS = `grep -v "^#" /etc/security/pwquality.conf | grep -c .
grep -E "^# (minlen|dcredit|ocredit|minclass|maxrepeat|usercheck|difok) =" /etc/security/pwquality.conf
grep pwquality /etc/pam.d/common-password`

const PWSCORE = `exec 2>&1
for p in abc password Tr0mbone-Lune Tr0mbone-Luuuune xkcd-Tr0mbone-alice; do
  printf "%s -> " "$p"; echo "$p" | pwscore alice
done`

const MINLEN = `exec 2>&1
echo "minlen = 14" > /etc/security/pwquality.conf
for p in Tr0mbone-Lune Tr0mbone-Lune-xy; do printf "%s -> " "$p"; echo "$p" | pwscore; done`

const DCREDIT = `exec 2>&1
echo "qwmzvk7 -> $(echo qwmzvk7 | pwscore 2>&1)"
echo "dcredit = 1" > /etc/security/pwquality.conf
for p in qwmzvkp qwmzvk7; do printf "%s -> " "$p"; echo "$p" | pwscore; done`

const OCREDIT = `exec 2>&1
echo "ocredit = -2" > /etc/security/pwquality.conf
for p in Tr0mbone-Lune Tr0mbone-Lune!; do printf "%s -> " "$p"; echo "$p" | pwscore; done`



const USERCHECK = `exec 2>&1
echo xkcd-Tr0mbone-bob | pwscore bob
echo xkcd-Tr0mbone-anna | pwscore anna
echo "reject_username" > /etc/security/pwquality.conf
echo xkcd-Tr0mbone-alice | pwscore alice
echo "usercheck = 0" > /etc/security/pwquality.conf
echo xkcd-Tr0mbone-alice | pwscore alice`

const ROOT = `exec 2>&1
useradd -m t
echo "t:court" | chpasswd; echo "code $?"`

const DIFOK = `exec 2>&1
useradd -m t
echo "t:Correct-Horse-9" | chpasswd
echo "difok = 5" > /etc/security/pwquality.conf
printf "Correct-Horse-9\\nCorrect-Horse-8x\\nCorrect-Horse-8x\\n" | runuser -u t -- passwd
echo "code $?"
echo "t:Correct-Horse-8x" | chpasswd; echo "root : code $?"`

const LIRE_VM = `cat /etc/debian_version
chage -l "$USER"
sudo chage -l root
grep pwquality /etc/pam.d/common-password
dpkg-query -W cracklib-runtime`


export const politiqueMotsDePasse: DocsPage = {
  projet: 'born2beroot',
  slug: 'politique-mots-de-passe',
  titre: 'Politique de mots de passe',
  intro: `Après cette page, tu sauras séparer les deux familles de règles (l'âge d'un mot de passe et sa qualité), dire où chacune est réglée, pourquoi \`/etc/login.defs\` ne change rien aux comptes qui existent déjà, ce que font \`chage\`, \`pam_pwquality\` et ses crédits, pourquoi root échappe à une partie des règles, et prouver une règle avec \`pwscore\` et \`chage -l\`.`,
  duree: '25 min avec les tests',
  prerequis: { slug: 'utilisateurs-groupes-hostname', titre: 'Utilisateurs, groupes et hostname' },
  mans: ['man 5 login.defs', 'man 1 chage', 'man 8 pam_pwquality', 'man 5 pwquality.conf', 'man 1 pwscore'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: `Ce que le sujet demande` },
    {
      type: 'texte',
      texte: `Une phrase générale, «${N}You have to implement a strong password policy.${N}», puis une liste. L'âge${N}: «${N}Your password has to expire every 30 days.${N}», «${N}The minimum number of days between password changes must be set to 2.${N}», «${N}The user has to receive a warning message 7 days before their password expires.${N}» La qualité${N}: «${N}Your password must be at least 10 characters long. It must contain an uppercase letter, a lowercase letter, and a number. Also, it must not contain more than 3 consecutive identical characters.${N}», «${N}The password must not include the name of the user.${N}», «${N}The following rule does not apply to the root password: the password must contain at least 7 characters that were not part of the previous password.${N}», «${N}Of course, your root password has to comply with this policy.${N}» Et un encadré qui compte plus qu'il n'en a l'air${N}: «${N}After setting up your configuration files, you will have to change all the passwords of the accounts present on the virtual machine, including the root account.${N}» En soutenance, d'après la fiche de 2023, le correcteur crée un utilisateur avec un mot de passe conforme, te demande comment tu as mis la politique en place («${N}Normally, one or two files would have been modified.${N}»), puis te fait expliquer «${N}the purpose of this password policy, as well as the advantages and disadvantages of its implementation.${N}» La réponse «${N}le sujet le demande${N}» ne compte pas.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Cette page montre chaque mécanisme avec des valeurs jouet (\`minlen = 14\`, \`ocredit = -2\`, \`chage -M 60\`…), **une option à la fois**. Aucune ne coïncide avec le sujet. Les valeurs du sujet, c'est toi qui les choisis et qui les écris${N}; et c'est toi qui sauras dire pourquoi.`,
    },

    { type: 'titre', id: 'deux-familles', texte: `Deux familles de règles` },
    {
      type: 'texte',
      texte: `Relis la liste${N}: elle mélange deux choses qui n'ont pas lieu au même moment, et que deux outils différents gèrent.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'L\'âge', texte: `Expiration, délai minimal entre deux changements, avertissement. Ce sont des nombres de jours, stockés **par compte** dans \`/etc/shadow\`. Ils comptent tout le temps${N}: à chaque connexion, le système compare la date du dernier changement et ces nombres. Outils${N}: \`/etc/login.defs\` (valeurs données aux comptes créés ensuite) et \`chage\` (un compte précis).` },
        { titre: 'La qualité', texte: `Longueur, classes de caractères, répétitions, nom de l'utilisateur, différence avec l'ancien mot de passe. Rien n'est stocké${N}: c'est un contrôle fait **au moment où l'on change** de mot de passe, par le module PAM \`pam_pwquality\`. Outils${N}: \`/etc/security/pwquality.conf\`, ou des arguments sur la ligne du module dans \`/etc/pam.d/common-password\`.` },
      ],
    },
    {
      type: 'texte',
      texte: `Conséquence directe${N}: un mot de passe faible posé **avant** les règles de qualité reste en place. Le contrôle n'a lieu qu'au prochain changement. Et une règle d'âge écrite dans \`login.defs\` ne rattrape pas les comptes déjà créés, comme tu vas le voir. Les deux pièges expliquent l'encadré «${N}change all the passwords${N}».`,
    },

    { type: 'titre', id: 'age', texte: `L'âge${N}: /etc/shadow, login.defs, chage` },
    {
      type: 'texte',
      texte: `La ligne d'un compte dans \`/etc/shadow\` (lisible par root seulement) contient, après le nom et le mot de passe chiffré, la date du dernier changement (en jours depuis le 1er janvier 1970), puis le minimum, le maximum et l'avertissement, en jours. \`chage(1)\`${N}: «${N}The chage command changes the number of days between password changes and the date of the last password change. This information is used by the system to determine when a user must change their password.${N}» Pour lire ces valeurs sans décoder \`shadow\`${N}: \`chage -l compte\`.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'chage -M jours', texte: `Le maximum${N}: au-delà, un changement est forcé à la connexion. Dans \`login.defs\`, c'est \`PASS_MAX_DAYS\`.` },
        { titre: 'chage -m jours', texte: `Le minimum entre deux changements${N}: avant, l'utilisateur ne peut pas changer son mot de passe (root, lui, peut toujours le faire pour lui). Dans \`login.defs\`, \`PASS_MIN_DAYS\`.` },
        { titre: 'chage -W jours', texte: `Combien de jours avant l'expiration l'utilisateur est prévenu. Dans \`login.defs\`, \`PASS_WARN_AGE\`.` },
      ],
    },

    { type: 'titre', id: 'comptes-existants', texte: `Le piège${N}: les comptes qui existent déjà` },
    {
      type: 'texte',
      texte: `\`login.defs(5)\` le dit en toutes lettres${N}: «${N}PASS_MAX_DAYS, PASS_MIN_DAYS and PASS_WARN_AGE are only used at the time of account creation. Any changes to these settings won't affect existing accounts.${N}» Quand tu modifies \`login.defs\`, \`useradd\` copiera tes valeurs dans la ligne \`shadow\` des **prochains** comptes. Ton compte et root, créés à l'installation, gardent les leurs. Et changer leur mot de passe n'y change rien non plus${N}: \`passwd\` met à jour la date du dernier changement, pas le maximum. Pour un compte existant, c'est \`chage\`, compte par compte. Le banc le montre${N}; \`chage -l\` est la preuve que tu montreras.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Avant de toucher au fichier, lis les défauts de Debian 13 au banc${N}: \`PASS_MAX_DAYS 99999\` (en pratique, jamais), \`PASS_MIN_DAYS 0\`, \`PASS_WARN_AGE 7\`. L'un des trois a déjà la valeur que demande le sujet. C'est une lecture de fichier, pas une réponse${N}: si tu ne réécris pas la ligne, il faudra savoir montrer où elle est et dire d'où vient la valeur de chaque compte (\`chage -l\`). Le choix, et sa défense, sont à toi.`,
    },

    { type: 'titre', id: 'pam', texte: `La qualité${N}: pam_pwquality` },
    {
      type: 'texte',
      texte: `Quand quelqu'un change un mot de passe (\`passwd\`, \`chpasswd\`), le programme passe par PAM, qui enchaîne les modules de la pile \`password\` de \`/etc/pam.d/common-password\`. Debian 13 y met, avec le paquet \`libpam-pwquality\`, la ligne \`password requisite pam_pwquality.so retry=3\`. \`pam_pwquality(8)\`${N}: «${N}This module can be plugged into the password stack of a given service to provide some plug-in strength-checking for passwords.${N}» \`requisite\`${N}: si le module refuse, le changement s'arrête là. \`retry=3\`${N}: trois essais avant d'abandonner.`,
    },
    {
      type: 'texte',
      texte: `Les règles se règlent à deux endroits. La man page${N}: «${N}These checks are configurable either by use of the module arguments or by modifying the /etc/security/pwquality.conf configuration file. The module arguments override the settings in the configuration file.${N}» Une option écrite aux deux endroits avec deux valeurs${N}: c'est l'argument du module qui gagne. Choisis un endroit et sache dire lequel. Pour la liste des options, lis la section OPTIONS de \`pam_pwquality(8)\` et \`pwquality.conf(5)\`${N}; la section EXAMPLES montre des lignes complètes, pas des explications.`,
    },

    { type: 'titre', id: 'options', texte: `Les options, une par une` },
    {
      type: 'etapes',
      etapes: [
        { titre: 'minlen', texte: `La longueur minimale. Avec les crédits à 0 (le défaut actuel), c'est une longueur **littérale**. La man page dit encore «${N}plus one if credits are not disabled which is the default${N}»${N}: c'est un reste de \`pam_cracklib\`, l'ancêtre du module, du temps où les crédits valaient 1. Le banc tranche${N}: \`minlen = 14\` refuse 13 caractères, quoi qu'ils contiennent.` },
        { titre: 'dcredit, ucredit, lcredit, ocredit', texte: `Chiffres, majuscules, minuscules, autres. La règle tient dans les commentaires du fichier${N}: «${N}The maximum credit for having digits in the new password. If less than 0 it is the minimum number of digits in the new password.${N}» Une valeur **positive** est un bonus${N}: chaque caractère de la classe compte pour un caractère de plus face à \`minlen\`, jusqu'à ce maximum. Une valeur **négative** est une **exigence**${N}: \`ocredit = -2\` veut au moins deux caractères «${N}autres${N}». Ce n'est pas la même idée du tout, et le banc montre les deux.` },
        { titre: 'minclass', texte: `Le nombre minimal de classes différentes parmi les quatre${N}: «${N}digits, uppercase, lowercase, others${N}». Il compte les classes, il n'en impose aucune en particulier.` },
        { titre: 'maxrepeat', texte: `«${N}The maximum number of allowed consecutive same characters in the new password.${N}» À 0, désactivé. Lis bien «${N}consecutive${N}»${N}: des \`u\` éparpillés ne comptent pas.` },
        { titre: 'usercheck', texte: `«${N}If nonzero, check whether the password (with possible modifications) contains the user name in some form. It is not performed for user names shorter than 3 characters. (default 1)${N}» Le défaut est actif${N}; au banc, il ne s'est déclenché qu'à partir de 4 caractères (\`bob\` passe, \`anna\` est repérée). Tu croiseras aussi \`reject_username\` dans des tutoriels${N}: c'est le nom de l'option dans \`pam_cracklib\`. Dans \`pwquality.conf\`, le banc le refuse («${N}Unknown setting${N}»)${N}; lis la man page avant de recopier un nom d'option.` },
        { titre: 'dictcheck', texte: `Le contrôle contre le dictionnaire de cracklib, actif par défaut. Il lui faut le paquet \`cracklib-runtime\`${N}: sans lui, la bibliothèque répond «${N}error loading dictionary${N}». Le banc l'a${N}; vérifie qu'il est sur ta VM.` },
      ],
    },

    { type: 'titre', id: 'root', texte: `Root, enforce_for_root et difok` },
    {
      type: 'texte',
      texte: `Deux phrases du sujet parlent de root, et elles s'expliquent par une seule option. \`pwquality.conf(5)\`, \`enforce_for_root\`${N}: «${N}The module will return error on failed check even if the user changing the password is root. This option is off by default which means that just the message about the failed check is printed but root can change the password anyway.${N}» Par défaut, root est **prévenu**, pas **bloqué**${N}: il voit «${N}BAD PASSWORD${N}» et le changement passe. \`enforce_for_root\` est un drapeau sans valeur${N}: présent ou absent. Où et comment le poser, c'est dans \`pam_pwquality(8)\` et \`pwquality.conf(5)\`${N}; cette page ne l'écrit pas.`,
    },
    {
      type: 'texte',
      texte: `La suite de la même entrée${N}: «${N}Note that root is not asked for an old password so the checks that compare the old and new password are not performed.${N}» C'est le sens de «${N}does not apply to the root password${N}». La règle qui compare au mot de passe précédent, c'est \`difok\`${N}: le nombre de caractères du nouveau qui ne doivent pas venir de l'ancien. Quand root change un mot de passe, PAM n'a pas l'ancien sous la main${N}: il ne peut pas comparer. Le banc le montre avec \`difok = 5\`${N}: refusé pour l'utilisateur, accepté pour root.`,
    },

    { type: 'titre', id: 'prouver', texte: `Prouver une règle${N}: pwscore et chage -l` },
    {
      type: 'texte',
      texte: `\`pwscore(1)\`${N}: «${N}pwscore is a simple tool for checking quality of a password. The password is read from stdin.${N}» Il applique les règles de \`pwquality.conf\` et répond soit par l'erreur, soit par une note de 0 à 100${N}; donne-lui un nom d'utilisateur en argument pour que \`usercheck\` serve. Deux limites${N}: il ne lit pas les arguments de \`common-password\` (si tu as tout mis là, il ne les voit pas), et il ne sait rien de l'âge. Pour l'âge, la preuve est \`chage -l\`. En soutenance, une règle se prouve en direct${N}: un mot de passe refusé, puis un accepté, avec la phrase exacte du refus.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'age-banc', texte: `L'âge, au banc` },
    {
      type: 'texte',
      texte: `Le banc est un conteneur jetable où tu es root${N}: chaque commande repart d'une Debian 13 neuve, crée ses comptes et écrit son propre \`login.defs\` ou \`pwquality.conf\` jouet. Commence par les défauts.`,
    },
    {
      type: 'prediction',
      id: 'age-defauts',
      terminal: 'bash',
      commande: AGE_DEFAUTS,
      placeholder: `Quand le mot de passe de bob expire-t-il${N}?`,
      sortie: 'PASS_MAX_DAYS\t99999\nPASS_MIN_DAYS\t0\nPASS_WARN_AGE\t7\nLast password change\t\t\t\t\t: Nov 07, 2026\nPassword expires\t\t\t\t\t: never\nPassword inactive\t\t\t\t\t: never\nAccount expires\t\t\t\t\t\t: never\nMinimum number of days between password change\t\t: 0\nMaximum number of days between password change\t\t: 99999\nNumber of days of warning before password expires\t: 7',
      surligner: ['never', ': 99999'],
      explication: `\`bob\` a reçu les trois valeurs du fichier à sa création. 99999 jours, c'est «${N}never${N}». La date du dernier changement est celle du lancement.`,
      verif: { commande: AGE_DEFAUTS, attendu: '(?<![\\s\\S])PASS_MAX_DAYS\\t99999\\nPASS_MIN_DAYS\\t0\\nPASS_WARN_AGE\\t7\\nLast password change\\t+: \\w{3} \\d{2}, \\d{4}\\nPassword expires\\t+: never\\nPassword inactive\\t+: never\\nAccount expires\\t+: never\\nMinimum number of days between password change\\t+: 0\\nMaximum number of days between password change\\t+: 99999\\nNumber of days of warning before password expires\\t+: 7\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Maintenant le piège. \`bob\` existe${N}; on passe \`PASS_MAX_DAYS\` à 60 (valeur jouet), puis on crée \`eve\`. Prédis le maximum de chacun, et celui de root.`,
    },
    {
      type: 'prediction',
      id: 'login-defs',
      terminal: 'bash',
      commande: LOGIN_DEFS,
      placeholder: `bob, eve, root${N}: quel maximum pour chacun${N}?`,
      sortie: 'PASS_MAX_DAYS\t60\nMaximum number of days between password change\t\t: 99999\nMaximum number of days between password change\t\t: 60\nMaximum number of days between password change\t\t: 99999',
      surligner: [': 99999', ': 60'],
      explication: `Seule \`eve\`, créée après, a 60. \`bob\` et root gardent 99999${N}: «${N}Any changes to these settings won't affect existing accounts.${N}» Sur ta VM, quels comptes sont dans le cas de \`bob\`${N}?`,
      verif: { commande: LOGIN_DEFS, attendu: '(?<![\\s\\S])PASS_MAX_DAYS\\t60\\nMaximum number of days between password change\\t+: 99999\\nMaximum number of days between password change\\t+: 60\\nMaximum number of days between password change\\t+: 99999\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'chage',
      terminal: 'bash',
      commande: CHAGE,
      placeholder: `Quelle date d'expiration${N}? Que devient la ligne de /etc/shadow${N}?`,
      sortie: 'Last password change\t\t\t\t\t: Nov 07, 2026\nPassword expires\t\t\t\t\t: Jan 06, 2027\nPassword inactive\t\t\t\t\t: never\nAccount expires\t\t\t\t\t\t: never\nMinimum number of days between password change\t\t: 1\nMaximum number of days between password change\t\t: 60\nNumber of days of warning before password expires\t: 5\n20764:1:60:5',
      surligner: ['Jan 06, 2027', '20764:1:60:5'],
      explication: `\`chage\` règle un compte qui existe, sans toucher à \`login.defs\`. L'expiration est la date du dernier changement plus 60 jours. Les quatre champs de \`shadow\` sont le dernier changement (en jours depuis 1970), le minimum, le maximum et l'avertissement. Les dates dépendent du jour où tu lances la commande.`,
      verif: { commande: CHAGE, attendu: '(?<![\\s\\S])Last password change\\t+: \\w{3} \\d{2}, \\d{4}\\nPassword expires\\t+: \\w{3} \\d{2}, \\d{4}\\nPassword inactive\\t+: never\\nAccount expires\\t+: never\\nMinimum number of days between password change\\t+: 1\\nMaximum number of days between password change\\t+: 60\\nNumber of days of warning before password expires\\t+: 5\\n\\d+:1:60:5\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'qualite-banc', texte: `La qualité, au banc` },
    {
      type: 'prediction',
      id: 'qualite-defauts',
      terminal: 'bash',
      commande: QUALITE_DEFAUTS,
      placeholder: `Combien de lignes actives dans pwquality.conf${N}? Quels défauts${N}?`,
      sortie: '0\n# difok = 1\n# minlen = 8\n# dcredit = 0\n# ocredit = 0\n# minclass = 0\n# maxrepeat = 0\n# usercheck = 1\npassword\trequisite\t\t\tpam_pwquality.so retry=3',
      surligner: ['# usercheck = 1', 'pam_pwquality.so retry=3'],
      explication: `Aucune ligne active, et les commentaires donnent les défauts. \`usercheck = 1\`${N}: le contrôle du nom d'utilisateur est déjà actif. C'est une lecture de défaut${N}; à toi de décider si tu l'écris explicitement, et de savoir le montrer.`,
      verif: { commande: QUALITE_DEFAUTS, attendu: '(?<![\\s\\S])0\\n# difok = 1\\n# minlen = 8\\n# dcredit = 0\\n# ocredit = 0\\n# minclass = 0\\n# maxrepeat = 0\\n# usercheck = 1\\npassword\\trequisite\\t+pam_pwquality\\.so retry=3\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'pwscore-defauts',
      terminal: 'bash',
      commande: PWSCORE,
      placeholder: `Lesquels passent avec les défauts${N}? Tr0mbone-Luuuune et ses quatre u${N}?`,
      sortie: 'abc -> Password quality check failed:\n The password is shorter than 8 characters\npassword -> Password quality check failed:\n The password fails the dictionary check - it is based on a dictionary word\nTr0mbone-Lune -> 100\nTr0mbone-Luuuune -> 100\nxkcd-Tr0mbone-alice -> Password quality check failed:\n The password contains the user name in some form',
      surligner: ['shorter than 8 characters', 'dictionary word', 'Tr0mbone-Luuuune -> 100', 'user name in some form'],
      explication: `Trois refus, trois défauts${N}: \`minlen = 8\`, \`dictcheck\`, \`usercheck\` (pour l'utilisateur \`alice\` passé en argument). Quatre \`u\` d'affilée passent${N}: sans \`maxrepeat\`, rien ne limite les répétitions. À partir d'ici, chaque commande écrit **une seule** ligne dans \`pwquality.conf\`. Le fichier écrasé ne contient qu'elle${N}: tout le reste revient aux défauts.`,
      verif: { commande: PWSCORE, attendu: '(?<![\\s\\S])abc -> Password quality check failed:\\n The password is shorter than 8 characters\\npassword -> Password quality check failed:\\n The password fails the dictionary check - it is based on a dictionary word\\nTr0mbone-Lune -> 100\\nTr0mbone-Luuuune -> 100\\nxkcd-Tr0mbone-alice -> Password quality check failed:\\n The password contains the user name in some form\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'minlen',
      terminal: 'bash',
      commande: MINLEN,
      placeholder: `Tr0mbone-Lune a 13 caractères, dont un chiffre et deux majuscules. Passe-t-il${N}?`,
      sortie: 'Tr0mbone-Lune -> Password quality check failed:\n The password is shorter than 14 characters\nTr0mbone-Lune-xy -> 48',
      surligner: ['shorter than 14 characters', '48'],
      explication: `Avec les crédits à 0, \`minlen\` est une longueur littérale${N}: chiffre et majuscules ne rattrapent rien. La note baisse aussi (48 au lieu de 100)${N}: \`pwscore(1)\` dit qu'elle est «${N}relative to the minlen setting${N}».`,
      verif: { commande: MINLEN, attendu: '(?<![\\s\\S])Tr0mbone-Lune -> Password quality check failed:\\n The password is shorter than 14 characters\\nTr0mbone-Lune-xy -> 48\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'dcredit',
      terminal: 'bash',
      commande: DCREDIT,
      placeholder: `Avec minlen au défaut (8), un mot de 7 caractères peut-il passer grâce à son chiffre${N}?`,
      sortie: 'qwmzvk7 -> Password quality check failed:\n The password is shorter than 8 characters\nqwmzvkp -> Password quality check failed:\n The password is shorter than 8 characters\nqwmzvk7 -> 12',
      surligner: ['qwmzvk7 -> 12'],
      explication: `Sans crédit, 7 caractères ne font pas 8. Avec \`dcredit = 1\`, le chiffre compte pour un caractère de plus${N}: 7 + 1 atteint le minimum. Le même mot sans chiffre reste refusé. Un crédit positif **abaisse** la longueur réelle exigée${N}; \`ucredit\`, \`lcredit\` et \`ocredit\` positifs font pareil pour leur classe.`,
      verif: { commande: DCREDIT, attendu: '(?<![\\s\\S])qwmzvk7 -> Password quality check failed:\\n The password is shorter than 8 characters\\nqwmzvkp -> Password quality check failed:\\n The password is shorter than 8 characters\\nqwmzvk7 -> 12\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'ocredit',
      terminal: 'bash',
      commande: OCREDIT,
      placeholder: `Tr0mbone-Lune a un tiret. Suffit-il${N}?`,
      sortie: 'Tr0mbone-Lune -> Password quality check failed:\n The password contains less than 2 non-alphanumeric characters\nTr0mbone-Lune! -> 100',
      surligner: ['less than 2 non-alphanumeric characters'],
      explication: `Négatif, le crédit devient un minimum${N}: deux caractères «${N}autres${N}» exigés, un seul présent. Le \`!\` fait le deuxième.`,
      verif: { commande: OCREDIT, attendu: '(?<![\\s\\S])Tr0mbone-Lune -> Password quality check failed:\\n The password contains less than 2 non-alphanumeric characters\\nTr0mbone-Lune! -> 100\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'usercheck',
      terminal: 'bash',
      commande: USERCHECK,
      placeholder: `bob et anna sont-ils repérés${N}? reject_username est-il compris${N}? Et sans usercheck, alice passe-t-il${N}?`,
      sortie: '100\nPassword quality check failed:\n The password contains the user name in some form\nError: Unknown setting - reject_username\n100',
      surligner: ['Unknown setting - reject_username'],
      explication: `Première ligne, une surprise${N}: avec les défauts, \`bob\` dans le mot de passe de \`bob\` passe. La man page parle des noms de moins de 3 caractères${N}; au banc, un nom de 3 (\`bob\`) n'est pas contrôlé, un nom de 4 (\`anna\`) l'est. Ensuite, \`reject_username\` n'est pas une option de \`pwquality.conf\`${N}: \`pwscore\` refuse le fichier entier. Puis \`usercheck = 0\` coupe le contrôle, et le mot contenant \`alice\` passe. Le contrôle du nom ne tient donc qu'à \`usercheck\`, actif par défaut${N}: un \`usercheck = 0\` oublié dans un fichier, et il disparaît.`,
      verif: { commande: USERCHECK, attendu: '(?<![\\s\\S])100\\nPassword quality check failed:\\n The password contains the user name in some form\\nError: Unknown setting - reject_username\\n100\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'root-banc', texte: `Root, au banc` },
    {
      type: 'prediction',
      id: 'root-defaut',
      terminal: 'bash',
      commande: ROOT,
      placeholder: `Root peut-il poser «${N}court${N}»${N}?`,
      sortie: 'BAD PASSWORD: The password is shorter than 8 characters\ncode 0',
      surligner: ['code 0'],
      explication: `\`chpasswd\` lit des lignes \`compte:motdepasse\` et change le mot de passe en tant que root, à travers PAM. Le mot jouet \`court\` est volontairement trop court. Avec les défauts, root voit l'avertissement et le changement passe (\`code 0\`)${N}: prévenu, pas bloqué. Ce que change \`enforce_for_root\`, relis-le dans \`pam_pwquality(8)\`.`,
      verif: { commande: ROOT, attendu: '(?<![\\s\\S])BAD PASSWORD: The password is shorter than 8 characters\\ncode 0\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'difok',
      terminal: 'bash',
      commande: DIFOK,
      placeholder: `Correct-Horse-9 devient Correct-Horse-8x${N}: accepté pour t${N}? Pour root${N}?`,
      sortie: 'Current password: New password: BAD PASSWORD: The password is too similar to the old one\nNew password: BAD PASSWORD: The password is too similar to the old one\nNew password: Password change has been aborted.\npasswd: Authentication token manipulation error\npasswd: password unchanged\nChanging password for t.\ncode 10\nroot : code 0',
      surligner: ['too similar to the old one', 'root : code 0'],
      explication: `Pour \`t\`, deux caractères changés sur quinze${N}: trop proche de l'ancien, refusé trois fois. Root pose le même mot sans un mot de PAM${N}: on ne lui a pas demandé l'ancien, rien à comparer. Voilà pourquoi la règle «${N}not part of the previous password${N}» ne peut pas s'appliquer à root. «${N}Changing password for t.${N}» arrive à la fin parce que la sortie passe par un tube.`,
      verif: { commande: DIFOK, attendu: '(?<![\\s\\S])Current password: New password: BAD PASSWORD: The password is too similar to the old one\\nNew password: BAD PASSWORD: The password is too similar to the old one\\nNew password: Password change has been aborted\\.\\npasswd: Authentication token manipulation error\\npasswd: password unchanged\\nChanging password for t\\.\\ncode 10\\nroot : code 0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'sur-ta-vm', texte: `Sur ta VM` },
    {
      type: 'texte',
      texte: `La suite se lance sur **ta machine virtuelle**. Ce qui précède décrit Debian 13${N}; sur une Debian 12 (\`cat /etc/debian_version\`), les versions de \`passwd\` et de libpwquality diffèrent, et les défauts commentés de \`pwquality.conf\` peuvent ne pas être les mêmes${N}: relis les tiens. Le banc ne peut pas jouer ces commandes${N}: aucune sortie de VM n'est inventée ici.`,
    },
    {
      type: 'prediction',
      id: 'lire-vm',
      terminal: 'ta VM',
      commande: LIRE_VM,
      placeholder: `Ton compte et root ont-ils les valeurs que tu crois${N}? cracklib-runtime est-il là${N}?`,
      sortie: null,
      surligner: [],
      explication: `Compare \`chage -l\` de ton compte et de root à ce que tu as écrit dans \`login.defs\`${N}: s'ils diffèrent, tu sais pourquoi. La ligne \`pam_pwquality\` te dit si des arguments s'ajoutent à \`pwquality.conf\` (et l'emportent sur lui). Si \`dpkg-query\` ne trouve pas \`cracklib-runtime\`, le contrôle du dictionnaire échoue.`,
      verif: null,
      noteVerif: `À faire sur ta VM${N}: au banc, les comptes sont neufs à chaque lancement, sans rapport avec les tiens. Aucune sortie montrée. Commandes en lecture seule${N}: rien à défaire.`,
    },
  ],
  verifie: [
    {
      question: `Tu mets \`PASS_MAX_DAYS 60\` dans \`/etc/login.defs\`. Que montre ensuite \`chage -l root\`${N}?`,
      options: [
        `\`60\`${N}: le fichier vaut pour tous les comptes`,
        `L'ancien maximum${N}: \`login.defs\` ne sert qu'à la création des comptes`,
        `\`60\`, mais seulement après un redémarrage`,
      ],
      bonne: 1,
      explication: `«${N}only used at the time of account creation. Any changes to these settings won't affect existing accounts.${N}» Vu au banc${N}: \`eve\`, créée après, a 60${N}; \`bob\` et root gardent 99999. Pour eux, c'est \`chage\`.`,
      revoir: 'comptes-existants',
    },
    {
      question: `Avec les défauts de libpwquality 1.4.5 et \`minlen = 14\`, un mot de passe de 13 caractères avec chiffre et majuscules passe-t-il${N}?`,
      options: [
        `Oui, le chiffre et les majuscules valent un caractère chacun`,
        `Oui, si \`minclass\` est réglé`,
        `Non${N}: les crédits valent 0 par défaut, \`minlen\` est une longueur littérale`,
      ],
      bonne: 2,
      explication: `\`Tr0mbone-Lune\` (13) est refusé au banc avec \`minlen = 14\` seul. Les crédits positifs n'existent que si tu les règles${N}: avec \`dcredit = 1\`, un chiffre compte double face à \`minlen\`.`,
      revoir: 'options',
    },
    {
      question: `Que veut dire \`ocredit = -2\`${N}?`,
      options: [
        `Au moins 2 caractères «${N}autres${N}» exigés`,
        `Au plus 2 caractères «${N}autres${N}»`,
        `Chaque caractère «${N}autre${N}» retire 2 au score`,
      ],
      bonne: 0,
      explication: `«${N}If less than 0 it is the minimum number of other characters in the new password.${N}» Positif, un crédit est un bonus de longueur${N}; négatif, un minimum.`,
      revoir: 'options',
    },
    {
      question: `Sans \`enforce_for_root\`, root peut-il poser un mot de passe qui viole la politique${N}?`,
      options: [
        `Non, PAM refuse comme pour tout le monde`,
        `Oui, avec un simple avertissement «${N}BAD PASSWORD${N}»`,
        `Oui, et sans aucun message`,
      ],
      bonne: 1,
      explication: `«${N}just the message about the failed check is printed but root can change the password anyway.${N}» Au banc, \`chpasswd\` sort avec \`code 0\` après l'avertissement.`,
      revoir: 'root',
    },
    {
      question: `Pourquoi \`difok\` ne s'applique-t-il pas quand root change un mot de passe${N}?`,
      options: [
        `Parce que root n'a pas d'ancien mot de passe à fournir${N}: PAM n'a rien à comparer`,
        `Parce que \`difok\` est désactivé par défaut`,
        `Parce que root est exclu de \`/etc/security/pwquality.conf\``,
      ],
      bonne: 0,
      explication: `«${N}root is not asked for an old password so the checks that compare the old and new password are not performed.${N}» Au banc, le même mot est refusé pour \`t\` et accepté pour root.`,
      revoir: 'root',
    },
  ],
  defi: `Sur ta VM, sans notes ni IA, avec un utilisateur jouet \`bob\`${N}: d'abord, fais en sorte que \`bob\` soit **obligé** de changer son mot de passe à sa prochaine connexion, et prouve-le avec \`chage -l\` (\`chage(1)\` a l'option qu'il faut). Ensuite, ajoute à ta politique une règle que cette page n'a pas montrée${N}: refuser plus de 4 caractères **de la même classe** à la suite (cherche dans \`pwquality.conf(5)\`), et prouve-la avec \`pwscore\`${N}: un mot refusé avec la phrase exacte, un mot accepté. Puis retire cette règle et défais tout${N}: \`sudo userdel -r bob\`, \`pwscore\` qui accepte de nouveau ton mot refusé, et ta politique telle qu'avant. Question bonus${N}: devant le correcteur, comment prouves-tu que ton compte, créé à l'installation, suit bien la règle d'expiration${N}?`,
  precedent: { slug: 'utilisateurs-groupes-hostname', titre: 'Utilisateurs, groupes et hostname' },
  suivant: { slug: 'sudo', titre: 'sudo et sudoers' },
}
