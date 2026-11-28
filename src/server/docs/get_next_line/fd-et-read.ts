// Page « File descriptors et read » : matiere dans docs/ressources/get_next_line-carte.md, concept 2 et §2.3.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Les citations de man viennent de read(2), pipe(7) et open(2) de man-pages 5.10 (paquets manpages-dev et manpages d'Ubuntu 22.04, extraits au banc).
// Sous Rosetta, des fd sont deja ouverts dans chaque process : aucun programme n'affiche un numero de fd.
// Le terminal attend une saisie : `verif: null`, mesure via `script` (pseudo-terminal), sur Linux et macOS.
// Aucun programme ne garde d'octets d'un read a l'autre ni ne cherche de \n : ils affichent ce que rend chaque read.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const LECTURE = `cd "$(mktemp -d)" && cat > lecture.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

int	main(int argc, char **argv)
{
	size_t	n;
	char	*buf;
	ssize_t	r;
	ssize_t	max;
	long	appels;
	long	total;

	if (argc != 2)
		return (1);
	n = strtoul(argv[1], NULL, 10);
	buf = malloc(n);
	if (buf == NULL)
		return (1);
	appels = 0;
	total = 0;
	max = 0;
	r = 1;
	while (r > 0)
	{
		r = read(0, buf, n);
		printf("read -> %zd\\n", r);
		appels++;
		if (r > 0)
			total += r;
		if (r > max)
			max = r;
	}
	printf("appels = %ld, octets = %ld, max = %zd\\n", appels, total, max);
	free(buf);
	return (0);
}
EOF
cc -Wall -Wextra -Werror lecture.c -o lecture`

const FICHIER = `${LECTURE}
printf 'une ligne bien plus longue que sept\\ncourte\\n' > texte
./lecture 100 < texte
./lecture 100 < /dev/null`

const OFFSET = `cd "$(mktemp -d)" && cat > off.c <<'EOF'
#include <fcntl.h>
#include <stdio.h>
#include <unistd.h>

