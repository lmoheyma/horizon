// Page « Les variables static » : matiere dans docs/ressources/get_next_line-carte.md, concept 5, §1.6 et §5.B.5.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Mesure aussi sous clang 14 (banc) et Apple clang 17 (Mac a puce Apple) : noms des static dans nm, messages d'erreur.
// Citations : N1570 6.2.2p3, 6.2.4p3 et p6, 6.7.9p10 ; Norme 4.1 (42School/norminette, pdf/en.norm.tex) ;
// nm(1) de GNU binutils 2.38 (paquet binutils-common de jammy, extrait au banc ; ce n'est pas une page de man-pages 5.10).
// Limite : la page explique static sur des compteurs, sans rapport avec la lecture. Aucune static ne contient un tampon,
// un reste ou un pointeur vers des octets lus ; la question de la page precedente n'est pas resolue ici.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const SOURCE = `cd "$(mktemp -d)" && cat > compteur.c <<'EOF'
#include <stdio.h>

static int	compter(void)
{
	static int	n;
	int			local;

	local = 0;
	n++;
	local++;
	printf("compter : n = %d, local = %d, &n = %p\\n", n, local, (void *)&n);
	return (n);
}

static int	compter_aussi(void)
{
	static int	n = 100;

	n++;
	printf("compter_aussi : n = %d, &n = %p\\n", n, (void *)&n);
	return (n);
}

int	main(void)
{
	compter();
	compter();
	compter_aussi();
	compter_aussi();
	compter();
	return (0);
}
EOF`

const COMPTEUR = `${SOURCE}
cc -Wall -Wextra -Werror compteur.c -o compteur
./compteur`

const NM = `${SOURCE}
cc -Wall -Wextra -Werror -c compteur.c
nm compteur.o`

const SANS = `cd "$(mktemp -d)" && cat > sans.c <<'EOF'
#include <stdio.h>

static int	compter(void)
{
	int	n;

	n++;
	printf("n = %d\\n", n);
	return (n);
}

int	main(void)
{
	compter();
	return (0);
}
EOF
cc -Wall -Wextra -Werror sans.c -o sans 2>&1
echo "exit $?"`

const PORTEE = `cd "$(mktemp -d)" && cat > portee.c <<'EOF'
#include <stdio.h>

static int	compter(void)
{
	static int	n;

	n++;
	return (n);
}

int	main(void)
{
	compter();
	printf("%d\\n", n);
	return (0);
}
EOF
cc -Wall -Wextra -Werror portee.c -o portee 2>&1
echo "exit $?"`

const TOTAL = `cd "$(mktemp -d)" && cat > total.c <<'EOF'
static int	g_appels;
int			g_total;

void	appeler(void)
{
	g_appels++;
	g_total++;
}
EOF`

const FICHIER = `${TOTAL}
cc -Wall -Wextra -Werror -c total.c
nm total.o`

const LIAISON = `${TOTAL}
cat > main.c <<'EOF'
#include <stdio.h>

extern int	g_appels;
void		appeler(void);

