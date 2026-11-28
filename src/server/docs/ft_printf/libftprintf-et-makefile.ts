// Page « libftprintf.a, la libft et le Makefile » : matiere dans docs/ressources/ft_printf-carte.md, concept 7, §1.4, §1.6 et §2.3.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, GNU ar 2.38, GNU Make 4.3) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Le verifier met tout stdout avant tout stderr : les regex des erreurs de lien ne supposent pas l'ordre du terminal.
// Aucun Makefile de ft_printf : deux bibliotheques factices (libdemo.a joue la libft, libquatre.a joue libftprintf.a) et un Makefile volontairement faux.
// ar, nm, l'ordre du lien et le relink sont expliques dans /comprendre/libft/makefile-et-bibliotheque : cette page y renvoie.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const SOURCES = `cd "$(mktemp -d)" && cat > un.c <<'EOF'
int	double_it(int x)
{
	return (x * 2);
}
EOF
cat > quatre.c <<'EOF'
int	double_it(int x);

int	quadruple(int x)
{
	return (double_it(double_it(x)));
}
EOF
cat > main.c <<'EOF'
#include <stdio.h>

int	quadruple(int x);

int	main(void)
{
	printf("%d\\n", quadruple(21));
	return (0);
}
EOF
cc -Wall -Wextra -Werror -c un.c quatre.c && ar rcs libdemo.a un.o && ar rcs libquatre.a quatre.o`

const NM_QUATRE = `${SOURCES} && nm libquatre.a`

const SEULE = `${SOURCES}
cc -Wall -Wextra -Werror main.c -L. -lquatre; echo "exit $?"
cc -Wall -Wextra -Werror main.c -L. -lquatre -ldemo && ./a.out`

const NID = `${SOURCES} && ar rcs libnid.a quatre.o libdemo.a && ar t libnid.a
cc -Wall -Wextra -Werror main.c -L. -lnid; echo "exit $?"`

const TOUT = `${SOURCES} && ar rcs libtout.a un.o quatre.o && nm libtout.a
cc -Wall -Wextra -Werror main.c -L. -ltout && ./a.out`

const AJOUT = `${SOURCES} && ar rcs libajout.a un.o && ar t libajout.a
echo ---
ar rcs libajout.a quatre.o && ar t libajout.a`

const DEMO = `cd "$(mktemp -d)" && mkdir demo && cat > demo/un.c <<'EOF'
int	double_it(int x)
{
	return (x * 2);
}
EOF
printf 'libdemo.a: un.o\\n\\tar rcs libdemo.a un.o\\n\\nun.o: un.c\\n\\tcc -Wall -Wextra -Werror -c un.c\\n' > demo/Makefile`

const SOUS_MAKE = `${DEMO}
make -C demo; make -C demo`

const RELINK_SOUS = `${DEMO}
cat > quatre.c <<'EOF'
int	double_it(int x);

