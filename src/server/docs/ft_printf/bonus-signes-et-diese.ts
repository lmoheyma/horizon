// Page « Bonus : #, + et espace » : matiere dans docs/ressources/ft_printf-carte.md, concept 9, §1.4 et §2.3.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, clang 14, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Les sorties d'un Mac a puce Apple citees en explication ont ete mesurees pour cette page (Apple clang 17), pas par une verif.
// Les regles des flags se lisent dans des tableaux de sorties de printf : aucune lecture de format, aucun ordre de construction de la sortie.
// Citations : printf(3) de manpages-dev 5.10-1ubuntu1 (Ubuntu 22.04).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

// Meme programme que la page precedente : F("<format>", valeur) affiche le format, puis entre crochets ce qu'ecrit printf, puis son retour.
const programme = (lignes: string[], compiler = 'cc -Wall -Wextra -Werror t.c && ./a.out') => `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <limits.h>
#include <stdio.h>

#define F(fmt, x) printf("%-9s[", #fmt); r = printf(fmt, x); printf("] %d\\n", r)

int	main(void)
{
	int	r;

${lignes.map((l) => `\t${l};`).join('\n')}
	return (0);
}
EOF
${compiler}`

// La sortie entiere, au caractere pres : les espaces sont la prediction.
const exacte = (sortie: string) => `(?<![\\s\\S])${sortie.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(?![\\s\\S])`

const DIAG = `cc -Wall -Wextra -Werror -c t.c 2>&1 | grep error
echo ---
clang -Wall -Wextra -Werror -c t.c 2>&1 | grep error`

const SIGNE = programme(['F("%+d", 42)', 'F("%+d", -42)', 'F("%+d", 0)', 'F("% d", 42)', 'F("% d", -42)', 'F("% d", 0)', 'F("%+i", 42)', 'F("% i", INT_MAX)', 'F("%+d", INT_MIN)'])
const SORTIE_SIGNE = [
  '"%+d"    [+42] 3',
  '"%+d"    [-42] 3',
  '"%+d"    [+0] 2',
  '"% d"    [ 42] 3',
  '"% d"    [-42] 3',
  '"% d"    [ 0] 2',
  '"%+i"    [+42] 3',
  '"% i"    [ 2147483647] 11',
  '"%+d"    [-2147483648] 11',
].join('\n')

const SIGNE_BONUS1 = programme(['F("%+5d", 42)', 'F("%-+5d", 7)', 'F("%+05d", 42)', 'F("% 05d", 42)', 'F("%+3d", 12345)', 'F("%+.3d", 7)', 'F("% .3d", 7)', 'F("%+.0d", 0)', 'F("% .0d", 0)'])
const SORTIE_SIGNE_BONUS1 = [
  '"%+5d"   [  +42] 5',
  '"%-+5d"  [+7   ] 5',
  '"%+05d"  [+0042] 5',
  '"% 05d"  [ 0042] 5',
  '"%+3d"   [+12345] 6',
  '"%+.3d"  [+007] 4',
  '"% .3d"  [ 007] 4',
  '"%+.0d"  [+] 1',
  '"% .0d"  [ ] 1',
].join('\n')

