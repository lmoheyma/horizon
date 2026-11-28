// Page « Exit status » : matiere dans docs/ressources/minishell-carte.md, concept 9.
// Les sorties sont celles de bash sur Linux ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Le verificateur concatene stdout puis stderr : les regex qui melangent les deux ne supposent pas d'ordre.
// Page de synthese : execve (126/127), signals (128 + n, 130 au prompt), parsing (2), builtins (exit, modulo 256)
// et pipes (141) renvoient ici ; on y renvoie a notre tour au lieu de reexpliquer.
import type { DocsPage } from '../../../partage/docs.js'

const N = '\u00a0' // espace insecable avant : ; ? ! » et apres «
const A_LA_MAIN = 'interactif, vérifié à la main dans le conteneur du banc : script -qc "bash --norc --posix -i" /dev/null, commandes envoyées sur stdin ; le prompt bash-5.1# est remplacé par $'

export const exitStatus: DocsPage = {
  projet: 'minishell',
  slug: 'exit-status',
  titre: 'Exit status',
  intro: `Après cette page, tu sauras d'où vient le nombre que bash met dans \`$?\`, ce que valent les valeurs que bash réserve (126, 127, 128 + n…), quelle commande d'un pipeline décide, et quelles lignes changent \`$?\`.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'processes', titre: 'Processes, fork et wait' },
  mans: ['man 2 wait', 'man 7 signal', 'man 1 bash'],
  comprendre: [
    { type: 'titre', id: 'zero', texte: '0, et tout le reste' },
    {
      type: 'texte',
      texte: `Chaque commande se termine avec un **exit status**, un nombre entre 0 et 255. 0 veut dire succès, tout le reste veut dire échec. Le sujet demande que \`$?\` s'expande en «${N}the exit status of the most recently executed foreground pipeline${N}»${N}: le status du dernier pipeline lancé au premier plan. Toutes les commandes de cette page sont pour bash${N}: si ton terminal ouvre zsh, tape d'abord \`bash\`. Devine ce que rend \`ls\` sur un fichier qui n'existe pas.`,
    },
    {
      type: 'prediction',
      id: 'ls-2',
      terminal: 'bash',
      commande: 'ls /nonexistent; echo $?',
      placeholder: '$? vaut…',
      sortie: "ls: cannot access '/nonexistent': No such file or directory\n2",
      surligner: ['2'],
      explication: `2, et pas 1. Au-delà de 0, chaque programme choisit ses valeurs${N}: la section EXIT STATUS de \`man ls\` dit que 2 signifie «${N}serious trouble${N}». Ton shell ne les invente pas, il les transmet. Lance-la au cluster${N}: le \`ls\` de macOS rend 1.`,
      verif: { commande: 'ls /nonexistent; echo $?', attendu: "(?=[\\s\\S]*cannot access '/nonexistent')(?=[\\s\\S]*^2\\s*$)" },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre \`man bash\`, section EXIT STATUS.** Elle tient en une dizaine de lignes et en donne les règles générales. Elle dit aussi que les builtins rendent 2 quand on les utilise mal${N}: c'est le cas de \`exit abc\`. Aussi [sur man7](https://man7.org/linux/man-pages/man1/bash.1.html).`,
    },

    { type: 'titre', id: 'brut', texte: 'Du status brut à $?' },
    {
      type: 'texte',
      texte: `Quand un child se termine, ton shell le récupère avec \`waitpid\` (page [Processes, fork et wait](/comprendre/minishell/processes)). Ce que \`waitpid\` range dans son \`int *wstatus\` n'est **pas** le nombre de \`$?\`${N}: c'est un status brut, qui dit aussi **comment** le child s'est terminé. Deux cas t'intéressent${N}:`,
    },
    {
      type: 'texte',
      texte: `Le child a appelé \`exit\`, ou est sorti de \`main\`${N}: \`WIFEXITED\` est vrai, et \`WEXITSTATUS\` donne le nombre passé à \`exit\`. Le man le précise${N}: seulement ses 8 bits de poids faible, d'où le modulo 256 de \`exit 300\` sur la page [Builtins et l'environnement](/comprendre/minishell/builtins).`,
    },
    {
      type: 'texte',
      texte: `Le child a été tué par un signal${N}: \`WIFSIGNALED\` est vrai, et \`WTERMSIG\` donne le numéro du signal. Il n'a jamais appelé \`exit\`, il n'a donc pas d'exit status à lui. Bash met alors **128 + le numéro du signal** dans \`$?\`.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre \`man 2 wait\`**, section DESCRIPTION, au paragraphe qui commence par «${N}If wstatus is not NULL${N}». Les quatre macros de cette page y sont décrites, avec ce qu'elles demandent avant d'être appelées. Ne lis pas les bits du status toi-même${N}: passe par les macros. En français, avec des exemples${N}: [codequoi, «${N}Créer et tuer des processus fils en C${N}»](https://www.codequoi.com/creer-et-tuer-des-processus-fils-en-c/).`,
    },
    { type: 'commande', terminal: 'bash', commande: 'man 2 wait' },
    {
      type: 'texte',
      texte: `Vérifie la règle avec un signal que tu n'as pas encore vu. \`sh\` s'envoie SIGSEGV, le signal d'un segfault. Cherche son numéro dans \`man 7 signal\`, puis devine \`$?\`.`,
    },
    {
      type: 'prediction',
      id: 'segv',
      terminal: 'bash',
      commande: `sh -c 'kill -SEGV $$'; echo $?`,
      placeholder: '$? vaut…',
      sortie: 'Segmentation fault\n139',
      surligner: ['139'],
      explication: `SIGSEGV porte le numéro 11${N}: 128 + 11 = 139. Bash annonce la mort du child (\`Segmentation fault\`), puis met 139 dans \`$?\`. Selon le réglage \`ulimit -c\` du poste, il peut ajouter \`(core dumped)\`. Le message n'apparaît qu'en interactif${N}: \`bash -c\` affiche seulement \`139\`. Sous macOS, le vieux bash 3.2 écrit \`Segmentation fault: 11\`. Les cas de ctrl-C (130) et ctrl-\\ (131) sont sur la page [Signals et le terminal](/comprendre/minishell/signals).`,
      verif: { commande: `sh -c 'kill -SEGV $$'; echo $?`, attendu: '(?<![\\s\\S])(Segmentation fault\\s*)?139\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'table', texte: 'Les valeurs que bash réserve' },
    {
      type: 'texte',
      texte: `Certaines valeurs ne viennent pas du programme lancé, mais de bash lui-même. Chacune est expliquée sur sa page${N}; voici la liste complète.`,
    },
    {
      type: 'texte',
      texte: `**127**${N}: la commande est introuvable, ou le chemin donné n'existe pas. Rien n'a pu être lancé. Voir [execve et la recherche dans le PATH](/comprendre/minishell/execve).`,
    },
    {
      type: 'texte',
      texte: `**126**${N}: la commande est trouvée, mais on ne peut pas la lancer (pas le droit d'exécution, ou c'est un répertoire). Même page.`,
    },
    {
      type: 'texte',
      texte: `**128 + n**${N}: la commande est morte du signal n. 130 pour SIGINT (ctrl-C), 131 pour SIGQUIT (ctrl-\\), 141 pour SIGPIPE. Voir [Signals et le terminal](/comprendre/minishell/signals) et [File descriptors et pipes](/comprendre/minishell/pipes).`,
    },
    {
      type: 'texte',
      texte: `**2**${N}: une erreur de syntaxe, comme \`| ls\` ou \`echo hi >\`. Rien n'est exécuté. Voir [Parsing](/comprendre/minishell/parsing).`,
    },
    {
      type: 'texte',
      texte: `**1**${N}: une redirection qui échoue, comme \`cat < nofile\`. La commande ne tourne pas. Voir [Redirections et dup2](/comprendre/minishell/redirections).`,
    },
    {
      type: 'texte',
      texte: `**Les builtins**${N}: 0 en cas de succès, 1 le plus souvent en cas d'erreur (\`cd\` vers un répertoire absent, \`export 1A=x\`). \`exit abc\` rend 2, et \`exit n\` rend \`n\` modulo 256. Voir [Builtins et l'environnement](/comprendre/minishell/builtins).`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `**1 et 2 ne sont pas réservés.** \`ls\` rend 2 quand un fichier manque, \`grep\` rend 1 quand il ne trouve rien. Si \`$?\` vaut 2, ce n'est pas forcément une erreur de syntaxe${N}: regarde qui a parlé. 126, 127 et les valeurs au-dessus de 128, en revanche, sont des conventions du shell.`,
    },

    { type: 'titre', id: 'pipeline', texte: "Le status d'un pipeline" },
    {
      type: 'texte',
      texte: `Un pipeline lance plusieurs commandes, mais \`$?\` ne contient qu'un nombre. Lequel${N}? Devine les deux.`,
    },
    {
      type: 'prediction',
      id: 'false-true',
      terminal: 'bash',
      commande: 'false | true; echo $?; true | false; echo $?',
      placeholder: 'Deux nombres',
      sortie: '0\n1',
      surligner: ['0', '1'],
      explication: `C'est la **dernière** commande du pipeline qui décide${N}: \`true\` rend 0, \`false\` rend 1, quelle que soit la commande d'avant. C'est écrit dans la section Pipelines de \`man bash\`${N}: «${N}the exit status of the last command${N}». L'option \`pipefail\` change cette règle${N}; elle n'est pas au sujet.`,
      verif: { commande: 'false | true; echo $?; true | false; echo $?', attendu: '(?<![\\s\\S])0\\n1\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Et quand une commande du pipeline meurt d'un signal${N}? \`sh\` s'envoie SIGTERM, le signal 15.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Le signal tue la dernière commande',
          texte: `\`sh\` est à droite du pipe. Devine \`$?\`.`,
          prediction: {
            id: 'term-derniere',
            terminal: 'bash',
            commande: `true | sh -c 'kill -TERM $$'; echo $?`,
            placeholder: '$? vaut…',
            sortie: 'Terminated\n143',
            surligner: ['Terminated', '143'],
            explication: `128 + 15 = 143. La dernière commande est morte d'un signal${N}: son status brut passe par \`WIFSIGNALED\` et \`WTERMSIG\`, et le pipeline prend son status, 143. Comme pour \`Segmentation fault\`, la ligne \`Terminated\` n'apparaît qu'en interactif.`,
            verif: { commande: `true | sh -c 'kill -TERM $$'; echo $?`, attendu: '(?<![\\s\\S])(Terminated\\s*)?143\\s*(?![\\s\\S])' },
          },
        },
        {
          titre: 'Le même signal, à gauche',
          texte: `On échange les deux commandes. Devine \`$?\`, et si \`Terminated\` s'affiche.`,
          prediction: {
            id: 'term-premiere',
            terminal: 'bash',
            commande: `sh -c 'kill -TERM $$' | true; echo $?`,
            placeholder: '$? vaut…',
            sortie: '0',
            surligner: ['0'],
            explication: `0, et pas de \`Terminated\`${N}: bash ne regarde que la dernière commande, \`true\`. Le 143 a bien existé, mais seulement comme status de \`sh\`, que \`$?\` ne montre pas. Ton minishell attend pourtant **toutes** les commandes du pipeline (page [Processes, fork et wait](/comprendre/minishell/processes))${N}: c'est le status de la dernière qu'il garde pour \`$?\`.`,
            verif: { commande: `sh -c 'kill -TERM $$' | true; echo $?`, attendu: '(?<![\\s\\S])0\\s*(?![\\s\\S])' },
          },
        },
      ],
    },

    { type: 'titre', id: 'quand', texte: 'Quelles lignes changent $?' },
    {
      type: 'texte',
      texte: `\`$?\` change après **chaque** pipeline, même d'une seule commande, même d'un builtin. \`echo\` aussi est une commande${N}: devine les deux nombres.`,
    },
    {
      type: 'prediction',
      id: 'echo-reset',
      terminal: 'bash',
      commande: 'false; echo $?; echo $?',
      placeholder: 'Deux nombres',
      sortie: '1\n0',
      surligner: ['1', '0'],
      explication: `Le premier \`echo\` affiche le status de \`false\`, puis réussit${N}: le second affiche le status du premier \`echo\`, 0. Un builtin met \`$?\` à jour comme un programme. Un \`cd\` qui échoue le met à 1 (page [Builtins et l'environnement](/comprendre/minishell/builtins)).`,
      verif: { commande: 'false; echo $?; echo $?', attendu: '(?<![\\s\\S])1\\n0\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Des lignes qui ne lancent aucune commande changent aussi \`$?\`${N}: une erreur de syntaxe le met à 2 (page [Parsing](/comprendre/minishell/parsing)), ctrl-C sur le prompt ou pendant un heredoc le met à 130 (pages [Signals et le terminal](/comprendre/minishell/signals) et [Heredoc](/comprendre/minishell/heredoc)). La fiche de correction teste aussi une ligne vide. Que devient \`$?\` après elle${N}? Ces étapes se font à la main, dans ton terminal.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Un échec',
          texte: `\`false\` rend 1.`,
          commande: { terminal: 'bash', commande: 'false' },
        },
        {
          titre: 'Une ligne vide',
          texte: `Appuie sur Entrée sans rien taper. Fais-le aussi avec quelques espaces.`,
        },
        {
          titre: 'Lis $?',
          texte: `Devine avant de lancer.`,
          prediction: {
            id: 'ligne-vide',
            terminal: 'bash',
            commande: 'echo $?',
            placeholder: `0, 1, autre chose${N}?`,
            sortie: ['$ false', '$ ', '$ echo $?', '1'].join('\n'),
            surligner: ['1'],
            explication: `Toujours 1${N}: une ligne vide ne lance aucun pipeline, et ne change pas \`$?\`. Une erreur de syntaxe, elle, le change, alors qu'elle ne lance rien non plus. Le sujet ne détaille pas ces cas${N}: bash est la référence en cas de doute. Garde la liste de ce qui change \`$?\` à côté de toi quand tu testes ton minishell contre bash.`,
            verif: null,
            noteVerif: `false, ligne vide (et ligne de trois espaces), echo $? : 1 ; ${A_LA_MAIN}`,
          },
        },
      ],
    },
  ],
  essaie: [
    { type: 'titre', id: 'fiche', texte: 'Le test de la fiche' },
    {
      type: 'texte',
      texte: `La fiche de correction fait taper ces deux commandes, l'une après l'autre, et compare avec bash${N}; ici, elles sont réunies par \`;\` pour bash. Devine le nombre. Rappel${N}: les deux \`$?\` sont expandés avant que \`expr\` démarre (page [Parsing](/comprendre/minishell/parsing)).`,
    },
    {
      type: 'prediction',
      id: 'expr',
      terminal: 'bash',
      commande: '/bin/ls filethatdoesntexist; expr $? + $?',
      placeholder: 'expr affiche…',
      sortie: "/bin/ls: cannot access 'filethatdoesntexist': No such file or directory\n4",
      surligner: ['4'],
      explication: `\`ls\` rend 2, et les deux \`$?\` valent 2 au moment où la commande \`expr\` est expandée${N}: \`expr 2 + 2\` affiche 4. Lance-la au cluster${N}: sous macOS, \`ls\` rend 1, et \`expr\` affiche 2. Le sujet ne demande pas \`;\`${N}: dans ton minishell, tape les deux commandes sur deux lignes. S'il affiche autre chose, regarde d'abord ce qu'il met dans \`$?\` après une commande qui échoue, puis comment il expand deux \`$?\` sur la même ligne.`,
      verif: { commande: '/bin/ls filethatdoesntexist; expr $? + $?', attendu: "(?=[\\s\\S]*cannot access 'filethatdoesntexist')(?=[\\s\\S]*^4\\s*$)" },
    },

    { type: 'titre', id: 'introuvable', texte: 'Une commande introuvable dans un pipeline' },
    {
      type: 'texte',
      texte: `\`nosuchcmd\` n'existe pas. Que fait \`echo\`, et que vaut \`$?\`${N}?`,
    },
    {
      type: 'prediction',
      id: 'nosuchcmd-pipe',
      terminal: 'bash',
      commande: 'nosuchcmd | echo hi; echo $?',
      placeholder: "Ce qui s'affiche, puis $?",
      sortie: 'hi\nbash: nosuchcmd: command not found\n0',
      surligner: ['hi', '0'],
      explication: `\`echo hi\` tourne quand même${N}: chaque commande du pipeline a son propre child, et l'échec de l'une n'empêche pas l'autre. Le 127 de \`nosuchcmd\` existe, mais \`$?\` vaut 0, le status de \`echo\`. L'ordre de \`hi\` et du message d'erreur peut changer d'une fois à l'autre${N}: les deux commandes tournent en même temps.`,
      verif: { commande: 'nosuchcmd | echo hi; echo $?', attendu: '(?=[\\s\\S]*^hi$)(?=[\\s\\S]*nosuchcmd: command not found)(?=[\\s\\S]*^0\\s*$)' },
    },
  ],
  verifie: [
    {
      question: `Une commande est tuée par SIGINT (signal 2). Que vaut \`$?\`${N}?`,
      options: ['2', '130', '1'],
      bonne: 1,
      explication: `128 + 2 = 130. Le child n'a pas appelé \`exit\`${N}: \`WIFSIGNALED\` est vrai, et bash applique la règle 128 + n.`,
      revoir: 'table',
    },
    {
      question: `\`false | true\`${N}: que vaut \`$?\`${N}?`,
      options: ['0', '1', '127'],
      bonne: 0,
      explication: `Le status d'un pipeline est celui de sa dernière commande, ici \`true\`.`,
      revoir: 'pipeline',
    },
    {
      question: `Que vaut \`$?\` juste après la ligne \`| ls\`${N}?`,
      options: ['0', '127', '2'],
      bonne: 2,
      explication: `\`| ls\` est une erreur de syntaxe${N}: rien n'est exécuté, et le status vaut 2.`,
      revoir: 'table',
    },
    {
      question: `Le fichier existe, mais n'a pas le droit d'exécution. 126 ou 127${N}?`,
      options: ['126', '127'],
      bonne: 0,
      explication: `126${N}: la commande est trouvée, mais on ne peut pas la lancer. 127, c'est quand rien n'est trouvé.`,
      revoir: 'table',
    },
    {
      question: `\`false; echo $?; echo $?\`${N}: que vaut le second nombre affiché${N}?`,
      options: ['1', '0'],
      bonne: 1,
      explication: `Le premier \`echo\` a réussi${N}: le second affiche son status, 0.`,
      revoir: 'quand',
    },
    {
      question: `Après \`waitpid\`, quelles macros disent si le child est mort d'un signal, et duquel${N}?`,
      options: ['`WIFEXITED` et `WEXITSTATUS`', '`WIFSIGNALED` et `WTERMSIG`'],
      bonne: 1,
      explication: `\`WIFSIGNALED\` dit si un signal a tué le child, \`WTERMSIG\` donne son numéro. \`WIFEXITED\` et \`WEXITSTATUS\` servent quand il a appelé \`exit\`.`,
      revoir: 'brut',
    },
  ],
  defi: `Ton correcteur te demande que le prompt affiche le \`$?\` courant, par exemple \`[127] minishell$ \` après une commande introuvable. Où ton minishell garde-t-il ce nombre, et combien de lignes faut-il changer${N}? Fais-le sans IA, puis compare avec bash${N}: lance un \`bash\` exprès, tape \`PS1='[$?] \\$ '\`, essaie \`false\`, \`nosuchcmd\`, une ligne vide et ctrl-C, puis quitte-le avec \`exit\`.`,
  precedent: { slug: 'builtins', titre: "Builtins et l'environnement" },
  suivant: { slug: 'bonus', titre: `Bonus${N}: &&, || et wildcard` },
}
