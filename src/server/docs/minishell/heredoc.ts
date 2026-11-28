// Page « Heredoc » : matiere dans docs/ressources/minishell-carte.md, concept 5.
// Les sorties sont celles de bash sur Linux ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Les commandes tiennent sur plusieurs lignes : le texte du heredoc fait partie de la commande, comme dans un terminal.
// Dans le conteneur, HOME vaut /root : les sorties affichent /home/login, la regex accepte tout chemin.
import type { DocsPage } from '../../../partage/docs.js'

const N = '\u00a0' // espace insecable avant : ; ? ! » et apres «

export const heredoc: DocsPage = {
  projet: 'minishell',
  slug: 'heredoc',
  titre: 'Heredoc',
  intro: `Après cette page, tu sauras quand un heredoc expanse ses lignes, pourquoi il est lu avant que la commande démarre, ce que font ctrl-C et ctrl-D pendant sa lecture, et où bash range son texte.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'redirections', titre: 'Redirections et dup2' },
  mans: ['man 7 pipe', 'man 2 unlink', 'man 3 readline'],
  comprendre: [
    { type: 'titre', id: 'lire', texte: "Lire jusqu'au delimiter" },
    {
      type: 'texte',
      texte: `\`<< EOF\` est une redirection d'entrée comme \`<\`, mais sans fichier à nommer${N}: le shell lit des lignes jusqu'à une ligne qui vaut le **delimiter**, ici \`EOF\`. Tout ce qu'il a lu devient le stdin de la commande. Toutes les commandes de cette page sont pour bash${N}: si ton terminal ouvre zsh, tape d'abord \`bash\`.`,
    },
    {
      type: 'texte',
      texte: `Les commandes de cette page tiennent sur plusieurs lignes${N}: copie-les en entier, colle-les, puis appuie sur Entrée pour valider la dernière ligne. Bash affiche \`> \` devant chaque ligne du heredoc, c'est le prompt de continuation. Devine ce qu'affiche \`cat\`.`,
    },
    {
      type: 'prediction',
      id: 'home',
      terminal: 'bash',
      commande: `cat << EOF
mon home : $HOME
EOF`,
      placeholder: 'cat affiche…',
      sortie: 'mon home : /home/login',
      surligner: ['/home/login'],
      explication: `\`$HOME\` a été remplacé par sa valeur, ton home. La ligne \`EOF\` n'apparaît pas${N}: elle ferme le heredoc, elle n'en fait pas partie. \`cat\` n'a rien d'un fichier à ouvrir, il lit son stdin, comme pour \`cat < f\`.`,
      verif: { commande: `cat << EOF
mon home : $HOME
EOF`, attendu: '(?<![\\s\\S])mon home : /\\S+\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `La ligne de fin doit valoir **exactement** le delimiter${N}: rien avant, rien après. Que se passe-t-il avec deux espaces devant${N}?`,
    },
    {
      type: 'prediction',
      id: 'espaces',
      terminal: 'bash',
      commande: `cat << EOF
  EOF
EOF`,
      placeholder: `Une ligne, ou rien${N}?`,
      sortie: '  EOF',
      surligner: ['  EOF'],
      explication: `\`  EOF\` n'est pas le delimiter${N}: c'est une ligne de texte comme une autre, et \`cat\` l'affiche avec ses espaces. Seule une ligne qui vaut exactement \`EOF\` ferme le heredoc. Pareil pour un espace **après** \`EOF\`, invisible à l'écran${N}: [bash(1)](https://man7.org/linux/man-pages/man1/bash.1.html), section Here Documents, dit «${N}with no trailing blanks${N}».`,
      verif: { commande: `cat << EOF
  EOF
EOF`, attendu: '(?<![\\s\\S])  EOF\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'expansion', texte: 'Delimiter quoté, texte brut' },
    {
      type: 'texte',
      texte: `Le delimiter décide aussi de l'expansion. S'il a une quote, n'importe où (\`'EOF'\`, \`"EOF"\`, \`E"O"F\`), le delimiter est le mot **sans ses quotes**, et les lignes ne sont pas expandées. Même saisie qu'au début, delimiter quoté${N}: devine.`,
    },
    {
      type: 'prediction',
      id: 'quote',
      terminal: 'bash',
      commande: `cat << 'EOF'
mon home : $HOME
EOF`,
      placeholder: 'cat affiche…',
      sortie: 'mon home : $HOME',
      surligner: ['$HOME'],
      explication: `\`$HOME\` reste tel quel. La ligne de fin est \`EOF\`, sans quotes${N}: les quotes du delimiter ne servent qu'à couper l'expansion. Il faut donc garder quelque part une information en plus sur ce mot${N}: avait-il des quotes${N}?`,
      verif: { commande: `cat << 'EOF'
mon home : $HOME
EOF`, attendu: '(?<![\\s\\S])mon home : \\$HOME\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Et des quotes **dans les lignes**, avec un delimiter sans quotes${N}? Dans une commande, \`'$HOME'\` protège le \`$\`. Ici${N}?`,
    },
    {
      type: 'prediction',
      id: 'quotes-corps',
      terminal: 'bash',
      commande: `cat << EOF
'$HOME' "$HOME"
EOF`,
      placeholder: `Les quotes protègent-elles $HOME${N}?`,
      sortie: `'/home/login' "/home/login"`,
      surligner: [`'/home/login'`, `"/home/login"`],
      explication: `Les deux sont expandés, et les quotes restent affichées. Dans un heredoc, les quotes sont du texte${N}: elles ne protègent rien et ne sont pas retirées. Seul le delimiter décide.`,
      verif: { commande: `cat << EOF
'$HOME' "$HOME"
EOF`, attendu: `(?<![\\s\\S])'/\\S+' "/\\S+"\\s*(?![\\s\\S])` },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `**Ne passe pas les lignes d'un heredoc dans ton expansion des mots de la commande.** Une ligne comme \`'$USER'\` ne suit pas les règles des quotes${N}: si ton code les applique, \`$USER\` ne sera pas expandé alors que bash le fait. Les règles sont dans la section Here Documents de [bash(1)](https://man7.org/linux/man-pages/man1/bash.1.html) et dans [POSIX, section 2.7.4 «${N}Here-Document${N}»](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html).`,
    },

    { type: 'titre', id: 'plusieurs', texte: 'Plusieurs heredocs, un seul stdin' },
    {
      type: 'texte',
      texte: `Une commande peut avoir plusieurs heredocs. Comme pour \`> a > b\` (voir [Redirections et dup2](/comprendre/minishell/redirections)), elles s'appliquent de gauche à droite sur la même case 0. Qu'affiche \`cat\`${N}?`,
    },
    {
      type: 'prediction',
      id: 'deux-heredocs',
      terminal: 'bash',
      commande: `cat << a << b
un
a
deux
b`,
      placeholder: `un, deux, ou les deux${N}?`,
      sortie: 'deux',
      surligner: ['deux'],
      explication: `Seul \`deux\` s'affiche${N}: le dernier heredoc gagne. Mais bash a quand même lu le premier, jusqu'à \`a\`. Ton minishell doit lire **tous** les heredocs, dans l'ordre, même ceux qui ne serviront pas.`,
      verif: { commande: `cat << a << b
un
a
deux
b`, attendu: '(?<![\\s\\S])deux\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Et quand un pipe arrive aussi sur la case 0${N}?`,
    },
    {
      type: 'prediction',
      id: 'pipe-heredoc',
      terminal: 'bash',
      commande: `echo a | cat << EOF
from heredoc
EOF`,
      placeholder: `a, from heredoc, ou les deux${N}?`,
      sortie: 'from heredoc',
      surligner: ['from heredoc'],
      explication: `Le pipe est branché d'abord, puis le heredoc remplace la case 0${N}: c'est la règle «${N}pipe d'abord, redirection ensuite${N}» de la page [Redirections et dup2](/comprendre/minishell/redirections). Le \`a\` de \`echo\` n'est lu par personne.`,
      verif: { commande: `echo a | cat << EOF
from heredoc
EOF`, attendu: '(?<![\\s\\S])from heredoc\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'avant', texte: "Lu avant l'exécution" },
    {
      type: 'texte',
      texte: `Bash lit **tous** les heredocs d'une ligne avant de lancer quoi que ce soit, y compris dans un pipeline. Les redirections et les commandes ne viennent qu'après. Ça se voit quand on interrompt la lecture${N}: ctrl-C et ctrl-D ne font pas du tout la même chose. Ces étapes se font à la main, dans ton terminal.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Un dossier neuf',
          texte: `Pour ne rien écraser chez toi, place-toi dans un dossier vide. À la fin, \`cd -\` te ramène où tu étais.`,
          commande: { terminal: 'bash', commande: 'cd "$(mktemp -d)"' },
        },
        {
          titre: 'ctrl-C pendant la lecture',
          texte: `Lance la commande, tape \`line1\` et Entrée, puis ctrl-C. Tape ensuite \`echo $?\`, puis \`ls out\`. Devine le status, et si \`out\` existe.`,
          prediction: {
            id: 'ctrl-c',
            terminal: 'bash',
            commande: 'cat << EOF > out',
            placeholder: `Le status vaut…, out existe-t-il${N}?`,
            sortie: ["> line1", '> ^C', '$ echo $?', '130', '$ ls out', "ls: cannot access 'out': No such file or directory"].join('\n'),
            surligner: ['130', "cannot access 'out'"],
            explication: `ctrl-C annule **toute la ligne**${N}: \`cat\` ne tourne pas, et \`out\` n'est jamais créé, car la redirection \`> out\` venait après la lecture. Le status vaut 130, comme pour une commande tuée par ctrl-C. Ton minishell doit pouvoir s'arrêter au milieu d'une lecture, ne rien lancer, et revenir au prompt. Comment le signal arrive jusque-là, c'est la page [Signals et le terminal](/comprendre/minishell/signals). Sous macOS, le message de \`ls\` est \`ls: out: No such file or directory\`.`,
            verif: null,
            noteVerif: 'interactif (ctrl-C pendant un heredoc), vérifié à la main dans le conteneur du banc avec script -qc "bash --posix -i" : status 130, out absent ; le prompt bash-5.1# est remplacé par $',
          },
        },
        {
          titre: 'ctrl-D pendant la lecture',
          texte: `Même commande. Tape \`line1\` et Entrée, puis ctrl-D. Tape ensuite \`echo $?\`, puis \`cat out\`.`,
          prediction: {
            id: 'ctrl-d',
            terminal: 'bash',
            commande: 'cat << EOF > out',
            placeholder: `La commande tourne-t-elle${N}?`,
            sortie: ['> line1', "> bash: warning: here-document at line 6 delimited by end-of-file (wanted `EOF')", '$ echo $?', '0', '$ cat out', 'line1'].join('\n'),
            surligner: ['warning: here-document', '0', 'line1'],
            explication: `ctrl-D n'est pas un signal${N}: c'est une fin de fichier sur l'entrée, et readline te rend «${N}pas de ligne${N}». Bash prévient par un warning, garde ce qu'il a lu, et **lance la commande**${N}: \`out\` contient \`line1\` et le status vaut 0. Le numéro après \`at line\` dépend de ce que tu as tapé avant dans la session. Termine par \`cd -\`.`,
            verif: null,
            noteVerif: 'interactif (ctrl-D pendant un heredoc), vérifié à la main dans le conteneur du banc avec script -qc "bash --posix -i" : warning, status 0, out contient line1 ; numéro de ligne relevé dans la même séquence ; le prompt bash-5.1# est remplacé par $',
          },
        },
      ],
    },
    {
      type: 'texte',
      texte: `Dernier détail du sujet${N}: le heredoc n'a pas à mettre à jour l'history. Tu n'as donc pas à y mettre les lignes du heredoc.`,
    },

    { type: 'titre', id: 'stocker', texte: 'Où ranger le texte' },
    {
      type: 'texte',
      texte: `Le texte lu doit attendre que la commande démarre, puis arriver sur son fd 0. Où le garder${N}? C'est un choix de conception, à faire toi-même. Regarde d'abord ce que fait bash${N}: \`/proc/self/fd/0\` est le stdin de \`ls\` lui-même. Lance-les au cluster${N}: sous macOS, \`/proc\` n'existe pas.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Un petit heredoc',
          texte: `Une seule ligne de texte.`,
          prediction: {
            id: 'petit',
            terminal: 'bash',
            commande: `ls -l /proc/self/fd/0 << EOF
x
EOF`,
            placeholder: 'Le fd 0 pointe vers…',
            sortie: 'lr-x------ 1 login 2024_paris 64 Oct 25 19:27 /proc/self/fd/0 -> pipe:[3879060]',
            surligner: ['pipe:[3879060]'],
            explication: `Un pipe. Bash a écrit le texte dans un pipe, puis a donné le read end comme fd 0 à la commande. Ton numéro de pipe sera différent.`,
            verif: { commande: `ls -l /proc/self/fd/0 << EOF
x
EOF`, attendu: '(?<![\\s\\S])l.* /proc/self/fd/0 -> pipe:\\[\\d+\\]\\s*(?![\\s\\S])' },
          },
        },
        {
          titre: 'Un gros heredoc',
          texte: `\`$(seq 20000)\` met dans le texte les nombres de 1 à 20000, plus de 100 000 octets. C'est une command substitution de bash, que le sujet ne demande pas${N}: elle sert juste à faire un gros texte.`,
          prediction: {
            id: 'gros',
            terminal: 'bash',
            commande: `ls -l /proc/self/fd/0 << EOF
$(seq 20000)
EOF`,
            placeholder: `Encore un pipe${N}?`,
            sortie: 'lr-x------ 1 login 2024_paris 64 Oct 25 19:27 /proc/self/fd/0 -> /tmp/sh-thd.2jbaqu (deleted)',
            surligner: ['/tmp/sh-thd.2jbaqu (deleted)'],
            explication: `Cette fois, un fichier temporaire, déjà marqué \`(deleted)\`${N}: bash l'a ouvert, puis supprimé avec \`unlink\`. Le fichier n'a plus de nom, mais il existe tant qu'un fd pointe vers lui${N}; il disparaît tout seul quand la commande se termine. Pourquoi changer de méthode${N}? Un pipe a une **capacité limitée**. Si le shell écrit tout le texte dans le pipe avant que quelqu'un lise, il reste bloqué dans \`write\` dès que le pipe est plein.`,
            verif: { commande: `ls -l /proc/self/fd/0 << EOF
$(seq 20000)
EOF`, attendu: '(?<![\\s\\S])l.* /proc/self/fd/0 -> /tmp/\\S+ \\(deleted\\)\\s*(?![\\s\\S])' },
          },
        },
      ],
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** Dans \`man 7 pipe\`, lis la section «${N}Pipe capacity${N}»${N}: combien d'octets tient un pipe sous Linux, et ce que fait \`write\` quand il est plein. Puis, dans \`man 2 unlink\`, la DESCRIPTION${N}: ce qui arrive à un fichier supprimé qu'un process a encore ouvert. Pipe ou fichier temporaire, chaque choix a son piège${N}: à toi de dire lequel tu prends, et pourquoi. Pour \`unlink\` en français${N}: [codequoi, «${N}Manipuler un fichier à l'aide de son descripteur en C${N}»](https://www.codequoi.com/manipuler-un-fichier-a-laide-de-son-descripteur-en-c/).`,
    },
    { type: 'commande', terminal: 'bash', commande: 'man 7 pipe' },
  ],
  essaie: [
    { type: 'titre', id: 'quote-milieu', texte: 'Une quote au milieu' },
    {
      type: 'texte',
      texte: `Ici, une seule partie du delimiter est quotée. Quelle ligne ferme le heredoc, et \`$HOME\` est-il expandé${N}?`,
    },
    {
      type: 'prediction',
      id: 'e-quote-f',
      terminal: 'bash',
      commande: `cat << "E"F
x $HOME
EF`,
      placeholder: 'Le delimiter est…, et cat affiche…',
      sortie: 'x $HOME',
      surligner: ['x $HOME'],
      explication: `Le delimiter est \`EF\`, le mot sans ses quotes. Une seule quote suffit à couper l'expansion${N}: \`$HOME\` reste tel quel.`,
      verif: { commande: `cat << "E"F
x $HOME
EF`, attendu: '(?<![\\s\\S])x \\$HOME\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'status', texte: '$? dans un heredoc' },
    {
      type: 'texte',
      texte: `\`$?\` est expandé comme \`$HOME\`. Mais à quel moment${N}? Devine.`,
    },
    {
      type: 'prediction',
      id: 'dollar-question',
      terminal: 'bash',
      commande: `false; cat << EOF
$?
EOF`,
      placeholder: `0 ou 1${N}?`,
      sortie: '1',
      surligner: ['1'],
      explication: `\`1\`, le status de \`false\`. L'expansion se fait au moment de lancer \`cat\`, pas pendant la lecture${N}: à cet instant, la dernière commande terminée est \`false\`.`,
      verif: { commande: `false; cat << EOF
$?
EOF`, attendu: '(?<![\\s\\S])1\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'deux-cotes', texte: 'Un heredoc de chaque côté du pipe' },
    {
      type: 'texte',
      texte: `Deux commandes, deux heredocs. Bash les lit dans l'ordre de la ligne, avant de lancer les deux \`cat\`. Qu'est-ce qui s'affiche${N}?`,
    },
    {
      type: 'prediction',
      id: 'heredoc-pipe-heredoc',
      terminal: 'bash',
      commande: `cat << A | cat << B
un
A
deux
B`,
      placeholder: `un, deux, ou les deux${N}?`,
      sortie: 'deux',
      surligner: ['deux'],
      explication: `Seulement \`deux\`. Le premier \`cat\` écrit \`un\` dans le pipe, mais le second lit son heredoc, pas le pipe. Il faut quand même taper les deux heredocs, dans l'ordre, avant que rien ne démarre.`,
      verif: { commande: `cat << A | cat << B
un
A
deux
B`, attendu: '(?<![\\s\\S])deux\\s*(?![\\s\\S])' },
    },
  ],
  verifie: [
    {
      question: `\`cat << 'X'\`, puis une ligne \`$USER\`, puis \`X\`. Que s'affiche-t-il${N}?`,
      options: ['Ton login', '`$USER`', "`'$USER'`"],
      bonne: 1,
      explication: `Le delimiter a des quotes${N}: les lignes ne sont pas expandées. La ligne de fin est \`X\`, sans quotes.`,
      revoir: 'expansion',
    },
    {
      question: `Delimiter \`EOF\` sans quotes, et une ligne \`'$HOME'\`. Que s'affiche-t-il${N}?`,
      options: ["`'$HOME'`", 'Ton home, sans les quotes', 'Ton home, entre quotes'],
      bonne: 2,
      explication: `Dans un heredoc, les quotes sont du texte${N}: elles ne protègent rien et restent affichées. \`$HOME\` est expandé.`,
      revoir: 'expansion',
    },
    {
      question: `\`cat << a << b\`${N}: quel heredoc devient le stdin de \`cat\`${N}?`,
      options: ['`a`', '`b`', 'Les deux, l\'un après l\'autre'],
      bonne: 1,
      explication: `Le dernier gagne, comme pour \`> x > y\`. Les deux sont lus quand même.`,
      revoir: 'plusieurs',
    },
    {
      question: `Une ligne \`EOF \` (avec un espace à la fin) ferme-t-elle un heredoc dont le delimiter est \`EOF\`${N}?`,
      options: ['Oui', 'Non'],
      bonne: 1,
      explication: `La ligne doit valoir exactement le delimiter, sans blanc avant ni après.`,
      revoir: 'lire',
    },
    {
      question: `\`cat << EOF > out\`, une ligne, puis ctrl-C. Que se passe-t-il${N}?`,
      options: ['`out` est créé vide, status 130', "`out` n'est pas créé, status 130", '`out` contient la ligne, status 0'],
      bonne: 1,
      explication: `ctrl-C annule toute la ligne avant l'exécution${N}: la redirection \`> out\` n'est jamais faite.`,
      revoir: 'avant',
    },
    {
      question: `Même commande, une ligne, puis ctrl-D. La commande s'exécute-t-elle${N}?`,
      options: ['Oui, avec un warning et le texte lu', 'Non, status 130', 'Non, status 0'],
      bonne: 0,
      explication: `ctrl-D est une fin de fichier, pas un signal. Bash prévient, puis lance la commande avec ce qu'il a lu.`,
      revoir: 'avant',
    },
  ],
  defi: `Ton correcteur te demande d'ajouter \`<<-\`${N}: comme \`<<\`, mais les tabulations en début de ligne sont retirées, sur les lignes du texte comme sur la ligne de fin. Où ton lexer reconnaît-il \`<<\`, où ta lecture compare-t-elle une ligne au delimiter, et combien de lignes faut-il changer${N}? Fais-le sans IA, puis compare avec bash. Une tabulation se tape mal dans un terminal (elle déclenche la complétion), alors écris le test dans un fichier${N}: \`cd "$(mktemp -d)"; printf 'cat <<- EOF\\n\\tun\\n\\tEOF\\n' > s; bash s\`, puis \`cd -\` pour revenir où tu étais.`,
  precedent: { slug: 'redirections', titre: 'Redirections et dup2' },
  suivant: { slug: 'signals', titre: 'Signals et le terminal' },
}