const SANS_EFFET = ['F("% +d", 42)', 'F("%+ d", 42)', 'F("%+u", 42u)', 'F("% u", 42u)', 'F("%+x", 42)', 'F("% x", 42)']
const SANS_EFFET_DIAG = programme(SANS_EFFET, DIAG)
const SORTIE_SANS_EFFET_DIAG = [
  "t.c:10:11: error: ' ' flag ignored with '+' flag in gnu_printf format [-Werror=format=]",
  "t.c:11:11: error: ' ' flag ignored with '+' flag in gnu_printf format [-Werror=format=]",
  "t.c:12:11: error: '+' flag used with '%u' gnu_printf format [-Werror=format=]",
  "t.c:13:11: error: ' ' flag used with '%u' gnu_printf format [-Werror=format=]",
  "t.c:14:11: error: '+' flag used with '%x' gnu_printf format [-Werror=format=]",
  "t.c:15:11: error: ' ' flag used with '%x' gnu_printf format [-Werror=format=]",
  'cc1: all warnings being treated as errors',
  '---',
  "t.c:10:6: error: flag ' ' is ignored when flag '+' is present [-Werror,-Wformat]",
  "t.c:11:7: error: flag ' ' is ignored when flag '+' is present [-Werror,-Wformat]",
  "t.c:12:6: error: flag '+' results in undefined behavior with 'u' conversion specifier [-Werror,-Wformat]",
  "t.c:13:6: error: flag ' ' results in undefined behavior with 'u' conversion specifier [-Werror,-Wformat]",
  "t.c:14:6: error: flag '+' results in undefined behavior with 'x' conversion specifier [-Werror,-Wformat]",
  "t.c:15:6: error: flag ' ' results in undefined behavior with 'x' conversion specifier [-Werror,-Wformat]",
  '6 errors generated.',
].join('\n')
const SANS_EFFET_SANS_WERROR = programme(SANS_EFFET, 'cc -Wall -Wextra -Werror -Wno-format t.c && ./a.out')
const SORTIE_SANS_EFFET = ['"% +d"   [+42] 3', '"%+ d"   [+42] 3', '"%+u"    [42] 2', '"% u"    [42] 2', '"%+x"    [2a] 2', '"% x"    [2a] 2'].join('\n')

const DIESE = programme(['F("%#x", 42)', 'F("%#X", 42)', 'F("%#x", 0)', 'F("%#X", 0)', 'F("%#x", -1)', 'F("%#3x", 255)'])
const SORTIE_DIESE = [
  '"%#x"    [0x2a] 4',
  '"%#X"    [0X2A] 4',
  '"%#x"    [0] 1',
  '"%#X"    [0] 1',
  '"%#x"    [0xffffffff] 10',
  '"%#3x"   [0xff] 4',
].join('\n')

const DIESE_BONUS1 = programme(['F("%#8x", 42)', 'F("%#-8x", 42)', 'F("%#08x", 42)', 'F("%#06x", 255)', 'F("%#.3x", 1)', 'F("%#05x", 0)', 'F("%#.0x", 0)', 'F("%#5.0x", 0)'])
const SORTIE_DIESE_BONUS1 = [
  '"%#8x"   [    0x2a] 8',
  '"%#-8x"  [0x2a    ] 8',
  '"%#08x"  [0x00002a] 8',
  '"%#06x"  [0x00ff] 6',
  '"%#.3x"  [0x001] 5',
  '"%#05x"  [00000] 5',
  '"%#.0x"  [] 0',
  '"%#5.0x" [     ] 5',
].join('\n')

const HORS = programme(['F("%#d", 42)', 'F("%#c", \'a\')', 'F("%#s", "hi")', 'F("%#p", (void *)0x2a)', 'F("%+p", (void *)0x2a)', 'F("% s", "hi")'], DIAG)
const SORTIE_HORS = [
  "t.c:10:11: error: '#' flag used with '%d' gnu_printf format [-Werror=format=]",
  "t.c:11:11: error: '#' flag used with '%c' gnu_printf format [-Werror=format=]",
  "t.c:12:11: error: '#' flag used with '%s' gnu_printf format [-Werror=format=]",
  "t.c:13:11: error: '#' flag used with '%p' gnu_printf format [-Werror=format=]",
  "t.c:14:11: error: '+' flag used with '%p' gnu_printf format [-Werror=format=]",
  "t.c:15:11: error: ' ' flag used with '%s' gnu_printf format [-Werror=format=]",
  'cc1: all warnings being treated as errors',
  '---',
  "t.c:10:6: error: flag '#' results in undefined behavior with 'd' conversion specifier [-Werror,-Wformat]",
  "t.c:11:6: error: flag '#' results in undefined behavior with 'c' conversion specifier [-Werror,-Wformat]",
  "t.c:12:6: error: flag '#' results in undefined behavior with 's' conversion specifier [-Werror,-Wformat]",
  "t.c:13:6: error: flag '#' results in undefined behavior with 'p' conversion specifier [-Werror,-Wformat]",
  "t.c:14:6: error: flag '+' results in undefined behavior with 'p' conversion specifier [-Werror,-Wformat]",
  "t.c:15:6: error: flag ' ' results in undefined behavior with 's' conversion specifier [-Werror,-Wformat]",
  '6 errors generated.',
].join('\n')

