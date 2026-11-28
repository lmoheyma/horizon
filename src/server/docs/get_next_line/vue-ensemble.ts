// Page « Vue d'ensemble » : matiere dans docs/ressources/get_next_line-carte.md, sections 1, 2 et concept 1.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Sous Rosetta, des fd sont deja ouverts dans chaque process : aucune `verif` ne predit un numero de fd rendu par open (le fd 42 est une entree, jamais ouvert).
// Aucune page ne montre de code qui lit et decoupe des lignes : les programmes appellent read, getline, nm.
import type { DocsPage } from '../../../partage/docs.js'

const N = '\u00a0' // espace insecable avant : ; ? ! » et apres «

const SANS_FLAG = `cd "$(mktemp -d)" && cat > bs.c <<'EOF'
#include <stdio.h>

int	main(void)
{
#ifdef BUFFER_SIZE
	printf("BUFFER_SIZE = %ld\\n", (long)(BUFFER_SIZE));
#else
	printf("BUFFER_SIZE non definie\\n");
#endif
	return (0);
}
EOF
cc -Wall -Wextra -Werror bs.c && ./a.out
cc -Wall -Wextra -Werror -D BUFFER_SIZE=42 bs.c && ./a.out`

const FD_42 = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <errno.h>
#include <stdio.h>
#include <string.h>
#include <unistd.h>

