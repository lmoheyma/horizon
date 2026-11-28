// Page « Bash comme reference » : matiere dans docs/ressources/pipex-carte.md, concept 2 (§4), §2.2 et §2.3, §5.A.2 et §5.A.6, decisions §5.B.3 et §5.B.6, annexe A (09-attend, 06-dernier, 19-outfile-cree, 08-env-i).
// Les sorties sont celles de l'image amd64 du banc (bash 5.1.16, dash 0.5.11) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Sujet v5.0 (intra) cite au mot pres, chapitre II pour « We encourage you to create test programs ».
// Le banc n'a pas zsh : ce que la page en dit vient de la carte (§5.A.2, `zsh: command not found: x`), sans `verif`. dash, le `sh` d'Ubuntu, sert d'exemple mesure d'un autre shell.
// Aucune `verif` ne depend de l'ordre de deux messages (lookahead par message, ou `sort` avant lecture) ; les durees sont lues par motif (`^1\.[0-9]`).
// Le harnais de comparaison est decrit en etapes, jamais donne en script : c'est le travail de l'etudiant (carte, concept 2, experience 5).
// Aucun programme C sur cette page : le pipeline, on le regarde faire par bash.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const STATUS = `cd "$(mktemp -d)"
printf 'x\\n' > infile
< infile sh -c "exit 5" | cat > outfile
echo "status $?"
< infile cat | sh -c "exit 5" > outfile
echo "status $?"`

const DUREE = `TIMEFORMAT=%R
time (sleep 1 < /etc/hostname | sleep 1)
time (< nofile cat | sleep 1)`

const DEUX_SHELLS = `cd "$(mktemp -d)"
printf 'x\\n' > infile
< infile cat | nosuchcmd > attendu 2> err_bash
echo "bash $?"
sh -c "< infile cat | nosuchcmd > obtenu" 2> err_sh
echo "sh $?"
diff attendu obtenu && echo "outfiles identiques"
cat err_bash err_sh`

const PREREMPLI = `cd "$(mktemp -d)"
printf 'x\\n' > infile
printf 'ancien\\n' > outfile
< infile cat | nosuchcmd > outfile
echo "status $?"
echo "octets $(wc -c < outfile)"`

const TRIE = `cd "$(mktemp -d)"
{ < nofile cat | nosuchcmd > outfile; } 2> err
echo "status $?"
sort err`

const ENV_I = `env -i bash --posix -c 'env; ls -d /'`

export const comparerABash: DocsPage = {
  projet: 'pipex',
  slug: 'comparer-a-bash',
  titre: 'Bash comme référence',
  intro: `Après cette page, tu sauras comparer ton pipex à la commande shell sur les quatre points qui comptent (le contenu de \`file2\`, le status, stderr et la durée), pourquoi Horizon prend bash et pas zsh, quels pièges faussent une comparaison, et ce que bash ne peut pas trancher pour toi.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  mans: ['man 1 bash'],
  comprendre: [
    { type: 'titre', id: 'oracle', texte: 'Le sujet te donne la réponse' },
    {
      type: 'texte',
      texte: `Pour libft, tu comparais ta fonction à celle de la libc. Pour pipex, le sujet te donne une référence encore plus simple à interroger${N}: «${N}It must behave exactly like the following shell command: \`$> < file1 cmd1 | cmd2 > file2\`${N}». Pour tout cas qui a un équivalent en shell, la bonne réponse est ce que fait cette ligne dans un shell (les rares cas sans équivalent sont plus bas, dans «${N}Ce que bash ne tranche pas${N}»). Tu n'as pas à deviner ce que pipex doit faire avec un fichier absent ou une commande inconnue${N}: tu le tapes, et tu regardes.`,
    },
    {
      type: 'texte',
      texte: `Ça veut dire que tu peux écrire tes tests **avant** ton pipex. Le chapitre II le conseille pour tous les projets${N}: «${N}We encourage you to create test programs for your project, even though this work does not need to be submitted and will not be graded.${N}» Et il ajoute${N}: «${N}during defence, you are free to use your tests and/or the tests of the peer you are evaluating.${N}» La feuille de correction fait la même chose de son côté${N}: «${N}Faites vos propres tests et comparez les résultats du programme avec ceux de la sortie de la commande originale.${N}»`,
    },

    { type: 'titre', id: 'quatre-choses', texte: 'Quatre choses à comparer' },
    {
      type: 'texte',
      texte: `Un pipex peut écrire le bon \`file2\` et être faux quand même. Les testers publics se partagent quatre choses, et ton correcteur peut regarder les mêmes${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Le contenu de file2', texte: `Ce que la commande shell écrit dans l'outfile, à l'octet près${N}: \`diff\` entre l'outfile de bash et celui de ton pipex ne doit rien afficher. N'oublie pas le cas où le fichier existait déjà, et celui où il n'existait pas.` },
        { titre: 'Le status', texte: `\`echo $?\` **juste après** la commande, avant toute autre. michmos exige le status exact de bash${N}; vfurmane accepte tout code inférieur à 128 et ne met qu'un avertissement jaune${N}: le sujet, lui, dit «${N}exactly${N}».` },
        { titre: 'stderr', texte: `Ce qui s'affiche quand quelque chose rate. vfurmane cherche «${N}command not found${N}» dans stderr${N}; pipexMedic exige le message de bash mot pour mot, ce qui est une convention de tester. La feuille, elle, interdit d'afficher «${N}des informations/étapes supplémentaires par rapport à la commande shell${N}»${N}: un message de débogage oublié se voit ici.` },
        { titre: 'La durée', texte: `Combien de temps la commande met à rendre la main. michmos la mesure, à une seconde près${N}: un écart «${N}may indicate that your parent is not waiting for all children to terminate${N}».` },
      ],
    },
    {
      type: 'texte',
      texte: `Le status d'un pipeline n'est pas celui de n'importe quelle commande. \`sh -c "exit 5"\` est une commande qui ne fait rien et sort avec le code 5${N}: place-la une fois en premier, une fois en second.`,
    },
    {
      type: 'prediction',
      id: 'status-pipeline',
      terminal: 'bash',
      commande: STATUS,
      placeholder: 'Les deux status',
      sortie: 'status 0\nstatus 5',
      surligner: ['status 0', 'status 5'],
      explication: `bash(1) le dit${N}: «${N}The return status of a pipeline is the exit status of the last command, unless the pipefail option is enabled.${N}» En premier, le 5 de \`sh\` est perdu${N}: le status est celui de \`cat\`, 0. En second, c'est le sien, 5. \`$?\` ne te dit **rien** de la première commande${N}: pour la comparaison, c'est le seul status qui compte, puisque c'est celui que pipex doit rendre. vfurmane fait ce test avec un script qui sort en 5. La page [fork et waitpid](/comprendre/pipex/processes-et-waitpid) montre pourquoi «${N}la dernière${N}» veut dire la dernière du pipeline, pas la dernière à finir.`,
      verif: { commande: STATUS, attendu: '(?<![\\s\\S])status 0\\nstatus 5\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Reste la durée. \`time\` mesure une commande${N}; avec \`TIMEFORMAT=%R\`, il n'affiche que le temps écoulé, en secondes. \`sleep 1\` attend une seconde et n'écrit rien. Prédis les deux temps.`,
    },
    {
      type: 'prediction',
      id: 'duree',
      terminal: 'bash',
      commande: DUREE,
      placeholder: 'Les deux durées, à peu près',
      sortie: '1.073\nbash: line 3: nofile: No such file or directory\n1.065',
      surligner: ['1.073', '1.065'],
      explication: `Deux \`sleep 1\` en pipeline prennent **une** seconde, pas deux${N}: les deux commandes d'un pipeline tournent en même temps. Un pipex qui lance cmd1, l'attend, puis lance cmd2 mettrait deux secondes ici, et se bloquerait dès que cmd1 écrit plus que ce que tient un pipe (voir [Le pipe et les fd à fermer](/comprendre/pipex/pipe-et-fd-a-fermer)). Dans le second cas, \`cat\` n'a même pas pu démarrer, et bash attend **quand même** \`sleep\`${N}: «${N}The shell waits for all commands in the pipeline to terminate before returning a value.${N}» Un pipex qui n'attend pas ses children rend la main tout de suite. Tes chiffres varieront de quelques centièmes${N}: ce qui compte, c'est le 1 avant la virgule.`,
      verif: { commande: DUREE, attendu: '(?<![\\s\\S])(?=[\\s\\S]*nofile: No such file or directory)(?=[\\s\\S]*^1\\.[0-9]+$[\\s\\S]*^1\\.[0-9]+$)(?![\\s\\S]*^[02-9]\\.[0-9]+$)' },
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Pour ton pipex, la même mesure s'écrit \`time ./pipex /etc/hostname "sleep 1" "sleep 1" outfile\`. Tu cherches environ une seconde${N}: deux secondes ou zéro, c'est un problème de lancement ou d'attente, pas de \`sleep\`.`,
    },

    { type: 'titre', id: 'reference', texte: 'Quel shell, et quel message' },
    {
      type: 'texte',
      texte: `Le sujet dit «${N}the shell command${N}» sans nommer de shell, et la feuille dit «${N}la commande shell${N}». Horizon prend \`bash --posix\` 5.1, celui d'Ubuntu 22.04 et du banc qui vérifie chaque sortie de cette page. Les commandes de cette page sont pour bash${N}: si ton terminal ouvre zsh (le shell par défaut de macOS), tape d'abord \`bash --posix\`.`,
    },
    {
      type: 'texte',
      texte: `Pourquoi pas zsh${N}? Parce que zsh n'affiche pas les mêmes messages, et ne se comporte pas toujours comme bash. Pour une commande inconnue, bash écrit \`bash: nosuchcmd: command not found\`, zsh écrit \`zsh: command not found: nosuchcmd\` (ce message de zsh n'a pas été mesuré au banc d'Horizon, qui n'a pas zsh)${N}: même sens, mais le nom de la commande a changé de place. Si tu compares ton pipex à zsh sans le savoir, tu vas «${N}corriger${N}» des messages qui étaient justes, ou croire faux un comportement qui est celui de bash. Choisis un shell de référence, dis lequel en soutenance, et compare-toi toujours au même.`,
    },
    {
      type: 'texte',
      texte: `Le banc n'a pas zsh, mais il a un autre shell${N}: \`sh\`, qui sous Ubuntu est **dash**. Même pipeline, une commande introuvable en second, une fois par bash, une fois par dash. Chaque stderr va dans son fichier.`,
    },
    {
      type: 'prediction',
      id: 'deux-shells',
      terminal: 'bash',
      commande: DEUX_SHELLS,
      placeholder: 'Les deux status, le diff, les deux messages',
      sortie: 'bash 127\nsh 127\noutfiles identiques\nbash: line 3: nosuchcmd: command not found\nsh: 1: nosuchcmd: not found',
      surligner: ['outfiles identiques', 'command not found', 'not found'],
      explication: `Les deux shells créent l'outfile (vide${N}: \`diff\` ne voit aucune différence) et rendent 127. Seul le message change${N}: dash écrit \`not found\` là où bash écrit \`command not found\`, avec son propre préfixe. C'est exactement l'écart que tu auras entre bash et zsh, ou entre bash et ton pipex. Le status et l'outfile se comparent à l'identique${N}; le message se compare au **sens**. \`line 3\` est le numéro de la ligne dans la commande passée à \`bash -c\`${N}: dans un terminal interactif, bash écrit seulement \`bash: nosuchcmd: command not found\`.`,
      verif: { commande: DEUX_SHELLS, attendu: '(?=[\\s\\S]*^bash 127$)(?=[\\s\\S]*^sh 127$)(?=[\\s\\S]*^outfiles identiques$)(?=[\\s\\S]*nosuchcmd: command not found)(?=[\\s\\S]*^sh: 1: nosuchcmd: not found$)' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Le préfixe de ton message est libre${N}: \`pipex:\`, ton nom de programme, ou rien. Ce qui doit être là, c'est ce que dit bash${N}: le nom en cause (fichier ou commande) et la raison (\`No such file or directory\`, \`command not found\`, \`Permission denied\`). Recopier les messages de bash mot pour mot, préfixe \`pipex:\` compris, c'est ce qu'attend pipexMedic${N}: une **convention de tester**, pas une phrase du sujet.`,
    },

    { type: 'titre', id: 'pieges', texte: 'Deux pièges de comparaison' },
    {
      type: 'texte',
      texte: `**L'ordre des messages.** Quand les deux commandes échouent, elles écrivent chacune leur message sur le même stderr, en même temps. Sur neuf essais de \`< nofile cat | nosuchcmd\`, le banc a vu \`nofile\` en premier cinq fois et \`nosuchcmd\` en premier quatre fois. Bash lui-même ne donne pas toujours le même ordre${N}: si tu compares stderr ligne à ligne, ton pipex échouera un jour sur deux sans avoir changé. Compare l'**ensemble** des lignes, pas leur ordre.`,
    },
    {
      type: 'texte',
      texte: `**L'outfile qui existe déjà.** \`> file2\` crée le fichier s'il manque, et le **vide** s'il existe. Si tu lances toujours tes tests dans un dossier neuf, tu ne vérifies que la moitié${N}: un pipex qui oublie de vider le fichier passe tous tes tests et rate celui de michmos, qui remplit l'outfile avant chaque test. Prépare chaque cas deux fois${N}: sans outfile, et avec un outfile qui contient déjà du texte.`,
    },

    { type: 'titre', id: 'limites', texte: 'Ce que bash ne tranche pas' },
    {
      type: 'texte',
      texte: `Deux cas n'ont pas de réponse dans le shell. **Le nombre d'arguments**${N}: \`./pipex a b c\` n'a pas d'équivalent en \`< file1 cmd1 | cmd2 > file2\`. La feuille demande «${N}4 arguments, ni plus, ni moins${N}», le message et le status sont à toi${N}; seule exigence, ne pas planter. **Un environnement vide**${N}: \`env -i ./pipex ...\` lance pipex sans aucune variable, PATH compris. Le comparer à \`env -i bash -c '...'\` est trompeur, et la partie Essaie te montre pourquoi. Pour ce cas, Horizon te demande seulement de ne pas planter, de ne pas fuir et d'afficher une erreur.`,
    },
    {
      type: 'texte',
      texte: `Et les testers${N}? Lance-les **après** tes propres comparaisons. Un tester te dit qu'un cas échoue, rarement pourquoi${N}; et ce qu'il exige au-delà de bash (le format exact de stderr) reste sa convention. Tes tests à toi, tu sais ce qu'ils comparent, et tu peux les lancer devant ton correcteur.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'harnais', texte: 'Construire ton harnais' },
    {
      type: 'texte',
      texte: `Un harnais, c'est la même expérience lancée deux fois, une fois par bash, une fois par ton pipex, avec les quatre points comparés à chaque coup. Écris-le toi-même, en shell, avant ton pipex${N}: tu sauras ce qu'il teste. Pour chaque cas${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Deux outfiles préparés pareil', texte: `Un pour bash (\`attendu\`), un pour pipex (\`obtenu\`), tous deux absents, ou tous deux remplis du même texte. Attention${N}: si l'outfile est en cause (un dossier, un fichier en lecture seule), son nom apparaît dans le message${N}; compare alors le sens.` },
        { titre: 'La commande shell', texte: `\`< file1 cmd1 | cmd2 > attendu\`, stderr dans un fichier (\`2> err_bash\`), puis \`$?\` gardé dans une variable **tout de suite**.` },
        { titre: 'Ton pipex', texte: `\`./pipex file1 "cmd1" "cmd2" obtenu\`, stderr dans un autre fichier, \`$?\` gardé de même.` },
        { titre: 'Comparer', texte: `\`diff attendu obtenu\`${N}; les deux status${N}; les deux stderr **triés**, lus côte à côte${N}; et, pour les cas avec \`sleep\`, les deux durées.` },
      ],
    },
    {
      type: 'texte',
      texte: `Commence par le piège de l'outfile. Il contient \`ancien\`${N}; la seconde commande n'existe pas.`,
    },
    {
      type: 'prediction',
      id: 'prerempli',
      terminal: 'bash',
      commande: PREREMPLI,
      placeholder: 'Le message, le status, la taille de outfile',
      sortie: 'bash: line 4: nosuchcmd: command not found\nstatus 127\noctets 0',
      surligner: ['status 127', 'octets 0'],
      explication: `\`outfile\` fait **0 octet**${N}: \`ancien\` a disparu. Dans le process de la seconde commande, bash fait la redirection \`> outfile\` (le fichier est vidé) avant d'écrire \`command not found\`${N}; personne n'écrit rien ensuite. Un pipex qui renonce à ouvrir l'outfile parce que la commande est introuvable laisse \`ancien\` en place${N}: \`diff\` le verrait. Le pourquoi est dans [dup2, file1 et file2](/comprendre/pipex/dup2-et-fichiers).`,
      verif: { commande: PREREMPLI, attendu: '(?=[\\s\\S]*nosuchcmd: command not found)(?=[\\s\\S]*^status 127$)(?=[\\s\\S]*^octets 0$)' },
    },
    {
      type: 'texte',
      texte: `Maintenant les deux commandes ratent. \`{ ...; } 2> err\` envoie tout le stderr du pipeline dans \`err\`, et \`sort\` range les lignes dans l'ordre alphabétique${N}: quel que soit l'ordre d'arrivée, le résultat est le même.`,
    },
    {
      type: 'prediction',
      id: 'stderr-trie',
      terminal: 'bash',
      commande: TRIE,
      placeholder: 'Le status, puis les lignes de err',
      sortie: 'status 127\nbash: line 2: nofile: No such file or directory\nbash: line 2: nosuchcmd: command not found',
      surligner: ['status 127', 'nofile', 'nosuchcmd'],
      explication: `Deux messages, un par commande${N}: chacune a tenté sa partie, \`< nofile\` pour la première, la recherche de \`nosuchcmd\` pour la seconde. Le status est celui de la seconde, 127. Trié, \`err\` se compare au stderr trié de ton pipex, sans dépendre de qui a écrit le premier. Les préfixes différeront (\`bash: line 2:\` contre le tien)${N}: lis-les côte à côte plutôt que de les passer à \`diff\`.`,
      verif: { commande: TRIE, attendu: '(?=[\\s\\S]*^status 127$)(?=[\\s\\S]*nofile: No such file or directory)(?=[\\s\\S]*nosuchcmd: command not found)' },
    },
    {
      type: 'texte',
      texte: `Ajoute ensuite à ton harnais les trois familles de la feuille${N}: fichiers qui existent ou non, droits (\`chmod 000\` sur \`file1\`, \`chmod 444\` sur \`file2\`, jamais en root), commandes qui existent ou non, en premier puis en second. La page [Erreurs et exit status](/comprendre/pipex/erreurs-et-exit-status) donne ce que bash fait dans chaque cas${N}: prédis avant de lire.`,
    },

    { type: 'titre', id: 'env-vide', texte: 'Le cas où bash triche' },
    {
      type: 'texte',
      texte: `\`env -i\` lance une commande avec un environnement vide. Lance bash ainsi, fais-lui afficher son environnement avec \`env\`, puis demande-lui \`ls\`. Y aura-t-il un \`PATH=\`, et \`ls\` sera-t-il trouvé${N}?`,
    },
    {
      type: 'prediction',
      id: 'env-i',
      terminal: 'bash',
      commande: ENV_I,
      placeholder: 'Les variables affichées, puis ce que fait ls',
      sortie: 'PWD=/w\nSHLVL=1\n_=/usr/bin/env\n/',
      surligner: ['/'],
      explication: `bash ajoute trois variables à lui, mais **pas** \`PATH\`. Et pourtant \`ls\` est trouvé${N}: bash a un PATH par défaut, interne, qu'il n'exporte pas (bash(1)${N}: «${N}The default path is system-dependent${N}»). Ton pipex, lui, n'a que son \`envp\`${N}: sous \`env -i\`, il est vide, sans aucune ligne \`PATH=\`. Comparer \`env -i ./pipex\` à \`env -i bash -c\`, c'est comparer un programme sans PATH à un shell qui en a un caché. Ici, «${N}like the shell${N}» ne se transpose pas. Ton \`PWD\` sera le dossier courant${N}; \`/w\` est celui du banc.`,
      verif: { commande: ENV_I, attendu: '(?<![\\s\\S])(?![\\s\\S]*^PATH=)(?=[\\s\\S]*^SHLVL=)(?=[\\s\\S]*^/$)' },
    },
  ],
  verifie: [
    {
      question: `Que vaut \`$?\` après \`< infile sh -c "exit 5" | cat > outfile\`${N}?`,
      options: [`5${N}: le code de la commande qui a échoué`, `0${N}: le code de \`cat\`, la dernière commande`, `1${N}: le pipeline contient une erreur`],
      bonne: 1,
      explication: `«${N}The return status of a pipeline is the exit status of the last command${N}». Le 5 de la première commande est perdu${N}; c'est le 0 de \`cat\` que pipex doit rendre aussi.`,
      revoir: 'quatre-choses',
    },
    {
      question: `Les deux commandes d'un pipeline échouent. L'ordre de leurs deux messages sur stderr est-il fixe${N}?`,
      options: [`Oui${N}: celui de la première commande sort toujours en premier`, `Oui${N}: celui de la seconde sort toujours en premier`, `Non${N}: il change d'une exécution à l'autre`],
      bonne: 2,
      explication: `Les deux commandes tournent en même temps${N}: l'ordre a changé sur neuf essais au banc. Compare l'ensemble des lignes (triées, par exemple), jamais leur ordre.`,
      revoir: 'pieges',
    },
    {
      question: `bash affiche \`bash: line 1: nosuchcmd: command not found\` et ton pipex \`pipex: nosuchcmd: command not found\`. Est-ce une différence avec le shell${N}?`,
      options: [`Oui${N}: le message doit être identique, préfixe compris`, `Non${N}: le préfixe est libre, le sens est le même`, `Oui${N}: il faut écrire \`zsh:\`, le shell de ton terminal`],
      bonne: 1,
      explication: `Le sujet ne fixe aucun format. Le message dit la même chose que celui de bash${N}: le nom de la commande et la raison. L'identique mot pour mot est une convention de pipexMedic.`,
      revoir: 'reference',
    },
    {
      question: `\`time\` montre que ton pipex met 0,01 s sur \`./pipex /etc/hostname "sleep 1" "sleep 1" outfile\`. Qu'est-ce que ça indique${N}?`,
      options: [`Rien${N}: c'est plus rapide que bash, tant mieux`, `Que ton pipex n'attend pas ses children`, `Que les deux commandes tournent en parallèle`],
      bonne: 1,
      explication: `bash met environ une seconde${N}: il attend toutes les commandes du pipeline. Rendre la main avant, c'est ne pas les attendre${N}; michmos le signale.`,
      revoir: 'quatre-choses',
    },
  ],
  defi: `Ton correcteur te demande une option de débogage${N}: compilé avec \`-D DEBUG=1\`, pipex affiche sur stderr la commande que lance chaque child${N}; compilé sans, il ne doit rien afficher de plus que bash. Ajoute-la dans ton pipex, sans IA, et chronomètre-toi. Puis relance ton harnais sans la macro${N}: tous tes tests passent-ils encore, stderr compris${N}?`,
  precedent: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  suivant: { slug: 'processes-et-waitpid', titre: 'fork et waitpid' },
}
