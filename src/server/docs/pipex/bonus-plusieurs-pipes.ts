// Page « Bonus : plusieurs pipes » : matiere dans docs/ressources/pipex-carte.md, concept 8 (tableau « deja couvert » du §4), §1.4 (bonus), §2.1 (fiche, 5 pipes), §2.2 (michmos, ~100 `cat -e`), §2.3 (beaucoup de pipes, cinq pipes), decision §5.B.8, annexe A (25-ulimit, 26-cinq-pipes).
// Les sorties sont celles de l'image amd64 du banc (bash 5.1.16) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Citations : bash(1) 5.1 (Pipelines) et getrlimit(2) (RLIMIT_NOFILE) relus dans bash 5.1-6ubuntu1.1 et manpages-dev 5.10 extraits au banc le 2026-11-07 (apt-get download, troff) ; pipe(7) via pipe-et-fd-a-fermer.
// Resume de minishell `pipes` (§5.B.8) : l'atelier `pipeline` est repris tel quel.
// Rosetta : les fd 3 a 8 environ sont des fichiers (/usr/bin/bash, /run/rosetta/rosetta) ; sous docker, le stderr du shell est un pipe. La mesure `note`
// ne compte que les pipes, et met 0, 1 et 2 a part : aucun numero de fd au-dela de 2 n'est affiche ni lu par une `verif`. Aucune inode comparee.
// Durees par motif, marges larges ; 100 `cat -e` sous `ulimit -n 12` finissent en 0,5 s au banc, la `verif` ne mesure pas de duree. ulimit dans un subshell.
// Anti-corrige : aucun programme C ; aucune regle de branchement par indice, ni en prose ; le pipeline, on le regarde faire par bash et on compte.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const CINQ = `< /etc/hostname cat | cat | cat | cat | cat | wc -l
echo "\${PIPESTATUS[@]}"`

const ENSEMBLE = `TIMEFORMAT=%R
{ time sleep 1 | sleep 1 | sleep 1 | sleep 1 | sleep 1 | sleep 1; } 2>&1`

const STATUS = `true | false | sh -c "exit 3" | true | sh -c "exit 5"; echo "status $?"
sh -c "exit 5" | true | false | true; echo "status $?"`

const NOTE = `cd "$(mktemp -d)"
note() { ls -l /proc/$BASHPID/fd > "fd-$1"; cat; }
< /etc/hostname note 1 | note 2 | note 3 | note 4 | note 5 | note 6 > outfile
for i in 1 2 3 4 5 6; do
  s=$(grep -c " [01] -> pipe:" fd-$i)
  a=$(grep -v " [012] -> " fd-$i | grep -c "pipe:")
  echo "commande $i : $s sur stdin/stdout, $a ailleurs"