const MELANGE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	int	r;

	r = printf("[%-+6.3d|% 07d|%#-7.2x]", 5, -5, 10);
	printf(" %d\\n", r);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`
const SORTIE_MELANGE = '[+005  |-000005|0x0a   ] 24'

export const bonusSignesEtDiese: DocsPage = {
  projet: 'ft_printf',
  slug: 'bonus-signes-et-diese',
  titre: `Bonus${N}: #, + et espace`,
  intro: `Après cette page, tu sauras ce que font \`+\`, l'espace et \`#\` sur chaque conversion du sujet, comment ils se combinent avec la largeur, \`-\`, \`0\` et la précision, pourquoi \`%#x\` de 0 n'a pas de \`0x\`, et sur quelles conversions ces flags ne font rien ou n'ont plus de comportement défini. Comme à la page précédente, chaque section est un tableau de sorties de \`printf\`, mesurées${N}: les règles, c'est toi qui les en tires.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'bonus-largeur-precision', titre: `Bonus${N}: largeur, -, 0 et .` },
  mans: ['man 3 printf'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que demande le bonus' },
    {
      type: 'texte',
      texte: `La seconde ligne du bonus${N}: «${N}Manage all the following flags: '# +' (Yes, one of them is a space)${N}». Trois flags, donc${N}: \`#\`, l'espace et \`+\`. Comme pour \`-0.\`, ils s'écrivent juste après le \`%\`, avant la largeur (voir [Bonus${N}: largeur, -, 0 et .](/comprendre/ft_printf/bonus-largeur-precision)). La largeur donnée par \`*\` n'est toujours pas au programme.`,
    },
    {
      type: 'texte',
      texte: `\`man 3 printf\`, section «${N}Flag characters${N}», en définit le sens. \`+\`${N}: «${N}A sign (+ or -) should always be placed before a number produced by a signed conversion. By default, a sign is used only for negative numbers.${N}» L'espace${N}: «${N}A blank should be left before a positive number (or empty string) produced by a signed conversion.${N}» Et \`#\`${N}: «${N}The value should be converted to an "alternate form".${N}» Parmi les conversions du sujet, les conversions signées sont \`%d\` et \`%i\`${N}; \`%u\`, \`%x\` et \`%X\` lisent un \`unsigned int\`.`,
    },
    {
      type: 'texte',
      texte: `Les tableaux viennent du même programme qu'à la page précédente${N}: chaque ligne \`F("%+d", 42)\` affiche le format, ce qu'écrit \`printf("%+d", 42)\` entre crochets, puis le retour de cet appel.`,
    },

    { type: 'titre', id: 'plus-espace', texte: '+ et espace' },
    {
      type: 'prediction',
      id: 'table-signe',
      terminal: 'bash',
      commande: SIGNE,
      placeholder: `Que devient 0 avec + puis avec l'espace${N}?`,
      sortie: SORTIE_SIGNE,
      surligner: ['[+0] 2', '[ 0] 2'],
      explication: `Un nombre négatif ne change pas${N}: il a déjà son signe. Un nombre positif reçoit \`+\` ou un espace, et **0 compte comme positif**${N}: \`%+d\` de 0 écrit \`+0\`. Le caractère ajouté compte dans le retour, comme n'importe quel autre. \`%i\` se comporte comme \`%d\`.`,
      verif: { commande: SIGNE, attendu: exacte(SORTIE_SIGNE) },
    },

    { type: 'titre', id: 'signe-bonus1', texte: 'Avec la largeur, 0 et la précision' },
    {
      type: 'texte',
      texte: `Le signe ajouté par \`+\` ou l'espace se comporte comme le \`-\` d'un nombre négatif, que tu as vu à la page précédente avec \`%05d\` de -42. Prédis d'abord les lignes avec \`0\` et avec une précision.`,
    },
    {
      type: 'prediction',
      id: 'table-signe-bonus1',
      terminal: 'bash',
      commande: SIGNE_BONUS1,
      placeholder: `%+05d de 42${N}: où va le +${N}?`,
      sortie: SORTIE_SIGNE_BONUS1,
      surligner: ['[+0042] 5', '[ 0042] 5', '[+007] 4', '[+] 1', '[ ] 1'],
      explication: `Le signe compte dans la largeur (\`%+5d\` écrit cinq caractères) et les zéros de \`0\` se placent entre lui et les chiffres, exactement comme pour -42. La précision compte des chiffres, pas le signe${N}: \`%+.3d\` de 7 écrit trois chiffres plus \`+\`, quatre en tout. Les deux dernières lignes${N}: la précision 0 supprime le chiffre de 0 (page précédente), mais pas le signe. Il reste \`+\`, ou un espace, retour 1. Le standard C le dit pour \`+\` (N1570, 7.21.6.1 p6)${N}: «${N}The result of a signed conversion always begins with a plus or minus sign.${N}» Et pour l'espace, c'est le «${N}(or empty string)${N}» du man, «${N}or if a signed conversion results in no characters${N}» dans le standard.`,
      verif: { commande: SIGNE_BONUS1, attendu: exacte(SORTIE_SIGNE_BONUS1) },
    },

    { type: 'titre', id: 'sans-effet', texte: '+ et espace ensemble, ou sur %u et %x' },
    {
      type: 'texte',
      texte: `Deux cas à part. Les deux flags à la fois${N}: «${N}A + overrides a space if both are used.${N}» Et \`%u\`, \`%x\`, \`%X\`${N}: le man, comme le standard C ([N1570](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf), 7.21.6.1 p6), ne définit \`+\` et l'espace que pour «${N}a signed conversion${N}», et rien pour les autres. Or le standard (clause 4, p2) range aussi dans le comportement indéfini «${N}the omission of any explicit definition of behavior${N}»${N}: \`%+u\` est indéfini **par omission**. Comme pour \`%-05d\`, compile d'abord avec les options du sujet.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Compiler avec -Werror',
          texte: `Le même fichier passe par gcc (\`cc\` du banc) puis par clang. \`-c\` compile sans lier, \`grep error\` garde les lignes d'erreur.`,
          prediction: {
            id: 'sans-effet-diag',
            terminal: 'bash',
            commande: SANS_EFFET_DIAG,
            placeholder: 'Quelles lignes chaque compilateur refuse-t-il',
            sortie: SORTIE_SANS_EFFET_DIAG,
            surligner: ["' ' flag ignored with '+' flag", "flag '+' results in undefined behavior with 'u'"],
            explication: `Cette fois, gcc et clang refusent les six mêmes lignes. Sur \`% +d\` et \`%+ d\`, tous deux disent ce que dit le man${N}: l'espace est **ignoré**. Sur \`%u\` et \`%x\`, gcc dit seulement que le flag est «${N}used with${N}» une conversion qui ne le prévoit pas${N}; clang écrit «${N}undefined behavior${N}», ce qui rejoint le standard. L'ordre des flags ne change rien${N}: \`% +d\` et \`%+ d\` sont refusés tous les deux.`,
            verif: { commande: SANS_EFFET_DIAG, attendu: exacte(SORTIE_SANS_EFFET_DIAG) },
          },
        },
        {
          titre: 'Compiler sans cet avertissement',
          texte: `\`-Wno-format\` coupe \`-Wformat\`, \`-Werror\` reste.`,
          prediction: {
            id: 'table-sans-effet',
            terminal: 'bash',
            commande: SANS_EFFET_SANS_WERROR,
            placeholder: 'Ce que devient chaque flag',
            sortie: SORTIE_SANS_EFFET,
            surligner: ['[+42] 3'],
            explication: `\`+\` l'emporte sur l'espace, dans les deux ordres${N}: \`+42\`, comme \`%+d\`. Sur \`%u\` et \`%x\`, la glibc écrit le nombre sans rien devant, et un Mac à puce Apple aussi (mesuré pour cette page). C'est une observation, pas une règle${N}: le standard ne définit rien ici, et que deux libc s'accordent ne garantit rien pour une troisième. Imiter la glibc est un choix que tu sais justifier. Rappel${N}: \`ft_printf("%+u", 42)\` compile sans un mot, le filet de \`-Wformat\` ne connaît que \`printf\` ([Ce qui arrive dans ...](/comprendre/ft_printf/promotions-et-types)).`,
            verif: { commande: SANS_EFFET_SANS_WERROR, attendu: exacte(SORTIE_SANS_EFFET) },
          },
        },
      ],
    },

    { type: 'titre', id: 'diese', texte: 'Le flag # sur %x et %X' },
    {
      type: 'texte',
      texte: `Le man${N}: «${N}For x and X conversions, a nonzero result has the string "0x" (or "0X" for X conversions) prepended to it.${N}» Lis bien chaque mot de cette phrase avant de prédire.`,
    },
    {
      type: 'prediction',
      id: 'table-diese',
      terminal: 'bash',
      commande: DIESE,
      placeholder: `%#x de 0 a-t-il un 0x${N}?`,
      sortie: SORTIE_DIESE,
      surligner: ['[0] 1', '[0X2A] 4'],
      explication: `«${N}a nonzero result${N}»${N}: \`%#x\` de 0 écrit \`0\`, sans préfixe, retour 1. \`%#X\` met le \`X\` du préfixe en majuscule, comme les chiffres. Le préfixe compte dans le retour et dans la largeur${N}: \`%#3x\` de 255 écrit déjà quatre caractères, la largeur n'ajoute rien. C'est aussi pour cela que \`%#lx\` de 0 n'écrivait pas \`0x0\` à [la page sur %p](/comprendre/ft_printf/pointeurs-chaines-et-null).`,
      verif: { commande: DIESE, attendu: exacte(SORTIE_DIESE) },
    },

    { type: 'titre', id: 'diese-bonus1', texte: '# avec la largeur, 0 et la précision' },
    {
      type: 'texte',
      texte: `\`0x\` n'est pas un signe, mais il se place au même endroit. Regarde où vont les zéros, et ce que compte la précision.`,
    },
    {
      type: 'prediction',
      id: 'table-diese-bonus1',
      terminal: 'bash',
      commande: DIESE_BONUS1,
      placeholder: `%#08x de 42${N}: 0x00002a ou 0000x2a${N}?`,
      sortie: SORTIE_DIESE_BONUS1,
      surligner: ['[0x00002a] 8', '[0x00ff] 6', '[0x001] 5', '[00000] 5', '[] 0'],
      explication: `Les zéros de \`0\` vont **après** le préfixe, et le préfixe compte dans la largeur${N}: \`%#06x\` de 255 fait six caractères en tout. La précision, elle, ne compte que les chiffres${N}: \`%#.3x\` de 1 écrit trois chiffres plus \`0x\`, cinq caractères. Avec 0, il n'y a jamais de préfixe${N}: \`%#05x\` écrit cinq zéros, \`%#.0x\` n'écrit rien du tout (contrairement à \`%+.0d\`, rien ne reste), et \`%#5.0x\` cinq espaces.`,
      verif: { commande: DIESE_BONUS1, attendu: exacte(SORTIE_DIESE_BONUS1) },
    },

    { type: 'titre', id: 'hors-definition', texte: 'Là où le man ne définit rien' },
    {
      type: 'texte',
      texte: `Deux sortes d'indéfini. Pour \`#\`, il est **écrit**${N}: le man énumère ses conversions (dont \`x\` et \`X\`), puis «${N}For other conversions, the result is undefined.${N}», et le standard (N1570, 7.21.6.1 p6) «${N}For other conversions, the behavior is undefined.${N}» Parmi les conversions du sujet, c'est le cas de \`%d\`, \`%i\`, \`%u\`, \`%c\`, \`%s\` et \`%p\`. Pour \`+\` et l'espace sur \`%c\`, \`%s\` ou \`%p\`, il l'est **par omission**, comme sur \`%u\`${N}: aucun des deux textes ne leur donne de sens. Ce que disent les compilateurs${N}:`,
    },
    {
      type: 'prediction',
      id: 'diag-hors-definition',
      terminal: 'bash',
      commande: HORS,
      placeholder: 'Quelles lignes chaque compilateur refuse-t-il',
      sortie: SORTIE_HORS,
      surligner: ["results in undefined behavior with 'p'"],
      explication: `Les deux compilateurs refusent les six lignes, clang en toutes lettres${N}: «${N}undefined behavior${N}». Même \`%#p\`, alors que le man décrit \`%p\` «${N}as if by %#x or %#lx${N}»${N}: le \`#\` est déjà compris dans \`%p\`, l'ajouter n'a pas de sens défini.`,
      verif: { commande: HORS, attendu: exacte(SORTIE_HORS) },
    },
    {
      type: 'texte',
      texte: `Compilés avec \`-Wno-format\`, ces formats s'exécutent, et les libc divergent. Pour \`%p\`, s'ajoute que sa forme même est laissée à l'implémentation (N1570, 7.21.6.1 p8${N}: «${N}converted to a sequence of printing characters, in an implementation-defined manner${N}»)${N}: c'est pourquoi chaque libc fait de \`%+p\` ce qu'elle veut. À titre d'exemple, pour \`%+p\` de \`(void *)0x2a\`, la glibc du banc écrit \`+0x2a\` (retour 5), un Mac à puce Apple (Apple clang 17) \`0x2a\` (retour 4)${N}; pour \`% p\`, un espace devant d'un côté, rien de l'autre. Ce sont des comportements indéfinis${N}: ces valeurs ne sont pas à retenir.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Le sujet demande de gérer \`#\`, \`+\` et l'espace, sans dire sur quelles conversions. Le man et le standard ne leur donnent un sens que sur \`%x\`, \`%X\` pour \`#\`, sur \`%d\` et \`%i\` pour \`+\` et l'espace. Ce que ton \`ft_printf\` fait de \`%#s\` ou de \`%+p\` est un choix, à justifier en soutenance${N}: imiter la glibc (celle du banc, et du cluster, sous Linux x86_64), ou traiter ces cas autrement, en sachant que l'original ne promet rien.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'tout-ensemble', texte: 'Tout ensemble' },
    {
      type: 'texte',
      texte: `Un seul appel, trois conversions qui mélangent les flags des deux bonus. Prédis chaque morceau entre les \`|\`, puis le retour (crochets et \`|\` compris, cette fois${N}: ils font partie du format).`,
    },
    {
      type: 'prediction',
      id: 'melange',
      terminal: 'bash',
      commande: MELANGE,
      placeholder: 'Les trois morceaux et le retour',
      sortie: SORTIE_MELANGE,
      surligner: ['+005  ', '-000005', '0x0a   ', '24'],
      explication: `\`%-+6.3d\` de 5${N}: trois chiffres, le signe, puis deux espaces à droite. \`% 07d\` de -5${N}: le nombre a son signe, l'espace ne sert à rien, et les zéros remplissent jusqu'à sept. \`%#-7.2x\` de 10${N}: deux chiffres, le préfixe, trois espaces à droite. 6 + 7 + 7 caractères de conversions, plus quatre de texte${N}: 24.`,
      verif: { commande: MELANGE, attendu: exacte(SORTIE_MELANGE) },
    },

    { type: 'titre', id: 'ton-depot', texte: 'Sur ton dépôt' },
    {
      type: 'texte',
      texte: `Même méthode qu'à [la page précédente](/comprendre/ft_printf/bonus-largeur-precision)${N}: deux fichiers, \`vrai.c\` avec le programme des tableaux, \`tien.c\` où la macro appelle \`ft_printf\` pour la colonne entre crochets. Ajoute les lignes de cette page, et les combinaisons qui te font hésiter. \`vrai.c\` a besoin de \`-Wno-format\` pour les lignes que gcc refuse. Puis${N}:`,
    },
    { type: 'commande', terminal: 'bash', commande: 'cc -Wall -Wextra -Werror -Wno-format vrai.c -o vrai && cc -Wall -Wextra -Werror tien.c -I ~/ft_printf -L ~/ft_printf -lftprintf -o tien && diff <(./vrai) <(./tien)' },
    {
      type: 'texte',
      texte: `Remplace \`~/ft_printf\` par le chemin de ton dépôt. Aucune ligne de \`diff\`, c'est le même texte et les mêmes retours. Laisse de côté les lignes de «${N}Là où le man ne définit rien${N}»${N}: une différence sur \`%+p\` ne dit rien de ton code, seulement de ton choix.`,
    },
  ],
  verifie: [
    {
      question: `Qu'écrit \`printf("%#x", 0)\`${N}?`,
      options: ['`0x0`', '`0`', '`0x`', 'Rien, retour 0'],
      bonne: 1,
      explication: `«${N}a nonzero result has the string "0x" […] prepended to it.${N}» 0 n'a pas de préfixe${N}: \`%#x\` de 0 écrit \`0\`, comme \`%x\`.`,
      revoir: 'diese',
    },
    {
      question: `Qu'écrit \`printf("%#06x", 255)\`${N}?`,
      options: ['`000xff`', '`0000ff`', '`0x00ff`', '`0x0000ff`'],
      bonne: 2,
      explication: `Les zéros vont après le préfixe, et le préfixe compte dans la largeur${N}: six caractères en tout.`,
      revoir: 'diese-bonus1',
    },
    {
      question: `Qu'écrit \`printf("%+05d", 42)\`${N}?`,
      options: ['`+0042`', '`0+042`', '`+00042`', '`00+42`'],
      bonne: 0,
      explication: `Le \`+\` reste devant, les zéros se placent entre lui et les chiffres, et il compte dans la largeur${N}: cinq caractères.`,
      revoir: 'signe-bonus1',
    },
    {
      question: `Que renvoie \`printf("% .0d", 0)\`${N}?`,
      options: ['0', '2', '-1', '1'],
      bonne: 3,
      explication: `La précision 0 supprime le chiffre de 0, pas l'espace${N}: «${N}A blank should be left before a positive number (or empty string)${N}». Un espace, retour 1.`,
      revoir: 'signe-bonus1',
    },
    {
      question: `Pourquoi gcc refuse-t-il \`printf("%+u", 42u)\` sous \`-Werror\`${N}?`,
      options: [
        'Le + doit se placer après la largeur',
        'Le + ne vise que les conversions signées',
        'Un unsigned int ne peut pas valoir 42',
        'Le + ne vise que les conversions %c et %s',
      ],
      bonne: 1,
      explication: `Le man décrit \`+\` pour «${N}a number produced by a signed conversion${N}»${N}; \`%u\` n'en est pas une. gcc le dit${N}: «${N}'+' flag used with '%u'${N}».`,
      revoir: 'sans-effet',
    },
  ],
  defi: `Ton correcteur te demande d'ajouter à ton \`ft_printf\` la conversion \`%o\` (octal), avec son \`#\`. Elle n'est pas dans le sujet${N}: c'est un test de ce que ton code accepte comme changement. Avant d'écrire une ligne, lis ce que le man dit de \`#\` pour \`o\`, prédis \`printf("%o %#o %#o %#5o", 8, 8, 0, 8)\`, puis vérifie avec l'original. Montre-lui, sans IA, combien de fonctions tu as dû modifier, et que ton \`diff\` avec \`printf\` reste vide sur toutes les lignes de cette page et de la précédente.`,
  precedent: { slug: 'bonus-largeur-precision', titre: `Bonus${N}: largeur, -, 0 et .` },
  suivant: null,
}
