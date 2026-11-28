// Page « Makefile, ar et bibliothèque statique » : matiere dans docs/ressources/libft-carte.md, section 4, concept 3, et annexe A (bibliotheque factice).
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, GNU ar 2.38, GNU Make 4.3) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Le verifier met tout stdout avant tout stderr : les regex des erreurs de compilation et de lien ne supposent pas l'ordre du terminal.
// Aucun Makefile de libft : seulement des regles isolees sur une bibliotheque factice (double_it, plus_un, aide).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const SOURCES = `cd "$(mktemp -d)" && cat > un.c <<'EOF'
int	double_it(int x)
{
	return (x * 2);
}
EOF
cat > deux.c <<'EOF'
static int	aide(int x)
{
	return (x + 1);
}

int	plus_un(int x)
{
	return (aide(x));
}
EOF
cc -Wall -Wextra -Werror -c un.c deux.c && ar rcs libdemo.a un.o deux.o`

const MAIN = `cat > main.c <<'EOF'
#include <stdio.h>

int	double_it(int x);

int	main(void)
{
	printf("%d\\n", double_it(21));
	return (0);
}
EOF`

const AR_T = `${SOURCES} && ar t libdemo.a`

const NM = `${SOURCES} && nm libdemo.a`

const ORDRE = `${SOURCES}
${MAIN}
cc -Wall -Wextra -Werror main.c -L. -ldemo -o prog && ./prog
cc -Wall -Wextra -Werror -L. -ldemo main.c -o prog2; echo "exit $?"`

const NM_PROG = `${SOURCES}
${MAIN}
cc -Wall -Wextra -Werror main.c -L. -ldemo -o prog && nm prog | grep -E 'double_it|plus_un|aide'`

const UN_C = `cd "$(mktemp -d)" && cat > un.c <<'EOF'
int	double_it(int x)
{
	return (x * 2);
}
EOF`

const DATES = `${UN_C}
printf 'un.o: un.c\\n\\tcc -Wall -Wextra -Werror -c un.c\\n' > Makefile
make; make; touch un.c; make`

const RELINK_MAKEFILE = `printf 'demo: un.o\\n\\tar rcs libdemo.a un.o\\n\\nun.o: un.c\\n\\tcc -Wall -Wextra -Werror -c un.c\\n' > Makefile`

const RELINK = `${UN_C}
${RELINK_MAKEFILE}
make; make`

const DEBUG = `${UN_C}
${RELINK_MAKEFILE}
make; make --debug=b`

const AILLEURS = `cd "$(mktemp -d)" && mkdir demo && cat > demo/un.c <<'EOF'
int	double_it(int x)
{
	return (x * 2);
}
EOF
printf 'int\\tdouble_it(int x);\\n' > demo/demo.h
cat > main.c <<'EOF'
#include <stdio.h>
#include "demo.h"

