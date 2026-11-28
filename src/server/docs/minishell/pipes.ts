// Page « File descriptors et pipes » : matiere dans docs/ressources/minishell-carte.md, concept 3.
// Les sorties sont celles de bash sur Linux ; chaque `verif` est rejouee par `bash --posix -c` (Task 9).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

export const pipes: DocsPage = {
  projet: 'minishell',
  slug: 'pipes',
  titre: 'File descriptors et pipes',
  intro: `Après cette page, tu sauras comment deux processes se passent des données par un pipe, et pourquoi un write end oublié fait bloquer ton shell pour toujours.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'processes', titre: 'Processes, fork et wait' },
  mans: ['man 2 pipe', 'man 7 pipe', 'man 7 signal'],
  comprendre: [
    { type: 'titre', id: 'deja-ouvert', texte: 'Ce que ton shell a déjà ouvert' },
    {
      type: 'texte',
      texte: `Un file descriptor (fd) est un petit entier. C'est un index dans la **table des fd** de ton process, et derrière chaque case il y a un fichier, un terminal ou un pipe. Avant toute théorie, regarde la table de ton propre shell. Note ce que tu t'attends à voir, puis lance la commande sur un poste du cluster. Toutes les commandes de cette page sont pour bash${N}: si ton terminal ouvre zsh, tape d'abord \`bash\`.`,
    },
    {
      type: 'prediction',
      id: 'fd-shell',
      terminal: 'bash',
      commande: 'ls -l /proc/$$/fd',
      placeholder: 'Quels numéros, et vers quoi pointent-ils ?',
      sortie: [
        'total 0',
        'lrwx------ 1 login 2024_paris 64 Oct 23 12:20 0 -> /dev/pts/1',
        'lrwx------ 1 login 2024_paris 64 Oct 23 12:20 1 -> /dev/pts/1',
        'lrwx------ 1 login 2024_paris 64 Oct 23 12:20 2 -> /dev/pts/1',
        'lrwx------ 1 login 2024_paris 64 Oct 23 12:20 255 -> /dev/pts/1',
      ].join('\n'),
      surligner: ['0 -> /dev/pts/1', '1 -> /dev/pts/1', '2 -> /dev/pts/1'],
      explication: `\`$$\` vaut le PID de ton shell. Les fd 0, 1 et 2 sont stdin, stdout et stderr${N}: tous pointent vers ton terminal. Le 255 est une copie du terminal que bash garde pour lui-même${N}; ton minishell n'en a pas besoin. Quand un process ouvre quelque chose (\`open\`, \`pipe\`), le kernel lui donne **le plus petit numéro libre**, ici 3. Sur macOS, \`/proc\` n'existe pas${N}: fais l'expérience au cluster.`,
      verif: { commande: 'ls -l /proc/$$/fd', attendu: ' 0 -> [\\s\\S]* 1 -> [\\s\\S]* 2 -> ' },
    },
    {
      type: 'texte',
      texte: `Pour aller plus loin sur la table des fd, en français${N}: [codequoi, «${N}Manipuler un fichier à l'aide de son descripteur en C${N}»](https://www.codequoi.com/manipuler-un-fichier-a-laide-de-son-descripteur-en-c/).`,
    },

    { type: 'titre', id: 'deux-extremites', texte: 'Un pipe, deux extrémités' },
    {
      type: 'texte',
      texte: `Un pipe est un buffer dans le kernel. On écrit par le **write end**, on lit par le **read end**, et les octets ressortent dans l'ordre où ils sont entrés. L'appel \`pipe()\` te rend ces deux extrémités sous forme de deux file descriptors, rangés dans un tableau de deux \`int\`.`,
    },
    {
      type: 'texte',
      texte: `Le buffer a une taille limitée (65${N}536 octets par défaut sous Linux). Quand il est plein, \`write\` bloque jusqu'à ce que quelqu'un lise. Quand il est vide, \`read\` bloque jusqu'à ce que quelqu'un écrive, ou jusqu'à EOF.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man** avant de continuer. La section DESCRIPTION de \`man 2 pipe\` dit lequel de \`pipefd[0]\` et \`pipefd[1]\` est le read end. Lis aussi RETURN VALUE${N}: ton minishell devra gérer l'échec.`,
    },
    { type: 'commande', terminal: 'bash', commande: 'man 2 pipe' },

    { type: 'titre', id: 'fork', texte: 'Ce que fork change' },
    {
      type: 'texte',
      texte: `\`fork\` copie tout le process, table des fd comprise. Les copies du child pointent vers **le même** pipe que celles du parent, pas vers un nouveau. Juste après, le parent et le child tiennent donc chacun les deux extrémités${N}: quatre fd ouverts sur un seul pipe. Une seule règle en découle, et presque tous les bugs de pipe en viennent${N}:`,
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `**Le reader ne reçoit EOF que lorsque plus aucun write end n'est ouvert, dans aucun process.** Tant qu'un seul fd pointe encore vers le write end, \`read\` attend sur un pipe vide, même si personne n'écrira jamais. La règle inverse existe aussi${N}: écrire dans un pipe dont tous les read ends sont fermés envoie **SIGPIPE** à l'écrivain, qui en meurt par défaut.`,
    },
    {
      type: 'texte',
      texte: `Vérifie-le dans l'atelier. Pars de «${N}Juste après fork()${N}», fais écrire le parent, puis coupe les extrémités une par une jusqu'à ce que le child se termine. Le pipe a reçu les fd 3 et 4${N}: les deux plus petits numéros libres.`,
    },
    { type: 'atelier', atelier: 'pipes' },
    {
      type: 'texte',
      texte: `Retiens la conséquence${N}: chaque process ferme les extrémités dont il ne se sert pas. Dans ton minishell, ce sont les children qui lisent et écrivent${N}; le parent, le shell, ne fait ni l'un ni l'autre et ferme donc les deux. Les deux règles sont dans [pipe(7)](https://man7.org/linux/man-pages/man7/pipe.7.html), section «${N}I/O on pipes and FIFOs${N}». En français, avec des schémas${N}: [codequoi, «${N}Pipe${N}: une méthode de communication inter-processus${N}»](https://www.codequoi.com/pipe-une-methode-de-communication-inter-processus/).`,
    },

    { type: 'titre', id: 'pipe-vivant', texte: 'Voir un pipe vivant' },
    {
      type: 'texte',
      texte: `Le kernel donne un numéro à chaque pipe. Dans \`/proc\`, il s'affiche sous la forme \`pipe:[numéro]\`, et tu peux le voir des deux côtés.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Lance un pipe qui dure',
          texte: `Dans un premier terminal${N}:`,
          commande: { terminal: 'terminal 1', commande: 'sleep 300 | cat' },
        },
        {
          titre: 'Regarde le stdin de cat',
          texte: `Dans un second terminal. Avant de lancer, devine vers quoi pointe le fd 0.`,
          prediction: {
            id: 'fd-cat',
            terminal: 'terminal 2',
            commande: 'ls -l /proc/$(pgrep -n cat)/fd',
            placeholder: 'Le fd 0 de cat pointe vers…',
            sortie: [
              'total 0',
              'lr-x------ 1 login 2024_paris 64 Oct 23 12:24 0 -> pipe:[482913]',
              'lrwx------ 1 login 2024_paris 64 Oct 23 12:24 1 -> /dev/pts/1',
              'lrwx------ 1 login 2024_paris 64 Oct 23 12:24 2 -> /dev/pts/1',
            ].join('\n'),
            surligner: ['pipe:[482913]'],
            explication: `Le stdin de \`cat\` est le read end du pipe (\`lr-x\`${N}: ouvert en lecture seule). Son stdout est resté le terminal. Le numéro du pipe change à chaque fois${N}: note le tien.`,
            verif: { commande: 'sleep 5 | cat & sleep 0.5; ls -l /proc/$!/fd', attendu: ' 0 -> pipe:\\[\\d+\\]' },
          },
        },
        {
          titre: "Retrouve l'autre extrémité",
          texte: `Refais la commande avec \`pgrep -n sleep\`. Devine quel fd de \`sleep\` pointe vers le pipe.`,
          prediction: {
            id: 'fd-sleep',
            terminal: 'terminal 2',
            commande: 'ls -l /proc/$(pgrep -n sleep)/fd',
            placeholder: 'Le pipe est sur le fd…',
            sortie: [
              'total 0',
              'lrwx------ 1 login 2024_paris 64 Oct 23 12:25 0 -> /dev/pts/1',
              'l-wx------ 1 login 2024_paris 64 Oct 23 12:25 1 -> pipe:[482913]',
              'lrwx------ 1 login 2024_paris 64 Oct 23 12:25 2 -> /dev/pts/1',
            ].join('\n'),
            surligner: ['pipe:[482913]'],
            explication: `Son fd 1 pointe vers **le même numéro**${N}: c'est le même pipe, vu de l'autre bout. \`sleep\` tient le write end (\`l-wx\`, écriture seule), \`cat\` tient le read end. Le shell, lui, a fermé les deux après avoir lancé ses children. Termine avec Ctrl-C dans le terminal 1.`,
            // meme pipe des deux cotes : le fd 1 de sleep et le fd 0 de cat ($!) ont le meme numero
            verif: { commande: 'sleep 5 | cat & sleep 0.5; readlink /proc/$(pgrep -n sleep)/fd/1 /proc/$!/fd/0', attendu: '(?<![\\s\\S])(pipe:\\[\\d+\\])\\n\\1\\s*(?![\\s\\S])' },
          },
        },
      ],
    },

    { type: 'titre', id: 'bug-courant', texte: 'Le bug le plus courant de minishell' },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Si \`ls | wc -l\` ne rend **jamais la main** dans ton minishell, un write end est resté ouvert quelque part. Souvent chez le parent, parfois chez le child lui-même${N}: \`execve\` ne ferme rien, les fd ouverts passent tels quels à la commande lancée.`,
    },
    {
      type: 'texte',
      texte: `Avant d'écrire une ligne de code, regarde ce que fait bash. Devine ce qui va s'afficher, et dans quel ordre.`,
    },
    {
      type: 'prediction',
      id: 'cat-cat-ls',
      terminal: 'bash',
      commande: 'cat | cat | ls',
      placeholder: "Ce qui s'affiche, et dans quel ordre",
      sortie: null,
      surligner: [],
      explication: `\`ls\` s'affiche tout de suite, car il ne lit pas son stdin. Bash attend ensuite deux appuis sur Entrée. À la première ligne, le premier \`cat\` la passe au second, qui l'écrit vers \`ls\`, déjà terminé${N}: le second \`cat\` meurt de SIGPIPE. À la deuxième, c'est le premier \`cat\` qui écrit dans un pipe sans reader. Tape ensuite \`echo \${PIPESTATUS[@]}\`${N}: \`141 141 0\`. Ton minishell doit faire pareil. S'il rend la main avant, il n'attend pas tous ses children. Si la deuxième Entrée ne rend pas la main, un read end est resté ouvert quelque part${N}: le \`cat\` peut encore écrire, et rien ne le tuera.`,
      verif: null,
      noteVerif: 'interactif, vérifié à la main',
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Lance ton minishell sous \`valgrind --track-fds=yes\`. À la sortie, valgrind liste chaque file descriptor resté ouvert, avec la pile d'appels qui l'a créé (compile avec \`-g\` pour avoir les lignes). Pour suivre aussi les commandes lancées par \`execve\`, ajoute \`--trace-children=yes\`.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'dessine', texte: 'Dessine un pipeline' },
    {
      type: 'texte',
      texte: `Tape une commande comme dans bash. Le schéma montre les processes et les pipes que ton minishell devra créer, et combien de fd le parent devra fermer.`,
    },
    { type: 'atelier', atelier: 'pipeline' },

    { type: 'titre', id: 'sigpipe', texte: 'SIGPIPE en vrai' },
    {
      type: 'texte',
      texte: `\`yes\` écrit \`y\` sans fin, \`head -1\` lit une ligne puis s'arrête. Que devient \`yes\`${N}? Lance la commande, retire 128 au résultat, puis cherche ce numéro dans \`man 7 signal\`.`,
    },
    {
      type: 'prediction',
      id: 'yes-head',
      terminal: 'bash',
      commande: 'yes | head -1; echo ${PIPESTATUS[0]}',
      placeholder: "L'exit status de yes",
      sortie: 'y\n141',
      surligner: ['141'],
      explication: `141, c'est 128 + 13, et le signal 13 est SIGPIPE. \`head\` s'est terminé, son read end s'est fermé, et l'écriture suivante de \`yes\` l'a tué. \`$?\`, lui, vaut 0${N}: c'est l'exit status de la dernière commande, \`head\`. Quand la dernière commande d'un pipeline meurt d'un signal, ton minishell doit rendre 128 + le numéro du signal dans \`$?\`.`,
      verif: { commande: 'yes | head -1; echo ${PIPESTATUS[0]}', attendu: '(?<![\\s\\S])y\\n141\\s*(?![\\s\\S])' },
    },
  ],
  verifie: [
    {
      question: `Juste après \`pipe(fd)\` puis \`fork()\`, combien de file descriptors pointent vers le pipe${N}?`,
      options: ['2', '4', '1'],
      bonne: 1,
      explication: `\`fork\` copie les file descriptors${N}: deux chez le parent, deux chez le child.`,
      revoir: 'fork',
    },
    {
      question: `Le child lit le pipe mais ne se termine jamais. Cause la plus probable${N}?`,
      options: ["Le parent n'a rien écrit", 'Un write end est resté ouvert, peut-être chez le child lui-même', 'Le pipe est plein'],
      bonne: 1,
      explication: `EOF n'arrive que lorsque plus aucun write end n'est ouvert, dans aucun process. Un parent qui n'écrit rien mais ferme son write end donne EOF tout de suite.`,
      revoir: 'fork',
    },
    {
      question: `Dans \`pipe(pipefd)\`, quel élément est le read end${N}?`,
      options: ['`pipefd[0]`', '`pipefd[1]`'],
      bonne: 0,
      explication: `C'est écrit dans la section DESCRIPTION de \`man 2 pipe\`.`,
      revoir: 'deux-extremites',
    },
    {
      question: `\`yes | head -1\`${N}: quel est l'exit status de \`yes\`${N}?`,
      options: ['0', '1', '141'],
      bonne: 2,
      explication: `128 + 13${N}: \`yes\` meurt de SIGPIPE en écrivant après la fin de \`head\`, qui a fermé son read end en se terminant.`,
      revoir: null,
    },
  ],
  defi: `Ton correcteur te demande d'afficher, après chaque pipeline, l'exit status de **chaque** commande, comme \`\${PIPESTATUS[@]}\` dans bash. Où ton code récupère-t-il ces status, et combien de lignes faut-il changer${N}? Fais-le sans IA, puis compare avec \`cat | cat | ls\` dans bash.`,
  precedent: { slug: 'execve', titre: 'execve et la recherche dans le PATH' },
  suivant: { slug: 'redirections', titre: 'Redirections et dup2' },
}
