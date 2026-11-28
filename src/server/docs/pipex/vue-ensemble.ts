// Page « Vue d'ensemble » : matiere dans docs/ressources/pipex-carte.md, sections 1, 2 et concept 1 (tableau « deja couvert » du §4, decisions du §5.B).
// Les sorties sont celles de l'image amd64 du banc (bash 5.1.16, gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Sujet v5.0 (intra) cite au mot pres ; la feuille de correction est la capture publique de 2023, en francais, citee telle quelle.
// stderr et stdout se melangent dans un ordre non fiable sous `docker run` : une `verif` qui lit les deux cherche chaque ligne par lookahead.
// Aucun programme ne combine pipe, fork, dup2 et execve, ne cherche dans le PATH ni ne decoupe une commande : le pipeline, on le regarde faire par bash.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const EXEMPLE = `cd "$(mktemp -d)"
printf 'a1 b\\na2\\nb3 a1\\n' > infile
< infile grep a1 | wc -w > outfile
echo "status $?"
cat outfile`

const INFILE_ABSENT = `cd "$(mktemp -d)"
printf 'ancien\\n' > outfile
< nofile cat | wc -l > outfile
echo "status $?"
cat outfile`

const NM_U = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdlib.h>
#include <unistd.h>

int	lancer(char **argv)
{
	if (getenv("PATH") == NULL)
		return (-1);
	return (execvp(argv[0], argv));
}
EOF
cc -Wall -Wextra -Werror -c t.c && nm -u t.o`