int	main(void)
{
	char	buf[10];
	ssize_t	r;

	r = read(42, buf, 10);
	printf("read(42) -> %zd (%s)\\n", r, strerror(errno));
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const FICHIERS = `cd "$(mktemp -d)"
printf '' > vide
printf '\\n' > nl
printf 'abc' > sansnl
printf 'un\\n\\ndeux\\ntrois' > lignes
head -c 2000 /dev/zero | tr '\\0' 'a' > longue
wc -c vide nl sansnl lignes longue`

const LIGNE = `cd "$(mktemp -d)" && cat > ligne.c <<'EOF'
#define _GNU_SOURCE
#include <stdio.h>
#include <stdlib.h>

int	main(int argc, char **argv)
{
	FILE	*f;
	char	*l;
	size_t	cap;
	ssize_t	r;
	int		i;

	if (argc < 2 || (f = fopen(argv[1], "r")) == NULL)
		return (1);
	l = NULL;
	cap = 0;
	i = 0;
	while ((r = getline(&l, &cap, f)) != -1)
	{
		i++;
		printf("ligne %d : longueur %zd, finit par \\\\n : %s\\n",
			i, r, (l[r - 1] == '\\n') ? "oui" : "non");
	}
	printf("puis -1 : fin, %d lignes\\n", i);
	free(l);
	fclose(f);
	return (0);
}
EOF
cc -Wall -Wextra -Werror ligne.c -o ligne
printf 'un\\n\\ndeux\\ntrois' > lignes && printf '' > vide
./ligne lignes && ./ligne vide`

const NM_U = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdlib.h>
#include <unistd.h>

int	essai(int fd)
{
	char	*buf;
	ssize_t	r;

	buf = malloc(8);
	if (buf == NULL)
		return (-1);
	lseek(fd, 0, SEEK_SET);
	r = read(fd, buf, 8);
	free(buf);
	return ((int)r);
}
EOF
cc -Wall -Wextra -Werror -c t.c && nm -u t.o`

export const vueDEnsemble: DocsPage = {
  projet: 'get_next_line',
  slug: 'vue-ensemble',
  titre: "Vue d'ensemble",
  intro: `Après cette page, tu sauras ce que le sujet 14.3 de get_next_line te demande, ce qui change par rapport à libft et ft_printf, ce que le sujet laisse indéfini, ce que vérifie la feuille de correction, ce que valent les testers publics, et dans quel ordre lire les concepts.`,
  duree: '10 min avec les tests',
  prerequis: null,
  mans: ['man 2 read'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet 14.3 demande' },
    {
      type: 'texte',
      texte: `Cette fois, tu ne rends ni programme ni bibliothèque${N}: tu rends **une fonction**. Le sujet donne son prototype, \`char *get_next_line(int fd);\`, et la décrit en une phrase${N}: «${N}Write a function that returns a line read from a file descriptor${N}». Les fichiers à rendre sont fixés${N}: «${N}get_next_line.c, get_next_line_utils.c, get_next_line.h, all at the root of the repository${N}». L'en-tête «${N}must at least contain the prototype of the get_next_line() function${N}», et tes fonctions d'aide vont dans \`get_next_line_utils.c\`.`,
    },
    {
      type: 'texte',
      texte: `Chaque appel rend la ligne suivante${N}: «${N}Repeated calls (e.g., using a loop) to your get_next_line() function should let you read the text file pointed to by the file descriptor, one line at a time.${N}» Quand il n'y a plus rien à lire, **ou** quand une erreur survient, la fonction rend \`NULL\`${N}: «${N}If there is nothing left to read or if an error occurs, it should return NULL.${N}» Les deux cas ont le même retour${N}: celui qui appelle ta fonction ne peut pas les distinguer.`,
    },
    {
      type: 'texte',
      texte: `Ce qui change par rapport aux deux projets précédents${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Pas de Makefile', texte: `Le tableau de rendu n'en cite pas, et la règle du chapitre II commence par «${N}If the subject requires it, you must submit a Makefile${N}». Ici, le sujet ne le demande pas${N}: c'est le correcteur qui compile, avec la ligne que donne le sujet. Sans Makefile, la règle \`bonus\` ne s'applique pas non plus.` },
        { titre: 'Pas de libft', texte: `«${N}You are not allowed to use your libft in this project.${N}» C'est l'inverse de ft_printf. Si tu as besoin d'une longueur de chaîne ou d'une copie, tu la réécris dans \`get_next_line_utils.c\`.` },
        { titre: 'Trois fonctions externes', texte: `\`read\`, \`malloc\` et \`free\`. Rien d'autre${N}: ni \`open\` ni \`close\` (c'est l'appelant qui ouvre le fichier), ni rien de \`<stdio.h>\`.` },
        { titre: 'Deux interdits explicites', texte: `«${N}lseek() is forbidden.${N}» et «${N}Global variables are forbidden.${N}» Le premier t'interdit de revenir en arrière dans un fichier, le second les variables globales (voir l'encadré ci-dessous).` },
      ],
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Le chapitre I annonce ce que le projet enseigne${N}: «${N}an important concept in C programming: static variables.${N}» et un encadré ajoute «${N}A good start would be to know what a static variable is.${N}» Une variable \`static\` déclarée **dans** une fonction n'est pas une globale. Une \`static\` déclarée **hors** de toute fonction est permise par la Norme, mais elle reste une variable globale, visible dans tout le fichier${N}: face à «${N}Global variables are forbidden${N}», c'est discutable. Préfère la \`static\` locale${N}; la page [Les variables static](/comprendre/get_next_line/variables-static) explique la différence.`,
    },

    { type: 'titre', id: 'compiler', texte: 'Compiler avec et sans BUFFER_SIZE' },
    {
      type: 'texte',
      texte: `Le sujet impose une option de compilation${N}: «${N}add this option to your compiler call: -D BUFFER_SIZE=n It will define the buffer size for read(). The buffer size value will be adjusted by your peer evaluators and the Moulinette to test your code.${N}» La ligne donnée en exemple est \`cc -Wall -Wextra -Werror -D BUFFER_SIZE=42 <files>.c\`. Le correcteur change \`n\`${N}: ton code doit marcher pour toutes les valeurs qu'il essaie.`,
    },
    {
      type: 'texte',
      texte: `Puis un encadré${N}: «${N}We must be able to compile this project with and without the -D BUFFER_SIZE flag in addition to the usual flags. You may choose any default value you prefer.${N}» Ce petit programme n'a rien à voir avec get_next_line${N}: il affiche seulement si la macro \`BUFFER_SIZE\` existe, et ce qu'elle vaut. Il est compilé deux fois, sans puis avec \`-D\`.`,
    },
    {
      type: 'prediction',
      id: 'sans-flag',
      terminal: 'bash',
      commande: SANS_FLAG,
      placeholder: 'Ce que chacun des deux programmes affiche',
      sortie: 'BUFFER_SIZE non definie\nBUFFER_SIZE = 42',
      surligner: ['BUFFER_SIZE non definie'],
      explication: `Sans \`-D\`, la macro \`BUFFER_SIZE\` **n'existe pas**${N}: le compilateur n'invente aucune valeur. Un code qui écrit \`BUFFER_SIZE\` sans prévoir ce cas ne compile pas, et la feuille de correction vérifie justement la compilation «${N}with and without this flag${N}». La valeur par défaut est à ton choix${N}; comment la donner, ce que vaut \`-D BUFFER_SIZE\` écrit sans \`=n\`, et ce qui se passe avec 0 ou 10000000 sont dans la page [BUFFER_SIZE](/comprendre/get_next_line/buffer-size).`,
      verif: { commande: SANS_FLAG, attendu: '(?<![\\s\\S])BUFFER_SIZE non definie\\nBUFFER_SIZE = 42\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Le sujet pose lui-même la question${N}: «${N}Does your function still work if the BUFFER_SIZE value is 9999? If it is 1? 10000000? Do you know why?${N}» Ce «${N}why${N}» est une question de soutenance. Garde-la en tête en lisant les concepts${N}: ta réponse doit parler de \`read\`, de la pile et du nombre d'appels, pas seulement de «${N}ça marche${N}».`,
    },

    { type: 'titre', id: 'ligne', texte: `Une ligne, \\n compris` },
    {
      type: 'texte',
      texte: `Le sujet précise ce que contient la ligne rendue${N}: «${N}Please note that the returned line should include the terminating \\n character, except when the end of the file is reached and the file does not end with a \\n character.${N}» Le \`\\n\` fait donc partie de la ligne. Une ligne vide n'est pas une chaîne vide${N}: c'est \`"\\n"\`. Et la dernière ligne d'un fichier qui ne finit pas par \`\\n\` doit être rendue, sans \`\\n\`. La page [Ligne, dernière ligne et fichier vide](/comprendre/get_next_line/ligne-et-fin-de-fichier) reprend chaque cas.`,
    },
    {
      type: 'texte',
      texte: `Le fd n'est pas toujours un fichier${N}: «${N}Make sure that your function works as expected both when reading a file and when reading from the standard input.${N}» Le chapitre VII insiste${N}: «${N}A file descriptor does not only point to regular files.${N}» Un pipe ou un terminal ne rendent pas les octets comme un fichier, et le sujet demande de lire peu${N}: «${N}Try to read as little as possible each time get_next_line() is called. If you encounter a new line, you have to return the current line. Don't read the whole file and then process each line.${N}» Ces deux phrases ont chacune leur page${N}: [File descriptors et read](/comprendre/get_next_line/fd-et-read) et [Lire peu, sans revenir en arrière](/comprendre/get_next_line/lire-sans-revenir-en-arriere).`,
    },

    { type: 'titre', id: 'indefini', texte: 'Ce qui est indéfini, ce que le sujet ne dit pas' },
    {
      type: 'texte',
      texte: `Le sujet déclare lui-même deux comportements indéfinis. Le premier${N}: «${N}get_next_line() exhibits undefined behavior if the file associated with the file descriptor is modified after the last call, while read() has not yet reached the end of the file.${N}» Le second${N}: «${N}get_next_line() also exhibits undefined behavior when reading a binary file. However, you can implement a logical way to handle this behavior if you want to.${N}» Pour ces deux cas, rien n'est exigé${N}; un traitement «${N}logique${N}» du fichier binaire est permis, pas demandé.`,
    },
    {
      type: 'texte',
      texte: `Indéfini ne veut pas dire «${N}tout est permis partout${N}». La règle commune du chapitre II reste${N}: «${N}Your functions should not quit unexpectedly (segmentation fault, bus error, double free, etc.) except for undefined behavior.${N}» Un fd invalide, un fichier vide ou stdin ne sont **pas** des comportements indéfinis${N}: pour eux, le sujet attend une ligne ou \`NULL\`, sans crash.`,
    },
    {
      type: 'texte',
      texte: `Le sujet se tait sur plusieurs points, et c'est à toi de choisir, puis de défendre ton choix en soutenance${N}: la valeur de \`BUFFER_SIZE\` à 0 ou négative${N}; ce que deviennent les octets déjà lus quand \`read\` échoue plus tard${N}; un fd fermé puis rouvert avec le même numéro. Il ne dit pas non plus qui libère la ligne rendue${N}: c'est une conséquence de \`malloc\` dans les fonctions autorisées et de «${N}Memory leaks will not be tolerated${N}». Les pages [Mémoire et fuites](/comprendre/get_next_line/memoire-et-fuites) et [Erreurs et fd invalides](/comprendre/get_next_line/erreurs-et-fd-invalides) t'aident à trancher.`,
    },

    { type: 'titre', id: 'bonus-readme', texte: 'Le bonus, le README et la soutenance' },
    {
      type: 'texte',
      texte: `Le bonus (chapitre VI) commence par «${N}This project is straightforward and does not support complex bonus features.${N}» Il a deux lignes${N}: «${N}Develop get_next_line() using only one static variable.${N}» et «${N}Your get_next_line() can manage multiple file descriptors at the same time.${N}» Les fichiers bonus portent le suffixe \`_bonus\`${N}: \`get_next_line_bonus.c\`, \`get_next_line_bonus.h\` et \`get_next_line_utils_bonus.c\`, à la racine, **en plus** des fichiers obligatoires. La page [Bonus${N}: plusieurs fd](/comprendre/get_next_line/bonus-plusieurs-fd) pose les contraintes.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `«${N}The bonus part will only be assessed if the mandatory part is perfect.${N}» Un seul cas faux dans l'obligatoire, une dernière ligne perdue par exemple, et le bonus n'est pas évalué du tout.`,
    },
    {
      type: 'texte',
      texte: `Le README suit les règles du chapitre V, les mêmes que pour libft (première ligne en italique, sections Description, Instructions et Resources, usage de l'IA), avec un ajout propre au projet${N}: «${N}A detailed explanation and justification of the algorithm selected for this project must also be included.${N}» Tu dois pouvoir dire, par écrit, comment ta fonction est organisée et **pourquoi** tu l'as organisée ainsi. Le chapitre VII prévoit, si la feuille de correction le mentionne, une courte modification de ton code pendant la soutenance${N}: «${N}a minor behaviour change, a few lines of code to write or rewrite${N}». Les autres règles communes (Norm, bonus compris, \`cc\` avec \`-Wall -Wextra -Werror\`, chapitre sur l'IA) sont détaillées dans la [Vue d'ensemble de libft](/comprendre/libft/vue-ensemble). Une fois le projet validé, le sujet t'invite à ajouter \`get_next_line\` à ta libft.`,
    },

    { type: 'titre', id: 'parcours', texte: 'Par où commencer' },
    {
      type: 'texte',
      texte: `Les concepts se lisent dans cet ordre${N}: d'abord ce que rend \`read\` et ce qu'est une ligne, puis le problème (on ne peut pas revenir en arrière) avant l'outil (\`static\`), puis \`BUFFER_SIZE\`, la mémoire, les erreurs et le bonus. Tu les retrouves dans le menu, sous la Vue d'ensemble.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'File descriptors et read', texte: `Ce qu'un appel à \`read\` rend vraiment${N}: un nombre d'octets, 0 ou -1, et rarement ce que tu as demandé sur un pipe. [Lire la page](/comprendre/get_next_line/fd-et-read).` },
        { titre: 'Ligne, dernière ligne et fichier vide', texte: `Le \`\\n\` compris, la ligne vide, la dernière ligne sans \`\\n\`, et \`getline\` comme référence de comportement. [Lire la page](/comprendre/get_next_line/ligne-et-fin-de-fichier).` },
        { titre: 'Lire peu, sans revenir en arrière', texte: `«${N}Try to read as little as possible${N}», \`lseek\` interdit, et une question que tu devras résoudre seul. [Lire la page](/comprendre/get_next_line/lire-sans-revenir-en-arriere).` },
        { titre: 'Les variables static', texte: `Une variable qui survit à la fin de sa fonction${N}: durée de vie, portée, initialisation. [Lire la page](/comprendre/get_next_line/variables-static).` },
        { titre: 'BUFFER_SIZE', texte: `\`-D\` avec et sans valeur, 1 contre 9999, 10000000 et la pile, 0 et les valeurs négatives. [Lire la page](/comprendre/get_next_line/buffer-size).` },
        { titre: 'Mémoire et fuites', texte: `Qui libère la ligne, et ce que valgrind appelle «${N}still reachable${N}». [Lire la page](/comprendre/get_next_line/memoire-et-fuites).` },
        { titre: 'Erreurs et fd invalides', texte: `fd -1, 42 ou fermé, un répertoire, et \`read\` qui échoue au milieu d'un fichier. [Lire la page](/comprendre/get_next_line/erreurs-et-fd-invalides).` },
        { titre: `Bonus${N}: plusieurs fd`, texte: `Une seule \`static\`, plusieurs fichiers lus en alternance, et la limite de fd d'un process. [Lire la page](/comprendre/get_next_line/bonus-plusieurs-fd).` },
      ],
    },

    { type: 'titre', id: 'fiche', texte: 'La feuille de correction' },
    {
      type: 'texte',
      texte: `La seule copie publique de la feuille de correction, [une capture de l'intra en anglais](https://github.com/wormav/42_eval/tree/main/Cursus/Get_next_line), date de mars 2023${N}: elle précède la 14.3 et ne parle ni du README ni de la modification en soutenance. Celle de l'intra peut différer. L'obligatoire y tient en quatre blocs Yes/No${N}: la Norminette${N}; la compilation, «${N}with and without this flag in addition to the flags: -Wall -Wextra -Werror${N}»${N}; la gestion d'erreurs${N}; les tests.`,
    },
    {
      type: 'texte',
      texte: `Le bloc d'erreurs dit${N}: «${N}Pass an arbitrary file descriptor to the get_next_line function on which it is not possible to read, for example 42. The function must return NULL.${N}» Voici ce que fait \`read\` lui-même sur le fd 42, qui n'a jamais été ouvert${N}:`,
    },
    {
      type: 'prediction',
      id: 'fd-42',
      terminal: 'bash',
      commande: FD_42,
      placeholder: `Ce que read renvoie, et le message d'erreur`,
      sortie: 'read(42) -> -1 (Bad file descriptor)',
      surligner: ['-1'],
      explication: `\`read\` renvoie -1 et met \`errno\` à \`EBADF\`. Ta fonction l'apprend donc par le retour de \`read\`, et doit alors rendre \`NULL\`, sans crash ni fuite. Le même bloc ajoute «${N}Check the error returns for read and malloc.${N}»${N}: c'est une vérification qui se fait en lisant ton code, pour voir si chaque retour de \`read\` et de \`malloc\` est testé. La page [Erreurs et fd invalides](/comprendre/get_next_line/erreurs-et-fd-invalides) montre les autres fd où l'on ne peut pas lire.`,
      verif: { commande: FD_42, attendu: '(?<![\\s\\S])read\\(42\\) -> -1 \\(Bad file descriptor\\)\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Le bloc de tests demande de «${N}Test all the possible combinations of the following rules${N}»${N}: un grand \`BUFFER_SIZE\` (plus de 1024), un petit (moins de 8, et 1), un \`BUFFER_SIZE\` égal à la longueur de la ligne, puis à cette longueur plus ou moins 1${N}; la lecture sur stdin et dans un fichier${N}; des lignes longues (plus de 2 000 caractères), courtes (moins de 4, même 1) et vides, seules ou plusieurs. Le correcteur fournit un \`main\` qui vérifie que le retour est «${N}the line read, always with a \\n at the end except if the end of file was reached and does not end with a \\n character${N}». Le bonus refait ces tests sur plusieurs fd à la fois, «${N}Combine with a non-existing fd to check for errors.${N}», puis vérifie dans le code qu'il n'y a qu'**une** variable \`static\`.`,
    },

    { type: 'titre', id: 'testers', texte: 'Les testers et leurs limites' },
    {
      type: 'texte',
      texte: `Le plus utilisé et le plus à jour est [gnlTester de Tripouille](https://github.com/Tripouille/gnlTester). Il compile tes fichiers avec \`-D BUFFER_SIZE=1\`, \`=42\` et \`=10000000\`, puis lit des fichiers vides, des fichiers aux lignes de 41, 42 et 43 caractères, des fichiers qui finissent par \`\\n\` et d'autres non, une ligne de 10 000 caractères, et stdin alimenté par une **redirection de fichier** (\`< fichier\`), jamais par un terminal ni un pipe. Il teste les fd \`1000\`, \`-1\` et un fd fermé. Chaque test a un délai d'**une seconde**. Les fuites sont vérifiées de deux façons. Son propre compteur de \`malloc\` et \`free\`, sur tous les systèmes, affiche \`LEAKS.KO\` pour tout bloc encore alloué à la fin d'un groupe de tests, atteignable ou non. Et, sous Linux seulement, \`valgrind -q --leak-check=full\` tourne en plus${N}; cette commande ne montre pas ce que valgrind appelle «${N}still reachable${N}» (la page [Mémoire et fuites](/comprendre/get_next_line/memoire-et-fuites) y revient).`,
    },
    {
      type: 'texte',
      texte: `Deux de ses contrôles sont des **interprétations** du sujet. Avec \`BUFFER_SIZE=42\`, après la première ligne d'un fichier, il lit lui-même un octet sur le fd et attend le premier caractère de la deuxième ligne${N}: c'est sa lecture de «${N}read as little as possible${N}». Pour le bonus, il compte les \`static\` avec \`grep\`, et compte aussi les prototypes de fonctions \`static\`.`,
    },
    {
      type: 'texte',
      texte: `[Francinette](https://github.com/xicodomingues/francinette), archivé depuis 2024, contient les tests de fsoares. Il arrête le test si \`read\` est appelé avec une taille qui n'est ni \`BUFFER_SIZE\` ni 0, simule un \`read\` qui échoue au milieu d'un fichier et exige alors que ta fonction oublie tout ce qu'elle avait déjà lu («${N}You should clear the static buffer when a call to read returns -1${N}»). En mode strict, il fait échouer chaque \`malloc\` tour à tour.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Lire exactement \`BUFFER_SIZE\` octets à chaque \`read\`, tout oublier après une erreur de \`read\`, ne pas avoir lu un octet de trop après une ligne${N}: ce sont des **conventions de testers**, pas des phrases du sujet. Un KO sur l'une d'elles n'est pas un 0 automatique${N}: relis le sujet, décide, et sache défendre ton choix. Et lance les testers **après** tes propres tests${N}: un tester te dit qu'un cas échoue, pas pourquoi.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'mes-fichiers', texte: 'Écrire ses fichiers de test avant de coder' },
    {
      type: 'texte',
      texte: `Les cas de la feuille de correction se préparent avant d'écrire la première ligne de ta fonction. \`printf\` (la commande du shell) écrit exactement les octets que tu lui donnes, sans \`\\n\` ajouté${N}: c'est l'outil pour créer un fichier qui ne finit pas par \`\\n\`. \`wc -c\` compte les octets de chacun.`,
    },
    { type: 'commande', terminal: 'bash', commande: FICHIERS },
    {
      type: 'texte',
      texte: `Tu dois lire \`0 vide\`, \`1 nl\`, \`3 sansnl\`, \`14 lignes\` et \`2000 longue\`. Garde ces fichiers${N}: ajoute une ligne d'un caractère, plusieurs lignes vides, une ligne de la longueur de ton \`BUFFER_SIZE\`. Avant de coder, il te faut une **référence**${N}: ce que la libc appelle une ligne. \`getline\` (une fonction de \`<stdio.h>\`, interdite dans ton rendu mais utile pour comparer) lit un fichier ligne par ligne et renvoie la longueur de chaque ligne, ou -1 à la fin. Ce programme l'appelle sur \`lignes\` (\`un\`, une ligne vide, \`deux\`, puis \`trois\` sans \`\\n\` final), puis sur \`vide\`.`,
    },
    {
      type: 'prediction',
      id: 'reference',
      terminal: 'bash',
      commande: LIGNE,
      placeholder: 'Combien de lignes, de quelle longueur, et lesquelles finissent par \\n',
      sortie: 'ligne 1 : longueur 3, finit par \\n : oui\nligne 2 : longueur 1, finit par \\n : oui\nligne 3 : longueur 5, finit par \\n : oui\nligne 4 : longueur 5, finit par \\n : non\npuis -1 : fin, 4 lignes\npuis -1 : fin, 0 lignes',
      surligner: ['longueur 1', 'finit par \\n : non', 'fin, 0 lignes'],
      explication: `Quatre lignes, pas trois${N}: la ligne vide compte, et sa longueur est 1, son seul \`\\n\`. \`un\\n\` mesure 3, le \`\\n\` compris. La dernière, \`trois\`, est rendue même sans \`\\n\`, avec 5 octets. Le fichier vide ne donne aucune ligne${N}: -1 dès le premier appel, comme \`NULL\` dès le premier appel pour ta fonction. C'est exactement ce que demande le sujet${N}; mets ta fonction à côté de cette référence sur chacun de tes fichiers.`,
      verif: { commande: LIGNE, attendu: '(?<![\\s\\S])ligne 1 : longueur 3, finit par \\\\n : oui\\nligne 2 : longueur 1, finit par \\\\n : oui\\nligne 3 : longueur 5, finit par \\\\n : oui\\nligne 4 : longueur 5, finit par \\\\n : non\\npuis -1 : fin, 4 lignes\\npuis -1 : fin, 0 lignes\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'interdites', texte: 'Repérer une fonction interdite' },
    {
      type: 'texte',
      texte: `La feuille de correction a un flag «${N}Forbidden function${N}». \`nm -u\` liste les symboles **utilisés mais non définis** dans un fichier objet${N}: les fonctions qu'il appelle sans les contenir. Ce fichier n'a pas de \`main\`${N}: il se compile avec \`-c\` en \`t.o\`, sans être exécuté.`,
    },
    {
      type: 'prediction',
      id: 'nm-u',
      terminal: 'bash',
      commande: NM_U,
      placeholder: 'Les symboles que nm -u affiche',
      sortie: '                 U free\n                 U lseek\n                 U malloc\n                 U read',
      surligner: ['U lseek'],
      explication: `\`U\` veut dire «${N}undefined${N}»${N}: \`t.o\` appelle ces quatre fonctions, l'éditeur de liens les trouvera dans la libc. \`free\`, \`malloc\` et \`read\` sont autorisées${N}; \`lseek\` ne l'est pas. Lance \`nm -u\` sur chacun de tes \`.o\`${N}: chaque \`U\` doit être \`read\`, \`malloc\`, \`free\`, ou une fonction **définie dans un de tes autres fichiers** (\`nm\` sur ce fichier l'affiche avec un \`T\`)${N}; tes fonctions d'aide apparaissent donc en \`U\` dans \`get_next_line.o\`, et c'est normal. Un \`ft_strlen\` de ta libft, appelé sans être réécrit dans \`get_next_line_utils.c\`, n'est défini dans aucun de tes trois fichiers${N}: l'édition de liens du correcteur échouerait sur «${N}undefined reference to \`ft_strlen\`${N}». Sur un Mac à puce Apple, chaque nom commence par \`_\` (\`_read\`, \`_malloc\`). Si tu vois \`__stack_chk_fail\`, ce n'est pas toi${N}: le gcc d'Ubuntu l'ajoute pour protéger la pile, dès qu'une fonction a un tableau local.`,
      verif: { commande: NM_U, attendu: '(?<![\\s\\S])\\s*U free\\n\\s*U lseek\\n\\s*U malloc\\n\\s*U read\\s*(?![\\s\\S])' },
    },
  ],
  verifie: [
    {
      question: `Faut-il rendre un Makefile pour get_next_line${N}?`,
      options: [
        `Oui${N}: avec les règles \`NAME\`, \`all\`, \`clean\`, \`fclean\` et \`re\``,
        `Non${N}: le sujet n'en demande pas, le correcteur compile lui-même`,
        `Oui${N}: avec seulement une règle \`bonus\` pour les fichiers \`_bonus\``,
      ],
      bonne: 1,
      explication: `Le tableau de rendu ne cite que \`get_next_line.c\`, \`get_next_line_utils.c\` et \`get_next_line.h\`, et le chapitre II ne demande un Makefile que «${N}If the subject requires it${N}». Le correcteur compile avec \`cc -Wall -Wextra -Werror -D BUFFER_SIZE=n\`.`,
      revoir: 'sujet',
    },
    {
      question: `Que doit rendre \`get_next_line(42)\` si le fd 42 n'a jamais été ouvert${N}?`,
      options: [
        `\`NULL\`${N}: la feuille de correction l'exige pour ce fd`,
        `Une chaîne vide${N}: il n'y a aucune ligne à lire`,
        `Rien d'imposé${N}: c'est un comportement indéfini`,
      ],
      bonne: 0,
      explication: `«${N}Pass an arbitrary file descriptor to the get_next_line function on which it is not possible to read, for example 42. The function must return NULL.${N}» Le sujet ne déclare indéfinis que le fichier modifié en cours de lecture et le fichier binaire.`,
      revoir: 'fiche',
    },
    {
      question: `Il te manque une fonction de longueur de chaîne. Que fais-tu${N}?`,
      options: [
        `J'appelle \`strlen\`${N}: elle vient de la libc, pas de ma libft`,
        `J'appelle \`ft_strlen\`${N}: ma libft est déjà validée`,
        `Je la réécris${N}: dans \`get_next_line_utils.c\`, pour ce projet`,
      ],
      bonne: 2,
      explication: `«${N}You are not allowed to use your libft in this project.${N}» et les seules fonctions externes sont \`read\`, \`malloc\` et \`free\`${N}: \`strlen\` serait une fonction interdite. Les fonctions d'aide vont dans \`get_next_line_utils.c\`.`,
      revoir: 'sujet',
    },
  ],
  defi: `Ton correcteur te demande que la ligne rendue ne contienne plus son \`\\n\`, ou que \`get_next_line\` saute les lignes vides. Fais l'une des deux dans ton get_next_line, sans IA, et chronomètre-toi${N}: combien d'endroits de ton code as-tu touchés, et ta fonction rend-elle toujours la dernière ligne d'un fichier qui ne finit pas par \`\\n\`${N}?`,
  precedent: null,
  suivant: { slug: 'fd-et-read', titre: 'File descriptors et read' },
}
