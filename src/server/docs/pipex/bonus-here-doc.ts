// Page « Bonus : here_doc » : matiere dans docs/ressources/pipex-carte.md, concept 9 (tableau « deja couvert » du §4), §1.3 (unlink), §1.4 (bonus, artefact « and »), §2.1 (fiche, « Testez plusieurs fois »),
// §2.3 (delimiteur exact, >> deux fois, expansion, fin de l'entree, cmd qui ne lit pas), §5.A.8 (prompt), decisions §5.B.4, §5.B.5 et §5.B.8, annexe A (11-heredoc, 13-heredoc-eof, 14-trunc-append, c-efface reduit).
// Prompt : README de mcombeau (carte concept 9 et §5.A.8), cite comme source ici seulement ; le depot est ecarte par la carte §3.2 (corrige), la page ne le nomme pas.
// Les sorties sont celles de l'image amd64 du banc (bash 5.1.16, gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Citations : bash(1) 5.1 (Here Documents, Appending Redirected Output), open(2) (O_APPEND) et unlink(2) relus dans bash 5.1-6ubuntu1.1 et manpages-dev 5.10 extraits au banc le 2026-11-07 (apt-get download, troff).
// Resume de minishell `heredoc` (§5.B.8) : expansion, ctrl-C, plusieurs heredocs n'y sont pas refaits ; la page minishell est renvoyee.
// Aucune `verif` ne lit le terminal : chaque heredoc est ecrit dans la commande, ou donne a `bash --posix` sur son stdin par printf. La ligne `FIN ` porte une espace finale voulue, ecrite \u0020 pour qu'aucun editeur ne la retire.
// Le verifier met tout stdout avant tout stderr : le warning de fin d'entree est lu par un lookahead. Aucun numero de fd ni d'inode n'est lu (motifs \d+ et \S+).
// Anti-corrige : aucune boucle de lecture jusqu'au delimiteur, ni en C ni en prose ; aucune comparaison de ligne ecrite pour le projet ; pipe ou fichier temporaire, sans trancher.
// efface.c fait open (lecture), unlink, access, read ; le fichier est cree par le shell : ni fork, ni pipe, ni dup2, ni execve. Le here_doc, on le regarde faire par bash.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const DELIM = `cat << FIN | cat -e
un
  FIN
FIN\u0020
FINI
FIN`

const LU_AVANT = `printf 'ls -d / << FIN | cat\\nun\\ndeux\\nFIN\\necho suite\\n' | bash --posix`

const FIN_ENTREE = `printf 'cat << FIN | wc -l\\nun\\ndeux\\n' | bash --posix; echo "status $?"`

const APPEND = `cd "$(mktemp -d)"; umask 022
echo ancien > outfile
cat << FIN | wc -l >> outfile
un
deux
FIN
cat << FIN | wc -l >> outfile
trois
FIN
cat outfile
cat << FIN | wc -l >> neuf
x
FIN
stat -c '%A %s %n' neuf`

const RANGER = `ls -l /proc/self/fd/0 << FIN | grep -o -- '-> .*'
x
FIN
ls -l /proc/self/fd/0 << FIN | grep -o -- '-> .*'
$(seq 20000)
FIN`

const EFFACE = `cd "$(mktemp -d)" && cat > efface.c <<'EOF'
#include <fcntl.h>
#include <stdio.h>
#include <unistd.h>