int	main(void)
{
	printf("%d\\n", double_it(21));
	return (0);
}
EOF
cc -Wall -Wextra -Werror -c demo/un.c -o demo/un.o && ar rcs demo/libdemo.a demo/un.o
cc -Wall -Wextra -Werror main.c -L demo -ldemo; echo "exit $?"
cc -Wall -Wextra -Werror main.c -I demo -L demo -ldemo && ./a.out`

export const makefileEtBibliotheque: DocsPage = {
  projet: 'libft',
  slug: 'makefile-et-bibliotheque',
  titre: 'Makefile, ar et bibliothèque statique',
  intro: `Après cette page, tu sauras ce qu'il y a dans un fichier \`.a\`, comment \`ar\` le fabrique, comment lier un programme de test à ta bibliothèque, et comment \`make\` décide de refaire ou non une cible, donc ce qu'est un relink.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  mans: ['man 1 ar', 'man 1 nm', 'man 1 make'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet demande' },
    {
      type: 'texte',
      texte: `Le tableau de rendu du sujet donne le nom du programme, \`libft.a\`, et les règles du Makefile${N}: \`NAME, all, clean, fclean, re\`. Les considérations techniques (IV.1) ajoutent que chaque \`.c\` compile avec \`-Wall -Wextra -Werror\`, que \`libft.a\` est créé à la racine du dépôt, et${N}: «${N}You must use the \`ar\` command to create your library. The use of \`libtool\` is strictly forbidden.${N}»`,
    },
    {
      type: 'texte',
      texte: `Le chapitre II, commun à tous les projets, demande un Makefile qui compile avec \`cc\` et \`-Wall -Wextra -Werror\`, et qui contient «${N}at least the rules $(NAME), all, clean, fclean and re${N}». Il ajoute${N}: «${N}Additionally, your Makefile must not perform unnecessary relinking.${N}» La [feuille de correction (copie publique)](https://wormav.github.io/42_eval/Cursus/Libft/index.html), antérieure à la 19.3, met 0 à un Makefile qui relink ou qui utilise des **wildcards**${N}: elle demande de lister les fichiers un par un, et de vérifier avec \`make\` et \`make --debug\`. Cette page ne te donne pas de Makefile${N}: l'écrire fait partie du rendu. Elle te fait observer, sur une bibliothèque factice de deux fonctions sans rapport avec libft, ce que font \`cc -c\`, \`ar\`, l'éditeur de liens et \`make\`.`,
    },

    { type: 'titre', id: 'archive', texte: 'Une archive de fichiers objets' },
    {
      type: 'texte',
      texte: `\`cc -c un.c\` compile sans lier${N}: il produit un **fichier objet**, \`un.o\`, du code machine où les appels vers d'autres fichiers restent à résoudre. Une **bibliothèque statique** est une archive de ces \`.o\`, avec un **index** qui dit quel \`.o\` définit quel symbole. \`ar\` la fabrique${N}: dans \`ar rcs\`, \`r\` insère les \`.o\` en remplaçant ceux du même nom, \`c\` crée l'archive sans le signaler, et \`s\` écrit l'index.`,
    },
    {
      type: 'texte',
      texte: `La bibliothèque factice a deux fichiers${N}: \`un.c\` définit \`double_it\`${N}; \`deux.c\` définit \`plus_un\`, qui appelle un helper \`static\`, \`aide\`. Chaque commande recrée les deux fichiers dans un dossier vide créé par \`mktemp -d\`${N}: à la fin, \`cd -\` te ramène où tu étais.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: "Lister l'archive",
          texte: `\`ar t\` liste les membres de l'archive.`,
          prediction: {
            id: 'ar-t',
            terminal: 'bash',
            commande: AR_T,
            placeholder: `Que contient libdemo.a${N}?`,
            sortie: 'un.o\ndeux.o',
            surligner: ['un.o', 'deux.o'],
            explication: `L'archive contient les deux \`.o\`, dans l'ordre où tu les as donnés à \`ar\`, et pas les \`.c\`${N}: une bibliothèque statique, c'est du code déjà compilé, rangé dans un seul fichier. \`ar\` ne compile rien. Si tu modifies \`un.c\`, il faut recompiler \`un.o\`, puis le remettre dans l'archive${N}: c'est le \`r\`.`,
            verif: { commande: AR_T, attendu: '(?<![\\s\\S])un\\.o\\ndeux\\.o\\s*(?![\\s\\S])' },
          },
        },
        {
          titre: 'Lire les symboles',
          texte: `\`nm\` liste les symboles de chaque \`.o\` de l'archive${N}: une adresse, une lettre, un nom. Regarde la lettre de \`aide\`.`,
          prediction: {
            id: 'nm-archive',
            terminal: 'bash',
            commande: NM,
            placeholder: `Les trois fonctions ont-elles la même lettre${N}?`,
            sortie: '\nun.o:\n0000000000000000 T double_it\n\ndeux.o:\n0000000000000000 t aide\n0000000000000013 T plus_un',
            surligner: ['T double_it', 't aide', 'T plus_un'],
            explication: `\`T\` veut dire${N}: du code, dans la section \`.text\`. En majuscule, le symbole est **global**${N}: un autre fichier peut l'appeler. En minuscule, il est **local**${N}: \`aide\` est \`static\`, il n'existe que dans \`deux.c\`, et aucun programme lié à l'archive ne peut l'appeler. C'est ce que le sujet demande pour tes fonctions auxiliaires. L'adresse \`13\` (en hexadécimal) de \`plus_un\` est sa position dans \`deux.o\`, après le code de \`aide\`. Pour \`static\` en français, lis [Variables locales, globales et statiques en C, sur codequoi](https://www.codequoi.com/variables-locales-globales-statiques-en-c/).`,
            verif: { commande: NM, attendu: '(?<![\\s\\S])\\s*un\\.o:\\n[0-9a-f]{16} T double_it\\n\\ndeux\\.o:\\n[0-9a-f]{16} t aide\\n[0-9a-f]{16} T plus_un\\s*(?![\\s\\S])' },
          },
        },
      ],
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** Dans \`man 1 ar\`, lis la description de l'opération \`t\` et des modificateurs \`c\`, \`r\` et \`s\`. Dans \`man 1 nm\`, lis la liste des lettres${N}: \`T\`, \`t\`, et \`U\`, un symbole utilisé mais non défini. Les mêmes pages sont en ligne${N}: [ar(1)](https://man7.org/linux/man-pages/man1/ar.1.html) et [nm(1)](https://man7.org/linux/man-pages/man1/nm.1.html). Le GNU \`ar\` du cluster écrit l'index même sans \`s\` (\`nm -s\` l'affiche)${N}; \`s\` le demande explicitement, et c'est l'habitude portable. Sous macOS, \`ar\` et \`nm\` sont ceux d'Apple, et leurs sorties diffèrent${N}: lance ces commandes au cluster.`,
    },

    { type: 'titre', id: 'lien', texte: `Lier un programme${N}: -L, -l et l'ordre` },
    {
      type: 'texte',
      texte: `Pour tester ta bibliothèque, tu écris un \`main.c\` à côté et tu le lies avec elle. \`-L.\` ajoute le dossier courant aux dossiers où chercher les bibliothèques${N}; \`-ldemo\` demande \`libdemo.a\`${N}: le préfixe \`lib\` et l'extension sont ajoutés pour toi. Le programme affiche \`double_it(21)\`. \`cc main.c …\` compile d'abord \`main.c\` en un \`.o\` temporaire, puis appelle l'éditeur de liens, \`ld\`, avec ce \`.o\` et le reste de la ligne${N}: quand \`ld\` commence, \`main.c\` est déjà compilé. Le programme est lié deux fois, avec les mêmes arguments dans deux ordres différents.`,
    },
    {
      type: 'prediction',
      id: 'ordre',
      terminal: 'bash',
      commande: ORDRE,
      placeholder: `Les deux compilations réussissent-elles${N}?`,
      sortie: [
        '42',
        "/usr/bin/ld: /tmp/ccqM3oFF.o: in function `main':",
        "main.c:(.text+0xe): undefined reference to `double_it'",
        'collect2: error: ld returned 1 exit status',
        'exit 1',
      ].join('\n'),
      surligner: ['42', "undefined reference to `double_it'"],
      explication: `La première affiche 42. La seconde échoue au lien${N}: l'éditeur de liens, \`ld\`, lit les fichiers **dans l'ordre de la ligne de commande**. Dans une archive, il ne prend que les \`.o\` qui définissent un symbole **déjà demandé**. Quand il lit \`libdemo.a\` en premier, personne n'a encore demandé \`double_it\`${N}: il ne prend rien. Puis \`main.c\` demande \`double_it\`, et plus aucune archive ne vient après. D'où \`main.c\` d'abord, \`-ldemo\` ensuite${N}: «${N}Command line order matters!${N}», dit le cours [Linking de CMU](https://www.cs.cmu.edu/afs/cs/academic/class/15213-f15/www/lectures/13-linking.pdf). Le nom \`/tmp/cc….o\` change à chaque fois. La ligne \`collect2\` est celle de gcc${N}; si ton \`cc\` est clang (\`cc --version\` te le dit), elle devient \`linker command failed with exit code 1\`, mais \`undefined reference\` vient de \`ld\` et reste le même. Sous macOS, l'éditeur de liens d'Apple peut accepter le mauvais ordre${N}: ne t'y fie pas, le cluster le refuse.`,
      verif: { commande: ORDRE, attendu: "(?<![\\s\\S])42\\n(?=[\\s\\S]*exit 1)(?=[\\s\\S]*undefined reference to `double_it')" },
    },
    {
      type: 'texte',
      texte: `Le même programme, lié dans le bon ordre. \`nm prog\` liste les symboles de l'exécutable${N}; \`grep\` garde ceux de la bibliothèque factice. \`main.c\` n'appelle que \`double_it\`.`,
    },
    {
      type: 'prediction',
      id: 'nm-prog',
      terminal: 'bash',
      commande: NM_PROG,
      placeholder: `Lesquelles des trois fonctions sont dans prog${N}?`,
      sortie: '0000000000001178 T double_it',
      surligner: ['T double_it'],
      explication: `Seul \`double_it\` est dans l'exécutable${N}: \`ld\` a pris \`un.o\`, et laissé \`deux.o\` dans l'archive, parce que rien ne demandait \`plus_un\`. C'est l'intérêt d'une bibliothèque statique${N}: un programme qui l'utilise n'embarque que les \`.o\` dont il a besoin. L'adresse dépend de l'exécutable.`,
      verif: { commande: NM_PROG, attendu: '(?<![\\s\\S])[0-9a-f]{16} T double_it\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'make', texte: 'make compare des dates' },
    {
      type: 'texte',
      texte: `Une règle de Makefile dit${N}: pour fabriquer la **cible**, il faut ces **dépendances**, et voici la **recette**, les commandes à lancer. La recette commence par une tabulation, d'où le \`\\t\` du \`printf\`. \`make\` ne refait une cible que si elle n'existe pas, ou si une dépendance est **plus récente** qu'elle. Le Makefile ci-dessous n'a qu'une règle${N}: \`un.o\` dépend de \`un.c\`. Il est lancé deux fois, puis \`touch\` rend \`un.c\` plus récent, puis encore une fois.`,
    },
    {
      type: 'prediction',
      id: 'dates',
      terminal: 'bash',
      commande: DATES,
      placeholder: 'Ce que fait chacun des trois make',
      sortie: 'cc -Wall -Wextra -Werror -c un.c\nmake: \'un.o\' is up to date.\ncc -Wall -Wextra -Werror -c un.c',
      surligner: ["make: 'un.o' is up to date."],
      explication: `Le premier \`make\` compile${N}: \`un.o\` n'existe pas. Le deuxième ne fait rien${N}: \`un.o\` est plus récent que \`un.c\`. Après \`touch\`, qui change seulement la date de \`un.c\`, le troisième recompile, sans regarder si le contenu a changé. \`make\` ne connaît que des dates et des noms de fichiers. Quand la cible demandée n'a pas de recette et que tout est à jour, le message est \`Nothing to be done for\`${N}: les deux disent que \`make\` n'a rien relancé.`,
      verif: { commande: DATES, attendu: "(?<![\\s\\S])cc -Wall -Wextra -Werror -c un\\.c\\nmake: 'un\\.o' is up to date\\.\\ncc -Wall -Wextra -Werror -c un\\.c\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'relink', texte: 'Le relink' },
    {
      type: 'texte',
      texte: `Un Makefile **relink** quand un second \`make\`, sans qu'aucun fichier ait changé, relance une compilation ou \`ar\`. La feuille de correction met 0 à un Makefile qui relink. Ce Makefile a deux règles${N}: \`un.o\` comme avant, et une cible \`demo\` dont la recette crée \`libdemo.a\`. Il est lancé deux fois.`,
    },
    {
      type: 'prediction',
      id: 'relink-cible',
      terminal: 'bash',
      commande: RELINK,
      placeholder: `Que fait le second make${N}?`,
      sortie: 'cc -Wall -Wextra -Werror -c un.c\nar rcs libdemo.a un.o\nar rcs libdemo.a un.o',
      surligner: ['ar rcs libdemo.a un.o'],
      explication: `Le second \`make\` relance \`ar\`${N}: c'est un relink. \`un.o\` est à jour, mais la recette de \`demo\` ne crée jamais de fichier \`demo\`. Pour \`make\`, une cible dont le fichier n'existe pas est toujours à refaire. Une cible dont la recette fabrique un fichier doit porter le nom de ce fichier${N}: sinon \`make\` n'a aucune date à comparer.`,
      verif: { commande: RELINK, attendu: '(?<![\\s\\S])cc -Wall -Wextra -Werror -c un\\.c\\nar rcs libdemo\\.a un\\.o\\nar rcs libdemo\\.a un\\.o\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Il y a d'autres façons de relink${N}: une règle qui dépend d'une cible qui n'est pas un fichier (une règle déclarée \`.PHONY\`, par exemple), ou une recette qui commence par effacer les \`.o\`. Le test est toujours le même${N}: \`make\`, puis \`make\` encore. Le second ne doit lancer ni \`cc\` ni \`ar\`. Fais-le sur ta libft, et refais-le après chaque modification de ton Makefile.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'pourquoi', texte: 'Demander à make pourquoi' },
    {
      type: 'texte',
      texte: `\`make --debug=b\` explique chaque décision. Le Makefile qui relink est lancé une fois, puis une seconde fois avec \`--debug=b\`.`,
    },
    {
      type: 'prediction',
      id: 'debug',
      terminal: 'bash',
      commande: DEBUG,
      placeholder: `Quelle raison donne make${N}?`,
      sortie: [
        'cc -Wall -Wextra -Werror -c un.c',
        'ar rcs libdemo.a un.o',
        'GNU Make 4.3',
        'Built for x86_64-pc-linux-gnu',
        'Copyright (C) 1988-2020 Free Software Foundation, Inc.',
        'License GPLv3+: GNU GPL version 3 or later <http://gnu.org/licenses/gpl.html>',
        'This is free software: you are free to change and redistribute it.',
        'There is NO WARRANTY, to the extent permitted by law.',
        'Reading makefiles...',
        'Updating makefiles....',
        'Updating goal targets....',
        " File 'demo' does not exist.",
        "Must remake target 'demo'.",
        'ar rcs libdemo.a un.o',
        "Successfully remade target file 'demo'.",
      ].join('\n'),
      surligner: [" File 'demo' does not exist.", "Must remake target 'demo'."],
      explication: `Après l'en-tête de version, \`make\` dit pourquoi il refait \`demo\`${N}: le fichier n'existe pas. Il ne parle pas de \`un.o\`${N}: avec \`b\` (basic), il ne détaille que les cibles à refaire. Sur ta libft, un second \`make --debug=b\` ne doit afficher aucun «${N}Must remake${N}». Une autre version de GNU Make peut formuler ces lignes un peu autrement.`,
      verif: { commande: DEBUG, attendu: "(?<![\\s\\S])cc -Wall -Wextra -Werror -c un\\.c\\nar rcs libdemo\\.a un\\.o\\nGNU Make 4\\.3\\n[\\s\\S]*\\n File 'demo' does not exist\\.\\nMust remake target 'demo'\\.\\nar rcs libdemo\\.a un\\.o\\nSuccessfully remade target file 'demo'\\.\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'ailleurs', texte: 'Tester depuis un autre dossier' },
    {
      type: 'texte',
      texte: `Tes tests ne sont pas à rendre${N}: mieux vaut les écrire hors du dépôt, et lier ta bibliothèque depuis là. Ici, la bibliothèque factice et son en-tête \`demo.h\` sont dans un dossier \`demo/\`, et \`main.c\` fait \`#include "demo.h"\`. Le programme est compilé deux fois${N}: avec \`-L demo -ldemo\`, puis avec \`-I demo\` en plus.`,
    },
    {
      type: 'prediction',
      id: 'include',
      terminal: 'bash',
      commande: AILLEURS,
      placeholder: `Que manque-t-il à la première${N}?`,
      sortie: [
        'main.c:2:10: fatal error: demo.h: No such file or directory',
        '    2 | #include "demo.h"',
        '      |          ^~~~~~~~',
        'compilation terminated.',
        'exit 1',
        '42',
      ].join('\n'),
      surligner: ['fatal error: demo.h: No such file or directory', '42'],
      explication: `La première échoue avant même le lien${N}: le préprocesseur cherche \`demo.h\` à côté de \`main.c\`, pas dans \`demo/\`. \`-I demo\` ajoute ce dossier à ceux où chercher les en-têtes. Trois options, trois rôles${N}: \`-I\` pour les \`.h\`, à la compilation${N}; \`-L\` pour les dossiers de bibliothèques et \`-l\` pour la bibliothèque, au lien. Pour ta libft, ce sera le chemin de ton dépôt et \`-lft\`.`,
      verif: { commande: AILLEURS, attendu: '(?<![\\s\\S])exit 1\\n42\\nmain\\.c:2:10: fatal error: demo\\.h: No such file or directory\\n[\\s\\S]*\\ncompilation terminated\\.\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ta-libft', texte: 'Sur ta libft' },
    {
      type: 'texte',
      texte: `Dans ton dépôt, lance \`make\` deux fois${N}: le second ne doit rien recompiler. Puis \`touch\` un seul de tes \`.c\`, et \`make -n\`, qui affiche les commandes sans les lancer${N}: seuls la compilation de ce fichier et l'appel à \`ar\` doivent apparaître. Enfin, \`nm\` sur ta bibliothèque${N}: tes helpers doivent être en minuscule. Remplace \`ft_strlen.c\` par l'un de tes fichiers.`,
    },
    { type: 'commande', terminal: 'bash', commande: 'make && make && touch ft_strlen.c && make -n && nm libft.a | grep " t "' },
  ],
  verifie: [
    {
      question: `Que fait le \`s\` de \`ar rcs\`${N}?`,
      options: ["Il écrit l'index des symboles de l'archive", 'Il supprime les .o après les avoir archivés', "Il rend l'archive plus petite"],
      bonne: 0,
      explication: `\`s\` écrit l'index, qui dit quel \`.o\` définit quel symbole. Le GNU \`ar\` l'écrit même sans \`s\`, mais \`s\` le demande explicitement.`,
      revoir: 'archive',
    },
    {
      question: `Pourquoi \`cc -L. -lft main.c\` échoue-t-il au lien, alors que \`cc main.c -L. -lft\` marche${N}?`,
      options: [
        "-L doit toujours être la dernière option",
        "Quand ld lit l'archive, aucun symbole n'est encore demandé, donc il n'en prend rien",
        "main.c n'a pas encore été compilé quand ld cherche libft.a",
      ],
      bonne: 1,
      explication: `\`ld\` lit la ligne dans l'ordre, et ne prend dans une archive que les \`.o\` qui définissent un symbole déjà demandé. La bibliothèque vient donc après les fichiers qui l'utilisent.`,
      revoir: 'lien',
    },
    {
      question: `Tu tapes \`make\` deux fois de suite, sans rien modifier, et le second relance \`ar\`. Est-ce un problème${N}?`,
      options: [`Non${N}: ar est rapide`, `Oui${N}: c'est un relink, et la feuille de correction met 0`, `Non${N}: ar remplace les .o, le résultat est le même`],
      bonne: 1,
      explication: `Le sujet demande un Makefile sans relink, et la feuille de correction met 0 à un Makefile qui relink. Le second \`make\` ne doit lancer ni \`cc\` ni \`ar\`.`,
      revoir: 'relink',
    },
    {
      question: `Dans \`nm libft.a\`, ton helper apparaît avec la lettre \`T\`. Qu'as-tu oublié${N}?`,
      options: ['Le mot-clé static', 'Le flag -c de cc', 'Le s de ar rcs'],
      bonne: 0,
      explication: `\`T\` majuscule, c'est un symbole global. Une fonction \`static\` est locale à son fichier${N}: \`nm\` l'affiche en \`t\`.`,
      revoir: 'archive',
    },
    {
      question: `Quel fichier \`-ldemo\` demande-t-il à l'éditeur de liens${N}?`,
      options: ['demo.a', 'libdemo.a', 'demo.h'],
      bonne: 1,
      explication: `\`-l\` ajoute le préfixe \`lib\` et l'extension${N}: \`-ldemo\` cherche \`libdemo.a\` dans les dossiers donnés par \`-L\`. Pour ta bibliothèque, c'est \`-lft\`.`,
      revoir: 'lien',
    },
    {
      question: `Un Makefile n'a que la règle \`un.o: un.c\`. Après \`touch un.c\`, que fait \`make\`${N}?`,
      options: ["Rien${N}: le contenu de un.c n'a pas changé", 'Il recompile un.o', 'Il affiche une erreur'],
      bonne: 1,
      explication: `\`make\` compare des dates, pas des contenus${N}: \`un.c\` est maintenant plus récent que \`un.o\`, donc il recompile.`,
      revoir: 'make',
    },
  ],
  defi: `Ton correcteur te demande d'ajouter à ta libft une fonction de son choix, dans un nouveau fichier \`.c\`, puis de lui montrer, sans IA${N}: que \`make\` ne recompile que ce qui dépend de ce que tu as modifié, et relance \`ar\` une seule fois${N}; qu'un second \`make\` ne fait rien${N}; que \`nm libft.a\` montre la nouvelle fonction en \`T\`${N}; et qu'un \`main.c\` de test, hors du dépôt, l'appelle en se liant avec \`-lft\`. Si tu ajoutes le prototype à \`libft.h\`, tout ce qui dépend de \`libft.h\` est recompilé si ton Makefile déclare cette dépendance, et c'est normal. Fais-le avec une fonction de ton choix. Puis retire-la${N}: «${N}Submitting unused files is not allowed.${N}»`,
  precedent: { slug: 'memoire-et-pointeurs', titre: 'Mémoire, pointeurs, void * et size_t' },
  suivant: { slug: 'octets-et-classification', titre: 'Octets, unsigned char et is*' },
}