int	quadruple(int x)
{
	return (double_it(double_it(x)));
}
EOF
printf 'libquatre.a: sous quatre.o\\n\\tar rcs libquatre.a quatre.o\\n\\nsous:\\n\\tmake -C demo\\n\\nquatre.o: quatre.c\\n\\tcc -Wall -Wextra -Werror -c quatre.c\\n' > Makefile
make; echo ---; make`

export const libftprintfEtMakefile: DocsPage = {
  projet: 'ft_printf',
  slug: 'libftprintf-et-makefile',
  titre: 'libftprintf.a, la libft et le Makefile',
  intro: `Après cette page, tu sauras pourquoi \`libftprintf.a\` doit se lier **seule**, même si ton code appelle ta libft, ce que \`ar\` fait d'une archive qu'on met dans une autre, ce que demande le sujet sur le dossier \`libft\` et la règle \`bonus\`, et comment deux Makefiles peuvent relink ensemble. Cette page suppose [Makefile, ar et bibliothèque statique](/comprendre/libft/makefile-et-bibliotheque)${N}: \`ar rcs\`, \`nm\`, l'ordre du lien et le relink y sont expliqués, et ne sont pas répétés ici.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  mans: ['man 1 ar', 'man 1 nm', 'man 1 make'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet demande' },
    {
      type: 'texte',
      texte: `Le tableau de rendu donne le nom, \`libftprintf.a\`, et les règles \`NAME, all, clean, fclean, re\`. Les exigences ajoutent${N}: «${N}You must use the command ar to create your library. Using the libtool command is forbidden.${N}» et «${N}Your libftprintf.a has to be created at the root of your repository.${N}» Jusque-là, c'est libft avec un autre nom.`,
    },
    {
      type: 'texte',
      texte: `Ce qui change, c'est «${N}Libft authorized: Yes${N}», et la règle du chapitre II qui va avec${N}: «${N}If your project allows you to use your libft, you must copy its sources and its associated Makefile into a libft folder. Your project's Makefile must compile the library by using its Makefile, then compile the project.${N}» Si tu utilises ta libft, ton dépôt a donc **deux** Makefiles${N}: celui de \`libft/\`, qui fabrique \`libft.a\`, et celui de la racine, qui doit d'abord faire travailler le premier, puis compiler ft_printf. Le sujet ne dit pas comment. Cette page te montre, sur des bibliothèques factices, ce que l'éditeur de liens et \`make\` font des pièces${N}; l'assemblage, c'est ton Makefile.`,
    },

    { type: 'titre', id: 'autonome', texte: 'Une archive qui se lie seule' },
    {
      type: 'texte',
      texte: `Pour te tester, [printfTester de Tripouille](https://github.com/Tripouille/printfTester) lie son programme avec \`-L.. -lftprintf\`, et rien d'autre (c'est écrit dans son Makefile). Il ne sait pas que ta libft existe. Si ton \`ft_printf\` appelle \`ft_strlen\`, le code de \`ft_strlen\` doit donc être **dans** \`libftprintf.a\`. Le sujet ne l'écrit pas${N}; c'est ce qu'implique «${N}Write a library that contains ft_printf()${N}» quand quelqu'un se lie à ta seule bibliothèque.`,
    },
    {
      type: 'texte',
      texte: `Deux bibliothèques factices, sans rapport avec ft_printf, jouent les rôles. \`un.c\` définit \`double_it\`${N}: archivé seul dans \`libdemo.a\`, il joue ta libft. \`quatre.c\` définit \`quadruple\`, qui appelle \`double_it\`${N}: archivé seul dans \`libquatre.a\`, il joue \`libftprintf.a\`. \`main.c\` appelle \`quadruple(21)\`, comme un tester appelle \`ft_printf\`. Chaque commande recrée tout dans un dossier vide créé par \`mktemp -d\`${N}: \`cd -\` te ramène ensuite où tu étais.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Ce que demande libquatre.a',
          texte: `\`nm\` liste les symboles de chaque \`.o\` de l'archive. Regarde la lettre devant \`double_it\`.`,
          prediction: {
            id: 'nm-quatre',
            terminal: 'bash',
            commande: NM_QUATRE,
            placeholder: `double_it est-il dans libquatre.a${N}?`,
            sortie: '\nquatre.o:\n                 U double_it\n0000000000000000 T quadruple',
            surligner: ['U double_it'],
            explication: `\`U\`, «${N}undefined${N}»${N}: \`quatre.o\` **appelle** \`double_it\` sans le contenir, et n'a donc pas d'adresse pour lui. Seul \`quadruple\` est défini (\`T\`). C'est exactement ce que montre \`nm\` sur un \`libftprintf.a\` qui n'a que les \`.o\` de ft_printf${N}: des \`U ft_strlen\`, et aucun \`T ft_strlen\` nulle part.`,
            verif: { commande: NM_QUATRE, attendu: '(?<![\\s\\S])\\s*quatre\\.o:\\n\\s+U double_it\\n[0-9a-f]{16} T quadruple\\s*(?![\\s\\S])' },
          },
        },
        {
          titre: 'Lier avec une seule archive',
          texte: `Le programme est lié deux fois${N}: avec \`-lquatre\` seul, comme le fait un tester, puis avec \`-lquatre -ldemo\`.`,
          prediction: {
            id: 'seule',
            terminal: 'bash',
            commande: SEULE,
            placeholder: `Les deux liens réussissent-ils${N}?`,
            sortie: [
              "/usr/bin/ld: ./libquatre.a(quatre.o): in function `quadruple':",
              "quatre.c:(.text+0x15): undefined reference to `double_it'",
              "/usr/bin/ld: quatre.c:(.text+0x1c): undefined reference to `double_it'",
              'collect2: error: ld returned 1 exit status',
              'exit 1',
              '84',
            ].join('\n'),
            surligner: ["undefined reference to `double_it'", '84'],
            explication: `Avec \`-lquatre\` seul, \`ld\` prend \`quatre.o\` pour \`quadruple\`, puis ne trouve \`double_it\` nulle part${N}: deux appels, deux \`undefined reference\`. Avec \`-ldemo\` après, il le trouve dans \`un.o\`, et le programme affiche 84. Donc ton ft_printf marche si **tu** ajoutes \`-lft\` à tes tests${N}; mais un tester ne l'ajoute pas, et ton correcteur n'a pas à deviner qu'il le faut. Les adresses \`.text+0x15\` dépendent du code${N}; la ligne \`collect2\` est celle de gcc (\`cc --version\` te dit si ton \`cc\` est clang). L'ordre \`-lquatre -ldemo\` n'est pas un hasard${N}: [la page libft](/comprendre/libft/makefile-et-bibliotheque) explique pourquoi l'autre ordre échoue.`,
            verif: { commande: SEULE, attendu: "(?<![\\s\\S])exit 1\\n84\\n(?=[\\s\\S]*undefined reference to `double_it')" },
          },
        },
        {
          titre: 'Une archive dans une archive',
          texte: `Idée tentante${N}: donner directement \`libdemo.a\` à \`ar\`, avec \`quatre.o\`, pour fabriquer \`libnid.a\`. \`ar t\` liste ses membres, puis le programme est lié avec \`-lnid\` seul.`,
          prediction: {
            id: 'nid',
            terminal: 'bash',
            commande: NID,
            placeholder: `Que contient libnid.a, et le lien passe-t-il${N}?`,
            sortie: [
              'quatre.o',
              'libdemo.a',
              "/usr/bin/ld: ./libnid.a(quatre.o): in function `quadruple':",
              "quatre.c:(.text+0x15): undefined reference to `double_it'",
              "/usr/bin/ld: quatre.c:(.text+0x1c): undefined reference to `double_it'",
              'collect2: error: ld returned 1 exit status',
              'exit 1',
            ].join('\n'),
            surligner: ['libdemo.a', "undefined reference to `double_it'"],
            explication: `\`ar\` ne regarde pas ce qu'on lui donne${N}: \`libdemo.a\` devient un **membre** de \`libnid.a\`, un fichier rangé à côté de \`quatre.o\`, au même titre qu'un \`.o\`. L'éditeur de liens, lui, ne cherche des symboles que dans les fichiers objets de l'archive${N}: il n'ouvre pas une archive rangée dedans. Le lien échoue exactement comme avec \`-lquatre\` seul.`,
            verif: { commande: NID, attendu: "(?<![\\s\\S])quatre\\.o\\nlibdemo\\.a\\nexit 1\\n(?=[\\s\\S]*undefined reference to `double_it')" },
          },
        },
        {
          titre: 'Les deux .o dans la même archive',
          texte: `Cette fois, \`libtout.a\` est faite des deux fichiers objets, \`un.o\` et \`quatre.o\`. \`nm\` la liste, puis le programme est lié avec \`-ltout\` seul.`,
          prediction: {
            id: 'tout',
            terminal: 'bash',
            commande: TOUT,
            placeholder: `Le lien avec -ltout seul passe-t-il${N}?`,
            sortie: '\nun.o:\n0000000000000000 T double_it\n\nquatre.o:\n                 U double_it\n0000000000000000 T quadruple\n84',
            surligner: ['T double_it', '84'],
            explication: `\`quatre.o\` demande toujours \`double_it\` (\`U\`), mais \`un.o\`, dans la même archive, le définit (\`T\`)${N}: \`ld\` prend les deux, et le programme se lie avec une seule archive. C'est ce que doit montrer \`nm libftprintf.a\`${N}: chaque \`U\` qui nomme une de tes fonctions doit être un \`T\` dans un autre membre. Comment les \`.o\` de ta libft arrivent dans \`libftprintf.a\`, en passant par le Makefile de \`libft/\`, c'est à toi de le concevoir.`,
            verif: { commande: TOUT, attendu: '(?<![\\s\\S])\\s*un\\.o:\\n[0-9a-f]{16} T double_it\\n\\nquatre\\.o:\\n\\s+U double_it\\n[0-9a-f]{16} T quadruple\\n84\\s*(?![\\s\\S])' },
          },
        },
      ],
    },

    { type: 'titre', id: 'dossier-libft', texte: 'Le dossier libft et son Makefile' },
    {
      type: 'texte',
      texte: `«${N}compile the library by using its Makefile${N}»${N}: autrement dit, le Makefile de la racine ne compile pas les \`.c\` de ta libft lui-même, il lance \`make\` sur celui de \`libft/\`. L'option \`-C\` de \`make\` (\`man 1 make\`) entre dans un dossier avant de lire son Makefile. Ici, \`demo/\` contient \`un.c\` et un Makefile de deux règles, qui fabrique \`libdemo.a\`. \`make -C demo\` est lancé deux fois depuis le dossier parent.`,
    },
    {
      type: 'prediction',
      id: 'make-c',
      terminal: 'bash',
      commande: SOUS_MAKE,
      placeholder: 'Ce que fait chacun des deux make -C',
      sortie: [
        "make: Entering directory '/tmp/tmp.bjlweEub6A/demo'",
        'cc -Wall -Wextra -Werror -c un.c',
        'ar rcs libdemo.a un.o',
        "make: Leaving directory '/tmp/tmp.bjlweEub6A/demo'",
        "make: Entering directory '/tmp/tmp.bjlweEub6A/demo'",
        "make: 'libdemo.a' is up to date.",
        "make: Leaving directory '/tmp/tmp.bjlweEub6A/demo'",
      ].join('\n'),
      surligner: ["make: 'libdemo.a' is up to date."],
      explication: `Le premier compile et archive, dans \`demo/\`${N}: \`un.o\` et \`libdemo.a\` y sont créés, pas dans le dossier parent. Le second ne fait rien${N}: tout est à jour. Les lignes \`Entering directory\` et \`Leaving directory\` disent dans quel dossier \`make\` travaille${N}; le chemin \`/tmp/tmp.…\` change à chaque fois. Le Makefile de \`libft/\` doit passer ce test seul${N}: \`make -C libft\` deux fois, le second ne relance ni \`cc\` ni \`ar\`.`,
      verif: { commande: SOUS_MAKE, attendu: "(?<![\\s\\S])make: Entering directory '[^']+/demo'\\ncc -Wall -Wextra -Werror -c un\\.c\\nar rcs libdemo\\.a un\\.o\\nmake: Leaving directory '[^']+/demo'\\nmake: Entering directory '[^']+/demo'\\nmake: 'libdemo\\.a' is up to date\\.\\nmake: Leaving directory '[^']+/demo'\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'relink', texte: 'Deux Makefiles, un relink' },
    {
      type: 'texte',
      texte: `Le chapitre II l'exige pour tout le projet${N}: «${N}your Makefile must not perform unnecessary relinking.${N}» Avec deux Makefiles, il y a un piège de plus. Le Makefile ci-dessous est **volontairement faux**, et incomplet${N}: \`libquatre.a\` dépend de \`quatre.o\` et d'une cible \`sous\`, dont la recette lance \`make -C demo\`. Il est lancé deux fois, séparées par \`---\`.`,
    },
    {
      type: 'prediction',
      id: 'relink-sous',
      terminal: 'bash',
      commande: RELINK_SOUS,
      placeholder: `Le second make relink-il${N}? Où${N}?`,
      sortie: [
        'make -C demo',
        "make[1]: Entering directory '/tmp/tmp.dkIijtz1Fu/demo'",
        'cc -Wall -Wextra -Werror -c un.c',
        'ar rcs libdemo.a un.o',
        "make[1]: Leaving directory '/tmp/tmp.dkIijtz1Fu/demo'",
        'cc -Wall -Wextra -Werror -c quatre.c',
        'ar rcs libquatre.a quatre.o',
        '---',
        'make -C demo',
        "make[1]: Entering directory '/tmp/tmp.dkIijtz1Fu/demo'",
        "make[1]: 'libdemo.a' is up to date.",
        "make[1]: Leaving directory '/tmp/tmp.dkIijtz1Fu/demo'",
        'ar rcs libquatre.a quatre.o',
      ].join('\n'),
      surligner: ["make[1]: 'libdemo.a' is up to date."],
      explication: `Dans le second \`make\`, \`demo/\` ne refait rien${N}: \`is up to date\`, pas de relink là. Mais la dernière ligne relance \`ar\` sur \`libquatre.a\`, alors qu'aucun fichier n'a changé${N}: c'est un relink. La cause est celle de [la page libft](/comprendre/libft/makefile-et-bibliotheque), section «${N}Le relink${N}»${N}: \`sous\` n'est pas un fichier, donc \`make\` la refait à chaque fois, et une cible dont une dépendance vient d'être refaite est refaite à son tour. Le \`[1]\` de \`make[1]\` indique un \`make\` lancé par un autre. Comment faire travailler \`libft/\` sans ce relink, c'est à toi de le trouver, et de le vérifier avec \`make --debug=b\`.`,
      verif: { commande: RELINK_SOUS, attendu: "(?<![\\s\\S])make -C demo\\n[\\s\\S]*\\nar rcs libquatre\\.a quatre\\.o\\n---\\nmake -C demo\\nmake\\[1\\]: Entering directory '[^']+/demo'\\nmake\\[1\\]: 'libdemo\\.a' is up to date\\.\\nmake\\[1\\]: Leaving directory '[^']+/demo'\\nar rcs libquatre\\.a quatre\\.o\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'bonus', texte: 'La règle bonus' },
    {
      type: 'texte',
      texte: `Le tableau de rendu ne cite que \`NAME, all, clean, fclean, re\`, mais le chapitre II ajoute${N}: «${N}To submit bonuses for your project, you must include a bonus rule in your Makefile, which will add all the various headers, libraries, or functions that are not allowed in the main part of the project. Bonuses must be placed in _bonus.{c/h} files, unless the subject specifies otherwise. The evaluation of mandatory and bonus parts is conducted separately.${N}» Le sujet de ft_printf ne précise rien d'autre.`,
    },
    {
      type: 'texte',
      texte: `Le sujet ne dit pas ce que \`make bonus\` doit produire. Ce qu'on en déduit vient des testers${N}: le Makefile de printfTester lance \`make bonus -C ..\`, puis lie \`-lftprintf\`, comme pour l'obligatoire. Pour lui, \`make bonus\` doit donc laisser à la racine un \`libftprintf.a\` qui contient le bonus${N}: même nom, autre contenu. Et la règle du relink vaut pour elle aussi${N}: \`bonus\` n'est pas un fichier, donc sa recette est relancée à chaque \`make bonus\`. Ce que cette recette lance doit donc lui-même n'avoir rien à refaire la seconde fois${N}: un second \`make bonus\` ne doit relancer ni \`cc\` ni \`ar\`.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Trois tests à faire sur ton dépôt, après chaque modification de tes Makefiles${N}: \`make\` puis \`make\`${N}; \`make bonus\` puis \`make bonus\`${N}; un programme de test hors du dépôt, lié avec \`-lftprintf\` **seul**. Le second \`make\` de chaque paire ne doit lancer ni \`cc\` ni \`ar\`, ni dans \`libft/\`, ni à la racine.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'ajout', texte: `ar sur une archive qui existe` },
    {
      type: 'texte',
      texte: `\`ar rcs\` sur une archive qui existe déjà ne la recrée pas${N}: le \`r\` y insère les fichiers donnés, en remplaçant ceux du même nom (\`man 1 ar\`). Ici, \`libajout.a\` est créée avec \`un.o\`, listée, puis \`ar rcs\` est relancé avec \`quatre.o\` seul.`,
    },
    {
      type: 'prediction',
      id: 'ajout-ar',
      terminal: 'bash',
      commande: AJOUT,
      placeholder: `Que contient libajout.a à la fin${N}?`,
      sortie: 'un.o\n---\nun.o\nquatre.o',
      surligner: ['quatre.o'],
      explication: `\`un.o\` est resté${N}: \`ar rcs\` a **ajouté** \`quatre.o\` à l'archive existante. C'est un piège${N}: si tu renommes ou supprimes un \`.c\`, son ancien \`.o\` reste dans l'archive tant qu'elle n'est pas effacée. Avant de rendre, \`make fclean\` puis \`make\`, et \`ar t libftprintf.a\` ne doit lister que des fichiers qui existent dans ton dépôt.`,
      verif: { commande: AJOUT, attendu: '(?<![\\s\\S])un\\.o\\n---\\nun\\.o\\nquatre\\.o\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ton-depot', texte: 'Sur ton dépôt' },
    {
      type: 'texte',
      texte: `À la racine de ton dépôt, les trois tests de l'encadré, puis la liste des membres de ton archive${N}: les \`.o\` de ft_printf, ceux de ta libft que ton code utilise, et après \`make bonus\`, ceux du bonus.`,
    },
    { type: 'commande', terminal: 'bash', commande: 'make && make && make bonus && make bonus && ar t libftprintf.a' },
    {
      type: 'texte',
      texte: `Puis, depuis un dossier hors du dépôt, un \`main.c\` qui appelle \`ft_printf\`, lié comme le fait un tester. Remplace \`~/ft_printf\` par le chemin de ton dépôt. Si \`ld\` répond \`undefined reference\`, \`nm ~/ft_printf/libftprintf.a\` te dit quel \`U\` n'a pas de \`T\`.`,
    },
    { type: 'commande', terminal: 'bash', commande: 'cc -Wall -Wextra -Werror main.c -I ~/ft_printf -L ~/ft_printf -lftprintf && ./a.out' },
  ],
  verifie: [
    {
      question: `Ton correcteur compile \`cc main.c libftprintf.a\` et obtient \`undefined reference to 'ft_strlen'\`. Pourquoi${N}?`,
      options: [
        `Les .o de ta libft ne sont pas dans libftprintf.a`,
        `ft_strlen n'est pas déclarée dans libft.h`,
        `Il manque l'option -I libft au correcteur`,
        `main.c doit venir après libftprintf.a`,
      ],
      bonne: 0,
      explication: `\`undefined reference\` vient de l'éditeur de liens${N}: un \`.o\` de \`libftprintf.a\` demande \`ft_strlen\` (\`U\`), et aucun membre ne le définit. Une déclaration manquante et \`-I\` concernent la compilation, pas le lien (sans déclaration, \`-Werror\` arrête la compilation de ton \`.c\`, avant même \`ar\`)${N}; \`main.c\` est déjà avant l'archive.`,
      revoir: 'autonome',
    },
    {
      question: `Tu fais \`ar rcs libftprintf.a ft_printf.o libft/libft.a\`, puis tu lies un test avec \`-lftprintf\` seul. Que se passe-t-il${N}?`,
      options: [
        `Le lien passe${N}: ar a extrait les .o de libft.a`,
        `ar refuse${N}: une archive n'en contient pas une autre`,
        `Le lien échoue${N}: ld n'ouvre pas une archive membre`,
        `Le lien passe${N}: ld lit libft.a comme avec -lft`,
      ],
      bonne: 2,
      explication: `\`ar t\` montrerait \`libft.a\` comme un membre, à côté de \`ft_printf.o\`. L'éditeur de liens ne cherche des symboles que dans les fichiers objets de l'archive${N}: les fonctions de ta libft restent introuvables.`,
      revoir: 'autonome',
    },
    {
      question: `Au second \`make\`, sans rien modifier, tu vois \`make[1]: 'libft.a' is up to date.\` puis \`ar rcs libftprintf.a …\`. Est-ce un relink${N}?`,
      options: [
        `Non${N}: la libft a dit qu'elle était à jour`,
        `Oui${N}: ar a été relancé alors que rien n'a changé`,
        `Non${N}: ar ne compile rien, seul cc compte`,
        `Oui, mais seulement à cause de make[1]`,
      ],
      bonne: 1,
      explication: `\`libft/\` n'a rien refait, mais la racine a relancé \`ar\`${N}: c'est un relink. Le second \`make\` ne doit lancer ni \`cc\` ni \`ar\`, nulle part.`,
      revoir: 'relink',
    },
    {
      question: `\`make bonus\` lancé deux fois de suite recompile tes fichiers \`_bonus.c\` à chaque fois. Est-ce un problème${N}?`,
      options: [
        `Non${N}: le bonus est évalué à part`,
        `Non${N}: le sujet ne cite pas bonus dans le tableau`,
        `Non, si make tout court ne relink pas`,
        `Oui${N}: le Makefile ne doit pas relink, bonus compris`,
      ],
      bonne: 3,
      explication: `«${N}your Makefile must not perform unnecessary relinking${N}» vaut pour tout le Makefile. La règle \`bonus\` est exigée par le chapitre II, et \`bonus\` n'est pas un fichier${N}: sa recette est relancée à chaque fois, et ce qu'elle lance ne doit rien recompiler la seconde fois.`,
      revoir: 'bonus',
    },
    {
      question: `Où \`make\` doit-il créer \`libftprintf.a\`${N}?`,
      options: [`Dans le dossier libft`, `À la racine du dépôt`, `Dans un dossier lib`, `Où le Makefile l'indique`],
      bonne: 1,
      explication: `«${N}Your libftprintf.a has to be created at the root of your repository.${N}» C'est aussi là que printfTester la cherche, avec \`-L..\`.`,
      revoir: 'sujet',
    },
  ],
  defi: `Ton correcteur te demande d'ajouter à ta libft une petite fonction de son choix, dans un nouveau fichier de \`libft/\`, et de l'appeler depuis ton ft_printf. Montre-lui, sans IA${N}: que \`make\` à la racine compile le nouveau fichier en passant par le Makefile de \`libft/\`, puis refait \`libftprintf.a\`${N}; qu'un second \`make\` ne relance ni \`cc\` ni \`ar\`${N}; que \`nm libftprintf.a\` montre la nouvelle fonction en \`T\`${N}; et qu'un \`main.c\` hors du dépôt, lié avec \`-lftprintf\` seul, l'exécute. Combien de fichiers as-tu dû toucher, en plus du nouveau${N}?`,
  precedent: { slug: 'pointeurs-chaines-et-null', titre: '%p, %s et NULL' },
  suivant: { slug: 'bonus-largeur-precision', titre: `Bonus${N}: largeur, -, 0 et .` },
}