export const vueDEnsemble: DocsPage = {
  projet: 'pipex',
  slug: 'vue-ensemble',
  titre: "Vue d'ensemble",
  intro: `Après cette page, tu sauras ce que le sujet 5.0 de pipex te demande, ce qui change par rapport à libft, ft_printf et get_next_line, ce que le sujet ne dit pas, ce que vérifie la feuille de correction, ce que valent les testers publics, et dans quel ordre lire les concepts.`,
  duree: '10 min avec les tests',
  prerequis: null,
  mans: ['man 2 pipe', 'man 2 fork', 'man 2 execve', 'man 1 bash'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet 5.0 demande' },
    {
      type: 'texte',
      texte: `Cette fois, tu rends **un programme**, \`pipex\`. Le sujet le dit en une ligne${N}: «${N}Your program should be executed as follows: ./pipex file1 cmd1 cmd2 file2${N}». Puis${N}: «${N}It must take 4 arguments: • file1 and file2 are file names. • cmd1 and cmd2 are shell commands with their parameters.${N}» Les fichiers à rendre sont \`Makefile, *.h, *.c\`, et le Makefile a les règles \`NAME, all, clean, fclean, re\`.`,
    },
    {
      type: 'texte',
      texte: `Et surtout${N}: «${N}It must behave exactly like the following shell command: \`$> < file1 cmd1 | cmd2 > file2\`${N}». Le sujet ne te demande pas de faire «${N}quelque chose de proche${N}»${N}: il te donne une **référence**, que tu peux taper dans un terminal. Ses deux exemples${N}: \`./pipex infile "ls -l" "wc -l" outfile\`, «${N}Its behavior should be equivalent to: < infile ls -l | wc -l > outfile${N}», et \`./pipex infile "grep a1" "wc -w" outfile\`, équivalent à \`< infile grep a1 | wc -w > outfile\`. Note que \`"ls -l"\` est **un seul** argument de pipex, entre guillemets.`,
    },
    {
      type: 'texte',
      texte: `Ce qui change par rapport aux trois projets précédents${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Un programme et un Makefile', texte: `Ni fonction ni bibliothèque${N}: un exécutable nommé \`pipex\`, que le correcteur lance avec quatre arguments. «${N}You must submit a Makefile that compiles your source files. It must not perform unnecessary relinking.${N}»` },
        { titre: 'La libft autorisée', texte: `«${N}Libft authorized: Yes${N}», et la liste ajoute «${N}ft_printf or any equivalent YOU coded${N}». C'est l'inverse de get_next_line. La règle commune du chapitre II s'applique${N}: ta libft est copiée dans un dossier \`libft\` avec son Makefile, que le Makefile de pipex compile.` },
        { titre: 'Des processes', texte: `\`fork\`, \`pipe\`, \`dup2\`, \`execve\` et \`waitpid\` sont dans la liste${N}: c'est le premier projet où ton programme en lance d'autres et les attend.` },
        { titre: 'Un shell comme référence', texte: `Pour libft, la référence était la libc${N}; ici, c'est un shell. Le sujet ne dit pas lequel. Horizon prend \`bash --posix\` 5.1, celui du banc${N}; la page [Bash comme référence](/comprendre/pipex/comparer-a-bash) dit ce qui change avec zsh.` },
      ],
    },
    {
      type: 'prediction',
      id: 'exemple-sujet',
      terminal: 'bash',
      commande: EXEMPLE,
      placeholder: 'Le status, puis ce que contient outfile',
      sortie: 'status 0\n4',
      surligner: ['4'],
      explication: `\`grep a1\` garde deux lignes, \`a1 b\` et \`b3 a1\`, et \`wc -w\` compte leurs **mots**${N}: 4. \`outfile\` est créé par la redirection \`> outfile\`, et le status est celui de \`wc\`, la dernière commande. C'est exactement ce que \`./pipex infile "grep a1" "wc -w" outfile\` doit produire. L'autre exemple du sujet, \`ls -l\`, ne lit pas du tout son entrée${N}: \`< infile\` ne change rien à ce qu'il affiche. Une commande n'est pas obligée de lire ce qu'on branche sur son stdin.`,
      verif: { commande: EXEMPLE, attendu: '(?<![\\s\\S])status 0\\n\\s*4\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'fonctions', texte: 'Les fonctions autorisées' },
    {
      type: 'texte',
      texte: `La liste est fermée${N}: \`open, close, read, write, malloc, free, perror, strerror, access, dup, dup2, execve, exit, fork, pipe, unlink, wait, waitpid\`, plus ta libft, et «${N}ft_printf or any equivalent YOU coded${N}»${N}: ton ft_printf ou un équivalent que tu as codé. Ce qui **n'y est pas** compte autant${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Ni execvp ni execlp', texte: `Seul \`execve\` est permis, et il ne cherche pas la commande dans le PATH${N}: il prend un **chemin**. Trouver où est \`grep\` est à ta charge. La page [execve, argv et PATH](/comprendre/pipex/execve-argv-et-path) montre ce qu'\`execve\` fait et ne fait pas.` },
        { titre: 'Ni getenv ni system', texte: `L'environnement arrive par le troisième paramètre de \`main\`, \`envp\`. \`system\` lancerait un shell à ta place${N}: ce serait faire faire le projet par bash.` },
        { titre: 'access, perror, strerror, unlink', texte: `\`access\` teste un chemin avant \`execve\`, sans remplacer l'erreur que rend \`execve\`. \`perror\` et \`strerror\` donnent des messages dans le style du shell. \`unlink\` n'a d'usage évident que pour un fichier temporaire${N}: un indice pour le bonus here_doc, pas une obligation.` },
        { titre: 'Rien pour connaître un type de fichier', texte: `Ni \`stat\`, ni \`opendir\`, ni \`isatty\`, ni \`fcntl\`${N}: rien dans la liste ne permet de savoir à l'avance ce qu'est un fichier. On en déduit que, pour savoir si un fichier s'ouvre ou si une commande se lance, tu essaies, et tu lis l'erreur.` },
      ],
    },

    { type: 'titre', id: 'exigences', texte: 'Les exigences, et ce que la 5.0 a retiré' },
    {
      type: 'texte',
      texte: `Le chapitre IV pose trois exigences en plus du Makefile${N}: «${N}Your program must never terminate unexpectedly (e.g., segmentation fault, bus error, double free, etc.).${N}», «${N}Your program must not have memory leaks.${N}» et «${N}If you are unsure, handle errors the same way as the shell command: \`< file1 cmd1 | cmd2 > file2\`${N}». La première est plus stricte que la règle commune du chapitre II, qui excepte «${N}undefined behavior${N}»${N}: ici, aucune exception. Le sujet ne cite aucun nombre d'arguments à essayer${N}; on en déduit que pipex ne doit pas planter non plus avec 0, 1, 3 ou 5 arguments (vfurmane et michmos le lancent avec 0 à 3). Le chapitre II ajoute «${N}Memory leaks will not be tolerated${N}», et on en déduit que la règle vaut aussi dans un child qui n'a pas pu lancer sa commande.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `La version 3 du sujet, publique, disait «${N}You have to handle errors thoroughly.${N}». La 5.0 a retiré cette phrase. N'en conclus **pas** que les erreurs comptent moins${N}: «${N}handle errors the same way as the shell command${N}» est resté, et la seule feuille de correction publique, une capture de 2023, arrête la soutenance si «${N}La gestion des erreurs est correcte : fichiers (in)existants, droits des fichiers, binaire de commande (in)existants, etc.${N}» n'est pas cochée.`,
    },
    {
      type: 'texte',
      texte: `Le sujet se tait sur beaucoup de points, et tu devras choisir, puis défendre ton choix${N}: le message et le code de sortie quand le nombre d'arguments n'est pas 4${N}; le **format** des messages d'erreur${N}; le code de sortie de pipex (le shell rend celui de la dernière commande)${N}; un PATH absent de l'environnement (\`env -i\`)${N}; une commande vide (\`""\`)${N}; \`file1\` égal à \`file2\`. Il ne parle pas non plus des **quotes** dans une commande, comme \`"awk '{print $1}'"\`${N}: c'est hors sujet, mais un correcteur peut l'essayer, et tu dois savoir expliquer ce que fait ton pipex dans ce cas.`,
    },

    { type: 'titre', id: 'bonus-readme', texte: 'Le bonus, le README et la soutenance' },
    {
      type: 'texte',
      texte: `Le bonus (chapitre VI) a deux lignes. «${N}Handle multiple pipes.${N}»${N}: \`./pipex file1 cmd1 cmd2 cmd3 ... cmdn file2\` doit se comporter comme \`< file1 cmd1 | cmd2 | cmd3 ... | cmdn > file2\`. Et \`./pipex here_doc LIMITER cmd cmd1 file\` comme \`cmd << LIMITER | cmd1 >> file\`. Le PDF écrit «${N}Support « and » when the first parameter is "here_doc"${N}»${N}: les guillemets sont un artefact de LaTeX, lis \`<<\` et \`>>\`, comme dans les blocs de code de la même page. Les fichiers bonus portent le suffixe \`_bonus\`, et le Makefile a une règle \`bonus\`.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `«${N}The bonus part will only be assessed if the mandatory part is PERFECT. Perfect means the mandatory part has been integrally done and works without malfunctioning. If you have not passed ALL the mandatory requirements, your bonus part will not be evaluated at all.${N}» Un seul cas d'erreur traité autrement que par le shell, et le bonus n'est pas regardé.`,
    },
    {
      type: 'texte',
      texte: `Le README suit les règles du chapitre V, sans rien de propre à pipex${N}: «${N}Any required additions will be explicitly listed below.${N}», et aucune n'est listée (get_next_line, lui, demandait d'expliquer l'algorithme). Le chapitre sur l'IA est le même que pour les projets précédents, et son exemple de mauvaise pratique tombe pile${N}: «${N}It compiles, but I can't explain how it handles pipes. During the evaluation, I fail to justify and I fail my project.${N}» Le chapitre VII prévoit une courte modification de ton code pendant la soutenance, «${N}if it is mentioned in the evaluation guidelines${N}». Les règles communes (Norm, \`cc\` avec \`-Wall -Wextra -Werror\`, relink) sont détaillées dans la [Vue d'ensemble de libft](/comprendre/libft/vue-ensemble).`,
    },

    { type: 'titre', id: 'parcours', texte: 'Par où commencer' },
    {
      type: 'texte',
      texte: `Les concepts suivent le travail${N}: d'abord savoir comparer ton programme à bash, puis les briques une par une (processes, pipe, \`dup2\` et fichiers, \`execve\`), puis les erreurs et le status, qui font l'essentiel de la soutenance, puis les deux bonus. Tu les retrouves dans le menu, sous la Vue d'ensemble. Plusieurs renvoient à minishell pour aller plus loin${N}: chaque page pipex se lit seule.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Bash comme référence', texte: `Comparer \`file2\`, le status, stderr et la durée avec la commande shell, avant d'écrire une ligne de pipex. [Lire la page](/comprendre/pipex/comparer-a-bash).` },
        { titre: 'fork et waitpid', texte: `Deux children qui tournent en même temps, deux attentes, et le status de la **dernière** commande. [Lire la page](/comprendre/pipex/processes-et-waitpid).` },
        { titre: 'Le pipe et les fd à fermer', texte: `EOF, SIGPIPE, 64 Kio de capacité, et pourquoi un fd oublié bloque tout. [Lire la page](/comprendre/pipex/pipe-et-fd-a-fermer).` },
        { titre: 'dup2, file1 et file2', texte: `Brancher un fichier sur stdin ou stdout${N}; qui ouvre quoi, quand, et avec quels droits. [Lire la page](/comprendre/pipex/dup2-et-fichiers).` },
        { titre: 'execve, argv et PATH', texte: `Un chemin, un \`argv\`, un \`envp\`${N}: ce qu'\`execve\` attend et ce qu'il ne fait pas. [Lire la page](/comprendre/pipex/execve-argv-et-path).` },
        { titre: 'Erreurs et exit status', texte: `Fichiers, droits, commandes introuvables${N}: le message, le status et l'outfile de chaque cas. [Lire la page](/comprendre/pipex/erreurs-et-exit-status).` },
        { titre: `Bonus${N}: plusieurs pipes`, texte: `n commandes, n - 1 pipes, et le test des cinq pipes de la feuille de correction. [Lire la page](/comprendre/pipex/bonus-plusieurs-pipes).` },
        { titre: `Bonus${N}: here_doc`, texte: `\`here_doc LIMITER\`, le délimiteur exact et \`>>\` qui ajoute. [Lire la page](/comprendre/pipex/bonus-here-doc).` },
      ],
    },

    { type: 'titre', id: 'fiche', texte: 'La feuille de correction' },
    {
      type: 'texte',
      texte: `La seule copie publique, [une capture de l'intra en français](https://github.com/wormav/42_eval/tree/main/Cursus/Pipex), date de février 2023${N}: elle précède la version 3 et la 5.0, et ne parle ni du README ni de la modification en soutenance. Celle de l'intra peut différer. Elle pose la règle en une phrase${N}: «${N}La commande "./pipex file1 cmd1 cmd2 file2" doit se comporter comme cette commande : "< file1 cmd1 | cmd2 > fichier2"${N}».`,
    },
    {
      type: 'texte',
      texte: `Puis deux blocs. **Gestion des erreurs et des arguments**${N}: «${N}Le programme prend 4 arguments, ni plus, ni moins (sauf pour la partie bonus) et uniquement dans le bon ordre.${N}» et la phrase sur les fichiers, les droits et les binaires citée plus haut${N}; si l'un manque, «${N}l'évaluation s'arrête ici${N}». **Le programme**${N}: «${N}Le programme fait ce qui est demandé dans le sujet sans afficher des informations/étapes supplémentaires par rapport à la commande shell.${N}» et «${N}Faites vos propres tests et comparez les résultats du programme avec ceux de la sortie de la commande originale.${N}» Tout est **comparatif**${N}: ton correcteur tape la commande shell, puis ton pipex, et regarde l'outfile et ce qui s'affiche. Un \`printf\` de débogage oublié, et le bloc tombe.`,
    },
    {
      type: 'texte',
      texte: `Le bonus demande une partie obligatoire «${N}excellente${N}», «${N}avec une gestion d'erreur parfaite même en cas d'usage inattendu${N}». Pour les pipes${N}: «${N}Si c'est bon seulement pour 2 pipes dans la même commande mais pas pour 5, ce bonus ne doit pas être compté.${N}» Pour le here_doc${N}: «${N}Testez plusieurs fois quelque chose comme : "CMD << STOP_VALUE | CMD1 >> fichier1"${N}»${N}: plusieurs fois, parce que \`>>\` doit ajouter, pas écraser. Les flags sont ceux des autres projets, dont Crash, Leaks et Forbidden function.`,
    },

    { type: 'titre', id: 'testers', texte: 'Les testers et leurs conventions' },
    {
      type: 'texte',
      texte: `[pipex-tester de vfurmane](https://github.com/vfurmane/pipex-tester), le plus connu (dernier push en 2022), vérifie la compilation, les fonctions avec \`nm -u\`, l'absence de crash avec 0 à 3 paramètres, un infile introuvable, un outfile impossible, une commande introuvable, un PATH modifié, un chemin absolu et \`/dev/urandom\`. Il passe valgrind sous Linux. Il est **indulgent** sur le status${N}: tout code inférieur à 128 compte OK, un code différent de celui du shell n'est qu'un avertissement jaune.`,
    },
    {
      type: 'texte',
      texte: `[42_pipex_tester de michmos](https://github.com/michmos/42_pipex_tester), le plus récent (2025), rejoue la vraie commande shell et compare l'outfile, le **status exact** et la **durée**, à une seconde près${N}: un écart «${N}may indicate that your parent is not waiting for all children to terminate${N}». Il remplit l'outfile avant chaque test pour vérifier que \`>\` écrase et que \`>>\` ajoute, et lance une centaine de \`cat -e\` pour le bonus. Ses leaks ne portent que sur le parent.`,
    },
    {
      type: 'texte',
      texte: `[pipexMedic de gmarcha](https://github.com/gmarcha/pipexMedic) compare aussi stderr${N}: il remplace \`bash\` par \`pipex\` dans les messages de bash, puis exige les tiens à l'identique. Son README le dit lui-même${N}: «${N}Error tests are very punitive. There is no need to pass them to validate the project.${N}»`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Un message mot pour mot identique à celui de bash, avec le préfixe \`pipex:\`, est une **convention de tester**, pas une phrase du sujet${N}: ce qui compte, c'est que ton message dise la même chose que celui du shell. À l'inverse, le status et le contenu de l'outfile découlent de «${N}exactly like the shell${N}»${N}: un tester qui te met un avertissement jaune sur le status a raison sur le fond. Lance les testers **après** tes propres comparaisons${N}: un tester te dit qu'un cas échoue, pas pourquoi.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'infile-absent', texte: 'Le premier piège, tapé dans bash' },
    {
      type: 'texte',
      texte: `Avant de coder, tape les cas de la feuille de correction dans bash et note ce qu'il fait. Le plus surprenant${N}: \`file1\` n'existe pas. Ici, \`outfile\` contient déjà \`ancien\`.`,
    },
    {
      type: 'prediction',
      id: 'nofile',
      terminal: 'bash',
      commande: INFILE_ABSENT,
      placeholder: `Le message, le status, et ce que contient outfile`,
      sortie: 'bash: line 3: nofile: No such file or directory\nstatus 0\n0',
      surligner: ['status 0'],
      explication: `Le shell affiche l'erreur, mais **\`wc -l\` tourne quand même**${N}: il lit un pipe que personne n'écrit, voit la fin de l'entrée et écrit \`0\`. \`outfile\` a été tronqué puis rempli, et le status est celui de \`wc\`, la dernière commande${N}: 0. C'est le comportement attendu de pipex («${N}exactly like the shell${N}»). Beaucoup de pipex s'arrêtent au premier fichier manquant et rendent 1${N}: ce n'est pas ce que fait le shell, et michmos compare le status exact. Le préfixe \`bash: line 3:\` est celui de bash${N}; le tien est libre. Les autres cas sont dans [Erreurs et exit status](/comprendre/pipex/erreurs-et-exit-status).`,
      verif: { commande: INFILE_ABSENT, attendu: '(?=[\\s\\S]*nofile: No such file or directory)(?=[\\s\\S]*^status 0$)(?=[\\s\\S]*^0\\s*$)' },
    },
    {
      type: 'texte',
      texte: `Fais de même pour les trois familles de la feuille${N}: un fichier qui existe ou non (\`file1\`, puis \`file2\` dans un dossier qui n'existe pas), des droits (\`chmod 000\` sur \`file1\`, \`chmod 444\` sur \`file2\`), une commande qui existe ou non, en premier puis en second. Après chaque commande, \`echo $?\` puis \`cat outfile\`. Garde ces commandes${N}: ce sont tes tests, et la page [Bash comme référence](/comprendre/pipex/comparer-a-bash) en fait un harnais. Pour les droits, ne teste pas en root${N}: root ouvre un fichier même en \`chmod 000\`.`,
    },

    { type: 'titre', id: 'interdites', texte: 'Repérer une fonction interdite' },
    {
      type: 'texte',
      texte: `La feuille a un flag «${N}Forbidden function${N}», et vfurmane le vérifie avec \`nm -u\`, qui liste les symboles **utilisés mais non définis** dans un fichier objet. Ce fichier n'a rien de pipex${N}: une fonction qui appelle \`getenv\` puis \`execvp\`, compilée avec \`-c\` en \`t.o\`, jamais exécutée.`,
    },
    {
      type: 'prediction',
      id: 'nm-u',
      terminal: 'bash',
      commande: NM_U,
      placeholder: 'Les symboles que nm -u affiche',
      sortie: '                 U execvp\n                 U getenv',
      surligner: ['U execvp', 'U getenv'],
      explication: `\`U\` veut dire «${N}undefined${N}»${N}: \`t.o\` appelle ces deux fonctions, l'éditeur de liens les trouvera dans la libc. Aucune n'est dans la liste du sujet. Lance \`nm -u\` sur chacun de tes \`.o\`${N}: chaque \`U\` doit être une fonction autorisée, ou une fonction définie dans un de tes fichiers ou ta libft. Si tu vois \`__stack_chk_fail\`, ce n'est pas toi${N}: le gcc d'Ubuntu l'ajoute dès qu'une fonction a un tableau local. Sur un Mac à puce Apple, chaque nom commence par \`_\`.`,
      verif: { commande: NM_U, attendu: '(?<![\\s\\S])\\s*U execvp\\n\\s*U getenv\\s*(?![\\s\\S])' },
    },
  ],
  verifie: [
    {
      question: `Peut-on appeler \`execvp\` dans pipex, pour que la commande soit cherchée dans le PATH${N}?`,
      options: [
        `Oui${N}: elle vient de la libc, comme \`execve\``,
        `Non${N}: seul \`execve\` est dans la liste, la recherche est à écrire`,
        `Oui${N}: si elle est appelée depuis une fonction de la libft`,
      ],
      bonne: 1,
      explication: `La liste des fonctions externes ne contient que \`execve\`, qui prend un chemin et ne cherche rien. \`execvp\` serait une fonction interdite, flag «${N}Forbidden function${N}»${N}; la passer par la libft n'y change rien.`,
      revoir: 'fonctions',
    },
    {
      question: `\`file1\` n'existe pas. Que fait \`< file1 cat | wc -l > file2\` dans bash${N}?`,
      options: [
        `Il affiche une erreur, \`wc -l\` écrit \`0\` dans \`file2\`, et le status est 0`,
        `Il affiche une erreur et s'arrête${N}: \`file2\` n'est pas touché, et le status est 1`,
        `Rien n'est imposé${N}: le sujet ne parle pas des fichiers manquants`,
      ],
      bonne: 0,
      explication: `La redirection ratée ne touche que la première commande${N}; \`wc -l\` tourne sur une entrée vide et le status est le sien. Le sujet ne nomme pas ce cas, mais il dit «${N}exactly like the shell${N}» et «${N}handle errors the same way as the shell command${N}»${N}: c'est ce que pipex doit faire.`,
      revoir: 'exigences',
    },
    {
      question: `Ton pipex échoue sur un cas d'erreur de la partie obligatoire. Que devient ton bonus${N}?`,
      options: [
        `Il est évalué, mais compte moitié moins`,
        `Il est évalué normalement${N}: les deux parties sont indépendantes`,
        `Il n'est pas évalué du tout`,
      ],
      bonne: 2,
      explication: `«${N}The bonus part will only be assessed if the mandatory part is PERFECT.${N}» et «${N}If you have not passed ALL the mandatory requirements, your bonus part will not be evaluated at all.${N}» La feuille ajoute «${N}avec une gestion d'erreur parfaite même en cas d'usage inattendu${N}».`,
      revoir: 'bonus-readme',
    },
  ],
  defi: `Ton correcteur te demande que pipex rende le status de la **première** commande au lieu de la dernière, ou qu'il affiche sur stderr le pid de chaque child qu'il crée. Fais l'une des deux dans ton pipex, sans IA, et chronomètre-toi${N}: combien d'endroits de ton code as-tu touchés, et ton pipex attend-il toujours ses deux children${N}?`,
  precedent: null,
  suivant: { slug: 'comparer-a-bash', titre: 'Bash comme référence' },
}
