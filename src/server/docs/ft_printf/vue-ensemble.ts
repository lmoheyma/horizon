// Page « Vue d'ensemble » : matiere dans docs/ressources/ft_printf-carte.md, sections 1, 2 et concept 1.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
import type { DocsPage } from '../../../partage/docs.js'

const N = '\u00a0' // espace insecable avant : ; ? ! » et apres «

const RETOUR = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	int	r;

	r = printf("abc");
	printf(" -> %d\\n", r);
	r = printf("%d%%%s", 42, "zz");
	printf(" -> %d\\n", r);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const NIL = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	void	*p;

	p = NULL;
	printf("[%p] [%p]\\n", p, (void *)0x2a);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const NM_U = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <unistd.h>

int	dire(int n)
{
	write(1, "n = ", 4);
	return (printf("%d\\n", n));
}
EOF
cc -Wall -Wextra -Werror -c t.c && nm -u t.o`

export const vueDEnsemble: DocsPage = {
  projet: 'ft_printf',
  slug: 'vue-ensemble',
  titre: "Vue d'ensemble",
  intro: `Après cette page, tu sauras ce que le sujet 12.1 de ft_printf te demande, ce qu'il ne dit pas, ce qu'implique «${N}compared against the original printf()${N}», ce que valent les testers publics, et dans quel ordre lire les concepts.`,
  duree: '10 min avec les tests',
  prerequis: null,
  mans: ['man 3 printf'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet 12.1 demande' },
    {
      type: 'texte',
      texte: `Comme pour libft, tu rends une **bibliothèque statique**, pas un programme${N}: \`libftprintf.a\`, créée avec \`ar\` («${N}Using the libtool command is forbidden.${N}») à la racine du dépôt. Elle contient \`ft_printf\`, «${N}a function that will mimic the original printf()${N}». Ton en-tête s'appelle \`ft_printf.h\` et contient le prototype, que le sujet **donne**, sans nom de paramètre${N}: \`int ft_printf(const char *, ...);\`. Le Makefile a les règles \`NAME\`, \`all\`, \`clean\`, \`fclean\` et \`re\`.`,
    },
    {
      type: 'texte',
      texte: `Neuf conversions sont obligatoires${N}: «${N}Your function has to handle the following conversions: cspdiuxX%${N}». Soit \`%c\`, \`%s\`, \`%p\`, \`%d\`, \`%i\`, \`%u\`, \`%x\`, \`%X\` et \`%%\`. Flags, largeur, précision, longueurs comme \`l\` ou \`h\`${N}: la partie obligatoire n'en demande aucun. Certains flags arrivent avec le bonus.`,
    },
    {
      type: 'texte',
      texte: `Les fonctions autorisées sont \`malloc\`, \`free\`, \`write\`, \`va_start\`, \`va_arg\`, \`va_copy\` et \`va_end\`, plus ta libft (le tableau de rendu répond «${N}Yes${N}» à «${N}Libft authorized${N}»). Rien de \`<stdio.h>\`${N}: ni \`printf\`, ni \`vprintf\`, ni \`snprintf\`, ni \`putchar\` dans tes fichiers rendus. Si tu utilises ta libft, le chapitre II fixe la forme${N}: «${N}you must copy its sources and its associated Makefile into a libft folder. Your project's Makefile must compile the library by using its Makefile, then compile the project.${N}» Ce que ça change pour \`libftprintf.a\` est expliqué dans [libftprintf.a, la libft et le Makefile](/comprendre/ft_printf/libftprintf-et-makefile).`,
    },
    {
      type: 'texte',
      texte: `Différence avec libft, qui voulait tout à la racine${N}: le tableau de rendu cite «${N}Makefile, *.h, */*.h, *.c, */*.c${N}». Le sujet ne l'écrit pas en toutes lettres, mais ce motif se lit comme «${N}à la racine, ou dans un sous-dossier${N}»${N}: un dossier \`src/\` pour tes \`.c\` est donc permis, sur un niveau. C'est une **lecture** du motif, pas une phrase du sujet${N}: si ta structure est plus profonde, sois prêt à la justifier.`,
    },
    {
      type: 'texte',
      texte: `Les règles communes du chapitre II sont celles de libft${N}: la Norm (bonus compris), aucun leak, \`cc\` avec \`-Wall -Wextra -Werror\`, pas de relink, et «${N}Your functions should not quit unexpectedly (segmentation fault, bus error, double free, etc.) except for undefined behavior.${N}» La [Vue d'ensemble de libft](/comprendre/libft/vue-ensemble) les détaille, avec les chapitres sur l'IA (le texte est le même), le README et la soutenance${N}; pour \`ar\` et le relink, lis [Makefile, ar et bibliothèque statique](/comprendre/libft/makefile-et-bibliotheque).`,
    },

    { type: 'titre', id: 'original', texte: `«${N}Compared against the original printf()${N}»` },
    {
      type: 'texte',
      texte: `Le sujet ne dit **rien** de la valeur de retour, rien de \`NULL\` passé à \`%s\` ou \`%p\`, rien de ce qu'il faut faire si \`write\` échoue. Tout passe par une seule phrase${N}: «${N}Your function will be compared against the original printf().${N}» Ton \`ft_printf\` doit donc écrire **les mêmes octets** que \`printf\` et **renvoyer la même valeur**. Et \`printf\` renvoie le nombre d'octets qu'il a produits (section RETURN VALUE de \`man 3 printf\`${N}: «${N}the number of characters printed${N}»).`,
    },
    {
      type: 'prediction',
      id: 'retour',
      terminal: 'bash',
      commande: RETOUR,
      placeholder: `Les deux valeurs renvoyées par printf`,
      sortie: 'abc -> 3\n42%zz -> 5',
      surligner: ['-> 3', '-> 5'],
      explication: `Le retour compte les **octets produits**${N}: 3 pour \`abc\`. Pour \`"%d%%%s"\`, ce n'est ni le nombre d'arguments (2) ni le nombre de conversions (3)${N}: printf a écrit \`42\`, \`%\` et \`zz\`, soit 5 octets. La copie publique de la feuille de correction consacre un bloc entier à cette valeur${N}: une sortie juste avec un retour faux y fait perdre ce bloc. La page [Écrire avec write et compter](/comprendre/ft_printf/ecrire-et-compter) reprend les cas difficiles.`,
      verif: { commande: RETOUR, attendu: '(?<![\\s\\S])abc -> 3\\n42%zz -> 5\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `«${N}The original printf()${N}», c'est celui de la machine sur laquelle on te corrige. Au cluster, c'est celui de la **glibc**, sous Linux x86_64 (une déduction${N}: le sujet ne nomme pas la machine). Sauf mention contraire, chaque sortie de ces pages a été mesurée sur le **banc**${N}: un conteneur Ubuntu 22.04 x86_64, avec gcc 11.4 et la glibc 2.35. Or certains comportements dépendent de la libc${N}: \`%p\` de \`NULL\`, \`%s\` de \`NULL\`. Ils ne sont pas des règles du langage, et tu les découvriras dans [%p, %s et NULL](/comprendre/ft_printf/pointeurs-chaines-et-null). D'autres sont des **comportements indéfinis**${N}: un argument manquant (\`printf("%d")\`), un argument du mauvais type, \`%5%\`. L'original ne promet rien pour eux${N}; ton \`ft_printf\` non plus. Savoir dire qu'un cas est indéfini, et pourquoi, fait partie de la soutenance.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `**«${N}Do not implement the buffer management of the original printf().${N}»** L'original garde le texte dans un **tampon** et ne l'écrit qu'au moment où le tampon se vide${N}: à la fin d'une ligne dans un terminal, plus tard quand la sortie est un pipe ou un fichier. Ton \`ft_printf\` ne reproduit pas ce mécanisme. Le sujet ne dit pas si un tampon **interne à un appel**, vidé avant que la fonction rende la main, est permis${N}: c'est une interprétation à discuter en soutenance, et la page [Écrire avec write et compter](/comprendre/ft_printf/ecrire-et-compter) t'aide à la discuter.`,
    },

    { type: 'titre', id: 'bonus-readme', texte: 'Le bonus, le README et la soutenance' },
    {
      type: 'texte',
      texte: `Le bonus (chapitre VI) a deux lignes${N}: «${N}Manage any combination of the following flags: '-0.' and the field minimum width under all conversions.${N}» et «${N}Manage all the following flags: '# +' (Yes, one of them is a space)${N}». Ni \`*\` (\`%*d\`), ni longueurs (\`l\`, \`h\`). Le chapitre II demande une règle \`bonus\` dans le Makefile et des fichiers \`_bonus.{c/h}\`, «${N}unless the subject specifies otherwise${N}»${N}; le sujet de ft_printf ne précise rien d'autre.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `«${N}The bonus part will only be assessed if the mandatory part is PERFECT.${N}» Un seul cas faux dans l'obligatoire, un \`%p\` de \`NULL\` par exemple, et le bonus n'est pas évalué du tout. Le sujet ajoute${N}: «${N}If you plan to complete the bonus part, consider the implementation of your additional features from the beginning.${N}» Si tu vises le bonus, lis ses deux pages avant d'écrire ta première ligne.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**README.** Les exigences du chapitre V sont celles de libft (première ligne en italique, sections Description, Instructions et Resources, usage de l'IA). Ce qui est propre à ft_printf${N}: «${N}A detailed explanation and justification of the chosen algorithm and data structure must also be included.${N}» Tu dois donc pouvoir dire, par écrit, comment ton code est organisé et **pourquoi** tu l'as organisé ainsi.`,
    },
    {
      type: 'texte',
      texte: `L'introduction du sujet donne la clé${N}: «${N}The key to a successful ft_printf is well-structured and extensible code.${N}» C'est exactement ce que teste le chapitre VII${N}: «${N}During the evaluation, a brief modification of the project may occasionally be requested${N}», à faire en quelques minutes, si la feuille de correction le prévoit. Ajouter une conversion ou changer un affichage est facile dans un code extensible, long dans un code qui ne l'est pas. Et une fois le projet validé, le sujet te permet d'ajouter \`ft_printf\` à ta libft pour tes projets suivants.`,
    },

    { type: 'titre', id: 'parcours', texte: 'Par où commencer' },
    {
      type: 'texte',
      texte: `Les concepts se lisent dans cet ordre${N}: d'abord ce qu'est une fonction variadique et ce qui arrive à ses arguments, puis écrire et compter, puis les familles de conversions, la bibliothèque, et le bonus. Tu les retrouves dans le menu, sous la Vue d'ensemble.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Fonctions variadiques et va_*', texte: `\`...\`, les quatre macros \`va_*\`, et un \`va_list\` qui ne se passe pas pareil au cluster et sur un Mac à puce Apple. [Lire la page](/comprendre/ft_printf/fonctions-variadiques).` },
        { titre: `Ce qui arrive dans ...${N}: promotions et types`, texte: `Pourquoi un \`char\` arrive en \`int\`, et pourquoi le compilateur ne te protège plus quand tu appelles \`ft_printf\`. [Lire la page](/comprendre/ft_printf/promotions-et-types).` },
        { titre: 'Écrire avec write et compter', texte: `La valeur de retour, \`%c\` de \`'\\0'\`, le tampon de l'original et ce qui se passe quand l'écriture échoue. [Lire la page](/comprendre/ft_printf/ecrire-et-compter).` },
        { titre: `Bases et représentation${N}: %d %i %u %x %X`, texte: `Les mêmes 32 bits lus avec ou sans signe, en base 10 ou 16, et le cas de \`INT_MIN\`. [Lire la page](/comprendre/ft_printf/bases-et-representation).` },
        { titre: '%p, %s et NULL', texte: `\`(nil)\`, \`(null)\`, et ce qui dépend de la libc plutôt que du langage. [Lire la page](/comprendre/ft_printf/pointeurs-chaines-et-null).` },
        { titre: 'libftprintf.a, la libft et le Makefile', texte: `Une archive qui se lie seule, le dossier \`libft\`, la règle \`bonus\`. [Lire la page](/comprendre/ft_printf/libftprintf-et-makefile).` },
        { titre: `Bonus${N}: largeur, -, 0 et .`, texte: `Ce que fait chaque flag, et lequel gagne quand ils se combinent. [Lire la page](/comprendre/ft_printf/bonus-largeur-precision).` },
        { titre: `Bonus${N}: #, + et espace`, texte: `\`0x\` devant un nombre, un signe toujours affiché, et les conversions où ces flags ne font rien. [Lire la page](/comprendre/ft_printf/bonus-signes-et-diese).` },
      ],
    },

    { type: 'titre', id: 'testers', texte: 'La feuille de correction et les testers' },
    {
      type: 'texte',
      texte: `La seule copie publique de la feuille de correction, [une capture de 42 Lausanne](https://github.com/wormav/42_eval/tree/main/Cursus/Ft_printf), date de mars 2023${N}: elle précède la 12.1 et ne parle ni du README ni de la modification en soutenance. Celle de l'intra peut différer. Elle note l'obligatoire en deux blocs Yes/No${N}: chaque conversion, avec les cas spéciaux «${N}0, le plus petit int, une chaîne de caractères vide ou un pointeur NULL${N}»${N}; puis «${N}Soyons fous${N}», qui refait tous les tests en vérifiant que **la valeur de retour** est celle de l'original.`,
    },
    {
      type: 'texte',
      texte: `Le tester le plus utilisé et le plus à jour est [printfTester de Tripouille](https://github.com/Tripouille/printfTester). Pour chaque test, il appelle \`printf\` puis ton \`ft_printf\` avec les mêmes arguments, et compare la sortie **et** le retour. Sa référence est le \`printf\` de ta machine${N}: il n'attend pas la même chose sous Linux et sous macOS. Il compare les sorties comme des chaînes, et ne voit donc rien après un octet nul${N}: seul le retour trahit un \`%c\` de \`'\\0'\` raté. Il lie ton travail avec \`-lftprintf\` seulement${N}: tout ce qu'appelle ton \`ft_printf\` doit être dans \`libftprintf.a\`. Son README annonce «${N}no undefined behavior tests${N}», mais il passe des \`int\` à \`%p\`, ce qui est indéfini${N}: la page sur \`%p\` y revient.`,
    },
    {
      type: 'texte',
      texte: `[Francinette](https://github.com/xicodomingues/francinette), archivé depuis 2024, compare les sorties octet par octet. Son mode \`--strict\` fait échouer chaque \`malloc\`, puis chaque \`write\`, et exige alors un retour de -1. [ft_printf_tester de paulo-santana](https://github.com/paulo-santana/ft_printf_tester) date de 2022${N}; son README conseille d'écrire tes propres tests d'abord. C'est la règle pour tous${N}: un tester te dit qu'un cas échoue, pas pourquoi.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Renvoyer -1 quand \`write\` échoue est une **convention de tester**, cohérente avec \`man 3 printf\` («${N}If an output error is encountered, a negative value is returned.${N}»), pas une règle du sujet, qui n'en dit rien. Même chose pour les sorties attendues sur un comportement indéfini${N}: elles ne valent que pour la machine où le tester a été écrit. Un KO sur l'une d'elles n'est pas un 0 automatique${N}: relis le sujet, décide, et sache défendre ton choix.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'machine', texte: "L'original, c'est celui de la machine" },
    {
      type: 'texte',
      texte: `Ce programme affiche deux pointeurs avec le vrai \`printf\`${N}: \`NULL\`, puis l'adresse fictive \`0x2a\`. Devine ce qu'il affiche, puis lance-le. Il s'écrit dans un dossier vide créé par \`mktemp -d\`${N}: \`cd -\` te ramène ensuite où tu étais.`,
    },
    {
      type: 'prediction',
      id: 'p-null',
      terminal: 'bash',
      commande: NIL,
      placeholder: 'Ce que printf écrit entre chaque paire de crochets',
      sortie: '[(nil)] [0x2a]',
      surligner: ['(nil)'],
      explication: `La glibc écrit \`(nil)\` pour un pointeur nul, et \`0x\` suivi de l'adresse en hexadécimal pour les autres. Sur un Mac, la libc d'Apple écrit \`0x0\` pour le même \`NULL\`. Aucune des deux n'a tort${N}: le standard C laisse \`%p\` à l'implémentation. Ce que tu dois reproduire est donc la sortie du poste où l'on te corrige${N}; au cluster, sous Linux, c'est \`(nil)\` (une déduction${N}: le sujet ne le dit pas, la machine de correction en décide). Si tu codes sur un Mac, vérifie au cluster.`,
      verif: { commande: NIL, attendu: '(?<![\\s\\S])\\[\\(nil\\)\\] \\[0x2a\\]\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'interdites', texte: 'Repérer une fonction interdite' },
    {
      type: 'texte',
      texte: `La copie publique de la feuille de correction a un flag «${N}Forbidden function${N}». Pour savoir quelles fonctions ton code appelle, \`nm -u\` liste les symboles **utilisés mais non définis** dans un fichier objet. Ce petit fichier n'a pas de \`main\`${N}: il se compile avec \`-c\` en \`t.o\`, sans être exécuté.`,
    },
    {
      type: 'prediction',
      id: 'nm-u',
      terminal: 'bash',
      commande: NM_U,
      placeholder: 'Les symboles que nm -u affiche',
      sortie: '                 U printf\n                 U write',
      surligner: ['U printf'],
      explication: `\`U\` veut dire «${N}undefined${N}»${N}: \`t.o\` appelle \`printf\` et \`write\` sans les contenir, l'éditeur de liens les trouvera dans la libc. Dans un rendu, \`printf\` serait une fonction interdite. Lance \`nm -u\` sur tes \`.o\` ou sur ton \`libftprintf.a\`${N}: tu dois n'y voir que \`malloc\`, \`free\`, \`write\` et tes propres fonctions (celles de ta libft, par exemple). Les \`va_*\` n'y apparaissent jamais${N}: ce sont des macros, que le compilateur traduit sans appel de fonction. Si tu vois \`__stack_chk_fail\`, ce n'est pas toi${N}: le gcc d'Ubuntu l'ajoute pour protéger la pile, dès qu'une fonction a un tableau local.`,
      verif: { commande: NM_U, attendu: '(?<![\\s\\S])\\s*U printf\\n\\s*U write\\s*(?![\\s\\S])' },
    },
  ],
  verifie: [
    {
      question: `Que dit le sujet 12.1 de la valeur de retour de \`ft_printf\`${N}?`,
      options: [
        `Rien en toutes lettres${N}: elle découle de la comparaison avec l'original`,
        `Le nombre de conversions${N}: une par \`%\` traité dans le format`,
        `0 ou -1${N}: 0 en cas de succès, -1 en cas d'erreur`,
      ],
      bonne: 0,
      explication: `Le sujet ne parle jamais du retour. Il dit «${N}Your function will be compared against the original printf()${N}», et \`printf\` renvoie le nombre d'octets produits. La copie publique de la feuille de correction le vérifie dans un bloc à part.`,
      revoir: 'original',
    },
    {
      question: `Peux-tu appeler \`vprintf\` ou \`snprintf\` dans ton \`ft_printf\`${N}?`,
      options: [
        `Oui${N}: tant que la sortie reste identique à celle de l'original`,
        `Non${N}: aucune fonction de stdio n'est dans la liste des fonctions autorisées`,
        `Oui${N}: la libft est autorisée, et elle peut les appeler à ta place`,
      ],
      bonne: 1,
      explication: `Les fonctions autorisées sont \`malloc\`, \`free\`, \`write\`, les quatre \`va_*\`, et ta libft. \`vprintf\` et \`snprintf\` viennent de \`<stdio.h>\` et ne sont pas dans ta libft${N}: ce serait le flag «${N}Forbidden function${N}».`,
      revoir: 'sujet',
    },
    {
      question: `Ton bonus marche, mais ton \`%p\` de \`NULL\` n'écrit pas ce qu'écrit l'original. Le bonus est-il noté${N}?`,
      options: [
        `Oui${N}: les deux parties sont notées séparément`,
        `Oui${N}: mais avec une pénalité sur la note du bonus`,
        `Non${N}: le bonus n'est évalué que si l'obligatoire est parfait`,
      ],
      bonne: 2,
      explication: `«${N}The bonus part will only be assessed if the mandatory part is PERFECT.${N}» Un seul cas faux dans l'obligatoire, et le bonus n'est pas évalué du tout.`,
      revoir: 'bonus-readme',
    },
  ],
  defi: `Ton correcteur te demande d'ajouter une conversion \`%b\` qui écrit un \`unsigned int\` en binaire, ou de faire renvoyer à \`ft_printf\` le nombre de conversions au lieu du nombre d'octets. Fais l'une des deux dans ton ft_printf, sans IA, et chronomètre-toi${N}: combien de fichiers as-tu touchés, et combien de temps t'a-t-il fallu${N}? C'est ce que le sujet appelle «${N}extensible${N}».`,
  precedent: null,
  suivant: { slug: 'fonctions-variadiques', titre: 'Fonctions variadiques et va_*' },
}