int	main(void)
{
	char	buf[4];
	ssize_t	r;
	int		fd;

	buf[0] = '#';
	buf[1] = '#';
	buf[2] = '#';
	buf[3] = '#';
	fd = open("f", O_RDONLY);
	if (fd < 0)
		return (1);
	r = 1;
	while (r > 0)
	{
		r = read(fd, buf, 3);
		printf("read -> %zd, buf = [%.4s]\\n", r, buf);
	}
	close(fd);
	return (0);
}
EOF
cc -Wall -Wextra -Werror off.c -o off && printf 'abcdefg' > f && ./off`

const MORCEAUX = `${LECTURE}
(printf 'ab'; sleep 0.3; printf 'cd\\n'; sleep 0.3; printf 'ef') | ./lecture 100`

const GROS = `${LECTURE}
head -c 200000 /dev/zero | ./lecture 1000000 | tail -1`

const TERMINAL = `${LECTURE}
./lecture 100`

const TES_FICHIERS = `${LECTURE}
printf '' > vide
printf '\\n' > nl
printf 'abc' > sansnl
printf 'un\\n\\ndeux\\ntrois' > lignes
head -c 2000 /dev/zero | tr '\\0' 'a' > longue
for f in vide nl sansnl lignes longue; do printf '< %-7s ' $f; ./lecture 42 < $f | tail -1; done
for f in vide nl sansnl lignes longue; do printf '| %-7s ' $f; cat $f | ./lecture 42 | tail -1; done`

const LENT = `${LECTURE}
head -c 2000 /dev/zero | tr '\\0' 'a' > longue
(head -c 50 longue; sleep 0.3; tail -c +51 longue) | ./lecture 42 | grep -v -- '-> 42$'`

export const fdEtRead: DocsPage = {
  projet: 'get_next_line',
  slug: 'fd-et-read',
  titre: 'File descriptors et read',
  intro: `Après cette page, tu sauras ce que rend un appel à \`read\` (un nombre d'octets, 0 ou -1), ce qu'il ne fait pas (terminer le tampon par un \`\\0\`, revenir en arrière), et pourquoi le même \`read(fd, buf, 42)\` ne rend pas la même chose sur un fichier, un pipe et un terminal.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  mans: ['man 2 read', 'man 7 pipe', 'man 2 open'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet dit de read' },
    {
      type: 'texte',
      texte: `Le sujet donne trois fonctions externes, «${N}read, malloc, free${N}»${N}: \`read\` est la seule qui lit. Le sujet ne la décrit pas, il fixe seulement la taille de ce que tu lui demandes${N}: «${N}add this option to your compiler call: -D BUFFER_SIZE=n It will define the buffer size for read().${N}» Et il prévient, au chapitre VII${N}: «${N}A file descriptor does not only point to regular files.${N}» Ta fonction reçoit un fd sans savoir ce qu'il y a derrière${N}: un fichier, un pipe, un terminal. Cette page montre ce que \`read\` rend dans chacun des trois cas.`,
    },
    {
      type: 'texte',
      texte: `Un file descriptor est un petit entier qui désigne un fichier ouvert par ton process${N}; 0, 1 et 2 sont stdin, stdout et stderr, et \`open\` rend «${N}the lowest-numbered file descriptor not currently open for the process${N}». La page [File descriptors et write](/comprendre/libft/file-descriptors-et-write) de libft les présente avec \`write\`${N}; ici, on lit. Dans get_next_line, ce n'est pas toi qui ouvres${N}: \`open\` et \`close\` ne sont pas autorisées, c'est le \`main\` qui appelle ta fonction qui ouvre le fichier et te passe son fd.`,
    },

    { type: 'titre', id: 'retours', texte: 'Un nombre, 0 ou -1' },
    {
      type: 'texte',
      texte: `Le prototype, dans \`<unistd.h>\`${N}: \`ssize_t read(int fd, void *buf, size_t count);\`. La DESCRIPTION${N}: «${N}read() attempts to read up to count bytes from file descriptor fd into the buffer starting at buf.${N}» «${N}Up to${N}»${N}: au plus \`count\`. La RETURN VALUE donne les trois cas${N}: «${N}On success, the number of bytes read is returned (zero indicates end of file), and the file position is advanced by this number.${N}» puis «${N}On error, -1 is returned, and errno is set appropriately.${N}»`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Un nombre n > 0', texte: `\`n\` octets ont été copiés au début de \`buf\`, de \`buf[0]\` à \`buf[n - 1]\`. \`n\` peut être plus petit que \`count\`.` },
        { titre: '0', texte: `Fin de fichier${N}: il n'y a plus rien à lire. Pour un pipe, cela veut dire que l'écrivain a fermé son côté. (\`read\` rend aussi 0 si tu lui demandes 0 octet${N}: la page [BUFFER_SIZE](/comprendre/get_next_line/buffer-size) y revient.)` },
        { titre: '-1', texte: `Erreur${N}: fd invalide, répertoire, fd ouvert en écriture seule… \`errno\` dit laquelle. La page [Erreurs et fd invalides](/comprendre/get_next_line/erreurs-et-fd-invalides) les passe en revue.` },
      ],
    },
    {
      type: 'texte',
      texte: `Le programme \`lecture\` sert à toute la page. Il appelle \`read(0, buf, n)\` en boucle, avec le \`n\` donné en argument, affiche chaque retour, et s'arrête au premier 0 ou -1. La dernière ligne résume${N}: le nombre d'appels, le total d'octets, le plus grand retour. Il lit le fd 0${N}: c'est le shell qui décide ce qu'il y a derrière (\`< fichier\`, un pipe, ou ton clavier). On lui donne d'abord un fichier de 43 octets (deux lignes), avec \`n\` = 100, puis \`/dev/null\`.`,
    },
    {
      type: 'prediction',
      id: 'fichier',
      terminal: 'bash',
      commande: FICHIER,
      placeholder: `Combien d'appels à read pour chaque lancement, et que rend chacun${N}?`,
      sortie: 'read -> 43\nread -> 0\nappels = 2, octets = 43, max = 43\nread -> 0\nappels = 1, octets = 0, max = 0',
      surligner: ['read -> 43', 'read -> 0'],
      explication: `On a demandé 100 octets, \`read\` en a rendu **43**${N}: tout ce que contenait le fichier. Ce n'est pas une erreur${N}: «${N}It is not an error if this number is smaller than the number of bytes requested${N}». Il a fallu un **deuxième** appel pour apprendre que le fichier était fini${N}: un retour plus petit que \`count\` ne veut pas dire «${N}fin${N}», seul 0 le dit. \`/dev/null\` se comporte comme un fichier vide${N}: 0 dès le premier appel. Note aussi que les 43 octets contiennent **deux** lignes${N}: \`read\` ne s'arrête pas au premier \`\\n\`, il ne sait pas ce qu'est une ligne.`,
      verif: { commande: FICHIER, attendu: '(?<![\\s\\S])read -> 43\\nread -> 0\\nappels = 2, octets = 43, max = 43\\nread -> 0\\nappels = 1, octets = 0, max = 0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'tampon', texte: "Ni \\0, ni retour en arrière" },
    {
      type: 'texte',
      texte: `\`buf\` est un \`void *\`${N}: \`read\` copie des octets, pas une chaîne. Il ne met pas de \`\\0\` après le dernier octet lu${N}; seuls les octets qu'il rend viennent de ce \`read\`, et le man ne promet rien sur le reste du tampon (en pratique, il n'y touche pas). Ce programme remplit un tampon de 4 octets avec \`#\`, puis lit un fichier de 7 octets (\`abcdefg\`, sans \`\\n\`) par \`read(fd, buf, 3)\`, jusqu'à 0. Après chaque appel, il affiche le retour et les 4 octets du tampon (\`%.4s\` en affiche au plus 4, il n'a pas besoin de \`\\0\`).`,
    },
    {
      type: 'prediction',
      id: 'offset',
      terminal: 'bash',
      commande: OFFSET,
      placeholder: 'Le retour et le contenu du tampon après chaque read',
      sortie: 'read -> 3, buf = [abc#]\nread -> 3, buf = [def#]\nread -> 1, buf = [gef#]\nread -> 0, buf = [gef#]',
      surligner: ['def#', 'gef#'],
      explication: `Le deuxième appel rend \`def\`, pas \`abc\`${N}: «${N}the file offset is incremented by the number of bytes read${N}». Le fd garde sa position, et chaque \`read\` reprend là où le précédent s'est arrêté. Il n'y a pas d'appel autorisé pour revenir en arrière${N}: ce qui a été lu est consommé. Le troisième appel rend 1 octet, \`g\`, et **laisse** \`ef\` du coup d'avant derrière lui${N}: seuls les \`r\` premiers octets du tampon viennent de ce \`read\`. Le \`#\` final n'a jamais été touché, et il n'y a de \`\\0\` nulle part. Si tu passes ce tampon à une fonction qui attend une chaîne, elle lira au-delà des octets lus. La page [Lire peu, sans revenir en arrière](/comprendre/get_next_line/lire-sans-revenir-en-arriere) part de cette position qui avance.`,
      verif: { commande: OFFSET, attendu: '(?<![\\s\\S])read -> 3, buf = \\[abc#\\]\\nread -> 3, buf = \\[def#\\]\\nread -> 1, buf = \\[gef#\\]\\nread -> 0, buf = \\[gef#\\]\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'pipe', texte: "Un pipe rend ce qui est arrivé" },
    {
      type: 'texte',
      texte: `Sur un fichier, tout est déjà là${N}: \`read\` rend \`count\` octets tant qu'il en reste assez. Un pipe, lui, se remplit pendant que tu lis. Le man de \`pipe\`${N}: «${N}If a process attempts to read from an empty pipe, then read(2) will block until data is available.${N}» Puis \`read\` rend ce qui est arrivé, pas ce que tu as demandé. Ici, l'écrivain envoie \`ab\`, attend 0,3 seconde, envoie \`cd\` et un \`\\n\`, attend encore, envoie \`ef\` et se termine. \`lecture\` demande 100 octets à chaque appel.`,
    },
    {
      type: 'prediction',
      id: 'morceaux',
      terminal: 'bash',
      commande: MORCEAUX,
      placeholder: `Combien d'appels, et combien d'octets chacun${N}?`,
      sortie: 'read -> 2\nread -> 3\nread -> 2\nread -> 0\nappels = 4, octets = 7, max = 3',
      surligner: ['read -> 2', 'read -> 3'],
      explication: `Trois morceaux de 2, 3 et 2 octets, au rythme de l'écrivain, alors que 100 étaient demandés à chaque fois. Le morceau de 3 est \`cd\\n\`${N}: le \`\\n\` est arrivé avec \`cd\`, et \`ef\` est venu plus tard, dans un autre \`read\`. Le man le dit${N}: «${N}The communication channel provided by a pipe is a byte stream: there is no concept of message boundaries.${N}» Un \`\\n\` n'arrête pas \`read\`, et \`read\` n'attend pas un \`\\n\` pour rendre la main. Le 0 arrive quand l'écrivain a fermé${N}: «${N}If all file descriptors referring to the write end of a pipe have been closed, then an attempt to read(2) from the pipe will see end-of-file (read(2) will return 0).${N}» Ces trois morceaux ont été mesurés à l'identique sous Linux x86_64, Linux arm64 et sur un Mac à puce Apple.`,
      verif: { commande: MORCEAUX, attendu: '(?<![\\s\\S])read -> 2\\nread -> 3\\nread -> 2\\nread -> 0\\nappels = 4, octets = 7, max = 3\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Même sans pause, un pipe ne rend pas tout d'un coup. Un pipe a une capacité limitée, sous Linux${N}: «${N}Since Linux 2.6.11, the pipe capacity is 16 pages (i.e., 65,536 bytes in a system with a page size of 4096 bytes).${N}» Quand il est plein, l'écrivain attend que le lecteur vide. Ici, \`head\` écrit 200${N}000 octets d'un trait, et \`lecture\` en demande 1${N}000${N}000 par appel. On ne garde que la ligne de résumé.`,
    },
    {
      type: 'prediction',
      id: 'gros',
      terminal: 'bash',
      commande: GROS,
      placeholder: `Un seul read de 200000${N}? Sinon, combien, et quel plus grand retour${N}?`,
      sortie: 'appels = 5, octets = 200000, max = 65536',
      surligner: ['max = 65536'],
      explication: `Aucun appel ne rend les 200${N}000 octets d'un coup, et aucun ne dépasse **65${N}536**, la capacité d'un pipe sous Linux (le même maximum a été mesuré sur un Mac à puce Apple). Le nombre d'appels, lui, change d'un lancement à l'autre (de 5 à 15 au banc, sur 25 essais)${N}: il dépend de qui, de l'écrivain ou du lecteur, a la main à chaque instant. Ne compte jamais sur une taille de morceau${N}: le man de \`pipe\` le dit lui-même, «${N}Applications should not rely on a particular capacity${N}».`,
      verif: { commande: GROS, attendu: '(?<![\\s\\S])appels = \\d+, octets = 200000, max = (?:[1-9]\\d{0,3}|[1-5]\\d{4}|6[0-4]\\d{3}|65[0-4]\\d{2}|655[0-2]\\d|6553[0-6])\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'terminal', texte: 'Un terminal rend une ligne par read' },
    {
      type: 'texte',
      texte: `Lancé sans redirection, \`lecture\` lit ton clavier. Le terminal ne transmet rien tant que tu n'as pas appuyé sur Entrée${N}: il garde la ligne pour te laisser la corriger (c'est le mode «${N}canonique${N}»). Tape \`bonjour\`, Entrée, \`monde\`, Entrée, puis ctrl-D sur la ligne vide.`,
    },
    {
      type: 'prediction',
      id: 'clavier',
      terminal: 'bash',
      commande: TERMINAL,
      placeholder: 'Ce que rend chaque read, ligne par ligne',
      sortie: 'bonjour\nread -> 8\nmonde\nread -> 6\nread -> 0\nappels = 3, octets = 14, max = 8',
      surligner: ['read -> 8', 'read -> 6', 'read -> 0'],
      explication: `Un \`read\` par ligne tapée, \`\\n\` compris${N}: 8 pour \`bonjour\\n\`, 6 pour \`monde\\n\`, alors que 100 étaient demandés. ctrl-D sur une ligne vide fait rendre 0${N}: pour \`read\`, c'est une fin de fichier. Attention au piège${N}: au clavier, un seul \`read\` ne rend **jamais** deux lignes, quelle que soit la taille demandée. Un test fait seulement au clavier ne montre donc pas le cas où un \`read\` contient plusieurs lignes${N}; c'est pour ça qu'il faut aussi tester avec un fichier et un pipe. Et si tu lances un programme qui lit stdin sans redirection, il attend ta saisie${N}: ce n'est pas une boucle infinie.`,
      verif: null,
      noteVerif: `Le terminal attend une saisie au clavier${N}: la commande ne peut pas tourner seule au banc. Mesuré à travers \`script\` (un vrai pseudo-terminal) sous Linux x86_64 et sur un Mac à puce Apple, avec les mêmes retours 8, 6 et 0${N}; ctrl-D n'apparaît pas dans la sortie.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Ce que rend un \`read\` dépend de ce qu'il y a derrière le fd, pas de ce que tu as demandé${N}: tout ce qui reste (fichier), ce qui est arrivé (pipe), une ligne (terminal). Un morceau peut contenir plusieurs \`\\n\`, un seul, ou aucun${N}; un \`\\n\` peut arriver seul dans un \`read\` et la suite dans le suivant. Ta fonction doit rendre les mêmes lignes dans tous les cas. Comment${N}? C'est ton travail${N}: les pages [Ligne, dernière ligne et fichier vide](/comprendre/get_next_line/ligne-et-fin-de-fichier) et [Lire peu, sans revenir en arrière](/comprendre/get_next_line/lire-sans-revenir-en-arriere) posent les questions.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** Dans \`man 2 read\`, lis DESCRIPTION et RETURN VALUE en entier${N}; dans \`man 7 pipe\`, les sections «${N}I/O on pipes and FIFOs${N}» et «${N}Pipe capacity${N}». En ligne, la version du banc${N}: [read(2)](https://manpages.ubuntu.com/manpages/jammy/man2/read.2.html), [pipe(7)](https://manpages.ubuntu.com/manpages/jammy/man7/pipe.7.html), [open(2)](https://manpages.ubuntu.com/manpages/jammy/man2/open.2.html). En français, [codequoi, «${N}Manipuler un fichier à l'aide de son descripteur en C${N}»](https://www.codequoi.com/manipuler-un-fichier-a-laide-de-son-descripteur-en-c/)${N}; elle présente aussi \`lseek\`, interdit ici.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'tes-fichiers', texte: 'Tes fichiers de test, avec BUFFER_SIZE = 42' },
    {
      type: 'texte',
      texte: `Reprends les fichiers de la [Vue d'ensemble](/comprendre/get_next_line/vue-ensemble) et passe-les à \`lecture\` avec 42, la valeur de l'exemple du sujet${N}: une fois par redirection (\`< fichier\`), une fois par un pipe (\`cat fichier |\`). On ne garde que la ligne de résumé de chaque lancement.`,
    },
    {
      type: 'prediction',
      id: 'resumes',
      terminal: 'bash',
      commande: TES_FICHIERS,
      placeholder: "Combien d'appels pour chaque fichier, par < et par cat |",
      sortie: '< vide    appels = 1, octets = 0, max = 0\n< nl      appels = 2, octets = 1, max = 1\n< sansnl  appels = 2, octets = 3, max = 3\n< lignes  appels = 2, octets = 14, max = 14\n< longue  appels = 49, octets = 2000, max = 42\n| vide    appels = 1, octets = 0, max = 0\n| nl      appels = 2, octets = 1, max = 1\n| sansnl  appels = 2, octets = 3, max = 3\n| lignes  appels = 2, octets = 14, max = 14\n| longue  appels = 49, octets = 2000, max = 42',
      surligner: ['appels = 1', 'appels = 49'],
      explication: `Pour chaque fichier, \`octets\` vaut ce qu'affichait \`wc -c\`, et il faut un appel de plus que de morceaux de 42${N}: le dernier, qui rend 0. \`vide\`${N}: un seul appel, qui rend 0. \`longue\`${N}: 47 appels de 42, un de 26, puis 0, soit 49. \`lignes\` tient en un seul \`read\`${N}: ses quatre lignes arrivent ensemble. Et les deux blocs sont **identiques**${N}: \`cat\` écrit chaque petit fichier d'un coup, avant que \`lecture\` le vide, si bien que ce pipe ne montre aucun morceau court. \`cat fichier | ./a.out\` ne suffit donc pas pour tester le cas du pipe.`,
      verif: { commande: TES_FICHIERS, attendu: '(?<![\\s\\S])< vide\\s+appels = 1, octets = 0, max = 0\\n< nl\\s+appels = 2, octets = 1, max = 1\\n< sansnl\\s+appels = 2, octets = 3, max = 3\\n< lignes\\s+appels = 2, octets = 14, max = 14\\n< longue\\s+appels = 49, octets = 2000, max = 42\\n\\| vide\\s+appels = 1, octets = 0, max = 0\\n\\| nl\\s+appels = 2, octets = 1, max = 1\\n\\| sansnl\\s+appels = 2, octets = 3, max = 3\\n\\| lignes\\s+appels = 2, octets = 14, max = 14\\n\\| longue\\s+appels = 49, octets = 2000, max = 42\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ecrivain-lent', texte: 'Un écrivain lent, pour voir un morceau court' },
    {
      type: 'texte',
      texte: `Pour que le pipe coupe là où tu veux, ralentis l'écrivain${N}: \`head -c 50\` envoie les 50 premiers octets de \`longue\`, \`sleep\` attend, \`tail -c +51\` envoie le reste. \`grep -v\` cache les lignes \`read -> 42\`, pour ne garder que les autres.`,
    },
    {
      type: 'prediction',
      id: 'morceau-court',
      terminal: 'bash',
      commande: LENT,
      placeholder: `Quels retours autres que 42${N}?`,
      sortie: 'read -> 8\nread -> 18\nread -> 0\nappels = 50, octets = 2000, max = 42',
      surligner: ['read -> 8'],
      explication: `Le premier \`read\` rend 42 des 50 octets arrivés, le deuxième les **8** qui restent, sans attendre la suite. Puis 46 appels de 42 et un de 18 pour les 1${N}950 octets suivants, et 0. Le même fichier, lu par \`<\`, donnait 49 appels sans aucun 8${N}: un \`read\` de 8 au milieu du fichier n'arrive pas par un fichier. Fais pareil avec ton fichier \`lignes\` et ton get_next_line${N}: \`(head -c 5 lignes; sleep 1; tail -c +6 lignes) | ./a.out\` coupe \`deux\` entre deux \`read\` (avec \`BUFFER_SIZE=42\`${N}: 5 octets, puis 9). Ta fonction doit rendre les mêmes lignes que par \`< lignes\`.`,
      verif: { commande: LENT, attendu: '(?<![\\s\\S])read -> 8\\nread -> 18\\nread -> 0\\nappels = 50, octets = 2000, max = 42\\s*(?![\\s\\S])' },
    },
  ],
  verifie: [
    {
      question: `\`read(fd, buf, 42)\` renvoie 0. Que s'est-il passé${N}?`,
      options: [
        `Une erreur${N}: \`errno\` dit laquelle`,
        `La fin du fichier${N}: plus rien à lire`,
        `Le tampon était plein${N}: il faut le vider`,
      ],
      bonne: 1,
      explication: `«${N}zero indicates end of file${N}». Une erreur rend -1, pas 0. Sur un pipe, 0 veut dire que l'écrivain a fermé son côté.`,
      revoir: 'retours',
    },
    {
      question: `Sur un pipe, \`read(fd, buf, 100)\` rend 3 alors que l'écrivain n'a pas fini. Que faut-il en conclure${N}?`,
      options: [
        `Une erreur${N}: on a demandé 100 octets, pas 3`,
        `La fin des données${N}: le prochain \`read\` rendra 0`,
        `Rien d'anormal${N}: 3 octets étaient disponibles`,
      ],
      bonne: 2,
      explication: `«${N}It is not an error if this number is smaller than the number of bytes requested${N}». Seul 0 annonce la fin${N}: le prochain \`read\` attendra la suite de l'écrivain.`,
      revoir: 'pipe',
    },
    {
      question: `\`read\` vient de rendre 5. Que sait-on de \`buf[5]\`${N}?`,
      options: [
        `Rien de promis${N}: seuls 5 octets viennent de ce \`read\``,
        `Un \`\\0\`${N}: \`read\` termine toujours le tampon`,
        `Un \`\\n\`${N}: \`read\` s'arrête après une ligne`,
      ],
      bonne: 0,
      explication: `\`read\` copie au plus \`count\` octets et rien d'autre${N}: ni \`\\0\`, ni arrêt sur un \`\\n\`. Le man ne promet rien au-delà des 5 octets rendus${N}; en pratique, on y trouve ce qui y était avant, comme le \`ef\` laissé dans le tampon de l'exemple.`,
      revoir: 'tampon',
    },
    {
      question: `Au clavier, avec \`read(0, buf, 1000)\`, combien de lignes tapées un seul \`read\` rend-il${N}?`,
      options: [
        `Autant qu'il en tient dans 1000 octets`,
        `Une seule${N}: le terminal rend ligne par ligne`,
        `Toutes${N}: \`read\` attend le ctrl-D`,
      ],
      bonne: 1,
      explication: `En mode canonique, le terminal transmet une ligne à chaque Entrée, et \`read\` la rend aussitôt. C'est pour ça qu'un test au clavier ne suffit pas${N}: il ne montre jamais deux lignes dans un seul \`read\`.`,
      revoir: 'terminal',
    },
  ],
  defi: `Ton correcteur te demande que ton \`main\` de test lise le fichier passé en argument, et stdin s'il n'y a pas d'argument. Fais-le sans IA, puis lance-le sur le même fichier de quatre façons${N}: en argument, avec \`< fichier\`, avec \`cat fichier |\` et avec \`(head -c 5 fichier; sleep 1; tail -c +6 fichier) |\`. Les lignes rendues sont-elles identiques dans les quatre cas, avec \`BUFFER_SIZE=1\` comme avec \`BUFFER_SIZE=42\`${N}?`,
  precedent: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  suivant: { slug: 'ligne-et-fin-de-fichier', titre: 'Ligne, dernière ligne et fichier vide' },
}
