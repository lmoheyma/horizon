// Page « Processes, fork et wait » : matiere dans docs/ressources/minishell-carte.md, concept 1.
// Les sorties sont celles de bash sur Linux ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

export const processes: DocsPage = {
  projet: 'minishell',
  slug: 'processes',
  titre: 'Processes, fork et wait',
  intro: `Après cette page, tu sauras ce que fait ton shell entre deux prompts${N}: créer des processes avec \`fork\`, les attendre avec \`wait\`, et pourquoi \`cd\` lancé dans un child ne sert à rien.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  mans: ['man 2 fork', 'man 2 wait', 'man 7 credentials'],
  comprendre: [
    { type: 'titre', id: 'pid', texte: 'Un process, un PID, un parent' },
    {
      type: 'texte',
      texte: `Un process est un programme en train de tourner. Le kernel lui donne un numéro, le **PID**, et retient qui l'a créé${N}: son parent, dont le numéro est le **PPID**. Ton shell est un process comme les autres. Toutes les commandes de cette page sont pour bash${N}: si ton terminal ouvre zsh, tape d'abord \`bash\`.`,
    },
    {
      type: 'texte',
      texte: `\`$$\` vaut le PID du shell. \`$BASHPID\` vaut le PID du process bash qui l'évalue. Les parenthèses font tourner une commande dans un **subshell**. Note ce que tu attends sur chaque ligne, puis lance.`,
    },
    {
      type: 'prediction',
      id: 'bashpid',
      terminal: 'bash',
      commande: 'echo $$ $BASHPID; ( echo $$ $BASHPID )',
      placeholder: `Deux lignes de deux nombres${N}: lesquels sont égaux${N}?`,
      sortie: '7 7\n7 8',
      surligner: ['7 8'],
      explication: `Sur la première ligne, les deux valent le PID de ton shell. Sur la seconde, \`$BASHPID\` a changé${N}: les parenthèses tournent dans **un autre process**, un child créé par \`fork\`. \`$$\`, lui, n'a pas bougé${N}: par définition, il vaut le PID du shell dans lequel tu as tapé la commande, même dans un subshell (section Special Parameters de \`man bash\`). C'est \`$BASHPID\` qui donne le vrai process. Tes numéros seront plus grands (ces sorties viennent d'un conteneur, d'où les petits numéros). Lance-la au cluster${N}: sous macOS, \`/bin/bash\` est en 3.2 et ne connaît pas \`$BASHPID\`, qui reste vide.`,
      verif: { commande: 'echo $$ $BASHPID; ( echo $$ $BASHPID )', attendu: '(?<![\\s\\S])(\\d+) \\1\\n\\1 (?!\\1\\b)\\d+\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'fork', texte: `fork${N}: un appel, deux retours` },
    {
      type: 'texte',
      texte: `\`fork\` crée une copie du process qui l'appelle. Après l'appel, **deux** processes exécutent la suite du même code${N}: le parent et le child. Pour ton code, la différence qui compte, c'est la valeur que \`fork\` leur rend. C'est elle qui permet à ton code de savoir dans quel process il se trouve.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** La section RETURN VALUE de \`man 2 fork\` dit ce que reçoit le child, ce que reçoit le parent, et ce qui arrive quand \`fork\` échoue. Ton minishell doit gérer les trois cas. Lis aussi la liste des attributs que le child **n'hérite pas**, dans DESCRIPTION.`,
    },
    { type: 'commande', terminal: 'bash', commande: 'man 2 fork' },

    { type: 'titre', id: 'copie', texte: 'Une copie, pas un partage' },
    {
      type: 'texte',
      texte: `Après \`fork\`, la mémoire du child est une **copie** de celle du parent. Une variable modifiée dans le child ne change pas chez le parent, et elle disparaît quand le child se termine. Le répertoire courant et l'environnement sont aussi des attributs du process. Bash lance chaque commande d'un pipeline dans un child${N}: devine ce qui reste de \`cd\` et de \`export\` quand ils sont dans un pipe.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'cd dans un pipe',
          texte: `On part de \`/usr\`, puis on fait \`cd /tmp\` à gauche d'un pipe.`,
          prediction: {
            id: 'cd-pipe',
            terminal: 'bash',
            commande: 'cd /usr; cd /tmp | true; pwd',
            placeholder: "Ce qu'affiche pwd",
            sortie: '/usr',
            surligner: ['/usr'],
            explication: `\`cd /tmp\` a bien changé de répertoire, mais dans un child. Le child s'est terminé, et son répertoire courant avec lui. Le shell, lui, est resté dans \`/usr\`.`,
            verif: { commande: 'cd /usr; cd /tmp | true; pwd', attendu: '(?<![\\s\\S])/usr\\s*(?![\\s\\S])' },
          },
        },
        {
          titre: 'export dans un pipe',
          texte: `Même question avec une variable.`,
          prediction: {
            id: 'export-pipe',
            terminal: 'bash',
            commande: 'export Z=1 | true; echo "[$Z]"',
            placeholder: "Ce qu'affiche echo",
            sortie: '[]',
            surligner: ['[]'],
            explication: `\`Z\` a été créée dans l'environnement du child, puis a disparu avec lui. Le shell ne l'a jamais vue.`,
            verif: { commande: 'export Z=1 | true; echo "[$Z]"', attendu: '(?<![\\s\\S])\\[\\]\\s*(?![\\s\\S])' },
          },
        },
      ],
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `C'est la raison d'être de certains builtins. \`cd\`, \`export\`, \`unset\` et \`exit\` doivent changer **le shell lui-même**${N}: lancés seuls, ils tournent dans le process de ton minishell, sans \`fork\`. Dans un pipeline, bash les lance quand même dans un child, et tu viens de voir le résultat. Bash est la référence du sujet${N}: fais pareil.`,
    },
    {
      type: 'texte',
      texte: `Le child reçoit aussi une copie de la **table des file descriptors**. Ces copies pointent vers les mêmes fichiers ouverts que celles du parent${N}: c'est ce qui rend possibles les [pipes](/comprendre/minishell/pipes) et les redirections. Pour voir \`fork\` et \`wait\` expliqués pas à pas, avec des exercices${N}: [OSTEP, «${N}Interlude: Process API${N}»](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-api.pdf). En français${N}: [codequoi, «${N}Créer et tuer des processus fils en C${N}»](https://www.codequoi.com/creer-et-tuer-des-processus-fils-en-c/).`,
    },

    { type: 'titre', id: 'wait', texte: 'Attendre ses children' },
    {
      type: 'texte',
      texte: `Quand un child se termine, il ne disparaît pas tout de suite. Le kernel garde son exit status jusqu'à ce que le parent le récupère avec \`wait\` ou \`waitpid\`. Entre les deux, le child est un **zombie**${N}: il ne tourne plus, mais il occupe encore une entrée dans la table des processes. Un shell qui n'attend pas ses children en accumule.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Lance un child en arrière-plan',
          texte: `Le \`&\` rend la main tout de suite. Bash affiche le numéro du job et le PID du child${N}: c'est la valeur que \`fork\` a rendue au parent.`,
          commande: { terminal: 'bash', commande: 'sleep 100 &' },
        },
        {
          titre: 'Regarde qui est le parent',
          texte: `Avant de lancer, devine le PPID de \`sleep\`.`,
          prediction: {
            id: 'ps-ppid',
            terminal: 'bash',
            commande: 'ps -o pid,ppid,stat,cmd',
            placeholder: 'Le PPID de sleep vaut…',
            sortie: ['  PID  PPID STAT CMD', '    8     7 S    bash', '    9     8 S    sleep 100', '   10     8 R+   ps -o pid,ppid,stat,cmd'].join('\n'),
            surligner: ['    9     8 S    sleep 100'],
            explication: `Le PPID de \`sleep\` est le PID de ton bash${N}: c'est lui qui a fait le \`fork\`. \`ps\` aussi est un child de bash, lancé au premier plan (le \`+\` de \`R+\`). Tes numéros, et les lignes au-dessus de bash, seront différents${N}: si tu as tapé \`bash\` depuis zsh, une ligne \`zsh\` apparaît au-dessus. Lance-la au cluster${N}: sous macOS, \`ps\` ne connaît pas \`cmd\`, remplace-le par \`command\`. Termine avec \`kill %1\`.`,
            verif: null,
            noteVerif: 'interactif (job en arrière-plan dans un bash interactif), vérifié à la main dans le conteneur du banc avec script -qc "bash --posix -i"',
          },
        },
      ],
    },
    {
      type: 'texte',
      texte: `\`waitpid\` te rend un **status brut**, un entier qui encode deux cas${N}: le child a appelé \`exit\`, ou il a été tué par un signal. On ne le lit pas directement, on le décode avec les macros \`WIFEXITED\`, \`WEXITSTATUS\`, \`WIFSIGNALED\` et \`WTERMSIG\`. Elles sont décrites dans \`man 2 wait\`, et la page [Exit status](/comprendre/minishell/exit-status) montre ce que bash en fait dans \`$?\`.`,
    },
    { type: 'commande', terminal: 'bash', commande: 'man 2 wait' },

    { type: 'titre', id: 'parallele', texte: 'Un pipeline tourne en parallèle' },
    {
      type: 'texte',
      texte: `Dans un pipeline, le shell lance **toutes** les commandes, puis attend **toutes** les commandes. Il n'attend pas la première avant de lancer la deuxième. \`time\` mesure la durée d'une commande, et \`TIMEFORMAT=%R\` lui fait afficher seulement le temps réel, en secondes.`,
    },
    {
      type: 'prediction',
      id: 'time-pipe',
      terminal: 'bash',
      commande: 'TIMEFORMAT=%R; time (sleep 1 | sleep 1)',
      placeholder: `Combien de secondes${N}?`,
      sortie: '1.004',
      surligner: ['1.004'],
      explication: `Environ une seconde, pas deux${N}: les deux \`sleep\` tournent en même temps, chacun dans son process. Si ton minishell met deux secondes, il attend chaque commande avant de lancer la suivante. Avec \`cat | cat | ls\`, il bloquerait alors pour de bon, comme le montre la page [pipes](/comprendre/minishell/pipes).`,
      verif: { commande: 'TIMEFORMAT=%R; time (sleep 1 | sleep 1)', attendu: '(?<![\\s\\S])1\\.\\d+\\s*(?![\\s\\S])' },
    },
  ],
  essaie: [
    { type: 'titre', id: 'zombie', texte: 'Fabrique un zombie' },
    {
      type: 'texte',
      texte: `Dans les parenthèses, \`sleep 1 &\` crée un child, puis \`exec sleep 30\` remplace le subshell par un \`sleep\`, qui n'appellera jamais \`wait\`. Deux secondes plus tard, que montre \`ps\` pour le \`sleep 1\`${N}?`,
    },
    {
      type: 'prediction',
      id: 'zombie-ps',
      terminal: 'bash',
      commande: '(sleep 1 & exec sleep 30) & sleep 2; ps -o pid,ppid,stat,cmd',
      placeholder: 'La ligne du sleep 1',
      sortie: [
        '[2] 11',
        '[1]   Terminated              sleep 100',
        '  PID  PPID STAT CMD',
        '    8     7 S    bash',
        '   11     8 S    sleep 30',
        '   12    11 Z    [sleep] <defunct>',
        '   14     8 R+   ps -o pid,ppid,stat,cmd',
      ].join('\n'),
      surligner: ['Z    [sleep] <defunct>'],
      explication: `Bash affiche d'abord le job lancé en arrière-plan (\`[2] 11\`), puis, avant le prompt suivant, les jobs qui se sont terminés entre-temps (\`Done\`, \`Terminated\`)${N}: ici le \`sleep 100\` tué par \`kill %1\` plus haut. Si tu n'as pas suivi cet ordre, tu verras \`[1]\` et pas de ligne \`Terminated\`. Le \`sleep 1\` est fini, mais son parent, le \`sleep 30\`, ne l'a pas attendu${N}: il reste en état \`Z\`, marqué \`<defunct>\`. Il disparaîtra quand son parent mourra${N}: un orphelin est adopté par un autre process, souvent le PID 1, qui l'attend. Ton minishell, lui, tourne longtemps${N}: chaque child qu'il oublie d'attendre reste zombie jusqu'à sa sortie. Lance-la au cluster${N}: sous macOS, remplace \`cmd\` par \`command\`.`,
      verif: { commande: '(sleep 1 & exec sleep 5) & sleep 2; ps -o pid,ppid,stat,cmd', attendu: 'Z\\s+\\[sleep\\] <defunct>' },
    },

    { type: 'titre', id: 'attend-tout', texte: 'Le shell attend tout le monde' },
    {
      type: 'texte',
      texte: `\`echo\` finit tout de suite, \`sleep 2\` dure deux secondes. Quand \`fini\` s'affiche-t-il, et combien de temps avant que le shell rende la main${N}?`,
    },
    {
      type: 'prediction',
      id: 'time-echo',
      terminal: 'bash',
      commande: 'TIMEFORMAT=%R; time (sleep 2 | echo fini)',
      placeholder: "Ce qui s'affiche, et la durée",
      sortie: 'fini\n2.004',
      surligner: ['2.004'],
      explication: `\`fini\` s'affiche tout de suite, mais la commande dure deux secondes${N}: le shell attend aussi \`sleep\`, même si \`echo\`, la dernière commande, est fini depuis longtemps. Ton minishell doit attendre chaque child du pipeline, pas seulement le dernier.`,
      verif: { commande: 'TIMEFORMAT=%R; time (sleep 2 | echo fini)', attendu: '(?<![\\s\\S])fini\\n2\\.\\d+\\s*(?![\\s\\S])' },
    },
  ],
  verifie: [
    {
      question: `Après \`fork\`, le child modifie une variable globale. Le parent voit-il la nouvelle valeur${N}?`,
      options: ['Oui, les variables globales sont partagées', 'Non, le child a sa propre copie de la mémoire', 'Oui, mais seulement après `wait`'],
      bonne: 1,
      explication: `\`fork\` copie toute la mémoire du parent. Ce que le child modifie reste dans sa copie et disparaît avec lui.`,
      revoir: 'copie',
    },
    {
      question: `Pourquoi \`cd\` doit-il tourner dans le process du shell, et pas dans un child${N}?`,
      options: [
        "Parce que `execve` ne trouve pas `cd` dans le PATH",
        `Parce que le répertoire courant est un attribut du process${N}: changé dans un child, il disparaît avec lui`,
        'Parce que `fork` est interdit pour les builtins',
      ],
      bonne: 1,
      explication: `\`cd /usr; cd /tmp | true; pwd\` affiche \`/usr\`${N}: le \`cd\` du child n'a rien changé pour le shell.`,
      revoir: 'copie',
    },
    {
      question: `Que devient un child terminé que le parent n'a jamais attendu${N}?`,
      options: ['Il disparaît tout de suite', "Un zombie, jusqu'à ce que son parent appelle `wait` ou `waitpid`", 'Il continue de tourner en arrière-plan'],
      bonne: 1,
      explication: `Le kernel garde son entrée et son exit status tant que le parent ne les a pas récupérés. \`ps\` le montre en état \`Z\`, \`<defunct>\`.`,
      revoir: 'wait',
    },
    {
      question: `Combien de temps dure à peu près \`sleep 1 | sleep 1\`${N}?`,
      options: ['1 seconde', '2 secondes', '0 seconde'],
      bonne: 0,
      explication: `Les deux commandes tournent en même temps, chacune dans son process, et le shell les attend toutes les deux.`,
      revoir: 'parallele',
    },
    {
      question: `Dans le child, que rend \`fork\`${N}?`,
      options: ['Le PID du parent', 'Le PID du child', '0'],
      bonne: 2,
      explication: `C'est écrit dans la section RETURN VALUE de \`man 2 fork\`. Le parent, lui, reçoit le PID du child.`,
      revoir: 'fork',
    },
  ],
  defi: `Ton correcteur te demande de faire afficher par ton minishell, pour chaque child qu'il lance, une ligne avec son PID, puis une autre avec son status quand il se termine. Où se trouvent ces deux informations dans ton code, et combien de lignes faut-il ajouter${N}? Fais-le sans IA, puis compare l'ordre des lignes avec \`sleep 1 | echo fini\`.`,
  precedent: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  suivant: { slug: 'execve', titre: 'execve et la recherche dans le PATH' },
}
