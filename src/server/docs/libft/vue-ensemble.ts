// Page « Vue d'ensemble » : matiere dans docs/ressources/libft-carte.md, sections 1.0 a 1.6, 2.1 et 2.2.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const NM = 'nm -D /lib/$(uname -m)-linux-gnu/libc.so.6 | grep -wE "strlcpy|strlcat|strnstr|bzero"'

const STRLEN_NULL = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <string.h>

int	main(int argc, char **argv)
{
	char	*s;

	s = NULL;
	if (argc > 1)
		s = argv[1];
	printf("%zu\\n", strlen(s));
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out coucou; ./a.out; echo "exit $?"`

const ISALPHA = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <ctype.h>
#include <stdio.h>

int	main(void)
{
	printf("%d %d %d\\n", isalpha('a'), isdigit('5'), isalpha('5'));
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

export const vueDEnsemble: DocsPage = {
  projet: 'libft',
  slug: 'vue-ensemble',
  titre: "Vue d'ensemble",
  intro: `Après cette page, tu sauras ce que le sujet 19.3 de libft te demande, quelles règles communes s'y appliquent, ce qu'il attend de toi sur l'IA, ce que valent les testers publics, et dans quel ordre lire les concepts.`,
  duree: '10 min avec les tests',
  prerequis: null,
  mans: ['man 3 intro', 'man 3 string'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet 19.3 demande' },
    {
      type: 'texte',
      texte: `Tu rends une **bibliothèque statique**, \`libft.a\`, pas un programme${N}: il n'y a pas de \`main\` dans ton rendu. Pour la tester, tu écris tes propres programmes à côté et tu les lies avec elle. Les fichiers à rendre sont \`Makefile\`, \`libft.h\` et des \`ft_*.c\`${N}; le Makefile a les règles \`NAME\`, \`all\`, \`clean\`, \`fclean\` et \`re\`.`,
    },
    {
      type: 'texte',
      texte: `Le sujet a trois parties, **toutes obligatoires**${N}: **Part 1**, 23 fonctions de la libc à refaire avec le préfixe \`ft_\`${N}; **Part 2**, 11 fonctions additionnelles (\`ft_substr\`, \`ft_split\`, \`ft_itoa\`, les \`ft_put*_fd\`…)${N}; **Part 3**, les 9 fonctions de listes chaînées \`ft_lst*\`. Dans les anciennes versions, les listes étaient un bonus. En 19.3, il n'y a **aucun bonus**, et pas de règle \`bonus\` dans le Makefile. Lis les prototypes dans ton PDF, pas dans un vieux dépôt${N}: \`ft_lstsize\`, par exemple, y renvoie un \`unsigned int\`.`,
    },
    {
      type: 'texte',
      texte: `Les considérations techniques (IV.1) cadrent la forme${N}: «${N}Declaring global variables is strictly forbidden${N}»${N}; tes fonctions auxiliaires sont \`static\`${N}; tout est à la racine du dépôt, et \`make\` crée \`libft.a\` à la racine${N}; «${N}Submitting unused files is not allowed${N}»${N}; chaque \`.c\` compile avec \`-Wall -Wextra -Werror\`${N}; et «${N}You must use the \`ar\` command to create your library. The use of \`libtool\` is strictly forbidden.${N}»`,
    },
    {
      type: 'texte',
      texte: `Pour la Part 1, la référence est la man page${N}: même prototype et même comportement que l'original, «${N}adhering strictly to their definitions in the \`man\` page${N}». Le sujet ajoute pourtant **deux règles qui passent avant le man**. Les fonctions de classification (\`isalpha\`, \`isdigit\`, \`isalnum\`, \`isascii\`, \`isprint\`) renvoient **1** si le caractère est dans la classe, **0** sinon. Et «${N}If nmemb or size is 0, then calloc() returns a unique pointer value that can be successfully passed to free().${N}» Tu verras dans l'onglet Essaie pourquoi la première compte.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Le sujet te prévient que \`strlcpy\`, \`strlcat\` et \`bzero\` ne sont pas dans la glibc, et que pour les comparer à l'original «${N}you may need${N}» \`#include <bsd/string.h>\` et \`-lbsd\`. C'est vrai pour \`strlcpy\` et \`strlcat\`, et aussi pour \`strnstr\`. Sur \`bzero\`, le sujet se trompe légèrement${N}: POSIX l'a marqué LEGACY puis retiré, mais la glibc le fournit toujours. Vérifie toi-même. Pour comparer entre elles toutes les fonctions de copie de chaînes, lis [string_copying(7)](https://man7.org/linux/man-pages/man7/string_copying.7.html), une page récente que ton poste n'a peut-être pas.`,
    },
    {
      type: 'prediction',
      id: 'nm-libc',
      terminal: 'bash',
      commande: NM,
      placeholder: `Lesquelles des quatre sont dans la glibc${N}?`,
      sortie: '00000000000c4ec0 W bzero@@GLIBC_2.2.5',
      surligner: ['bzero'],
      explication: `\`nm -D\` liste les symboles que la bibliothèque C exporte. Des quatre, seul \`bzero\` y est${N}: la glibc 2.35 d'Ubuntu 22.04 le fournit, avec \`<strings.h>\`, sans \`-lbsd\`. \`strlcpy\`, \`strlcat\` et \`strnstr\` n'y sont pas${N}: pour les appeler, il faut l'en-tête \`<bsd/string.h>\` **et** \`-lbsd\` sur la ligne de compilation (\`strlcpy\` et \`strlcat\` n'arrivent dans la glibc qu'en 2.38${N}: avec une glibc 2.38 ou plus récente, que \`ldd --version\` te donne, tu les verras aussi${N}; \`strnstr\`, pas à ce jour). L'adresse change d'une version à l'autre${N}; le \`W\` dit que le symbole est «${N}weak${N}», ce qui ne change rien pour toi. Lance-la au cluster${N}: sur un Linux arm64, tu lirais \`GLIBC_2.17\`${N}; sous macOS, ce fichier n'existe pas, et la libc d'Apple fournit déjà les trois fonctions BSD.`,
      verif: { commande: NM, attendu: '(?<![\\s\\S])[0-9a-f]+ W bzero@@GLIBC_2\\.2\\.5\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'regles', texte: 'Les règles communes' },
    {
      type: 'texte',
      texte: `Le chapitre II s'applique à libft comme aux autres projets${N}: **la Norm**, et une erreur de norme vaut 0, vérifie avec \`norminette\`${N}; **aucun leak**${N}; un **Makefile** qui compile avec \`cc\` et \`-Wall -Wextra -Werror\`, **sans relink**${N}: un second \`make\` ne doit rien recompiler. Les tests ne sont pas à rendre, mais le sujet t'encourage à en écrire, et tu peux t'en servir en soutenance.`,
    },
    {
      type: 'texte',
      texte: `La règle sur les crashs a une exception qui compte beaucoup ici${N}: «${N}Your functions should not quit unexpectedly (segmentation fault, bus error, double free, etc.) except for undefined behavior.${N}» Un **comportement indéfini** est un appel que le standard C ou le man ne définit pas${N}: passer \`NULL\` à \`strlen\`, faire se chevaucher les zones de \`memcpy\`, donner à \`atoi\` un nombre trop grand pour un \`int\`. Ce que tu vois alors n'est pas garanti. Regarde ce que fait l'original. Les programmes de cette page s'écrivent dans un dossier vide créé par \`mktemp -d\`${N}: à la fin, \`cd -\` te ramène où tu étais.`,
    },
    {
      type: 'prediction',
      id: 'strlen-null',
      terminal: 'bash',
      commande: STRLEN_NULL,
      placeholder: `Le premier appel, puis le second${N}: que se passe-t-il${N}?`,
      sortie: '6\nexit 139',
      surligner: ['exit 139'],
      explication: `Avec \`coucou\`, \`strlen\` renvoie 6. Sans argument, \`s\` vaut \`NULL\` et le \`strlen\` de la glibc plante${N}: exit status 139, soit 128 + 11, le numéro de \`SIGSEGV\`. La libc ne se protège pas contre \`NULL\`, parce que c'est un comportement indéfini. Le sujet ne te demande pas non plus de t'en protéger${N}: c'est un choix de conception, que tu dois savoir expliquer en soutenance. Le détour par \`argv\` n'est là que pour le compilateur${N}: avec \`strlen(NULL)\` écrit en dur, gcc refuse de compiler (\`argument 1 null where non-null expected\`, une erreur avec \`-Werror\`). Dans un terminal, bash ajoute une ligne «${N}Segmentation fault${N}», suivie de «${N}(core dumped)${N}» si les core dumps sont activés.`,
      verif: { commande: STRLEN_NULL, attendu: '(?<![\\s\\S])6\\n(.*Segmentation fault.*\\n)?exit 139\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `La feuille de correction note par **blocs Yes/No**${N}: un bloc regroupe plusieurs fonctions (par exemple \`strlen\`, \`memcpy\`, \`memset\`, \`bzero\`, \`memmove\`, \`memcmp\` et \`memchr\`), et **une seule fonction fausse fait perdre tout le bloc**. Elle donne aussi 0 pour un Makefile qui relink ou qui utilise des wildcards. La copie publique, [feuille de correction (copie publique)](https://wormav.github.io/42_eval/Cursus/Libft/index.html), est antérieure à la 19.3${N}: elle range encore les listes en bonus. Celle de l'intra peut différer.`,
    },

    { type: 'titre', id: 'v19', texte: 'Les chapitres sur l\'IA, le README et la soutenance' },
    {
      type: 'texte',
      texte: `Trois chapitres sont récents. Ils ne changent pas les fonctions à écrire, mais la façon de travailler.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `**Chapitre III, AI Instructions.** libft est la phase des fondations, et le sujet est net${N}: «${N}You should apply reasoning to your assigned tasks, especially before turning to AI${N}» et «${N}You should not ask for direct answers to the AI${N}». L'exemple d'échec du sujet${N}: du code copié parce qu'il «${N}looks right${N}», que l'étudiant ne sait pas expliquer en soutenance, puis l'échec à l'examen, qui se passe sans IA. Le sujet pousse le peer learning${N}: «${N}The learning journey is more important than the result${N}».`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Chapitre V, Readme Requirements.** Un \`README.md\` à la racine, en anglais de préférence (ou dans la langue principale de ton campus). Sa première ligne est en italique, écrite en Markdown entre deux \`*\`${N}: \`*This project has been created as part of the 42 curriculum by <login1>[, <login2>[, <login3>[...]]].*\` (libft se fait seul${N}: ton login suffit). Puis les sections **Description**, **Instructions** et **Resources**. Resources liste tes références et décrit **comment tu as utilisé l'IA**${N}: pour quelles tâches, sur quelles parties du projet. Propre à libft${N}: «${N}A detailed description of the library created for this project must also be included.${N}» La ligne Files to Submit ne cite pas le README, mais le chapitre V l'exige${N}: rends-le.`,
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `**Chapitre VI, Submission and peer-evaluation.** «${N}During the evaluation, a brief modification of the project may occasionally be requested${N}»${N}: un petit changement de comportement, quelques lignes, à faire en quelques minutes, dans l'environnement de ton choix. Le sujet précise que tu dois y être prêt «${N}if it is mentioned in the evaluation guidelines${N}»${N}; la copie publique de la feuille n'en parle pas, celle de l'intra peut le faire. Chaque page de concept finit par un défi de ce type${N}: fais-le dans ta libft, sans IA.`,
    },

    { type: 'titre', id: 'parcours', texte: 'Par où commencer' },
    {
      type: 'texte',
      texte: `Les concepts se lisent dans cet ordre${N}: la mémoire d'abord, puis de quoi compiler et tester, puis les familles de fonctions, l'allocation et les listes. Tu les retrouves dans le menu, sous la Vue d'ensemble.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Mémoire, pointeurs, void * et size_t', texte: `Des octets, des adresses, et les deux types qui reviennent dans presque tous les prototypes. [Lire la page](/comprendre/libft/memoire-et-pointeurs).` },
        { titre: 'Makefile, ar et bibliothèque statique', texte: `Construire \`libft.a\` sans relink, puis la lier à tes programmes de test, dès le premier jour. [Lire la page](/comprendre/libft/makefile-et-bibliotheque).` },
        { titre: 'Octets, unsigned char et is*', texte: `La règle 1 / 0, les valeurs permises pour \`c\`, et le signe d'un \`char\`. [Lire la page](/comprendre/libft/octets-et-classification).` },
        { titre: 'La famille mem* et la famille str*', texte: `Une longueur donnée contre un \`\\0\` qui termine, et ce que devient \`c\` dans \`memchr\` ou \`strchr\`. [Lire la page](/comprendre/libft/mem-et-str).` },
        { titre: 'memcpy, memmove et le chevauchement', texte: `Pourquoi comparer ton \`ft_memcpy\` à \`memcpy\` ne prouve rien quand les zones se chevauchent. [Lire la page](/comprendre/libft/memcpy-et-memmove).` },
        { titre: `Copie bornée${N}: strlcpy et strlcat`, texte: `Ce que renvoie \`strlcat\` quand la taille est trop petite${N}: le cas que tout le monde rate. [Lire la page](/comprendre/libft/strlcpy-et-strlcat).` },
        { titre: 'malloc, calloc et à qui appartient la mémoire', texte: `\`calloc\` avec 0, le débordement de \`size_t\`, renvoyer \`NULL\` sans leak. [Lire la page](/comprendre/libft/allocation-et-propriete).` },
        { titre: 'char ** et ft_split', texte: `Un tableau de chaînes terminé par \`NULL\`, et tout libérer quand une allocation échoue au milieu. [Lire la page](/comprendre/libft/tableaux-de-chaines).` },
        { titre: `Nombres et texte${N}: atoi, itoa, putnbr_fd`, texte: `Un seul signe, l'overflow, et le cas de \`INT_MIN\`. [Lire la page](/comprendre/libft/nombres-et-texte).` },
        { titre: 'File descriptors et write', texte: `Ce que font les \`ft_put*_fd\`, et l'erreur qu'ils ne peuvent pas te signaler. [Lire la page](/comprendre/libft/file-descriptors-et-write).` },
        { titre: 'Pointeurs de fonction et listes chaînées', texte: `\`f\` et \`del\` en paramètre, le \`t_list **\`, et une \`ft_lstmap\` qui échoue en route. [Lire la page](/comprendre/libft/pointeurs-de-fonction-et-listes).` },
      ],
    },

    { type: 'titre', id: 'testers', texte: 'Les testers, et leurs limites' },
    {
      type: 'texte',
      texte: `Des étudiants ont écrit des testers publics. Ils appellent tes fonctions et les comparent à la libc ou à des résultats attendus. Sers-t'en **après** avoir écrit tes propres tests${N}: un tester te dit qu'un cas échoue, pas pourquoi. Et regarde la date${N}: un tester écrit avant la 19.3 traite encore les listes comme un bonus.`,
    },
    {
      type: 'texte',
      texte: `Le plus à jour est [libftTester de Tripouille](https://github.com/Tripouille/libftTester)${N}: depuis janvier 2026, \`make m\` teste aussi les listes. Il lance valgrind sous Linux. Ses **MOK / MKO** comparent la taille que tu as vraiment allouée à celle qu'il attend${N}; son README dit lui-même que la moulinette ne devrait pas tester ça. Il ne vérifie pas que \`ft_isalpha\` renvoie exactement 1, seulement vrai ou faux${N}: un correcteur, lui, peut le vérifier.`,
    },
    {
      type: 'texte',
      texte: `Les autres sont plus anciens. [libft-unit-test d'alelievr](https://github.com/alelievr/libft-unit-test) n'est plus maintenu depuis 2023${N}; sous Linux, il demande \`libbsd-dev\`, \`libncurses-dev\` et une règle \`so\` qui produit \`libft.so\`, hors sujet. Certains de ses tests **attendent un crash**, par exemple \`ft_memcpy(NULL, …, 17)\`. [Francinette](https://github.com/xicodomingues/francinette) est archivé depuis 2024${N}; son mode \`--strict\` fait échouer chaque \`malloc\` pour vérifier que tu renvoies \`NULL\` sans leak. [libft-war-machine](https://github.com/y3ll0w42/libft-war-machine) date de 2024 et cherche encore un fichier \`author\`${N}: ignore cette ligne.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Les testers ajoutent des **conventions** que le sujet n'écrit pas${N}: une chaîne vide (et non \`NULL\`) quand \`start\` de \`ft_substr\` dépasse la fin, aucune chaîne vide dans le résultat de \`ft_split\`, la taille exacte de chaque allocation. Elles sont partagées et raisonnables, mais ce ne sont pas des règles du sujet. Un KO sur l'une d'elles n'est pas un 0 automatique${N}: relis le sujet, décide, et sache défendre ton choix.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'man-et-sujet', texte: 'Le man, sauf quand le sujet dit autre chose' },
    {
      type: 'texte',
      texte: `Ce programme appelle les vraies \`isalpha\` et \`isdigit\` de la libc. Devine ce qu'il affiche, puis lance-le. Il s'écrit lui aussi dans un dossier vide${N}: \`cd -\` te ramène ensuite où tu étais.`,
    },
    {
      type: 'prediction',
      id: 'isalpha-glibc',
      terminal: 'bash',
      commande: ISALPHA,
      placeholder: 'Les trois nombres affichés',
      sortie: '1024 2048 0',
      surligner: ['1024 2048'],
      explication: `La glibc renvoie 1024 et 2048${N}: le man ne promet qu'une valeur «${N}nonzero${N}» pour un caractère de la classe, et la glibc renvoie le bit qui code la classe dans sa table. Copier ce comportement serait **faux** pour ta libft${N}: le sujet impose 1 et 0. C'est l'une des deux règles du sujet qui passent avant le man. Lance-le au cluster${N}: sous macOS, la libc d'Apple peut renvoyer d'autres valeurs non nulles.`,
      verif: { commande: ISALPHA, attendu: '(?<![\\s\\S])1024 2048 0\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Avant de rendre, liste tes fichiers suivis avec \`git ls-files\`${N}: tu y retrouves \`Makefile\`, \`libft.h\`, tes \`ft_*.c\` et ton \`README.md\`. Cherche ce qui ne sert pas au rendu${N}: un \`main.c\` de test, un \`.o\`, un \`libft.a\` ou un \`ft_*.c\` que ton Makefile ne compile pas. Un \`.gitignore\`, lui, n'est pas une faute.`,
    },
    { type: 'commande', terminal: 'bash', commande: 'git ls-files' },
  ],
  verifie: [
    {
      question: `Dans le sujet 19.3, où sont les fonctions \`ft_lst*\`${N}?`,
      options: ['Dans la partie obligatoire (Part 3)', 'Dans un bonus, évalué seulement si la partie obligatoire est parfaite', `Nulle part${N}: les listes ont été retirées du sujet`],
      bonne: 0,
      explication: `En 19.3, les neuf \`ft_lst*\` sont la Part 3 de la partie obligatoire, et le sujet n'a aucun bonus. Les vieux dépôts et la copie publique de la feuille de correction les rangent encore en bonus.`,
      revoir: 'sujet',
    },
    {
      question: `Ton \`ft_strlen(NULL)\` plante, comme l'original. Que dit le sujet${N}?`,
      options: [`Un crash vaut toujours 0${N}: tu dois protéger chaque fonction contre NULL`, `Le crash est toléré${N}: c'est un comportement indéfini, et le sujet l'excepte`, 'Tu dois renvoyer 0 quand la chaîne est NULL'],
      bonne: 1,
      explication: `«${N}Your functions should not quit unexpectedly … except for undefined behavior.${N}» Passer \`NULL\` à \`strlen\` est un comportement indéfini${N}: la glibc plante aussi. Te protéger ou non est un choix de conception, à savoir expliquer.`,
      revoir: 'regles',
    },
    {
      question: `Un tester affiche MKO sur ton \`ft_substr\`${N}: tu alloues plus d'octets que la taille qu'il attend. Qu'est-ce que ça veut dire${N}?`,
      options: ['Ta fonction est fausse au sens du sujet', 'Ta fonction a un leak', "Tu ne respectes pas une convention du tester, que le sujet n'écrit pas"],
      bonne: 2,
      explication: `MOK / MKO comparent la taille allouée à celle qu'attend le tester. Le sujet ne fixe pas cette taille, et le README du tester dit lui-même que la moulinette ne devrait pas la tester. C'est une convention${N}: tu peux t'y conformer, mais ce n'est pas une règle du sujet.`,
      revoir: 'testers',
    },
  ],
  defi: `Ton correcteur montre une de tes fonctions au hasard, te demande de l'expliquer ligne par ligne, puis de changer un détail${N}: par exemple, que \`ft_putnbr_fd\` écrive le nombre en hexadécimal, ou que \`ft_strtrim\` ne retire les caractères qu'au début. Choisis toi-même une fonction au hasard dans ta libft, explique-la à voix haute en deux minutes, puis fais la modification. Sans IA.`,
  precedent: null,
  suivant: { slug: 'memoire-et-pointeurs', titre: 'Mémoire, pointeurs, void * et size_t' },
}
