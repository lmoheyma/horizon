// Page « Vue d'ensemble » : matiere dans docs/ressources/minishell-carte.md, sections 1.0 a 1.4 et 2.1 a 2.3.
// Les sorties sont celles de bash sur Linux ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
import type { DocsPage } from '../../../partage/docs.js'

const N = '\u00a0' // espace insecable avant : ; ? ! » et apres «

export const vueEnsemble: DocsPage = {
  projet: 'minishell',
  slug: 'vue-ensemble',
  titre: "Vue d'ensemble",
  intro: `Après cette page, tu sauras ce que ton minishell doit faire, avec quelles fonctions, ce que le sujet 10.0 attend de toi sur l'IA, et dans quel ordre lire les concepts.`,
  duree: '10 min avec les tests',
  prerequis: null,
  mans: ['man 1 bash', 'man 3 readline'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que ton shell doit faire' },
    {
      type: 'texte',
      texte: `Ton minishell affiche un **prompt**, lit une ligne avec \`readline\`, la garde dans l'**history**, puis l'exécute. Il trouve l'exécutable par la variable \`PATH\` ou par un chemin relatif ou absolu. Il gère les quotes \`'\` et \`"\`, les redirections \`<\`, \`>\`, \`<<\` et \`>>\`, les pipes \`|\`, l'expansion de \`$VAR\` et de \`$?\`, et ctrl-C, ctrl-D et ctrl-\\ comme bash. Il a sept builtins${N}: \`echo\` avec \`-n\`, \`cd\` avec un chemin relatif ou absolu, \`pwd\`, \`export\`, \`unset\`, \`env\` sans option ni argument, et \`exit\`, sans autre option.`,
    },
    {
      type: 'texte',
      texte: `Avant d'écrire du code, regarde lesquels de ces noms sont déjà des builtins dans bash, et lesquels sont des programmes à part. Toutes les commandes de cette page sont pour bash${N}: si ton terminal ouvre zsh, tape d'abord \`bash\`.`,
    },
    {
      type: 'prediction',
      id: 'type-builtins',
      terminal: 'bash',
      commande: 'type echo cd pwd export unset env exit ls',
      placeholder: `Builtin ou programme, pour chacun${N}?`,
      sortie: [
        'echo is a shell builtin',
        'cd is a shell builtin',
        'pwd is a shell builtin',
        'export is a shell builtin',
        'unset is a shell builtin',
        'env is /usr/bin/env',
        'exit is a shell builtin',
        'ls is /usr/bin/ls',
      ].join('\n'),
      surligner: ['env is /usr/bin/env', 'ls is /usr/bin/ls'],
      explication: `Dans bash, \`env\` est un programme comme \`ls\`. Le sujet te demande pourtant de l'écrire en builtin. Pour tout le reste, \`execve\` lance un programme trouvé dans le \`PATH\`. Au cluster, le \`.bashrc\` d'Ubuntu définit un alias${N}: tu verras sans doute \`ls is aliased to\` suivi de \`ls --color=auto\`, ou \`ls is hashed (/usr/bin/ls)\` si tu as déjà lancé \`ls\`. Dans les deux cas, \`ls\` reste un programme externe. En mode \`bash --posix\`, celui du tester de LeaYeh, bash écrit «${N}special shell builtin${N}» pour \`export\`, \`unset\` et \`exit\`${N}: même chose, autre libellé.`,
      verif: { commande: 'type echo cd pwd export unset env exit ls', attendu: '(?<![\\s\\S])echo is a shell builtin\\ncd is a shell builtin\\npwd is a shell builtin\\nexport is a (special )?shell builtin\\nunset is a (special )?shell builtin\\nenv is /\\S*env\\nexit is a (special )?shell builtin\\nls is /\\S*ls\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Deux règles cadrent tout le projet. D'abord, **au plus une variable globale**, et elle ne porte que le numéro du signal reçu${N}: le correcteur te demandera combien tu en as, et pourquoi. Ensuite, **bash est la référence**${N}: en cas de doute sur un comportement, lance la commande dans bash et compare. Les règles communes s'appliquent aussi${N}: aucun crash, aucun leak dans ton code (ceux de \`readline\` sont tolérés), un Makefile sans relink.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Ce qui n'est pas demandé n'est pas requis. Le sujet exclut \`\\\` et \`;\`, et te dit de ne pas interpréter les quotes non fermées. \`cd\` sans argument, \`cd -\` et \`~\` sont **hors sujet**${N}: le sujet ne demande que des chemins relatifs ou absolus. Tu peux les faire, mais sache que ce n'est pas exigé.`,
    },
    {
      type: 'texte',
      texte: `Pour voir en une page les étapes que suit un shell, de la lecture de la ligne à l'attente des commandes${N}: [GNU Bash Manual, «${N}Shell Operation${N}»](https://www.gnu.org/software/bash/manual/html_node/Shell-Operation.html). Si «${N}terminal${N}» et «${N}shell${N}» se confondent encore pour toi, commence par [codequoi, «${N}Différence entre terminal, console et shell${N}»](https://www.codequoi.com/difference-entre-terminal-console-et-shell/).`,
    },

    { type: 'titre', id: 'fonctions', texte: 'Les fonctions autorisées' },
    {
      type: 'texte',
      texte: `La liste du sujet 10.0 est la même, mot pour mot, que celle de la 7.1. Tu as aussi ta libft. La voici, rangée par usage${N}:`,
    },
    {
      type: 'texte',
      texte: `**Lire la ligne**${N}: \`readline\`, \`rl_clear_history\`, \`rl_on_new_line\`, \`rl_replace_line\`, \`rl_redisplay\`, \`add_history\`. **Écrire et allouer**${N}: \`printf\`, \`malloc\`, \`free\`, \`write\`. **Fichiers**${N}: \`access\`, \`open\`, \`read\`, \`close\`, \`stat\`, \`lstat\`, \`fstat\`, \`unlink\`.`,
    },
    {
      type: 'texte',
      texte: `**Processes**${N}: \`fork\`, \`execve\`, \`wait\`, \`waitpid\`, \`wait3\`, \`wait4\`, \`kill\`, \`exit\`. **File descriptors**${N}: \`dup\`, \`dup2\`, \`pipe\`. **Signals**${N}: \`signal\`, \`sigaction\`, \`sigemptyset\`, \`sigaddset\`.`,
    },
    {
      type: 'texte',
      texte: `**Répertoires**${N}: \`getcwd\`, \`chdir\`, \`opendir\`, \`readdir\`, \`closedir\`. **Erreurs**${N}: \`strerror\`, \`perror\`. **Environnement**${N}: \`getenv\`. **Terminal**${N}: \`isatty\`, \`ttyname\`, \`ttyslot\`, \`ioctl\`, \`tcsetattr\`, \`tcgetattr\`, \`tgetent\`, \`tgetflag\`, \`tgetnum\`, \`tgetstr\`, \`tgoto\`, \`tputs\`.`,
    },
    {
      type: 'texte',
      texte: `Ce que la liste ne contient pas compte aussi${N}: ni \`lex\` ni \`yacc\`, donc tu écris ton parser toi-même. \`opendir\` et \`readdir\` servent sans doute au wildcard du bonus, \`unlink\` aux fichiers temporaires d'un heredoc.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man** de chaque fonction avant de t'en servir, au moins les sections DESCRIPTION et RETURN VALUE. Pour \`readline\`, lis aussi le manuel de la bibliothèque, qui décrit \`rl_on_new_line\`, \`rl_replace_line\` et \`rl_redisplay\`${N}: [GNU Readline manual](https://tiswww.case.edu/php/chet/readline/readline.html).`,
    },
    { type: 'commande', terminal: 'bash', commande: 'man 3 readline' },

    { type: 'titre', id: 'v10', texte: 'Ce que le sujet 10.0 a changé' },
    {
      type: 'texte',
      texte: `La partie obligatoire, les builtins et le bonus n'ont pas bougé. Trois chapitres sont nouveaux, et ils changent la façon dont tu dois travailler.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `**Chapitre III, AI Instructions.** L'IA est permise pour les tâches répétitives, mais «${N}Only use AI-generated content that you fully understand and can take responsibility for${N}». L'exemple d'échec du sujet${N}: du code de pipes généré par une IA, que l'étudiant ne sait pas expliquer en soutenance. Projet raté. Le sujet pousse plutôt le peer learning${N}: demande à un autre étudiant.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Chapitre V, Readme Requirements.** Un \`README.md\` en anglais. Première ligne en italique, avec tes logins et ceux de ton binôme. Puis les sections Description, Instructions et **Resources**. Resources liste tes références et **décrit comment tu as utilisé l'IA**${N}: pour quelles tâches, sur quelles parties du projet.`,
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `**Chapitre VII, modification en soutenance.** Le correcteur peut te demander une petite modification de ton code${N}: un comportement, quelques lignes, une petite fonctionnalité, à faire en quelques minutes. Le but affiché est de vérifier que tu comprends vraiment ton code. Chaque page de concept finit par un défi de ce type${N}: fais-le dans ton minishell, sans IA.`,
    },

    { type: 'titre', id: 'parcours', texte: 'Par où commencer' },
    {
      type: 'texte',
      texte: `Les concepts se lisent dans cet ordre${N}: chacun s'appuie sur les précédents. Tu les retrouves dans le menu, sous la Vue d'ensemble.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Processes, fork et wait', texte: `Ce que fait ton shell entre deux prompts. Tout le reste s'appuie dessus. [Lire la page](/comprendre/minishell/processes).` },
        { titre: 'execve et la recherche dans le PATH', texte: `Comment une ligne tapée devient un programme lancé, et d'où viennent les codes 126 et 127. [Lire la page](/comprendre/minishell/execve).` },
        { titre: 'File descriptors et pipes', texte: `Faire passer la sortie d'une commande à l'entrée de la suivante, sans laisser de fd ouvert. [Lire la page](/comprendre/minishell/pipes).` },
        { titre: 'Redirections et dup2', texte: `\`<\`, \`>\` et \`>>\`${N}: brancher un fichier à la place du terminal. [Lire la page](/comprendre/minishell/redirections).` },
        { titre: 'Heredoc', texte: `\`<<\`${N}: lire l'entrée jusqu'au délimiteur, avant même de lancer la commande. [Lire la page](/comprendre/minishell/heredoc).` },
        { titre: 'Signals et le terminal', texte: `ctrl-C, ctrl-D et ctrl-\\, et la raison d'être de ta variable globale (au plus une). [Lire la page](/comprendre/minishell/signals).` },
        { titre: `Parsing${N}: lexer, quotes et expansion`, texte: `Découper la ligne, respecter les quotes, remplacer \`$VAR\` et \`$?\`. Tu peux le lire en premier si tu commences par le parser${N}: il ne dépend pas des autres. [Lire la page](/comprendre/minishell/parsing).` },
        { titre: "Builtins et l'environnement", texte: `Les sept builtins, et pourquoi \`cd\`, \`export\`, \`unset\` et \`exit\` doivent tourner dans le shell lui-même. [Lire la page](/comprendre/minishell/builtins).` },
        { titre: 'Exit status', texte: `Ce que vaut \`$?\` après un succès, un échec, un signal ou un pipeline. [Lire la page](/comprendre/minishell/exit-status).` },
        { titre: `Bonus${N}: &&, || et wildcard`, texte: `Seulement si la partie obligatoire est parfaite${N}: le bonus n'est évalué qu'à cette condition. [Lire la page](/comprendre/minishell/bonus).` },
      ],
    },

    { type: 'titre', id: 'testers', texte: 'Les testers, et quand t\'en servir' },
    {
      type: 'texte',
      texte: `Des étudiants ont écrit des testers publics. Ils lancent des centaines de commandes dans ton minishell et dans bash, puis comparent. Ils ne donnent aucune solution, sers-t'en **après** avoir réfléchi toi-même${N}: un tester te dit qu'un cas échoue, pas pourquoi.`,
    },
    {
      type: 'texte',
      texte: `Le plus à jour est [42_minishell_tester de LeaYeh](https://github.com/LeaYeh/42_minishell_tester) (tests pour le sujet 7.1, identique à la 10.0 sur ce point). Il compare stdout, stderr et exit code avec \`bash --posix\`, et lance valgrind pour les leaks, y compris dans les children, et pour les **fd leaks** avec \`--track-fds=all\`. Il a aussi des tests sans environnement (\`env -i\`)${N}: là, le but est seulement de ne pas crasher. Il vient de [celui de zstenger93](https://github.com/zstenger93/42_minishell_tester), plus ancien.`,
    },
    {
      type: 'texte',
      texte: `[minitester de mcombeau](https://github.com/mcombeau/minitester-minishell-tester) et [minishell_test de cacharle](https://github.com/cacharle/minishell_test) exigent l'option \`-c\` (et \`;\` pour minitester), qui sortent du sujet. minitester ne teste ni les leaks, ni les signals, ni le heredoc${N}; minishell_test date de 2022.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Les testers comparent avec bash **non interactif**${N}: \`bash --posix\` (commandes sur stdin) pour celui de LeaYeh, \`bash -c\` pour les autres. Ton correcteur, lui, compare avec bash interactif, dans un terminal. Les deux ne sont pas toujours d'accord (\`exit 1 2\` en \`bash -c\` en est un exemple, vu dans la page Builtins). Un KO au tester n'est donc pas toujours une erreur${N}: vérifie dans bash interactif avant de corriger.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'correcteur', texte: 'Tape ce que tapera ton correcteur' },
    {
      type: 'texte',
      texte: `Ces commandes viennent de la feuille de correction. Devine la sortie de bash, puis lance-la. Ton minishell devra afficher la même chose. La fiche complète, sans aucune solution${N}: [feuille de correction (copie publique)](https://wormav.github.io/42_eval/Cursus/Minishell/index.html).`,
    },
    {
      type: 'prediction',
      id: 'expr-status',
      terminal: 'bash',
      commande: '/bin/ls filethatdoesntexist; expr $? + $?',
      placeholder: 'Ce que vaut le résultat de expr',
      sortie: "/bin/ls: cannot access 'filethatdoesntexist': No such file or directory\n4",
      surligner: ['4'],
      explication: `\`ls\` échoue avec l'exit status 2 (voir \`man ls\`, section Exit status). Les deux \`$?\` sont remplacés par 2 **avant** que \`expr\` ne se lance${N}: il calcule 2 + 2. Le sujet n'a pas de \`;\`${N}: dans ton minishell, tape les deux commandes sur deux lignes. Lance-la au cluster${N}: sous macOS, le \`ls\` de BSD sort avec 1, le message change et \`expr\` affiche 2.`,
      verif: { commande: '/bin/ls filethatdoesntexist; expr $? + $?', attendu: '^4\\s*$' },
    },
    {
      type: 'prediction',
      id: 'commande-inconnue',
      terminal: 'bash',
      commande: 'nosuchcmd; echo $?',
      placeholder: "Le message, puis l'exit status",
      sortie: 'bash: nosuchcmd: command not found\n127',
      surligner: ['127'],
      explication: `127${N}: la commande n'a pas été trouvée dans le \`PATH\`. Note le message, il va sur stderr. Avec \`bash -c\`, celui de minitester et minishell_test, bash ajoute \`line 1:\` après \`bash:\`${N}; dans ton terminal, il ne le fait pas. Au cluster, si le paquet \`command-not-found\` est installé, le message peut être différent (il propose un paquet à installer), mais le status reste 127.`,
      verif: { commande: 'nosuchcmd; echo $?', attendu: '^127$[\\s\\S]*nosuchcmd: command not found' },
    },
  ],
  verifie: [
    {
      question: `Combien de variables globales ton minishell peut-il avoir, et pour quoi faire${N}?`,
      options: ['Exactement une, qui garde la ligne lue par `readline`', 'Au plus une, qui ne porte que le numéro du signal reçu', 'Autant que nécessaire, si elles sont `static`'],
      bonne: 1,
      explication: `Au plus une, et elle ne donne accès à rien d'autre qu'au numéro du signal reçu. Le sujet n'en impose pas${N}: «${N}Use at most one global variable${N}». Le correcteur te demandera combien tu en as, et pourquoi.`,
      revoir: 'sujet',
    },
    {
      question: `Que doit contenir la section Resources de ton \`README.md\`${N}?`,
      options: ['Seulement les liens vers les man pages', "Tes références, et comment tu as utilisé l'IA", 'Le nom des testers que tu as passés'],
      bonne: 1,
      explication: `Le chapitre V du sujet 10.0 demande de lister les références et de décrire l'usage de l'IA${N}: pour quelles tâches, sur quelles parties.`,
      revoir: 'v10',
    },
    {
      question: `Un tester marque un cas KO, mais ton minishell fait exactement comme bash dans ton terminal. Pourquoi est-ce possible${N}?`,
      options: ['Le tester compare avec bash non interactif, lancé sans terminal', 'Le tester est forcément faux', 'Ton terminal ne lance pas vraiment bash'],
      bonne: 0,
      explication: `Les testers lancent bash sans terminal (\`bash --posix\` avec les commandes sur stdin pour LeaYeh, \`bash -c\` pour les autres). Certains comportements changent entre ce mode et bash interactif${N}: compare avec celui que ton correcteur utilisera.`,
      revoir: 'testers',
    },
  ],
  defi: `Ton correcteur ouvre un de tes fichiers au hasard, montre une fonction et te demande ce qu'elle fait, ligne par ligne, puis de changer un détail${N}: par exemple, afficher l'exit status de la dernière commande dans le prompt. Choisis toi-même une fonction au hasard dans ton minishell, explique-la à voix haute en deux minutes, puis fais la modification. Sans IA.`,
  precedent: null,
  suivant: { slug: 'processes', titre: 'Processes, fork et wait' },
}
