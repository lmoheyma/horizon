// Page « Redirections et dup2 » : matiere dans docs/ressources/minishell-carte.md, concept 4.
// Les sorties sont celles de bash sur Linux ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Dans la `sortie` stdout + stderr, le verifier met tout stdout avant tout stderr : les regex ne supposent pas l'ordre interactif.
// Chaque commande commence par `cd "$(mktemp -d)"` : un dossier neuf, rien a ecraser chez l'etudiant, rejouable sans nettoyage.
import type { DocsPage } from '../../../partage/docs.js'

const N = '\u00a0' // espace insecable avant : ; ? ! » et apres «

export const redirections: DocsPage = {
  projet: 'minishell',
  slug: 'redirections',
  titre: 'Redirections et dup2',
  intro: `Après cette page, tu sauras ce que fait vraiment \`> f\` dans la table des fd, pourquoi l'ordre des redirections change le résultat, et pourquoi un builtin redirigé doit rendre au shell son stdout.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'pipes', titre: 'File descriptors et pipes' },
  mans: ['man 2 dup', 'man 2 open', 'man 2 close'],
  comprendre: [
    { type: 'titre', id: 'table', texte: 'Une redirection change une case' },
    {
      type: 'texte',
      texte: `La page [File descriptors et pipes](/comprendre/minishell/pipes) a montré la **table des fd** d'un process. Une commande ne sait pas où elle écrit${N}: elle écrit sur le fd 1, point. Rediriger, c'est changer ce qu'il y a derrière la case 1 (ou 0) **avant** de lancer la commande. Toutes les commandes de cette page sont pour bash${N}: si ton terminal ouvre zsh, tape d'abord \`bash\`.`,
    },
    {
      type: 'texte',
      texte: `Chaque commande commence par \`cd "$(mktemp -d)"\`${N}: elle travaille dans un dossier neuf et vide, pour ne rien écraser chez toi. \`/proc/self\` désigne le process qui le lit${N}: ici \`ls\` lui-même. Devine vers quoi pointent ses fd 0 et 1.`,
    },
    {
      type: 'prediction',
      id: 'fd-redirige',
      terminal: 'bash',
      commande: 'cd "$(mktemp -d)"; ls -l /proc/self/fd < /etc/hostname > fds; cat fds',
      placeholder: 'Le fd 0 pointe vers…, le fd 1 vers…',
      sortie: [
        'total 0',
        'lr-x------ 1 login 2024_paris 64 Oct 25 19:18 0 -> /etc/hostname',
        'l-wx------ 1 login 2024_paris 64 Oct 25 19:18 1 -> /tmp/tmp.y6KqXAOdBi/fds',
        'lrwx------ 1 login 2024_paris 64 Oct 25 19:18 2 -> /dev/pts/1',
        'lr-x------ 1 login 2024_paris 64 Oct 25 19:18 3 -> /proc/48213/fd',
      ].join('\n'),
      surligner: ['0 -> /etc/hostname', '1 -> /tmp/tmp.y6KqXAOdBi/fds'],
      explication: `Le fd 0 est le fichier \`/etc/hostname\`, ouvert en lecture (\`lr-x\`), et le fd 1 le fichier \`fds\`, ouvert en écriture (\`l-wx\`). Le fd 2 est resté le terminal. \`ls\` n'a rien demandé${N}: c'est le shell qui a préparé la table, et \`ls\` écrit sur son fd 1 comme d'habitude. Le fd 3 est le répertoire que \`ls\` est en train de lire. Le nom du dossier change à chaque fois. Sur macOS, \`/proc\` n'existe pas${N}: fais l'expérience au cluster.`,
      verif: { commande: 'cd "$(mktemp -d)"; ls -l /proc/self/fd < /etc/hostname > fds; cat fds', attendu: ' 0 -> /etc/hostname\\n.* 1 -> /tmp/tmp\\.\\w+/fds\\n.* 2 -> ' },
    },

    { type: 'titre', id: 'dup2', texte: 'dup2, une copie de case' },
    {
      type: 'texte',
      texte: `Pour \`> fds\`, le shell (en fait le child, juste avant \`execve\`) fait trois choses. Il ouvre le fichier${N}: \`open\` rend **le plus petit numéro libre**, disons 3. La table a maintenant deux cases utiles, 1 vers le terminal, 3 vers \`fds\`. Ensuite, il appelle \`dup2\` pour que la case 1 pointe vers la même chose que la case 3. Enfin, il ferme la case 3, devenue inutile.`,
    },
    {
      type: 'texte',
      texte: `La signature, tirée du man${N}: \`int dup2(int oldfd, int newfd);\`. Après l'appel, la case \`newfd\` pointe vers le même fichier ouvert que la case \`oldfd\`. Si \`newfd\` était ouverte, elle est d'abord fermée, sans rien dire. \`dup2\` **copie** ce que vise une case à cet instant${N}: il ne crée pas de lien entre les deux. Si la case \`oldfd\` change ensuite, \`newfd\` ne bouge pas. Garde cette phrase en tête pour la section sur l'ordre.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** Dans \`man 2 dup\`, section DESCRIPTION, lis le paragraphe de \`dup2()\`${N}: ce qui arrive à \`newfd\` s'il était ouvert, et le cas où \`oldfd\` et \`newfd\` sont égaux. Lis aussi RETURN VALUE. Pour la table des fd et \`dup2\` en français${N}: [codequoi, «${N}Manipuler un fichier à l'aide de son descripteur en C${N}»](https://www.codequoi.com/manipuler-un-fichier-a-laide-de-son-descripteur-en-c/).`,
    },
    { type: 'commande', terminal: 'bash', commande: 'man 2 dup' },
    {
      type: 'texte',
      texte: `Pourquoi dans le child${N}? Parce que la table des fd est copiée par \`fork\` et conservée par \`execve\`. Le child prépare sa table, puis se remplace par la commande, qui en hérite. Le shell, lui, garde son terminal. C'est l'idée qu'illustre l'exemple \`wc p3.c > newfile.txt\` d'[OSTEP, «${N}Interlude: Process API${N}»](https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-api.pdf).`,
    },

    { type: 'titre', id: 'ouvrir', texte: '<, > et >>' },
    {
      type: 'texte',
      texte: `Les trois redirections diffèrent seulement par la façon d'ouvrir le fichier. \`<\` ouvre en lecture, et échoue si le fichier n'existe pas. \`>\` ouvre en écriture et **vide** le fichier. \`>>\` ouvre en écriture et **ajoute** à la fin. Les deux dernières créent le fichier s'il n'existe pas. Devine ce qu'affichent les deux \`cat\`.`,
    },
    {
      type: 'prediction',
      id: 'tronque-ajoute',
      terminal: 'bash',
      commande: 'cd "$(mktemp -d)"; echo un > f1; echo deux >> f1; cat f1; echo trois > f1; cat f1',
      placeholder: 'Le contenu de f1, deux fois',
      sortie: 'un\ndeux\ntrois',
      surligner: ['trois'],
      explication: `Le premier \`cat\` montre \`un\` puis \`deux\`${N}: \`>>\` a ajouté. Le second ne montre que \`trois\`${N}: \`>\` a vidé le fichier avant d'écrire. Dans \`man 2 open\`, cherche les flags qui font ces trois choses${N}: créer, vider, ajouter. Le troisième argument de \`open\`, \`mode\`, donne les droits d'un fichier créé.`,
      verif: { commande: 'cd "$(mktemp -d)"; echo un > f1; echo deux >> f1; cat f1; echo trois > f1; cat f1', attendu: '(?<![\\s\\S])un\\ndeux\\ntrois\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'echec', texte: 'Une redirection qui échoue' },
    {
      type: 'texte',
      texte: `\`nofile\` n'existe pas. Le shell doit l'ouvrir en lecture, puis ouvrir \`out\` en écriture. Devine le status, et si \`out\` existe après.`,
    },
    {
      type: 'prediction',
      id: 'nofile',
      terminal: 'bash',
      commande: 'cd "$(mktemp -d)"; cat < nofile > out; echo $?; ls out',
      placeholder: 'Le message, le status, et ce que dit ls',
      sortie: "bash: nofile: No such file or directory\n1\nls: cannot access 'out': No such file or directory",
      surligner: ['1', "cannot access 'out'"],
      explication: `Le shell s'arrête à la **première** redirection qui échoue${N}: \`cat\` ne tourne pas, \`out\` n'est jamais ouvert, donc jamais créé, et le status vaut 1. Ton minishell affiche l'erreur avec le nom du fichier (\`perror\` ou \`strerror\` sont autorisés) et ne lance pas la commande. Sous macOS, le message de \`ls\` est \`ls: out: No such file or directory\`.`,
      verif: { commande: 'cd "$(mktemp -d)"; cat < nofile > out; echo $?; ls out', attendu: "(?=[\\s\\S]*nofile: No such file or directory)(?=[\\s\\S]*^1$)(?=[\\s\\S]*cannot access 'out')" },
    },

    { type: 'titre', id: 'ordre', texte: "L'ordre compte" },
    {
      type: 'texte',
      texte: `Les redirections s'appliquent **de gauche à droite**, une par une. Quand deux visent le même fd, la dernière gagne, mais la première a déjà ouvert son fichier. Devine ce que contiennent \`a\` et \`b\`.`,
    },
    {
      type: 'prediction',
      id: 'deux-sorties',
      terminal: 'bash',
      commande: 'cd "$(mktemp -d)"; echo hello > a > b; echo "a: [$(cat a)] b: [$(cat b)]"',
      placeholder: 'a contient…, b contient…',
      sortie: 'a: [] b: [hello]',
      surligner: ['a: []', 'b: [hello]'],
      explication: `\`a\` existe, mais il est vide${N}: il a été créé, la case 1 a pointé vers lui, puis \`> b\` l'a remplacée. Seul \`b\` reçoit \`hello\`. Si \`a\` avait contenu quelque chose, il aurait été vidé quand même.`,
      verif: { commande: 'cd "$(mktemp -d)"; echo hello > a > b; echo "a: [$(cat a)] b: [$(cat b)]"', attendu: '(?<![\\s\\S])a: \\[\\] b: \\[hello\\]\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Le cas le plus connu est \`2>&1\`. Il se lit \`dup2(1, 2)\`${N}: «${N}la case 2 devient une copie de ce que vise la case 1 **maintenant**${N}». Le sujet ne demande pas \`2>&1\` à ton minishell (seulement \`<\`, \`>\`, \`<<\` et \`>>\`), mais c'est \`dup2\` à l'état pur. \`ls /nope\` écrit une erreur sur son fd 2${N}; les crochets montrent le contenu de \`f\`.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: '2>&1 avant > f',
          texte: `La copie se fait d'abord, la redirection de 1 ensuite.`,
          prediction: {
            id: 'err-avant',
            terminal: 'bash',
            commande: 'cd "$(mktemp -d)"; ls /nope 2>&1 > f; echo "[$(cat f)]"',
            placeholder: `Où s'affiche l'erreur${N}?`,
            sortie: "ls: cannot access '/nope': No such file or directory\n[]",
            surligner: ["ls: cannot access '/nope'", '[]'],
            explication: `Au moment de \`2>&1\`, la case 1 vise le terminal${N}: la case 2 copie le terminal. Puis \`> f\` change la case 1, et la case 2 n'en sait rien. L'erreur s'affiche à l'écran et \`f\` reste vide. Sous macOS, le message est \`ls: /nope: No such file or directory\`.`,
            verif: { commande: 'cd "$(mktemp -d)"; ls /nope 2>&1 > f; echo "[$(cat f)]"', attendu: "(?<![\\s\\S])ls: cannot access '/nope': No such file or directory\\n\\[\\]\\s*(?![\\s\\S])" },
          },
        },
        {
          titre: '> f avant 2>&1',
          texte: `Mêmes redirections, ordre inversé.`,
          prediction: {
            id: 'err-apres',
            terminal: 'bash',
            commande: 'cd "$(mktemp -d)"; ls /nope > f 2>&1; echo "[$(cat f)]"',
            placeholder: `Où va l'erreur, cette fois${N}?`,
            sortie: "[ls: cannot access '/nope': No such file or directory]",
            surligner: ["[ls: cannot access '/nope': No such file or directory]"],
            explication: `\`> f\` passe d'abord${N}: la case 1 vise \`f\`. Puis \`2>&1\` copie la case 1, qui vise maintenant \`f\`. Les deux sorties vont dans le fichier, rien ne s'affiche à l'écran. Retiens la règle${N}: \`dup2\` copie l'état du moment, et le shell lit de gauche à droite.`,
            verif: { commande: 'cd "$(mktemp -d)"; ls /nope > f 2>&1; echo "[$(cat f)]"', attendu: "(?<![\\s\\S])\\[ls: cannot access '/nope': No such file or directory\\]\\s*(?![\\s\\S])" },
          },
        },
      ],
    },
    {
      type: 'texte',
      texte: `Les règles sont dans la section REDIRECTION de [bash(1)](https://man7.org/linux/man-pages/man1/bash.1.html), qui donne justement cet exemple, et dans [POSIX, section 2.7 «${N}Redirection${N}»](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html).`,
    },

    { type: 'titre', id: 'pipe-redir', texte: 'Pipe d\'abord, redirection ensuite' },
    {
      type: 'texte',
      texte: `Dans un pipeline, le shell branche le pipe **avant** d'appliquer les redirections de chaque commande. Que reçoit \`cat\`${N}?`,
    },
    {
      type: 'prediction',
      id: 'pipe-puis-f',
      terminal: 'bash',
      commande: 'cd "$(mktemp -d)"; echo x > f | cat; echo "f: [$(cat f)]"',
      placeholder: 'Ce qu\'affiche cat, et ce que contient f',
      sortie: 'f: [x]',
      surligner: ['f: [x]'],
      explication: `\`cat\` n'affiche rien. Le fd 1 de \`echo\` a d'abord visé le write end du pipe, puis \`> f\` l'a remplacé${N}: \`x\` part dans \`f\`. \`cat\` lit un pipe dont le write end se ferme sans qu'on y ait rien écrit${N}: il reçoit EOF tout de suite. Dans ton minishell, la redirection d'une commande passe donc après son branchement au pipe. C'est écrit dans la section Pipelines de [bash(1)](https://man7.org/linux/man-pages/man1/bash.1.html).`,
      verif: { commande: 'cd "$(mktemp -d)"; echo x > f | cat; echo "f: [$(cat f)]"', attendu: '(?<![\\s\\S])f: \\[x\\]\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'builtin', texte: 'Un builtin redirigé, dans le shell' },
    {
      type: 'texte',
      texte: `Certains builtins tournent dans le shell lui-même, sans \`fork\` (la page [Processes, fork et wait](/comprendre/minishell/processes) explique pourquoi). Pour \`echo hi > f\` lancé ainsi, c'est la table **du shell** qu'il faut modifier. Et après${N}? Bash fait pareil avec un groupe \`{ …; }\`${N}: ses redirections s'appliquent au shell, sans \`fork\`. \`$$\` vaut le PID du shell${N}: \`ls\`, lancé dans le groupe, affiche la table du shell pendant la redirection. Devine ce qu'il y a de nouveau.`,
    },
    {
      type: 'prediction',
      id: 'fd-sauve',
      terminal: 'bash',
      commande: 'cd "$(mktemp -d)"; { ls -l /proc/$$/fd; } > f; cat f',
      placeholder: 'Le fd 1 du shell, et une case en plus…',
      sortie: [
        'total 0',
        'lrwx------ 1 login 2024_paris 64 Oct 25 19:19 0 -> /dev/pts/1',
        'l-wx------ 1 login 2024_paris 64 Oct 25 19:19 1 -> /tmp/tmp.lnNqNra0Wp/f',
        'lrwx------ 1 login 2024_paris 64 Oct 25 19:19 10 -> /dev/pts/1',
        'lrwx------ 1 login 2024_paris 64 Oct 25 19:19 2 -> /dev/pts/1',
        'lrwx------ 1 login 2024_paris 64 Oct 25 19:19 255 -> /dev/pts/1',
      ].join('\n'),
      surligner: ['1 -> /tmp/tmp.lnNqNra0Wp/f', '10 -> /dev/pts/1'],
      explication: `Pendant le groupe, le fd 1 du shell vise \`f\`. La case 10 est nouvelle${N}: c'est une **copie du terminal**, que bash a mise de côté avant de changer la case 1. À la fin du groupe, il la recopie dans la case 1, puis la ferme. Relance \`ls -l /proc/$$/fd\` seul${N}: la case 10 a disparu et la case 1 vise de nouveau le terminal. Au cluster, ces lignes sont celles de ton shell${N}; sous macOS, \`/proc\` n'existe pas.`,
      verif: { commande: 'cd "$(mktemp -d)"; { ls -l /proc/$$/fd; } > f; cat f', attendu: ' 1 -> /tmp/tmp\\.\\w+/f\\n.* 10 -> ' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `**Un builtin redirigé dans le shell doit lui rendre son stdout.** Sinon, tout ce que ton minishell écrit ensuite sur le fd 1 part dans \`f\`, et la copie mise de côté reste ouverte${N}: un fd leak. \`dup\` et \`dup2\` sont tous les deux dans la liste des fonctions autorisées. Le tester [LeaYeh](https://github.com/LeaYeh/42_minishell_tester) cite ce cas (\`cd > outfile\`) et lance valgrind avec \`--track-fds\`.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'sans-commande', texte: 'Où se place une redirection' },
    {
      type: 'texte',
      texte: `Une redirection peut se placer avant la commande, et même exister sans commande. Devine les deux résultats.`,
    },
    {
      type: 'prediction',
      id: 'avant-commande',
      terminal: 'bash',
      commande: 'cd "$(mktemp -d)"; echo bonjour > a; < a cat',
      placeholder: 'Une erreur, ou…',
      sortie: 'bonjour',
      surligner: ['bonjour'],
      explication: `La position ne change rien${N}: \`< a cat\` vaut \`cat < a\`. Ton parser doit accepter une redirection n'importe où dans la commande, et la retirer des arguments.`,
      verif: { commande: 'cd "$(mktemp -d)"; echo bonjour > a; < a cat', attendu: '(?<![\\s\\S])bonjour\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'vide',
      terminal: 'bash',
      commande: 'cd "$(mktemp -d)"; > vide; ls -l vide',
      placeholder: `Une erreur, ou un fichier${N}?`,
      sortie: '-rw-r--r-- 1 login 2024_paris 0 Oct 25 19:20 vide',
      surligner: [' 0 '],
      explication: `Un fichier de 0 octet, créé sans aucune commande. Le shell applique la redirection, puis n'a rien à lancer. Teste aussi \`> vide\` dans ton minishell${N}: il ne doit ni crasher ni chercher une commande vide. Tes droits (\`-rw-r--r--\`) peuvent différer${N}: ils dépendent de ton \`umask\`.`,
      verif: { commande: 'cd "$(mktemp -d)"; > vide; ls -l vide', attendu: '(?<![\\s\\S])-\\S+ +\\d+ +\\S+ +\\S+ +0 .* vide\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'trois-fichiers', texte: 'Trois redirections, deux fichiers' },
    {
      type: 'texte',
      texte: `Avant de lancer, dessine la table des fd de \`cat\` après chaque redirection, de gauche à droite. Que contiennent \`b\` et \`c\` à la fin${N}?`,
    },
    {
      type: 'prediction',
      id: 'b-et-c',
      terminal: 'bash',
      commande: 'cd "$(mktemp -d)"; echo A > a; cat < a > b >> c; echo "b: [$(cat b)] c: [$(cat c)]"',
      placeholder: 'b contient…, c contient…',
      sortie: 'b: [] c: [A]',
      surligner: ['b: []', 'c: [A]'],
      explication: `\`< a\` met \`a\` dans la case 0. \`> b\` crée \`b\` et le met dans la case 1. \`>> c\` crée \`c\` et remplace la case 1. \`cat\` écrit donc dans \`c\`, et \`b\` reste vide. Relance seulement la partie après le \`cd\` (le \`cd\` créerait un nouveau dossier vide)${N}: \`c\` grandit à chaque fois, \`b\` reste vide.`,
      verif: { commande: 'cd "$(mktemp -d)"; echo A > a; cat < a > b >> c; echo "b: [$(cat b)] c: [$(cat c)]"', attendu: '(?<![\\s\\S])b: \\[\\] c: \\[A\\]\\s*(?![\\s\\S])' },
    },
  ],
  verifie: [
    {
      question: `Après \`dup2(3, 1)\`, vers quoi pointe la case 1${N}?`,
      options: ['Vers le même fichier ouvert que la case 3', 'Vers le terminal, et la case 3 est fermée', 'Vers la case 3, et elle suivra ses changements'],
      bonne: 0,
      explication: `\`dup2\` copie ce que vise la case 3 à cet instant. Il ne ferme pas la case 3 (c'est à toi de le faire) et ne crée aucun lien${N}: si la case 3 change ensuite, la case 1 ne bouge pas.`,
      revoir: 'dup2',
    },
    {
      question: `Au niveau de \`open\`, qu'est-ce qui distingue \`>\` de \`>>\`${N}?`,
      options: ['`O_TRUNC` contre `O_APPEND`', '`O_CREAT` contre `O_APPEND`', '`O_WRONLY` contre `O_RDWR`'],
      bonne: 0,
      explication: `Les deux ouvrent en écriture et créent le fichier (\`O_CREAT\`). \`>\` le vide (\`O_TRUNC\`), \`>>\` écrit à la fin (\`O_APPEND\`).`,
      revoir: 'ouvrir',
    },
    {
      question: `\`echo a > x > y\`${N}: que contient \`x\`${N}?`,
      options: ['`a`', 'Rien, il est vide', "Rien, il n'existe pas"],
      bonne: 1,
      explication: `\`x\` a été créé (ou vidé), puis \`> y\` a remplacé la case 1. Seul \`y\` reçoit \`a\`.`,
      revoir: 'ordre',
    },
    {
      question: `\`cat < absent > out\`, et \`absent\` n'existe pas. \`out\` existe-t-il après${N}?`,
      options: ['Oui, vide', 'Non'],
      bonne: 1,
      explication: `Le shell s'arrête à la première redirection qui échoue${N}: \`out\` n'est jamais ouvert. Le status vaut 1.`,
      revoir: 'echec',
    },
    {
      question: `\`ls /nope 2>&1 > f\`${N}: où va le message d'erreur${N}?`,
      options: ['Dans `f`', "À l'écran", 'Nulle part'],
      bonne: 1,
      explication: `\`2>&1\` passe en premier${N}: la case 2 copie le terminal. \`> f\` ne change ensuite que la case 1.`,
      revoir: 'ordre',
    },
    {
      question: `Ton minishell lance \`echo hi > f\` dans le shell lui-même, sans \`fork\`, et ne remet pas le fd 1 en place. Que se passe-t-il ensuite${N}?`,
      options: ["Rien, la redirection s'arrête avec la commande", 'Ce que le shell écrit ensuite sur le fd 1 part dans `f`', '`echo` échoue'],
      bonne: 1,
      explication: `La case 1 du shell vise toujours \`f\`. Il faut avoir mis le stdout d'origine de côté, le remettre dans la case 1, puis fermer la copie.`,
      revoir: 'builtin',
    },
  ],
  defi: `Ton correcteur te demande que \`>\` refuse d'écraser un fichier qui existe déjà, comme bash après \`set -o noclobber\`${N}: un message d'erreur, le status 1, la commande ne tourne pas, et \`>>\` marche toujours. Où ton code ouvre-t-il le fichier, et combien de lignes faut-il changer${N}? Fais-le sans IA, puis compare avec bash, dans un dossier de test${N}: \`cd "$(mktemp -d)"; set -o noclobber; echo a > g; echo b > g; echo $?\`. Reviens ensuite au réglage normal avec \`set +o noclobber\`, puis \`cd -\`.`,
  precedent: { slug: 'pipes', titre: 'File descriptors et pipes' },
  suivant: { slug: 'heredoc', titre: 'Heredoc' },
}