done`

const CHAINE = `TIMEFORMAT=%R
{ time { echo a; sleep 3 > /dev/null & } | cat | cat | cat | wc -l; } 2>&1
{ time { echo a; sleep 3 & } | cat | cat | cat | wc -l; } 2>&1`

const SIGPIPE = `< /dev/urandom cat | cat | cat | head -c 5 > /dev/null
echo "\${PIPESTATUS[@]}"`

const CENT =`cd "$(mktemp -d)" && printf 'a\\n' > f
p="< f cat -e"; i=1
while [ $i -lt 100 ]; do p="$p | cat -e"; i=$((i + 1)); done
echo "$p" | tr -cd '|' | wc -c
( ulimit -n 12; eval "$p" > out; echo "status $?" )
cat out
tr -cd '$' < out | wc -c`

export const bonusPlusieursPipes: DocsPage = {
  projet: 'pipex',
  slug: 'bonus-plusieurs-pipes',
  titre: `Bonus${N}: plusieurs pipes`,
  intro: `Après cette page, tu sauras ce que le bonus «${N}multiple pipes${N}» demande, combien de pipes et de processes il met en jeu, et combien d'extrémités de pipe chaque commande de bash tient vraiment, mesuré dans \`/proc\`. Tu sauras aussi pourquoi un seul fd oublié au début de la chaîne bloque la dernière commande, et comment tester ton pipex avec cinq pipes puis avec cent commandes.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'pipe-et-fd-a-fermer', titre: 'Le pipe et les fd à fermer' },
  mans: ['man 7 pipe', 'man 2 getrlimit'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'n commandes, n − 1 pipes' },
    {
      type: 'texte',
      texte: `Le chapitre VI du sujet${N}: «${N}Handle multiple pipes. This: \`$> ./pipex file1 cmd1 cmd2 cmd3 ... cmdn file2\` Should behave like: \`< file1 cmd1 | cmd2 | cmd3 ... | cmdn > file2\`${N}». Entre n commandes, il y a n − 1 \`|\`, donc n − 1 pipes. Et bash(1)${N}: «${N}Each command in a pipeline is executed as a separate process (i.e., in a subshell).${N}» n commandes, n processes, plus le tien${N}: n + 1 processes en tout.`,
    },
    {
      type: 'texte',
      texte: `Tout ce que tu as vu avec deux commandes reste vrai, pour chaque pipe à la fois. Une commande qui lit un pipe reçoit EOF quand plus aucun write end de **ce** pipe n'est ouvert, dans aucun des n + 1 processes. Une commande qui écrit dans un pipe dont tous les read ends sont fermés meurt de SIGPIPE (revois [Le pipe et les fd à fermer](/comprendre/pipex/pipe-et-fd-a-fermer) si ces deux phrases ne te disent rien). Ce qui change, c'est le nombre${N}: avec 5 pipes, il y a 10 extrémités, et 6 processes à qui un \`fork\` peut en donner une copie.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Les règles du bonus.** Le chapitre VI${N}: «${N}The bonus part will only be assessed if the mandatory part is PERFECT.${N}» Le chapitre II${N}: «${N}Bonuses must be placed in _bonus.{c/h} files, unless the subject specifies otherwise${N}», avec une règle \`bonus\` dans le Makefile. La fiche de 2023 demande que la partie obligatoire prenne «${N}4 arguments, ni plus, ni moins (sauf pour la partie bonus)${N}»${N}: ton \`pipex\` obligatoire refuse toujours une troisième commande.`,
    },

    { type: 'titre', id: 'cinq-pipes', texte: 'Cinq pipes, comme la fiche' },
    {
      type: 'texte',
      texte: `La fiche de correction de 2023 fixe le seuil${N}: «${N}Si c'est bon seulement pour 2 pipes dans la même commande mais pas pour 5, ce bonus ne doit pas être compté.${N}» Voici cinq pipes dans bash${N}: six commandes, \`/etc/hostname\` (une ligne) en entrée. \`PIPESTATUS\` contient le status de chaque commande du dernier pipeline.`,
    },
    {
      type: 'prediction',
      id: 'cinq',
      terminal: 'bash',
      commande: CINQ,
      placeholder: 'Ce que wc affiche, puis les status',
      sortie: '1\n0 0 0 0 0 0',
      surligner: ['0 0 0 0 0 0'],
      explication: `La ligne traverse quatre \`cat\` et arrive à \`wc -l\`, qui compte \`1\`. Six status, un par commande${N}: chaque \`cat\` a lu jusqu'à EOF, chacun a fini proprement. Le même test en pipex${N}: \`./pipex /etc/hostname cat cat cat cat cat "wc -l" outfile\`, puis compare l'outfile et \`$?\`.`,
      verif: { commande: CINQ, attendu: '(?<![\\s\\S])1\\n0 0 0 0 0 0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ensemble', texte: 'Toutes en même temps, la dernière décide' },
    {
      type: 'texte',
      texte: `Les deux règles de [fork et waitpid](/comprendre/pipex/processes-et-waitpid) valent pour n commandes. bash(1)${N}: «${N}The shell waits for all commands in the pipeline to terminate before returning a value.${N}» Toutes, donc, et elles tournent en même temps. Six \`sleep 1\` en pipeline${N}: prédis la durée.`,
    },
    {
      type: 'prediction',
      id: 'six-sleep',
      terminal: 'bash',
      commande: ENSEMBLE,
      placeholder: `Une seconde, ou six${N}?`,
      sortie: '1.053',
      surligner: ['1.053'],
      explication: `Une seconde, pas six${N}: les six processes dorment en même temps, et bash attend le dernier réveillé. Un pipex bonus qui attend chaque commande avant de lancer la suivante mettrait six secondes ici, et bloquerait dès qu'une commande écrit plus de 64${N}Kio (la capacité d'un pipe). michmos compare la durée de ton pipex à celle de bash, à une seconde près. Ta mesure changera de quelques centièmes.`,
      verif: { commande: ENSEMBLE, attendu: '(?<![\\s\\S])[1-5]\\.\\d+\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Le status, lui${N}: «${N}The return status of a pipeline is the exit status of the last command, unless the pipefail option is enabled.${N}» (bash(1)). La dernière **du pipeline**, quel que soit le nombre de commandes qui échouent avant elle.`,
    },
    {
      type: 'prediction',
      id: 'status-derniere',
      terminal: 'bash',
      commande: STATUS,
      placeholder: 'Les deux status',
      sortie: 'status 5\nstatus 0',
      surligner: ['status 5', 'status 0'],
      explication: `5, le status de \`sh -c "exit 5"\`, la dernière commande. Puis 0${N}: la première commande rend 5, la troisième rend 1 (\`false\`), mais la dernière est \`true\`. Ton pipex garde le status de **cmdn**, et de personne d'autre.`,
      verif: { commande: STATUS, attendu: '(?<![\\s\\S])status 5\\nstatus 0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'extremites', texte: 'Compter les extrémités' },
    {
      type: 'texte',
      texte: `Cinq pipes, dix extrémités. Combien chaque commande de bash en tient-elle${N}? On peut le mesurer${N}: sous Linux, \`/proc/<pid>/fd\` liste les fd ouverts d'un process, et \`ls -l\` montre vers quoi chacun pointe, un fichier ou \`pipe:[numéro]\`. La fonction \`note\` écrit cette liste dans un fichier, puis recopie son entrée avec \`cat\`. Dans bash, \`$BASHPID\` est le process de la commande elle-même, pas le shell qui a lancé le pipeline. On met six \`note\` en pipeline, puis on compte, pour chacune, les pipes sur stdin et stdout, et les pipes **ailleurs**. Les fd 0, 1 et 2 sont mis à part${N}: ton stderr peut être un pipe (le banc d'Horizon tourne sous docker, c'est le cas), et les autres numéros changent d'une machine à l'autre.`,
    },
    {
      type: 'prediction',
      id: 'note',
      terminal: 'bash',
      commande: NOTE,
      placeholder: 'Pour chaque commande, combien de pipes sur stdin/stdout, combien ailleurs',
      sortie: 'commande 1 : 1 sur stdin/stdout, 0 ailleurs\ncommande 2 : 2 sur stdin/stdout, 0 ailleurs\ncommande 3 : 2 sur stdin/stdout, 0 ailleurs\ncommande 4 : 2 sur stdin/stdout, 0 ailleurs\ncommande 5 : 2 sur stdin/stdout, 0 ailleurs\ncommande 6 : 1 sur stdin/stdout, 0 ailleurs',
      surligner: ['0 ailleurs'],
      explication: `Sur dix extrémités, chaque commande en tient une ou deux, et **aucune** ailleurs que sur stdin et stdout. La première lit \`/etc/hostname\` et la dernière écrit dans l'outfile${N}: un seul pipe chacune. Ouvre \`fd-3\`${N}: au-delà de 2, rien que des fichiers. Un fd en trop ne se voit pas dans la sortie de ton pipeline${N}; ici, il apparaîtrait dans la colonne «${N}ailleurs${N}».`,
      verif: { commande: NOTE, attendu: '(?<![\\s\\S])commande 1 : 1 sur stdin/stdout, 0 ailleurs\\ncommande 2 : 2 sur stdin/stdout, 0 ailleurs\\ncommande 3 : 2 sur stdin/stdout, 0 ailleurs\\ncommande 4 : 2 sur stdin/stdout, 0 ailleurs\\ncommande 5 : 2 sur stdin/stdout, 0 ailleurs\\ncommande 6 : 1 sur stdin/stdout, 0 ailleurs\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Une extrémité de trop, et où ça bloque. Comme dans la page sur le pipe, un \`sleep 3\` part en fond dans la **première** commande${N}; cette fois, trois \`cat\` le séparent de \`wc -l\`. Dans la seconde ligne, son stdout n'est pas redirigé${N}: il garde une copie de la sortie de cette première commande.`,
    },
    {
      type: 'prediction',
      id: 'chaine',
      terminal: 'bash',
      commande: CHAINE,
      placeholder: 'Ce que wc affiche, et les deux durées',
      sortie: '1\n0.027\n1\n3.047',
      surligner: ['0.027', '3.047'],
      explication: `Trois secondes pour \`wc\`, quatre pipes plus loin. Chaque \`cat\` attend l'EOF de son entrée et ne finit pas, donc son voisin de droite attend à son tour, jusqu'à \`wc\`. L'attente se propage dans toute la chaîne. Dans ton pipex, quel process pourrait jouer le rôle du \`sleep\`${N}? S'il ne finit jamais, la dernière commande non plus.`,
      verif: { commande: CHAINE, attendu: '(?<![\\s\\S])1\\n[0-2]\\.\\d+\\n1\\n([3-9]|\\d\\d+)\\.\\d+\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Dans l'autre sens, SIGPIPE. \`/dev/urandom\` ne finit jamais${N}: trois \`cat\` le recopieraient pour toujours. Seule la dernière commande, \`head -c 5\`, s'arrête d'elle-même. Prédis les quatre status.`,
    },
    {
      type: 'prediction',
      id: 'sigpipe-chaine',
      terminal: 'bash',
      commande: SIGPIPE,
      placeholder: 'Les quatre status',
      sortie: '141 141 141 0',
      surligner: ['141 141 141'],
      explication: `\`head\` se termine, et son voisin de gauche meurt de SIGPIPE à sa prochaine écriture (141 = 128 + 13)${N}: plus personne ne lit ce qu'il écrit. Sa mort fait de même avec son propre voisin de gauche${N}: la fin remonte de voisin en voisin jusqu'au premier \`cat\`. Tout ça à condition qu'aucun process ne garde un read end qui n'est pas le sien${N}: sinon, un \`cat\` reste bloqué dans \`write\`, pipe plein, et ton pipex ne rend jamais la main. C'est le test \`/dev/urandom\` de vfurmane, avec plus de pipes.`,
      verif: { commande: SIGPIPE, attendu: '(?<![\\s\\S])141 141 141 0\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `À toi de compter pour ton pipex. Tape cinq commandes dans l'atelier, par exemple \`cat | cat | cat | cat | wc -l\`${N}: il dessine les processes et les pipes, et affiche un nombre de fd à fermer dans le parent${N}: ce compte suppose que le parent crée tous les pipes avant le premier \`fork\`, une façon de faire parmi d'autres (la partie «${N}Cent commandes${N}» pose la question). Puis, sur papier, pour chacun des n + 1 processes (le parent compris), écris quelles extrémités il garde juste avant que sa commande démarre. Pour le parent, combien lui en reste-t-il quand il attend${N}? L'atelier vient de minishell, la page [File descriptors et pipes](/comprendre/minishell/pipes) le reprend.`,
    },
    { type: 'atelier', atelier: 'pipeline' },

    { type: 'titre', id: 'cent', texte: 'Cent commandes' },
    {
      type: 'texte',
      texte: `michmos lance une centaine de \`cat -e\` à la suite. Chaque \`cat -e\` ajoute un \`$\` à la fin de chaque ligne${N}: après cent, on peut compter. Un process n'ouvre pas autant de fd qu'il veut${N}: «${N}RLIMIT_NOFILE This specifies a value one greater than the maximum file descriptor number that can be opened by this process.${N}» Au-delà, \`open\`, \`pipe\` et \`dup\` échouent avec \`EMFILE\` (getrlimit(2)). \`ulimit -n\` fixe cette limite pour le shell et tout ce qu'il lance${N}; ici, **12**, dans un subshell (les parenthèses), pour ne pas l'imposer au reste de ta session. La boucle construit la ligne de commande, \`eval\` la lance.`,
    },
    {
      type: 'prediction',
      id: 'cent-cat',
      terminal: 'bash',
      commande: CENT,
      placeholder: 'Le nombre de |, le status, et combien de $',
      sortie: '99\nstatus 0\na' + '$'.repeat(100) + '\n100',
      surligner: ['status 0', '100'],
      explication: `99 pipes, cent commandes, et ça passe avec 12 fd par process, alors que 99 pipes en demandent 198. bash n'a donc pas besoin de garder 99 pipes ouverts en même temps dans un seul process. Au banc, tout le pipeline prend une demi-seconde. Question pour ton pipex${N}: combien de pipes garde-t-il ouverts **en même temps**, dans le parent${N}? Avec \`ulimit -n\` à sa valeur par défaut (\`ulimit -n\` l'affiche, 1024 sur beaucoup de Linux), cent commandes passent dans les deux cas${N}; mais sache répondre si ton correcteur te pose la question.`,
      verif: { commande: CENT, attendu: '(?<![\\s\\S])99\\nstatus 0\\na\\${100}\\n100\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `**Tape \`ulimit -n\` toujours dans des parenthèses.** Sans elles, la limite s'applique à ton terminal pour le reste de la session, et bash ne peut pas la remonter${N}: l'autocomplétion, \`ls\` et ton éditeur lancé depuis ce terminal manquent de fd. Ouvre un nouveau terminal si ça t'arrive. \`/proc\` et \`$BASHPID\` n'existent que sous Linux et dans bash${N}: fais ces mesures au cluster.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'ton-bonus', texte: 'Tester ton pipex bonus' },
    {
      type: 'texte',
      texte: `Chaque test se lance deux fois, avec bash puis avec ton \`pipex\`, dans le même dossier. Compare l'outfile, \`$?\` et ce qui s'affiche sur stderr. Mets un \`timeout 10\` devant ton pipex${N}: 124 veut dire qu'il n'a pas rendu la main.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Cinq pipes', texte: `\`./pipex /etc/hostname cat cat cat cat cat "wc -l" outfile\` contre \`< /etc/hostname cat | cat | cat | cat | cat | wc -l > outfile\`. Puis avec un infile absent, puis avec une commande introuvable au milieu${N}: le status reste celui de la dernière, comme dans [Erreurs et exit status](/comprendre/pipex/erreurs-et-exit-status).` },
        { titre: 'Le status de la dernière', texte: `\`./pipex /etc/hostname cat cat "grep zzz" outfile; echo $?\` doit rendre 1, et \`./pipex /etc/hostname "grep zzz" cat cat outfile; echo $?\` doit rendre 0.` },
        { titre: 'Six commandes qui dorment', texte: `\`time ./pipex /etc/hostname "sleep 1" "sleep 1" "sleep 1" "sleep 1" "sleep 1" "sleep 1" outfile\`${N}: environ une seconde, comme bash. Six secondes, c'est que ton parent attend chaque commande avant de lancer la suivante.` },
        { titre: 'Cent commandes', texte: `Construis les arguments avec \`set --\`${N}: \`set --; i=0; while [ $i -lt 100 ]; do set -- "$@" "cat -e"; i=$((i + 1)); done\`, puis \`timeout 10 ./pipex f "$@" out; echo $?\` sur un fichier \`f\` d'une ligne. \`tr -cd '$' < out | wc -c\` doit afficher 100. Refais-le sous \`( ulimit -n 12; … )\` et note ce qui se passe${N}: tu dois savoir l'expliquer.` },
        { titre: 'Les fd de tes commandes', texte: `Mets \`ls -l /proc/self/fd\` au milieu${N}: \`./pipex /etc/hostname cat "ls -l /proc/self/fd" cat outfile\`, puis \`cat outfile\`. Après \`execve\`, \`ls\` liste sa propre table${N}: stdin et stdout sont des pipes, stderr est ton terminal, et la dernière ligne est le dossier que \`ls\` est en train de lire. Toute autre ligne \`pipe:\` est une extrémité que ton pipex lui a laissée. Compare avec \`< /etc/hostname cat | ls -l /proc/self/fd | cat > outfile\`.` },
        { titre: 'valgrind', texte: `\`valgrind --track-fds=yes --trace-children=yes ./pipex /etc/hostname cat cat cat "wc -l" outfile\`${N}: pour chaque process, compte les fd ouverts à la sortie qui ne sont ni 0, 1, 2, ni hérités. Avec cinq processes, une fuite se cache plus facilement qu'avec deux.` },
      ],
    },
    { type: 'titre', id: 'modifier', texte: 'Prédis, puis modifie la mesure' },
    {
      type: 'texte',
      texte: `Reprends la commande \`note\` de la partie «${N}Compter les extrémités${N}». Pour chaque modification, écris ce que tu attends, puis lance.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Dix commandes', texte: `Passe à dix \`note\` (et \`1 2 … 10\` dans la boucle). Les chiffres de la commande 5 changent-ils${N}?` },
        { titre: 'Un pipe dans la commande', texte: `Remplace \`cat\` par \`cat | cat\` dans le corps de \`note\`, sans rien changer d'autre. Les chiffres de «${N}ailleurs${N}» changent-ils${N}? Indice${N}: à quel moment \`ls\` regarde-t-il la table, avant ou après que le second pipe existe${N}?` },
        { titre: 'Un fd ouvert par le shell', texte: `Avant le pipeline, ajoute \`exec 7< /etc/hostname\`. Où le fd 7 apparaît-il dans \`fd-3\`${N}? Est-ce un pipe${N}? Un fd ouvert par le parent avant les \`fork\` passe à toutes les commandes${N}: dans ton pipex, ce serait \`file1\` ou \`file2\`.` },
      ],
    },
  ],
  verifie: [
    {
      question: `\`./pipex file1 cmd1 cmd2 cmd3 cmd4 cmd5 file2\`${N}: combien de pipes${N}?`,
      options: ['5', '4', '10'],
      bonne: 1,
      explication: `n commandes, n − 1 pipes${N}: un par \`|\` de \`< file1 cmd1 | cmd2 | cmd3 | cmd4 | cmd5 > file2\`. 10, c'est le nombre d'extrémités de cinq pipes.`,
      revoir: 'sujet',
    },
    {
      question: `Quel status rend \`< f cat | false | cat | wc -l\`${N}?`,
      options: [`Celui de \`wc\`, la dernière commande`, `Celui de \`false\`, la première qui échoue`, 'Celui de la commande qui finit en dernier'],
      bonne: 0,
      explication: `«${N}the exit status of the last command${N}»${N}: la dernière du pipeline, quel que soit l'ordre de fin, quel que soit le nombre d'échecs avant elle.`,
      revoir: 'ensemble',
    },
    {
      question: `Ton pipex bonus marche avec 2 pipes, mais pas avec 5. Le bonus est-il compté${N}?`,
      options: ['Oui, à moitié', 'Oui, si la partie obligatoire est parfaite', 'Non'],
      bonne: 2,
      explication: `La fiche de 2023${N}: «${N}Si c'est bon seulement pour 2 pipes dans la même commande mais pas pour 5, ce bonus ne doit pas être compté.${N}»`,
      revoir: 'cinq-pipes',
    },
    {
      question: `Dans un pipeline bash de six commandes, combien d'extrémités de pipe la quatrième commande tient-elle, en dehors de stdin et stdout${N}?`,
      options: ['0', '2', '8'],
      bonne: 0,
      explication: `Mesuré dans \`/proc\`${N}: aucune. Elle a un pipe sur stdin, un sur stdout, et rien d'autre${N}; une copie de plus pourrait retarder un EOF quelque part dans la chaîne.`,
      revoir: 'extremites',
    },
    {
      question: `Un process qui ne finit jamais garde une copie de la sortie de la **première** commande d'une chaîne de cinq. Que devient la dernière commande${N}?`,
      options: ['Rien, elle est trop loin', `Elle attend aussi${N}: chaque commande attend EOF, qui n'arrive pas au début de la chaîne`, 'Elle meurt de SIGPIPE'],
      bonne: 1,
      explication: `Le voisin de droite de la première commande n'a pas EOF, donc il ne finit pas, et son propre voisin de droite attend à son tour, jusqu'à la dernière.`,
      revoir: 'extremites',
    },
  ],
  defi: `Ton correcteur te demande d'afficher sur stderr, pour chaque commande, son numéro et son status quand elle se termine, **sans changer le status que rend ton pipex** ni l'outfile. Fais-le sans IA, chronomètre-toi, puis vérifie sur \`./pipex /etc/hostname cat false "grep zzz" cat outfile; echo $?\`${N}: quatre lignes sur stderr, et \`0\`. Les lignes peuvent sortir dans un autre ordre que celui des commandes${N}: sais-tu dire pourquoi${N}?`,
  precedent: { slug: 'erreurs-et-exit-status', titre: 'Erreurs et exit status' },
  suivant: { slug: 'bonus-here-doc', titre: `Bonus${N}: here_doc` },
}