int	main(void)
{
	appeler();
	printf("%d\\n", g_appels);
	return (0);
}
EOF
cc -Wall -Wextra -Werror total.c main.c -o t 2>&1
echo "exit $?"`

const ZERO = `cd "$(mktemp -d)" && cat > zero.c <<'EOF'
int	trois(void)
{
	static int	a;
	static int	b = 0;
	static int	c = 7;

	a++;
	b++;
	c++;
	return (a + b + c);
}
EOF
cc -Wall -Wextra -Werror -c zero.c
nm zero.o`

export const variablesStatic: DocsPage = {
  projet: 'get_next_line',
  slug: 'variables-static',
  titre: 'Les variables static',
  intro: `Après cette page, tu sauras ce qu'est une variable \`static\`${N}: combien de temps elle vit, quand elle est initialisée, qui peut la voir par son nom, et comment \`nm\` la montre dans un fichier objet. Les exemples sont des compteurs, sans rapport avec la lecture${N}: la question laissée ouverte par la page précédente reste la tienne.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'lire-sans-revenir-en-arriere', titre: 'Lire peu, sans revenir en arrière' },
  mans: ['man 1 nm'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que dit le sujet' },
    {
      type: 'texte',
      texte: `Le chapitre I annonce que le projet enseigne «${N}an important concept in C programming: static variables.${N}» La partie obligatoire ajoute, dans un encadré${N}: «${N}A good start would be to know what a static variable is.${N}» Et la liste des interdits contient «${N}Global variables are forbidden.${N}» Cette page explique l'outil, et la différence entre une \`static\` et une globale. Ce que tu en fais dans get_next_line, c'est ton algorithme${N}: aucun exemple ici ne lit un fichier.`,
    },

    { type: 'titre', id: 'duree-de-vie', texte: 'Une variable qui survit à sa fonction' },
    {
      type: 'texte',
      texte: `Une variable locale ordinaire, que le standard dit «${N}automatique${N}», naît à chaque appel et disparaît au retour. N1570 6.2.4p6${N}: «${N}its lifetime extends from entry into the block with which it is associated until execution of that block ends in any way.${N}» Ajoute \`static\` devant sa déclaration, et tout change. N1570 6.2.4p3${N}: «${N}Its lifetime is the entire execution of the program and its stored value is initialized only once, prior to program startup.${N}» La variable existe avant le premier appel et après le dernier, et garde sa valeur entre les deux.`,
    },
    {
      type: 'texte',
      texte: `Le programme \`compteur\` a deux fonctions. \`compter\` a une \`static int n\`, sans valeur initiale, et une locale ordinaire \`local\`${N}; elle ajoute 1 aux deux et affiche leurs valeurs et l'adresse de \`n\`. \`compter_aussi\` a **sa propre** \`static int n\`, initialisée à 100. \`main\` appelle \`compter\` deux fois, \`compter_aussi\` deux fois, puis \`compter\` une dernière fois.`,
    },
    {
      type: 'prediction',
      id: 'compteur',
      terminal: 'bash',
      commande: COMPTEUR,
      placeholder: `Que valent n et local à chaque ligne${N}? Combien d'adresses différentes${N}?`,
      sortie: 'compter : n = 1, local = 1, &n = 0x555555558018\ncompter : n = 2, local = 1, &n = 0x555555558018\ncompter_aussi : n = 101, &n = 0x555555558010\ncompter_aussi : n = 102, &n = 0x555555558010\ncompter : n = 3, local = 1, &n = 0x555555558018',
      surligner: ['n = 3', 'n = 102'],
      explication: `\`local\` vaut 1 à chaque appel${N}: elle est recréée, remise à 0, puis incrémentée. La \`n\` de \`compter\` vaut 1, 2, puis 3${N}: les appels à \`compter_aussi\` entre les deux ne l'ont pas touchée. Son adresse est la même aux trois appels. N1570 6.2.4p2${N}: pendant sa durée de vie, un objet «${N}exists, has a constant address, and retains its last-stored value${N}». La \`n\` de \`compter_aussi\` a une autre adresse${N}: même nom, autre variable. Les adresses changent d'une machine à l'autre, et parfois d'un lancement à l'autre${N}; ce qui compte, c'est qu'il y en a deux, et que chacune ne change pas. Mêmes valeurs sur un Mac à puce Apple.`,
      verif: { commande: COMPTEUR, attendu: '(?<![\\s\\S])compter : n = 1, local = 1, &n = (0x[0-9a-f]+)\\ncompter : n = 2, local = 1, &n = \\1\\ncompter_aussi : n = 101, &n = (?!\\1\\n)(0x[0-9a-f]+)\\ncompter_aussi : n = 102, &n = \\2\\ncompter : n = 3, local = 1, &n = \\1\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'initialisation', texte: 'Initialisée une seule fois, à zéro par défaut' },
    {
      type: 'texte',
      texte: `La \`n\` de \`compter\` valait 0 avant le premier appel, puisque le premier affiche 1. Ce n'est pas de la chance. N1570 6.7.9p10${N}: «${N}If an object that has static or thread storage duration is not initialized explicitly, then: — if it has pointer type, it is initialized to a null pointer; — if it has arithmetic type, it is initialized to (positive or unsigned) zero;${N}» Un entier vaut 0, un pointeur vaut \`NULL\`, sans que tu l'écrives.`,
    },
    {
      type: 'texte',
      texte: `Et \`static int n = 100;\` n'est pas une affectation exécutée à chaque appel${N}: c'est l'initialisation, faite «${N}only once, prior to program startup${N}». D'où 101 puis 102, et pas 101 deux fois. La Norme accepte cette écriture sur une seule ligne, justement pour les \`static\`${N}: «${N}Declaration and an initialisation cannot be on the same line, except for global variables (when allowed), static variables, and constants.${N}» (Norme 4.1).`,
    },
    {
      type: 'texte',
      texte: `Une locale ordinaire n'a pas cette garantie. N1570 6.2.4p6, encore${N}: «${N}The initial value of the object is indeterminate.${N}» Retire \`static\` devant \`int n\` dans \`compter\`, sans rien ajouter d'autre${N}: le programme \`sans.c\` fait exactement ça.`,
    },
    {
      type: 'prediction',
      id: 'sans-static',
      terminal: 'bash',
      commande: SANS,
      placeholder: `Que vaut n au premier appel${N}?`,
      sortie: "sans.c: In function 'compter':\nsans.c:7:10: error: 'n' is used uninitialized [-Werror=uninitialized]\n    7 |         n++;\n      |         ~^~\ncc1: all warnings being treated as errors\nexit 1",
      surligner: ["'n' is used uninitialized"],
      explication: `Piège${N}: il n'y a pas de valeur à prédire. \`n++\` lit une valeur indéterminée, gcc le voit, et \`-Werror\` transforme l'avertissement en erreur${N}: le programme n'est même pas produit. Apple clang refuse aussi, avec un autre message («${N}variable 'n' is uninitialized when used here${N}»). Sans \`-Werror\`, le programme se compilerait, et ce qu'il afficherait ne serait pas une valeur sur laquelle compter. Pour qu'une locale ordinaire reparte de 0 à chaque appel, il faut l'écrire${N}: c'est ce que fait \`local = 0;\` dans \`compter\`.`,
      verif: { commande: SANS, attendu: "error: 'n' is used uninitialized[\\s\\S]*\\nexit 1\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'portee', texte: 'Vivre longtemps, être vu de près' },
    {
      type: 'texte',
      texte: `\`static\` change la **durée de vie** de la variable, pas sa **portée**. Une \`static\` déclarée dans une fonction n'est visible, par son nom, que dans cette fonction. Ici, \`main\` appelle \`compter\`, puis essaie d'afficher \`n\` directement.`,
    },
    {
      type: 'prediction',
      id: 'portee-main',
      terminal: 'bash',
      commande: PORTEE,
      placeholder: `Le programme compile-t-il${N}? Si oui, qu'affiche-t-il${N}?`,
      sortie: "portee.c: In function 'main':\nportee.c:14:24: error: 'n' undeclared (first use in this function)\n   14 |         printf(\"%d\\n\", n);\n      |                        ^\nportee.c:14:24: note: each undeclared identifier is reported only once for each function it appears in\nexit 1",
      surligner: ["'n' undeclared"],
      explication: `Pour le compilateur, il n'y a pas de \`n\` dans \`main\`. La variable existe bien pendant tout le programme, mais son nom n'est connu qu'entre les accolades de \`compter\`. C'est aussi pour ça que \`compter\` et \`compter_aussi\` peuvent avoir chacune leur \`n\` sans conflit${N}: deux portées, deux variables, deux adresses. Apple clang dit «${N}use of undeclared identifier 'n'${N}». Pour qu'une autre fonction connaisse la valeur, il faut la lui donner${N}: une valeur de retour, un paramètre.`,
      verif: { commande: PORTEE, attendu: "error: 'n' undeclared \\(first use in this function\\)[\\s\\S]*\\nexit 1\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'nm', texte: 'Les voir avec nm' },
    {
      type: 'texte',
      texte: `\`nm\` liste les symboles d'un fichier objet. Compile \`compteur.c\` avec \`-c\`, sans édition de liens, et regarde ce qu'il contient${N}: trois fonctions et deux variables. Chaque ligne donne une adresse dans sa section, une lettre, un nom.`,
    },
    {
      type: 'prediction',
      id: 'nm-compteur',
      terminal: 'bash',
      commande: NM,
      placeholder: `Quelles lignes pour les deux n${N}? Avec quelle lettre${N}?`,
      sortie: '0000000000000000 t compter\n0000000000000054 t compter_aussi\n0000000000000096 T main\n0000000000000000 d n.0\n0000000000000000 b n.1\n                 U printf',
      surligner: ['d n.0', 'b n.1'],
      explication: `Les deux \`n\` sont là, renommées par gcc \`n.0\` et \`n.1\` pour ne pas se confondre${N}: le suffixe est un choix du compilateur, ne t'y fie pas. La lettre, elle, a un sens. Pour \`b\`, le man de \`nm\` dit${N}: «${N}The symbol is in the BSS data section. This section typically contains zero-initialized or uninitialized data, although the exact behavior is system dependent.${N}» Pour \`d\`${N}: «${N}The symbol is in the initialized data section.${N}» La \`n\` en \`b\` est celle de \`compter\`, mise à zéro au démarrage${N}; celle en \`d\` est celle de \`compter_aussi\`, dont la valeur 100 est écrite dans le fichier. La casse compte aussi${N}: «${N}If lowercase, the symbol is usually local; if uppercase, the symbol is global (external).${N}» \`main\` est en \`T\`, \`compter\` en \`t\`${N}: une **fonction** déclarée \`static\` n'est visible que dans son fichier. Avec clang, les deux \`n\` s'appellent \`compter.n\` et \`compter_aussi.n\`${N}; sur un Mac à puce Apple, chaque nom commence par \`_\` (\`_compter.n\`, \`_compter_aussi.n\`, \`_printf\`), avec en plus des lignes \`ltmp\` et \`l_.str\` du compilateur.`,
      verif: { commande: NM, attendu: '(?<![\\s\\S])(?=[\\s\\S]* d n\\.[0-9]+\\n)(?=[\\s\\S]* b n\\.[0-9]+\\n)[0-9a-f]{16} t compter\\n[0-9a-f]{16} t compter_aussi\\n[0-9a-f]{16} T main\\n[0-9a-f]{16} [bd] n\\.[0-9]+\\n[0-9a-f]{16} [bd] n\\.[0-9]+\\n {17}U printf\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'fichier', texte: 'Une static hors de toute fonction' },
    {
      type: 'texte',
      texte: `\`static\` peut aussi précéder une variable déclarée **hors** de toute fonction, en haut d'un fichier. N1570 6.2.2p3${N}: «${N}If the declaration of a file scope identifier for an object or a function contains the storage-class specifier static, the identifier has internal linkage.${N}» Liaison interne${N}: le nom n'est visible que dans ce fichier, par toutes ses fonctions. Le fichier \`total.c\` en a une, \`g_appels\`, à côté d'une globale ordinaire, \`g_total\`.`,
    },
    {
      type: 'prediction',
      id: 'nm-fichier',
      terminal: 'bash',
      commande: FICHIER,
      placeholder: `Quelle lettre pour g_appels, et pour g_total${N}?`,
      sortie: '0000000000000000 T appeler\n0000000000000004 b g_appels\n0000000000000000 B g_total',
      surligner: ['b g_appels', 'B g_total'],
      explication: `Les deux variables sont dans la même section, mise à zéro${N}: même durée de vie, toute l'exécution. Seule la casse les distingue${N}: \`g_appels\` en \`b\`, invisible depuis un autre fichier, \`g_total\` en \`B\`, visible partout. Pas de suffixe \`.0\` cette fois${N}: avec gcc, c'est à ça que tu reconnais une variable de fichier. Sur un Mac à puce Apple, \`g_appels\` est en \`b\` et \`g_total\` en \`C\` («${N}common${N}», une autre façon de ranger une globale non initialisée).`,
      verif: { commande: FICHIER, attendu: '(?<![\\s\\S])[0-9a-f]{16} T appeler\\n[0-9a-f]{16} b g_appels\\n[0-9a-f]{16} B g_total\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Est-ce permis${N}? Pour la Norme, oui${N}: «${N}Using global variables that are not marked const or static is forbidden and is considered a norm error, unless the project explicitly allows them.${N}» (Norme 4.1). \`g_appels\` respecte ce texte, \`g_total\` non. Mais le sujet de get_next_line dit seulement «${N}Global variables are forbidden.${N}», sans exception pour \`static\`. Et \`g_appels\` vit pendant tout le programme, lisible et modifiable par toutes les fonctions de son fichier${N}: c'est bien une variable globale, à liaison interne. En soutenance, c'est **discutable**${N}: un correcteur peut la refuser au nom du sujet. Une \`static\` déclarée **dans** une fonction ne pose pas la question${N}: sa portée est la fonction, ce n'est pas une globale. C'est celle que nous te recommandons.`,
    },

    { type: 'titre', id: 'tas', texte: 'Une static et la mémoire du tas' },
    {
      type: 'texte',
      texte: `Une \`static\` vit jusqu'à la fin du programme. Si elle garde l'adresse d'un bloc alloué par \`malloc\`, ce bloc reste **atteignable** tant que le programme tourne, même si plus personne ne s'en sert. valgrind ne le classe pas «${N}definitely lost${N}» mais «${N}still reachable${N}», et \`valgrind -q --leak-check=full\`, la commande du tester de Tripouille sous Linux, n'en affiche rien${N}; le compteur \`LEAKS.KO\` du même tester, lui, signale ce bloc s'il est encore alloué à la fin d'un groupe de tests. Ce n'est pas une fuite au sens strict, mais c'est à éviter${N}: la page [Mémoire et fuites](/comprendre/get_next_line/memoire-et-fuites) montre comment le voir, et pourquoi n'en laisser aucun.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** \`static\` n'a pas de page de man${N}: sa définition est dans le standard, [N1570](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf), sections 6.2.2 (liaison), 6.2.4 (durée de vie) et 6.7.9 (initialisation). Pour \`nm\`, lis le début de DESCRIPTION, la liste des lettres${N}; en ligne, la version du banc (GNU binutils 2.38)${N}: [nm(1)](https://manpages.ubuntu.com/manpages/jammy/man1/nm.1.html).`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'zero', texte: `Initialisée à 0${N}: b ou d${N}?` },
    {
      type: 'texte',
      texte: `Trois \`static\` dans une même fonction${N}: \`a\` sans valeur, \`b\` initialisée à 0 en toutes lettres, \`c\` initialisée à 7.`,
    },
    {
      type: 'prediction',
      id: 'zero-explicite',
      terminal: 'bash',
      commande: ZERO,
      placeholder: `Quelle lettre pour a, b et c${N}?`,
      sortie: '0000000000000000 b a.2\n0000000000000004 b b.1\n0000000000000000 d c.0\n0000000000000000 T trois',
      surligner: ['b b.1'],
      explication: `\`b\` est en \`b\`, comme \`a\`${N}: écrire \`= 0\` ou ne rien écrire donne la même variable, mise à zéro au démarrage. Seule une valeur non nulle, comme le 7 de \`c\`, va dans la section des données initialisées. Et les suffixes sont numérotés à l'envers de la déclaration${N}: encore une raison de ne pas s'y fier. Même répartition sur un Mac à puce Apple (\`_trois.a\`, \`_trois.b\`, \`_trois.c\`).`,
      verif: { commande: ZERO, attendu: '(?<![\\s\\S])[0-9a-f]{16} b a\\.[0-9]+\\n[0-9a-f]{16} b b\\.[0-9]+\\n[0-9a-f]{16} d c\\.[0-9]+\\n[0-9a-f]{16} T trois\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'liaison', texte: 'Invisible depuis un autre fichier' },
    {
      type: 'texte',
      texte: `\`main.c\` déclare \`extern int g_appels;\`${N}: «${N}cette variable existe, dans un autre fichier${N}». Puis il appelle \`appeler\` et affiche \`g_appels\`. On compile \`total.c\` et \`main.c\` ensemble.`,
    },
    {
      type: 'prediction',
      id: 'extern',
      terminal: 'bash',
      commande: LIAISON,
      placeholder: `Le programme est-il produit${N}? Sinon, quelle étape échoue${N}?`,
      sortie: "/usr/bin/ld: /tmp/ccbEB34M.o: warning: relocation against `g_appels' in read-only section `.text'\n/usr/bin/ld: /tmp/ccbEB34M.o: in function `main':\nmain.c:(.text+0xf): undefined reference to `g_appels'\n/usr/bin/ld: warning: creating DT_TEXTREL in a PIE\ncollect2: error: ld returned 1 exit status\nexit 1",
      surligner: ["undefined reference to `g_appels'"],
      explication: `Chaque fichier compile${N}; c'est l'édition de liens (\`ld\`) qui échoue. \`main.c\` cherche un \`g_appels\` visible de l'extérieur, et le seul qui existe est en \`b\`, réservé à \`total.c\`. Le nom du fichier temporaire (\`/tmp/cc….o\`) change à chaque fois. Sur un Mac à puce Apple, même échec${N}: «${N}Undefined symbols for architecture arm64${N}», puis \`"_g_appels"\`. Remplace \`g_appels\` par \`g_total\` dans \`main.c\`${N}: l'édition de liens réussit, le programme affiche 1 (mesuré au banc et sur un Mac à puce Apple)${N}; mais la Norme interdit \`g_total\`.`,
      verif: { commande: LIAISON, attendu: "undefined reference to `g_appels'[\\s\\S]*ld returned 1 exit status\\nexit 1\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'ton-code', texte: 'Sur ton propre code' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Compile sans lier', texte: `\`cc -Wall -Wextra -Werror -D BUFFER_SIZE=42 -c get_next_line.c get_next_line_utils.c\`, puis \`nm\` sur chaque \`.o\`.` },
        { titre: 'Repère tes variables', texte: `Les lignes en \`b\`, \`d\` (ou \`B\`, \`D\`, \`C\`) sont tes variables de durée statique. Avec gcc, un suffixe \`.0\`, \`.1\` signale une \`static\` locale${N}; avec clang, un préfixe \`nom_de_fonction.\`. Une variable en \`B\`, \`D\` ou \`C\` est une globale ordinaire${N}: la Norme et le sujet l'interdisent. Une lettre minuscule sans suffixe ni préfixe est une \`static\` de fichier${N}: discutable, voir plus haut.` },
        { titre: 'Explique chacune', texte: `Pour chaque variable trouvée, dis à voix haute ce qu'elle contient avant le premier appel, et pourquoi elle doit survivre au retour de la fonction. Si tu ne sais pas le dire, ton correcteur te le demandera.` },
      ],
    },
  ],
  verifie: [
    {
      question: `\`static int n;\` est déclarée dans une fonction et n'est jamais affectée avant le premier appel. Que vaut \`n\` au début de ce premier appel${N}?`,
      options: [
        `0, comme le garantit le standard C`,
        `Une valeur indéterminée, comme une locale`,
        `La valeur de la dernière \`static\` déclarée`,
      ],
      bonne: 0,
      explication: `N1570 6.7.9p10${N}: un objet de durée statique non initialisé explicitement vaut zéro (un pointeur, \`NULL\`). C'est la locale ordinaire qui est indéterminée, et gcc refuse de lire \`n\` dans ce cas.`,
      revoir: 'initialisation',
    },
    {
      question: `\`static int n = 100;\` puis \`n++;\` et un affichage de \`n\`. La fonction est appelée deux fois. Qu'affiche-t-elle${N}?`,
      options: [
        `101, puis 101`,
        `101, puis 102`,
        `100, puis 101`,
      ],
      bonne: 1,
      explication: `L'initialisation a lieu «${N}only once, prior to program startup${N}», pas à chaque appel. \`n\` vaut 100 avant le premier appel, 101 après, 102 après le second.`,
      revoir: 'initialisation',
    },
    {
      question: `\`compter\` déclare \`static int n;\`. Dans \`main\`, on écrit \`printf("%d\\n", n);\` après un appel à \`compter\`. Que se passe-t-il${N}?`,
      options: [
        `\`main\` affiche la \`n\` de \`compter\``,
        `\`main\` affiche 0, la valeur de départ`,
        `\`main\` ne compile pas${N}: \`n\` y est inconnue`,
      ],
      bonne: 2,
      explication: `\`static\` change la durée de vie, pas la portée${N}: le nom \`n\` n'existe qu'entre les accolades de \`compter\`. gcc${N}: «${N}'n' undeclared${N}».`,
      revoir: 'portee',
    },
    {
      question: `Deux fonctions d'un même fichier déclarent l'une \`static int n = 100;\`, l'autre \`static int n;\`. Quelle lettre \`nm\` affiche-t-il devant celle qui vaut 100 au démarrage${N}?`,
      options: [
        `\`b\``,
        `\`d\``,
        `\`t\``,
      ],
      bonne: 1,
      explication: `\`d\`${N}: «${N}The symbol is in the initialized data section.${N}» \`b\` est la section mise à zéro, celle de l'autre \`n\`. \`t\` est la section du code${N}: c'est la lettre des fonctions \`static\`, comme \`compter\`, pas celle d'une variable.`,
      revoir: 'nm',
    },
  ],
  defi: `Modification de soutenance, sur la partie obligatoire${N}: ton correcteur veut savoir combien de lignes ta fonction a rendues depuis le début du programme, et le voir affiché par son \`main\` après chaque appel. Sans variable globale, sans \`static\` hors de toute fonction, et sans changer le prototype de get_next_line. Où vit le compteur, et comment le \`main\` le lit-il, alors qu'il ne peut pas nommer une \`static\` locale${N}? Fais-le sans IA, en quelques minutes, puis vérifie avec \`nm\` que tu n'as ajouté aucune variable en \`B\`, \`D\` ou \`C\`. Et pour le bonus, que le sujet veut écrit «${N}using only one static variable${N}», que changerait ta réponse${N}?`,
  precedent: { slug: 'lire-sans-revenir-en-arriere', titre: 'Lire peu, sans revenir en arrière' },
  suivant: { slug: 'buffer-size', titre: 'BUFFER_SIZE' },
}