/* unlink retire le nom, pas le fichier. Ni fork, ni pipe, ni dup2. */
int	main(void)
{
	int		fd;
	char	buf[32];
	ssize_t	n;

	fd = open("essai", O_RDONLY);
	if (fd == -1)
		return (perror("essai"), 1);
	unlink("essai");
	printf("apres unlink : access -> %d\\n", access("essai", F_OK));
	n = read(fd, buf, sizeof(buf));
	printf("read sur le fd deja ouvert -> %zd : %.*s", n, (int)(n > 0 ? n : 0), buf);
	close(fd);
	return (0);
}
EOF
cc -Wall -Wextra -Werror efface.c -o efface
echo 'toujours la' > essai
./efface
ls`

export const bonusHereDoc: DocsPage = {
  projet: 'pipex',
  slug: 'bonus-here-doc',
  titre: `Bonus${N}: here_doc`,
  intro: `Après cette page, tu sauras ce que \`./pipex here_doc LIMITER cmd cmd1 file\` doit reproduire, quelle ligne exactement termine le texte, ce que fait bash quand l'entrée s'arrête avant, pourquoi \`>>\` ajoute au lieu d'écraser, et quelles questions te poser avant de choisir où garder le texte, pipe ou fichier temporaire.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'dup2-et-fichiers', titre: 'dup2, file1 et file2' },
  mans: ['man 1 bash', 'man 2 open', 'man 2 unlink'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'here_doc, un mot et pas un fichier' },
    {
      type: 'texte',
      texte: `Le chapitre VI du sujet${N}: «${N}Support «${N}and${N}» when the first parameter is "here_doc". This: \`$> ./pipex here_doc LIMITER cmd cmd1 file\` Should behave like: \`cmd << LIMITER | cmd1 >> file\`${N}». Les guillemets «${N}and${N}» sont un accident de mise en page du PDF${N}: il faut lire «${N}\`<<\` and \`>>\`${N}», comme dans le bloc de code juste après.`,
    },
    {
      type: 'texte',
      texte: `Le premier argument n'est pas un nom de fichier, c'est le **mot** \`here_doc\`. Le deuxième, \`LIMITER\`, est le délimiteur${N}: la ligne qui marque la fin du texte. Viennent ensuite les deux commandes et l'outfile${N}: **5** arguments après le nom du programme, contre 4 pour la partie obligatoire. Le texte, ton pipex le lit sur **son** stdin, celui du terminal où tu le lances${N}; \`cmd\` le reçoit sur son stdin à elle, et \`cmd1\` écrit à la fin de \`file\`.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ce que demande la fiche.** La fiche de correction de 2023${N}: «${N}Le programme réplique l'utilisation de << et >>. Testez plusieurs fois quelque chose comme${N}: "CMD << STOP_VALUE | CMD1 >> fichier1"${N}». «${N}Plusieurs fois${N}», parce que \`>>\` doit ajouter à chaque passage. Le bonus ne compte que si la partie obligatoire est parfaite (chapitre VI), et il va dans des fichiers \`_bonus.c\` (chapitre II), comme [plusieurs pipes](/comprendre/pipex/bonus-plusieurs-pipes).`,
    },

    { type: 'titre', id: 'delimiteur', texte: 'La ligne qui termine, exactement' },
    {
      type: 'texte',
      texte: `bash(1), section «${N}Here Documents${N}»${N}: «${N}This type of redirection instructs the shell to read input from the current source until a line containing only delimiter (with no trailing blanks) is seen. All of the lines read up to that point are then used as the standard input […] for a command.${N}» Une ligne qui contient **seulement** le délimiteur. Ci-dessous, quatre lignes y ressemblent avant le vrai \`FIN\`${N}: \`un\`, puis \`FIN\` précédé de deux espaces, \`FIN\` suivi d'une espace, et \`FINI\`. \`cat -e\` ajoute un \`$\` en fin de ligne${N}: les espaces deviennent visibles.`,
    },
    {
      type: 'prediction',
      id: 'delimiteur-exact',
      terminal: 'bash',
      commande: DELIM,
      placeholder: 'Les lignes que cat -e affiche',
      sortie: 'un$\n  FIN$\nFIN $\nFINI$',
      surligner: ['  FIN$', 'FIN $', 'FINI$'],
      explication: `Quatre lignes de texte${N}: aucune des trois imitations n'a arrêté la lecture. Une espace avant, une espace après, une lettre de plus, et ce n'est plus le délimiteur. C'est le cas que les correcteurs tapent au clavier, par erreur ou exprès${N}: une ligne \`LIMITER\` suivie d'autre chose fait partie du texte, et ton pipex doit la transmettre à \`cmd\` telle quelle. Si ton pipex s'arrête sur \`FINI\` ou sur \`FIN \`, il ne fait pas comme bash.`,
      verif: { commande: DELIM, attendu: '(?<![\\s\\S])un\\$\\n  FIN\\$\\nFIN \\$\\nFINI\\$\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Le texte est lu en entier, jusqu'au délimiteur, **même si la commande ne le lit pas**. Pour le voir, il faut que bash lise sur son stdin, comme ton pipex${N}: \`printf\` lui donne un petit script, \`bash --posix\` le lit ligne à ligne. \`ls -d /\` affiche \`/\` et ne lit jamais son stdin.`,
    },
    {
      type: 'prediction',
      id: 'lu-avant',
      terminal: 'bash',
      commande: LU_AVANT,
      placeholder: `Ce qui s'affiche`,
      sortie: '/\nsuite',
      surligner: ['suite'],
      explication: `Aucun \`un: command not found\`${N}: \`un\` et \`deux\` ont été lus comme texte du heredoc, puis \`echo suite\`, après \`FIN\`, comme une commande. Que \`cmd\` lise ou non, le here_doc consomme l'entrée jusqu'au délimiteur, et rien de plus.`,
      verif: { commande: LU_AVANT, attendu: '(?<![\\s\\S])/\\nsuite\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'fin-entree', texte: `L'entrée qui s'arrête avant` },
    {
      type: 'texte',
      texte: `Et si le délimiteur n'arrive jamais${N}? Au clavier, ctrl-D en début de ligne signale la fin de l'entrée${N}: \`read\` rend 0, comme à la fin d'un fichier. Ici, le script s'arrête après \`deux\`, sans \`FIN\`.`,
    },
    {
      type: 'prediction',
      id: 'sans-delimiteur',
      terminal: 'bash',
      commande: FIN_ENTREE,
      placeholder: `Un message${N}? Ce que wc compte, et le status`,
      sortie: "bash: line 3: warning: here-document at line 1 delimited by end-of-file (wanted `FIN')\n2\nstatus 0",
      surligner: ['warning', '2', 'status 0'],
      explication: `bash prévient (un \`warning\`, pas une erreur), puis lance quand même la commande avec ce qu'il a lu${N}: \`wc\` compte 2 lignes, status 0. Le sujet ne dit rien de ce cas. Ce qui est sûr${N}: ton pipex ne doit ni planter, ni boucler, ni fuir quand son stdin se termine. Le reste (message ou non, commande lancée ou non), décide-le en sachant ce que fait bash. Ctrl-C pendant la lecture, c'est un signal${N}: minishell s'en occupe, pas pipex.`,
      verif: { commande: FIN_ENTREE, attendu: '(?=[\\s\\S]*warning: here-document at line 1 delimited by end-of-file \\(wanted .FIN.\\))(?=[\\s\\S]*^2\\nstatus 0$)' },
    },

    { type: 'titre', id: 'append', texte: `>>${N}: ajouter, pas écraser` },
    {
      type: 'texte',
      texte: `bash(1), section «${N}Appending Redirected Output${N}»${N}: \`>>\` ouvre le fichier «${N}for appending${N}», et «${N}If the file does not exist it is created.${N}» Côté \`open\`, c'est \`O_APPEND\` à la place d'\`O_TRUNC\`. open(2)${N}: «${N}The file is opened in append mode. Before each write(2), the file offset is positioned at the end of the file, as if with lseek(2).${N}» Pas de troncature, et chaque \`write\` va à la fin. Prédis le contenu de \`outfile\` après deux here_doc, puis les droits de \`neuf\`, qui n'existait pas.`,
    },
    {
      type: 'prediction',
      id: 'deux-fois',
      terminal: 'bash',
      commande: APPEND,
      placeholder: 'Le contenu de outfile, puis ce que dit stat',
      sortie: 'ancien\n2\n1\n-rw-r--r-- 2 neuf',
      surligner: ['ancien', '-rw-r--r-- 2 neuf'],
      explication: `\`ancien\` est toujours là, suivi des deux résultats l'un sous l'autre${N}: c'est ce que vérifie le «${N}Testez plusieurs fois${N}» de la fiche, et michmos remplit l'outfile avant chaque test pour le voir. \`neuf\` a été créé, avec les mêmes droits que pour \`>\` (\`O_CREAT\`, 0666 moins l'\`umask\`, revois [dup2, file1 et file2](/comprendre/pipex/dup2-et-fichiers)), et contient \`1\` plus un retour à la ligne${N}: 2 octets. Un \`O_TRUNC\` resté là effacerait \`ancien\`${N}; sans \`O_TRUNC\` ni \`O_APPEND\`, tu écrirais par-dessus le début du fichier.`,
      verif: { commande: APPEND, attendu: '(?<![\\s\\S])ancien\\n2\\n1\\n-rw-r--r-- 2 neuf\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Les \`$VAR\`, hors sujet.** bash remplace \`$HOME\` dans le texte quand le délimiteur n'est pas entre quotes${N}; le sujet n'en parle pas, aucun tester lu ne le vérifie, et pipex n'a que \`envp\` pour lire l'environnement${N}: tu peux t'en passer, et minishell s'en charge ([Heredoc](/comprendre/minishell/heredoc)).`,
    },

    { type: 'titre', id: 'ranger', texte: 'Où garder le texte' },
    {
      type: 'texte',
      texte: `Ton pipex lit le texte, puis \`cmd\` doit le trouver sur son fd 0. Entre les deux, il faut le garder quelque part${N}: c'est un choix de conception, et il est à toi. Regarde d'abord ce que fait bash. \`/proc/self/fd/0\` est le stdin de \`ls\` lui-même, \`grep -o\` garde ce vers quoi il pointe. \`$(seq 20000)\` sert juste à fabriquer un gros texte, plus de 100${N}000 octets. Lance-le au cluster${N}: \`/proc\` n'existe pas sous macOS.`,
    },
    {
      type: 'prediction',
      id: 'pipe-ou-fichier',
      terminal: 'bash',
      commande: RANGER,
      placeholder: 'Vers quoi pointe le stdin de ls, les deux fois',
      sortie: '-> pipe:[268514]\n-> /tmp/sh-thd.F92YjJ (deleted)',
      surligner: ['pipe:[268514]', '(deleted)'],
      explication: `Petit texte${N}: un pipe. Gros texte${N}: un fichier temporaire, déjà supprimé (\`(deleted)\`) mais toujours ouvert sur le fd 0 de \`ls\`. bash change de méthode selon la taille${N}; les numéros et le nom changeront chez toi. La page minishell [Heredoc](/comprendre/minishell/heredoc) fait la même mesure et va plus loin (plusieurs heredocs, ctrl-C, quotes).`,
      verif: { commande: RANGER, attendu: '(?<![\\s\\S])-> pipe:\\[\\d+\\]\\n-> /tmp/\\S+ \\(deleted\\)\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Pourquoi deux méthodes${N}? Côté pipe, tu as mesuré sa capacité dans [Le pipe et les fd à fermer](/comprendre/pipex/pipe-et-fd-a-fermer)${N}: 65${N}536 octets, et au-delà \`write\` attend que quelqu'un lise. Cette limite ne joue que si tout le texte est écrit avant que quelqu'un commence à lire${N}; et un pipe n'a ni nom ni place sur le disque, rien à créer ni à supprimer, il disparaît avec son dernier fd. Côté fichier, \`unlink\` est dans tes fonctions autorisées, et unlink(2) dit ce qu'il fait d'un fichier encore ouvert${N}: «${N}If the name was the last link to a file but any processes still have the file open, the file will remain in existence until the last file descriptor referring to it is closed.${N}» Le programme \`efface\` le vérifie seul${N}: le shell crée \`essai\`, le programme l'ouvre en lecture, supprime le nom, puis lit.`,
    },
    {
      type: 'prediction',
      id: 'unlink',
      terminal: 'bash',
      commande: EFFACE,
      placeholder: `access trouve-t-il essai${N}? Que rend read${N}? Que liste ls${N}?`,
      sortie: 'apres unlink : access -> -1\nread sur le fd deja ouvert -> 12 : toujours la\nefface\nefface.c',
      surligner: ['access -> -1', '12 : toujours la'],
      explication: `Après \`unlink\`, le nom n'existe plus${N}: \`access\` rend -1 et \`ls\` ne voit pas \`essai\`. Mais le fd déjà ouvert lit les 12 octets${N}: le fichier vit jusqu'au dernier \`close\`.`,
      verif: { commande: EFFACE, attendu: '(?<![\\s\\S])apres unlink : access -> -1\\nread sur le fd deja ouvert -> 12 : toujours la\\nefface\\nefface\\.c\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `**Les questions avant de choisir.** Avec un pipe${N}: qui écrit le texte, qui le lit, et en même temps ou l'un après l'autre${N}? Que se passe-t-il avec 100${N}000 octets${N}? Avec un fichier${N}: quel nom, dans quel dossier, que se passe-t-il si deux pipex tournent en même temps, ou si le fichier existe déjà${N}? Quand fais-tu \`unlink\`, et le fichier disparaît-il si ton pipex s'arrête sur une erreur${N}? Les deux méthodes marchent${N}; prends-en une, et sache défendre ses limites en soutenance.`,
    },

    { type: 'titre', id: 'prompt', texte: 'Un prompt pendant la lecture' },
    {
      type: 'texte',
      texte: `Dans un terminal, bash affiche \`> \` (sa variable \`PS2\`) avant chaque ligne d'un heredoc. Le sujet ne demande aucun prompt. La fiche de 2023 veut un programme «${N}sans afficher des informations/étapes supplémentaires par rapport à la commande shell${N}», et le README d'un projet pipex public raconte un bonus refusé pour une ligne de prompt en trop après le délimiteur. Ce que la fiche actuelle attend d'un prompt, Horizon ne le sait pas${N}: vérifie-le sur la fiche de ta soutenance, et si tu en affiches un, qu'il n'apparaisse ni dans \`file\` ni après le délimiteur.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'ton-here-doc', texte: 'Tester ton here_doc' },
    {
      type: 'texte',
      texte: `Chaque test se fait deux fois${N}: avec bash, puis avec ton pipex, dans un dossier neuf (\`cd "$(mktemp -d)"\`). Pour ne pas retaper le texte, donne-le par \`printf\`${N}: \`printf 'un\\ndeux\\nFIN\\n' | ./pipex here_doc FIN cat "wc -l" out_pipex\`, et côté bash \`printf 'cat << FIN | wc -l >> out_bash\\nun\\ndeux\\nFIN\\n' | bash --posix\`. Compare les outfiles (\`diff\`), \`$?\` et stderr. Un \`timeout 10\` devant ton pipex${N}: 124 veut dire qu'il attend encore.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Au clavier', texte: `\`./pipex here_doc FIN cat "wc -l" out\`, tape trois lignes, puis \`FIN\`. Puis \`cat << FIN | wc -l >> out\` dans bash. Même compte${N}? Ton pipex affiche-t-il quelque chose de plus que bash${N}?` },
        { titre: 'Plusieurs fois', texte: `Lance trois fois le même test sur le même outfile, rempli d'abord avec \`ancien\`. \`cat out\`${N}: \`ancien\` puis trois résultats. Fais-le aussi sur un outfile qui n'existe pas, et compare les droits avec \`stat -c '%A'\`.` },
        { titre: 'Faux délimiteurs', texte: `\`printf 'un\\n  FIN\\nFIN \\nFINI\\nFIN\\n' | ./pipex here_doc FIN cat cat out\`, puis \`cat -e out\`${N}: les quatre lignes du test de bash, espaces comprises.` },
        { titre: 'Sans délimiteur', texte: `\`printf 'un\\ndeux\\n' | timeout 10 ./pipex here_doc FIN cat "wc -l" out; echo $?\`. Ni crash, ni 124. Puis au clavier, ctrl-D en début de ligne au lieu de \`FIN\`.` },
        { titre: 'Après le délimiteur', texte: `\`printf 'un\\nFIN\\ndeux\\n' | ./pipex here_doc FIN cat cat out\`${N}: \`deux\` ne doit pas être dans \`out\`. Et \`printf 'un\\nFIN\\n' | ./pipex here_doc FIN "ls -d /" cat out\`${N}: \`/\`, sans blocage, même si \`ls\` ne lit rien.` },
        { titre: 'Un gros texte', texte: `\`{ seq 20000; echo FIN; } | timeout 10 ./pipex here_doc FIN cat "wc -l" out\`${N}: \`out\` doit contenir 20000. C'est là que le choix pipe ou fichier se teste.` },
        { titre: 'Le stdin de cmd', texte: `\`printf 'x\\nFIN\\n' | ./pipex here_doc FIN "ls -l /proc/self/fd/0" cat out\`, puis \`cat out\`${N}: un pipe ou un fichier, et sous quel nom${N}? Si c'est un fichier, existe-t-il encore après la fin de ton pipex${N}?` },
        { titre: 'Arguments', texte: `\`./pipex here_doc FIN cat out\` (4 arguments) et \`./pipex here_doc\` seul${N}: pas de crash, pas de fuite. Puis \`valgrind --track-fds=yes --trace-children=yes\` sur le test au clavier.` },
      ],
    },
    { type: 'titre', id: 'modifier', texte: 'Prédis, puis modifie' },
    {
      type: 'texte',
      texte: `Reprends les commandes de la partie Comprendre. Pour chaque modification, écris ce que tu attends, puis lance.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Un autre délimiteur', texte: `Dans le test des faux délimiteurs, remplace \`<< FIN\` par \`<< FINI\`. Quelles lignes \`cat -e\` affiche-t-il, et pourquoi le dernier \`FIN\` en fait-il partie${N}?` },
        { titre: '> au lieu de >>', texte: `Dans le test des deux here_doc, remplace les deux \`>> outfile\` par \`> outfile\`. Que reste-t-il de \`ancien\`, et du premier résultat${N}?` },
        { titre: 'Le gros texte, plus petit', texte: `Remplace \`seq 20000\` par \`seq 1000\`, puis \`seq 10000\`, puis \`seq 16000\`, et regarde à chaque fois \`wc -c\` sur la sortie de \`seq\`. Entre quelles tailles bash passe-t-il au fichier${N}? Compare avec la capacité d'un pipe.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Combien d'arguments pour \`./pipex here_doc FIN cat wc out\`${N}?`,
      options: ['5', '4', '6'],
      bonne: 0,
      explication: `\`here_doc\`, \`FIN\`, deux commandes et l'outfile${N}: 5, contre 4 pour la partie obligatoire.`,
      revoir: 'sujet',
    },
    {
      question: `Avec \`<< FIN\`, la ligne \`FIN \` (suivie d'une espace) termine-t-elle le texte${N}?`,
      options: ['Oui', 'Non', 'Seulement si elle est la dernière'],
      bonne: 1,
      explication: `«${N}a line containing only delimiter (with no trailing blanks)${N}»${N}: une espace après, ou avant, et la ligne fait partie du texte.`,
      revoir: 'delimiteur',
    },
    {
      question: `\`cmd << FIN | cmd1 >> out\`, et \`out\` n'existe pas. Que se passe-t-il${N}?`,
      options: ['Erreur, `>>` exige un fichier existant', 'Le here_doc est ignoré', 'Il est créé'],
      bonne: 2,
      explication: `«${N}If the file does not exist it is created.${N}» \`>>\` ne diffère de \`>\` que s'il existe déjà${N}: il ajoute au lieu de vider.`,
      revoir: 'append',
    },
    {
      question: `L'entrée se termine avant la ligne \`FIN\`. Que fait bash${N}?`,
      options: ['Il affiche une erreur et ne lance rien', `Il prévient, puis lance la commande avec ce qu'il a lu`, 'Il attend indéfiniment'],
      bonne: 1,
      explication: `Un \`warning\`, puis la commande tourne sur les lignes lues, status 0. Ton pipex, lui, ne doit au moins ni planter ni boucler.`,
      revoir: 'fin-entree',
    },
    {
      question: `bash range-t-il toujours le texte d'un heredoc dans un pipe${N}?`,
      options: [`Non${N}: un pipe pour un petit texte, un fichier temporaire supprimé pour un gros`, 'Oui', 'Non, toujours dans un fichier'],
      bonne: 0,
      explication: `Mesuré dans \`/proc/self/fd/0\`. Un pipe a une capacité limitée, un fichier supprimé avec \`unlink\` vit tant qu'il est ouvert${N}: chaque méthode a sa limite à connaître.`,
      revoir: 'ranger',
    },
  ],
  defi: `Ton correcteur te demande d'afficher \`heredoc> \` sur la sortie standard avant chaque ligne lue, sans que ce texte arrive dans \`file\` et sans ligne de prompt en trop après le délimiteur. Fais-le sans IA, chronomètre-toi, puis vérifie au clavier, puis avec \`printf 'un\\nFIN\\n' | ./pipex here_doc FIN cat cat out\`${N}: \`cat out\` ne doit afficher que \`un\`. Variante${N}: faire reconnaître le délimiteur même suivi d'espaces${N}; qu'est-ce qui change alors par rapport à bash${N}?`,
  precedent: { slug: 'bonus-plusieurs-pipes', titre: `Bonus${N}: plusieurs pipes` },
  suivant: null,
}
