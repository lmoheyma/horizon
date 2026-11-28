// Page « Builtins et l'environnement » : matiere dans docs/ressources/minishell-carte.md, concept 8.
// Les sorties sont celles de bash sur Linux ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Le verificateur concatene stdout puis stderr : les regex qui melangent les deux ne supposent pas d'ordre.
import type { DocsPage } from '../../../partage/docs.js'

const N = '\u00a0' // espace insecable avant : ; ? ! » et apres «
const A_LA_MAIN = 'interactif, vérifié à la main dans le conteneur du banc : script -eqc "bash --norc --posix -i" /dev/null, commandes envoyées sur stdin, exit status relevé par script -e (et refait sans --posix, même résultat) ; le prompt bash-5.1# est remplacé par $'

export const builtins: DocsPage = {
  projet: 'minishell',
  slug: 'builtins',
  titre: "Builtins et l'environnement",
  intro: `Après cette page, tu sauras ce que le sujet demande pour chacun des sept builtins, pourquoi \`cd\`, \`export\`, \`unset\` et \`exit\` doivent tourner dans le shell lui-même, ce qu'un child reçoit comme environnement, et ce que fait \`exit\` quand ses arguments sont faux.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'processes', titre: 'Processes, fork et wait' },
  mans: ['man 2 chdir', 'man 3 getcwd', 'man 7 environ'],
  comprendre: [
    { type: 'titre', id: 'sept', texte: 'Les sept builtins du sujet' },
    {
      type: 'texte',
      texte: `Le sujet donne une liste exacte${N}: \`echo\` avec l'option \`-n\`, \`cd\` avec seulement un chemin relatif ou absolu, \`pwd\` sans option, \`export\` sans option, \`unset\` sans option, \`env\` sans option ni argument, \`exit\` sans option. Ce qui n'est pas demandé n'est pas requis${N}: \`cd\` sans argument, \`cd -\`, \`~\`, \`echo -e\` ou \`env\` avec un argument sont **hors sujet**. Tu peux les faire, mais ce n'est pas exigé. En cas de doute sur un comportement, bash est la référence.`,
    },
    {
      type: 'texte',
      texte: `Toutes les commandes de cette page sont pour bash${N}: si ton terminal ouvre zsh, tape d'abord \`bash\`. Plusieurs expériences changent l'état du shell (répertoire courant, variables) ou le ferment. Lance donc un \`bash\` exprès pour cette page${N}: un \`exit\` à la fin te rend ton shell de départ, intact.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Les builtins ont leur doc dans bash lui-même.** \`help exit\`, \`help cd\` ou \`help export\` affichent la syntaxe et l'exit status de chacun. La version complète est dans \`man bash\`, section SHELL BUILTIN COMMANDS, aussi [sur man7](https://man7.org/linux/man-pages/man1/bash.1.html).`,
    },
    { type: 'commande', terminal: 'bash', commande: 'help exit' },

    { type: 'titre', id: 'dans-le-shell', texte: 'Quatre builtins qui changent le shell' },
    {
      type: 'texte',
      texte: `Le répertoire courant et les variables sont des attributs **du process**. \`cd\` change le premier, \`export\` et \`unset\` changent les secondes, \`exit\` termine le process. Lancés dans un child après \`fork\`, ils changeraient le child, et l'effet disparaîtrait avec lui. La page [Processes, fork et wait](/comprendre/minishell/processes) l'a montré avec \`cd /tmp | true\`${N}: ces quatre-là tournent dans le process de ton shell, sans \`fork\`. \`echo\`, \`pwd\` et \`env\` ne font que lire et afficher${N}: ils pourraient tourner dans un child sans rien perdre.`,
    },
    {
      type: 'texte',
      texte: `Dans un pipeline, bash lance chaque commande dans un child, builtins compris. Devine ce que devient \`exit\` à gauche d'un pipe.`,
    },
    {
      type: 'prediction',
      id: 'exit-pipe',
      terminal: 'bash',
      commande: 'exit 3 | true; echo "toujours là, status $?"',
      placeholder: `Le shell quitte-t-il${N}?`,
      sortie: 'toujours là, status 0',
      surligner: ['toujours là'],
      explication: `\`exit 3\` a terminé un child, pas ton shell. \`$?\` vaut 0${N}: c'est l'exit status de la dernière commande du pipeline, \`true\`. Le 3 a bien existé, mais seulement comme exit status de ce child.`,
      verif: { commande: 'exit 3 | true; echo "toujours là, status $?"', attendu: '(?<![\\s\\S])toujours là, status 0\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Un builtin lancé dans le shell peut aussi avoir une redirection (\`pwd > f\`, \`cd > outfile\`). Elle s'applique alors au shell, qui doit retrouver son stdout ensuite${N}: la page [Redirections et dup2](/comprendre/minishell/redirections) montre ce cas.`,
    },

    { type: 'titre', id: 'environnement', texte: "L'environnement, une liste de chaînes" },
    {
      type: 'texte',
      texte: `L'environnement est un tableau de chaînes \`NOM=valeur\`, terminé par \`NULL\`. C'est le troisième argument de \`execve\`${N}: chaque programme que ton minishell lance reçoit une copie de cette liste, et rien d'autre. \`export\` marque une variable pour qu'elle en fasse partie. Une variable exportée peut avoir une valeur, une valeur vide, ou **pas de valeur du tout**${N}: devine ce que chaque cas donne.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** La section DESCRIPTION de \`man 7 environ\` dit comment un programme trouve son environnement et dans quel format sont les chaînes. Lis aussi le début de la section ENVIRONMENT de \`man bash\`.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Exporte A avec une valeur, B sans valeur',
          texte: `\`export\` sans argument liste les variables exportées. Le \`grep\` garde les lignes de A et de B.`,
          prediction: {
            id: 'export-liste',
            terminal: 'bash',
            commande: 'export A=1 B; export | grep -E " (A|B)(=|$)"',
            placeholder: `Deux lignes${N}? Sous quelle forme${N}?`,
            sortie: ['declare -x A="1"', 'declare -x B'].join('\n'),
            surligner: ['declare -x B'],
            explication: `Les deux sont exportées. \`B\` n'a pas de valeur${N}: pas de \`=\` du tout. Au cluster, le \`.bashrc\` d'Ubuntu fait de \`grep\` un alias de \`grep --color=auto\`${N}: la partie trouvée sera en couleur, le texte reste le même. La liste complète est **triée par nom** (essaie \`export | head -3\`). Le sujet dit «${N}export sans option${N}» mais ne fixe pas le format de la sortie sans argument. En mode \`bash --posix\`, celui du tester de LeaYeh, bash écrit \`export A="1"\` au lieu de \`declare -x A="1"\`${N}: compare avec le mode que tu vises.`,
            verif: { commande: 'export A=1 B; export | grep -E " (A|B)(=|$)"', attendu: '(?<![\\s\\S])(declare -x|export) A="1"\\n(declare -x|export) B\\s*(?![\\s\\S])' },
          },
        },
        {
          titre: "Regarde ce qu'un child reçoit",
          texte: `\`env\` est un programme${N}: il affiche l'environnement qu'il a reçu par \`execve\`. Lesquelles de A et B y sont${N}?`,
          prediction: {
            id: 'env-sans-valeur',
            terminal: 'bash',
            commande: 'export A=1 B; env | grep "^[AB]="',
            placeholder: `A, B, les deux${N}?`,
            sortie: 'A=1',
            surligner: ['A=1'],
            explication: `\`B\` n'est pas dans l'environnement${N}: une chaîne \`NOM=valeur\` a besoin d'un \`=\`, et \`B\` n'en a pas. Elle n'apparaît que dans \`export\`. Bash distingue donc «${N}exportée sans valeur${N}» et «${N}exportée avec une valeur${N}»${N}: à toi de décider si ton \`export\` fait pareil.`,
            verif: { commande: 'export A=1 B; env | grep "^[AB]="', attendu: '(?<![\\s\\S])A=1\\s*(?![\\s\\S])' },
          },
        },
        {
          titre: 'Une valeur vide',
          texte: `Et avec un \`=\` suivi de rien${N}?`,
          prediction: {
            id: 'env-vide',
            terminal: 'bash',
            commande: 'export C=; env | grep "^C="',
            placeholder: `C apparaît-elle${N}?`,
            sortie: 'C=',
            surligner: ['C='],
            explication: `Cette fois, \`C\` est dans l'environnement, avec une valeur vide. Une valeur vide n'est pas une absence de valeur. Quand tu as fini, \`unset A B C\` les retire.`,
            verif: { commande: 'export C=; env | grep "^C="', attendu: '(?<![\\s\\S])C=\\s*(?![\\s\\S])' },
          },
        },
      ],
    },

    { type: 'titre', id: 'identifiants', texte: 'Un nom de variable valide' },
    {
      type: 'texte',
      texte: `Un nom de variable commence par une lettre ou \`_\`, puis ne contient que des lettres, des chiffres et des \`_\`. C'est la définition de «${N}name${N}» dans la section DEFINITIONS de \`man bash\`. Ici, trois arguments, dont deux mauvais${N}: devine les messages, l'exit status, et si \`OK\` est exportée quand même.`,
    },
    {
      type: 'prediction',
      id: 'export-invalide',
      terminal: 'bash',
      commande: 'export 1A=x TE-ST=1 OK=1; echo $?; echo "[$OK]"',
      placeholder: 'Les messages, le status, puis [$OK]',
      sortie: ["bash: export: `1A=x': not a valid identifier", "bash: export: `TE-ST=1': not a valid identifier", '1', '[1]'].join('\n'),
      surligner: ['not a valid identifier', '1', '[1]'],
      explication: `Un message par argument invalide, et l'exit status vaut 1. Mais bash ne s'arrête pas au premier${N}: \`OK=1\` est traité, et exporté. Le tester de LeaYeh contient des dizaines de cas de ce genre (\`export =\`, \`export ''=''\`…).`,
      verif: { commande: 'export 1A=x TE-ST=1 OK=1; echo $?; echo "[$OK]"', attendu: "^1\\n\\[1\\]$[\\s\\S]*export: `1A=x': not a valid identifier\\n[\\s\\S]*export: `TE-ST=1': not a valid identifier" },
    },

    { type: 'titre', id: 'cd-pwd', texte: 'cd, pwd et la variable PWD' },
    {
      type: 'texte',
      texte: `\`cd\` change le répertoire courant du process (\`man 2 chdir\`). Bash met aussi à jour deux variables${N}: \`PWD\`, le nouveau répertoire, et \`OLDPWD\`, l'ancien. \`pwd\`, lui, affiche le répertoire courant. Mais d'où le tient-il${N}? Supprime \`PWD\` et regarde.`,
    },
    {
      type: 'prediction',
      id: 'pwd-sans-pwd',
      terminal: 'bash',
      commande: 'cd /usr; unset PWD; pwd',
      placeholder: "Ce qu'affiche pwd",
      sortie: '/usr',
      surligner: ['/usr'],
      explication: `\`pwd\` affiche toujours le bon répertoire${N}: il ne lit pas la variable \`PWD\`. Le vrai répertoire courant, c'est le kernel qui le connaît, et \`man 3 getcwd\` dit comment le lui demander. La variable n'est qu'une copie que bash tient à jour à chaque \`cd\`, pour les programmes qu'il lance. Essaie aussi \`PWD=/etc; pwd\`${N}: \`pwd\` ne se laisse pas tromper. Un \`cd\` vers un autre répertoire recrée la variable.`,
      verif: { commande: 'cd /usr; unset PWD; pwd', attendu: '(?<![\\s\\S])/usr\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `\`cd\` peut échouer${N}: un répertoire qui n'existe pas donne \`No such file or directory\`, deux arguments donnent \`too many arguments\`. Devine l'exit status, et où tu te trouves après.`,
    },
    {
      type: 'prediction',
      id: 'cd-deux-args',
      terminal: 'bash',
      commande: 'cd /tmp; cd a b; echo $?; pwd',
      placeholder: 'Le message, le status, puis pwd',
      sortie: ['bash: cd: too many arguments', '1', '/tmp'].join('\n'),
      surligner: ['too many arguments', '1'],
      explication: `Un \`cd\` qui échoue ne bouge pas, et rend 1. Le message \`too many arguments\` est celui de bash 5.x. Le sujet ne demande qu'un chemin relatif ou absolu${N}: ce que fait ton \`cd\` avec deux arguments est ton choix, et bash est la référence si on te le demande. Lance-la au cluster${N}: le bash 3.2 de macOS cherche \`a\`, ignore \`b\`, et affiche \`cd: a: No such file or directory\`.`,
      verif: { commande: 'cd /tmp; cd a b; echo $?; pwd', attendu: '^1\\n/tmp$[\\s\\S]*cd: too many arguments' },
    },

    { type: 'titre', id: 'echo-n', texte: 'echo et -n' },
    {
      type: 'texte',
      texte: `\`-n\` supprime le retour à la ligne final. Le sujet ne demande que \`-n\`. Mais que fait bash avec \`-n\` répété, avec \`-nnn\`, avec \`-nX\`${N}? Le \`echo "[fin]"\` montre où le curseur est resté.`,
    },
    {
      type: 'prediction',
      id: 'echo-n-repete',
      terminal: 'bash',
      commande: 'echo -n -n -nnn hello; echo "[fin]"; echo -nX hello',
      placeholder: `Deux lignes${N}: lesquelles${N}?`,
      sortie: 'hello[fin]\n-nX hello',
      surligner: ['hello[fin]', '-nX hello'],
      explication: `Bash accepte \`-n\` répété et \`-nnn\`${N}: ce sont toutes des options, et \`hello\` s'affiche sans retour à la ligne. \`-nX\` contient une lettre qui n'est pas une option${N}: ce n'est plus une option, c'est un mot à afficher. Le sujet ne parle que de \`-n\`${N}: à toi de décider jusqu'où imiter bash, et de savoir expliquer ton choix.`,
      verif: { commande: 'echo -n -n -nnn hello; echo "[fin]"; echo -nX hello', attendu: '(?<![\\s\\S])hello\\[fin\\]\\n-nX hello\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'exit', texte: 'exit et ses arguments' },
    {
      type: 'texte',
      texte: `\`exit n\` quitte le shell avec l'exit status \`n\`. Le parent ne reçoit que 8 bits${N}: \`n\` modulo 256, donc \`exit 256\` rend 0 et \`exit 300\` rend 44 (essaie-le dans l'onglet Essaie). Sans argument, c'est l'exit status de la dernière commande (\`help exit\`). En mode interactif, bash affiche \`exit\` dès qu'on l'appelle, qu'il parte ou non. Le sujet dit «${N}exit sans option${N}», sans rien sur les arguments invalides${N}: voici ce que fait bash. Ces expériences ferment le shell. Lance d'abord un \`bash\` exprès${N}: quand il quitte, tu te retrouves dans le shell d'avant.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Ouvre un bash à fermer',
          texte: `Le shell dans lequel tu tapes la commande devient le parent du nouveau.`,
          commande: { terminal: 'bash', commande: 'bash' },
        },
        {
          titre: 'Deux arguments numériques',
          texte: `Le shell quitte-t-il${N}? Ensuite, tape \`echo $?\`.`,
          prediction: {
            id: 'exit-trop',
            terminal: 'bash',
            commande: 'exit 1 2',
            placeholder: `Le shell quitte-t-il${N}? Que vaut $?${N}?`,
            sortie: ['$ exit 1 2', 'exit', 'bash: exit: too many arguments', '$ echo $?', '1'].join('\n'),
            surligner: ['too many arguments', '1'],
            explication: `Bash affiche \`exit\`, puis l'erreur, et **reste ouvert**${N}: tu es toujours dans le même bash, et \`$?\` vaut 1. Trop d'arguments, c'est une erreur du builtin, pas une demande de sortie.`,
            verif: null,
            noteVerif: A_LA_MAIN,
          },
        },
        {
          titre: 'Un argument non numérique',
          texte: `Toujours dans le bash de l'étape 1. Ensuite, tape \`echo $?\`.`,
          prediction: {
            id: 'exit-abc',
            terminal: 'bash',
            commande: 'exit abc',
            placeholder: `Le shell quitte-t-il${N}? Que vaut $?${N}?`,
            sortie: ['$ exit abc', 'exit', 'bash: exit: abc: numeric argument required', '$ echo $?', '2'].join('\n'),
            surligner: ['numeric argument required', '2'],
            explication: `Cette fois, bash **quitte**, avec l'exit status 2. Le \`echo $?\` tourne dans le shell où tu as tapé \`bash\` à l'étape 1${N}: il lit l'exit status du bash qui vient de mourir. Même cas pour \`exit abc 2\`${N}: l'argument non numérique l'emporte sur «${N}too many arguments${N}».`,
            verif: null,
            noteVerif: A_LA_MAIN,
          },
        },
      ],
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `**\`exit 1 2\` abandonne toute la ligne.** Bash affiche l'erreur, saute ce qui reste de la ligne et met \`$?\` à 1. Même \`exit 1 2 || echo after\` (le \`||\` du bonus) n'affiche pas \`after\`, alors qu'un échec normal le déclencherait. Dans un terminal, tu reviens au prompt. Avec \`bash -c\` (minitester, minishell_test), la ligne, c'est toute la chaîne${N}: bash n'a plus rien à exécuter et se termine avec le status 1. Vu de l'extérieur, il a quitté. Quand les commandes arrivent sur stdin (tester de LeaYeh), bash saute le reste de la ligne puis exécute la ligne suivante. Les testers comparent en non interactif, ton correcteur tape dans un terminal${N}: compare avec bash interactif avant de corriger un KO du tester (voir la [vue d'ensemble](/comprendre/minishell/vue-ensemble)). L'onglet Essaie montre le cas \`bash -c\`.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'modulo', texte: 'Un status sur 8 bits' },
    {
      type: 'texte',
      texte: `Chaque \`bash -c\` lance un bash qui quitte tout de suite, et le \`echo $?\` qui suit lit son exit status. Tu peux le taper dans ton shell sans risque. Devine les trois nombres.`,
    },
    {
      type: 'prediction',
      id: 'exit-modulo',
      terminal: 'bash',
      commande: "bash -c 'exit 300'; echo $?; bash -c 'exit -1'; echo $?; bash -c 'exit 256'; echo $?",
      placeholder: 'Trois nombres',
      sortie: '44\n255\n0',
      surligner: ['44', '255', '0'],
      explication: `Le parent ne reçoit que les 8 bits de poids faible du status${N}: une valeur entre 0 et 255, soit \`n\` modulo 256. 300 donne 44, −1 donne 255, 256 donne 0, comme un succès. La page [Exit status](/comprendre/minishell/exit-status) montre comment ce nombre arrive dans \`$?\`.`,
      verif: { commande: "bash -c 'exit 300'; echo $?; bash -c 'exit -1'; echo $?; bash -c 'exit 256'; echo $?", attendu: '(?<![\\s\\S])44\\n255\\n0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'non-interactif', texte: 'exit 1 2 sans terminal' },
    {
      type: 'texte',
      texte: `Même \`exit 1 2 || echo after\`, mais dans un \`bash -c\`. \`after\` s'affiche-t-il${N}? Et que vaut \`$?\`${N}?`,
    },
    {
      type: 'prediction',
      id: 'exit-trop-c',
      terminal: 'bash',
      commande: "bash -c 'exit 1 2 || echo after'; echo $?",
      placeholder: `after${N}? Puis le status`,
      sortie: ['bash: line 1: exit: too many arguments', '1'].join('\n'),
      surligner: ['1'],
      explication: `Pas de \`after\`, et le status vaut 1. Bash a abandonné le reste de la chaîne, comme il abandonne le reste de la ligne dans un terminal. La chaîne était tout ce qu'il avait à faire${N}: il se termine. En \`bash -c\` (minitester, minishell_test), on voit donc un shell qui sort avec 1, là où bash interactif reste ouvert. Si les commandes arrivent sur stdin, comme avec le tester de LeaYeh, la ligne suivante s'exécute${N}: essaie \`printf 'exit 1 2\\necho after\\n' | bash\`, qui affiche \`after\`. Le début du message change selon ta version de bash (\`bash: line 1:\`, ou \`bash: line 0:\` avec le bash 3.2 de macOS)${N}; la suite est la même.`,
      verif: { commande: "bash -c 'exit 1 2 || echo after'; echo $?", attendu: '(?<![\\s\\S])(?![\\s\\S]*after)1\\n[\\s\\S]*exit: too many arguments\\s*(?![\\s\\S])' },
    },
  ],
  verifie: [
    {
      question: `Après \`export B\`, sans valeur, \`B\` apparaît-elle dans la sortie de \`env\`${N}?`,
      options: ['Oui, avec une valeur vide', 'Non, seulement dans `export`', 'Oui, sous la forme `B`'],
      bonne: 1,
      explication: `L'environnement ne contient que des chaînes \`NOM=valeur\`. \`B\` n'a pas de \`=\`${N}: elle n'apparaît que dans la sortie de \`export\`. Avec \`export B=\`, elle serait dans \`env\`, avec une valeur vide.`,
      revoir: 'environnement',
    },
    {
      question: `Pourquoi \`cd\` doit-il tourner dans le process du shell, sans \`fork\`${N}?`,
      options: ['Parce que `chdir` est interdit dans un child', `Parce que le répertoire courant est un attribut du process${N}: un child ne change que le sien`, 'Pour aller plus vite'],
      bonne: 1,
      explication: `Le child change son propre répertoire courant, puis se termine${N}: le shell n'a pas bougé. C'est ce que montre \`cd /tmp | true\`.`,
      revoir: 'dans-le-shell',
    },
    {
      question: `\`export TE-ST=1\`${N}: que fait bash${N}?`,
      options: ["Il exporte `TE-ST` avec la valeur 1", 'Il affiche `not a valid identifier` et rend 1', 'Il exporte `TE` avec la valeur `ST=1`'],
      bonne: 1,
      explication: `\`-\` n'est pas permis dans un nom de variable${N}: seulement des lettres, des chiffres et \`_\`, sans chiffre au début.`,
      revoir: 'identifiants',
    },
    {
      question: `\`exit 256\` dans un \`bash -c\`${N}: quel exit status reçoit le parent${N}?`,
      options: ['256', '255', '0'],
      bonne: 2,
      explication: `Le parent ne reçoit que 8 bits${N}: 256 modulo 256 vaut 0.`,
      revoir: 'exit',
    },
    {
      question: `Dans bash interactif, tu tapes \`exit 1 2\`. Que se passe-t-il${N}?`,
      options: ['Le shell quitte avec le status 1', "Le shell affiche une erreur et reste ouvert, `$?` vaut 1", 'Le shell quitte avec le status 2'],
      bonne: 1,
      explication: `\`too many arguments\` est une erreur du builtin${N}: en interactif, bash reste ouvert. C'est \`exit abc\` qui quitte, avec 2.`,
      revoir: 'exit',
    },
  ],
  defi: `Ton correcteur te demande que \`cd\` sans argument aille dans \`$HOME\`, et affiche \`cd: HOME not set\` avec l'exit status 1 quand \`HOME\` n'existe pas. C'est hors sujet, donc une vraie modification. Où ton code lit-il les variables, et combien de lignes faut-il changer${N}? Fais-le sans IA, puis compare avec \`unset HOME; cd; echo $?\` dans un \`bash\` lancé exprès, que tu quittes ensuite avec \`exit\`.`,
  precedent: { slug: 'parsing', titre: `Parsing${N}: lexer, quotes et expansion` },
  suivant: { slug: 'exit-status', titre: 'Exit status' },
}
