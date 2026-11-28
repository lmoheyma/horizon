// Page « Bonus : largeur, -, 0 et . » : matiere dans docs/ressources/ft_printf-carte.md, concept 8, §1.4 et §2.3.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, clang 14, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Les sorties d'un Mac a puce Apple citees en explication ont ete mesurees pour cette page (Apple clang 17), pas par une verif.
// Les regles des flags se lisent dans des tableaux de sorties de printf : aucune lecture de format, aucun ordre de construction de la sortie.
// Citations : printf(3) de manpages-dev 5.10-1ubuntu1 (Ubuntu 22.04).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

// Chaque ligne F("<format>", valeur) affiche le format tel qu'il est ecrit, puis entre crochets ce qu'ecrit printf, puis son retour.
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

const LARGEUR = programme(['F("%5d", 42)', 'F("%-5d", 42)', 'F("%2d", 12345)', 'F("%5s", "hi")', 'F("%-5s", "hi")', 'F("%5c", \'a\')', 'F("%-5c", \'a\')', 'F("%5x", 255)', 'F("%10p", (void *)0x2a)'])
const SORTIE_LARGEUR = [
  '"%5d"    [   42] 5',
  '"%-5d"   [42   ] 5',
  '"%2d"    [12345] 5',
  '"%5s"    [   hi] 5',
  '"%-5s"   [hi   ] 5',
  '"%5c"    [    a] 5',
  '"%-5c"   [a    ] 5',
  '"%5x"    [   ff] 5',
  '"%10p"   [      0x2a] 10',
].join('\n')

const ZERO = programme(['F("%05d", 42)', 'F("%05d", -42)', 'F("%05x", 255)', 'F("%05u", 42u)', 'F("%3d", -42)', 'F("%03d", -42)', 'F("%012d", INT_MIN)'])
const SORTIE_ZERO = [
  '"%05d"   [00042] 5',
  '"%05d"   [-0042] 5',
  '"%05x"   [000ff] 5',
  '"%05u"   [00042] 5',
  '"%3d"    [-42] 3',
  '"%03d"   [-42] 3',
  '"%012d"  [-02147483648] 12',
].join('\n')

const PRECISION = programme(['F("%.5d", 42)', 'F("%.5d", -42)', 'F("%8.5d", 42)', 'F("%-8.5d", 42)', 'F("%.2d", 12345)', 'F("%.4x", 255)', 'F("%.2s", "hello")', 'F("%.s", "hello")', 'F("%7.2s", "hello")', 'F("%-7.2s", "hello")', 'F("%.10s", "hi")'])
const SORTIE_PRECISION = [
  '"%.5d"   [00042] 5',
  '"%.5d"   [-00042] 6',
  '"%8.5d"  [   00042] 8',
  '"%-8.5d" [00042   ] 8',
  '"%.2d"   [12345] 5',
  '"%.4x"   [00ff] 4',
  '"%.2s"   [he] 2',
  '"%.s"    [] 0',
  '"%7.2s"  [     he] 7',
  '"%-7.2s" [he     ] 7',
  '"%.10s"  [hi] 2',
].join('\n')

const PRECISION_ZERO = programme(['F("%d", 0)', 'F("%.0d", 0)', 'F("%.d", 0)', 'F("%.0d", 7)', 'F("%5.0d", 0)', 'F("%-5.0d", 0)', 'F("%.0x", 0)', 'F("%.0u", 0u)'])
const SORTIE_PRECISION_ZERO = [
  '"%d"     [0] 1',
  '"%.0d"   [] 0',
  '"%.d"    [] 0',
  '"%.0d"   [7] 1',
  '"%5.0d"  [     ] 5',
  '"%-5.0d" [     ] 5',
  '"%.0x"   [] 0',
  '"%.0u"   [] 0',
].join('\n')

const IGNORE = ['F("%-05d", 42)', 'F("%08.5d", 42)', 'F("%05.0d", 0)']
const IGNORE_DIAG = programme(IGNORE, `cc -Wall -Wextra -Werror -c t.c 2>&1 | grep error
echo ---
clang -Wall -Wextra -Werror -c t.c 2>&1 | grep error`)
const SORTIE_IGNORE_DIAG = [
  "t.c:10:11: error: '0' flag ignored with '-' flag in gnu_printf format [-Werror=format=]",
  "t.c:11:11: error: '0' flag ignored with precision and '%d' gnu_printf format [-Werror=format=]",
  "t.c:12:11: error: '0' flag ignored with precision and '%d' gnu_printf format [-Werror=format=]",
  'cc1: all warnings being treated as errors',
  '---',
  "t.c:10:7: error: flag '0' is ignored when flag '-' is present [-Werror,-Wformat]",
  '1 error generated.',
].join('\n')
const IGNORE_SANS_WERROR = programme(IGNORE, 'cc -Wall -Wextra -Werror -Wno-format t.c && ./a.out')
const SORTIE_IGNORE = ['"%-05d"  [42   ] 5', '"%08.5d" [   00042] 8', '"%05.0d" [     ] 5'].join('\n')

const HORS = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	printf("[%05s]\\n", "hi");
	printf("[%05c]\\n", 'a');
	printf("[%05p]\\n", (void *)0x2a);
	printf("[%.3c]\\n", 'a');
	printf("[%.3p]\\n", (void *)0x2a);
	printf("[%5%]\\n");
	return (0);
}
EOF
cc -Wall -Wextra -Werror -c t.c 2>&1 | grep error
echo ---
clang -Wall -Wextra -Werror -c t.c 2>&1 | grep error`
const SORTIE_HORS = [
  "t.c:5:21: error: '0' flag used with '%s' gnu_printf format [-Werror=format=]",
  "t.c:6:21: error: '0' flag used with '%c' gnu_printf format [-Werror=format=]",
  "t.c:7:21: error: '0' flag used with '%p' gnu_printf format [-Werror=format=]",
  "t.c:8:21: error: precision used with '%c' gnu_printf format [-Werror=format=]",
  "t.c:9:21: error: precision used with '%p' gnu_printf format [-Werror=format=]",
  't.c:10:19: error: conversion lacks type at end of format [-Werror=format=]',
  "t.c:10:21: error: unknown conversion type character ']' in format [-Werror=format=]",
  'cc1: all warnings being treated as errors',
  '---',
  "t.c:5:12: error: flag '0' results in undefined behavior with 's' conversion specifier [-Werror,-Wformat]",
  "t.c:6:12: error: flag '0' results in undefined behavior with 'c' conversion specifier [-Werror,-Wformat]",
  "t.c:7:12: error: flag '0' results in undefined behavior with 'p' conversion specifier [-Werror,-Wformat]",
  "t.c:8:12: error: precision used with 'c' conversion specifier, resulting in undefined behavior [-Werror,-Wformat]",
  "t.c:9:12: error: precision used with 'p' conversion specifier, resulting in undefined behavior [-Werror,-Wformat]",
  '5 errors generated.',
].join('\n')

const NUL = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	int	r;

	printf("[");
	r = printf("%3c", '\\0');
	printf("] %d\\n", r);
	printf("[");
	r = printf("%-3c", '\\0');
	printf("] %d\\n", r);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out | od -An -c`

export const bonusLargeurPrecision: DocsPage = {
  projet: 'ft_printf',
  slug: 'bonus-largeur-precision',
  titre: `Bonus${N}: largeur, -, 0 et .`,
  intro: `Après cette page, tu sauras ce que font la largeur, \`-\`, \`0\` et la précision sur chaque conversion obligatoire, lequel l'emporte quand ils se combinent, pourquoi \`%.0d\` de 0 n'écrit rien, et où l'original n'a plus de comportement défini. Rien ici n'est une règle à apprendre par cœur${N}: chaque section est un tableau de sorties de \`printf\`, mesurées, dont tu tires les règles toi-même.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'bases-et-representation', titre: `Bases et représentation${N}: %d %i %u %x %X` },
  mans: ['man 3 printf'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que demande le bonus' },
    {
      type: 'texte',
      texte: `La première ligne du bonus${N}: «${N}Manage any combination of the following flags: '-0.' and the field minimum width under all conversions.${N}» Quatre choses, donc${N}: la largeur minimale, \`-\`, \`0\` et \`.\` (la précision), sur toutes les conversions, et dans toutes leurs combinaisons. Rappel de [la vue d'ensemble](/comprendre/ft_printf/vue-ensemble)${N}: le bonus n'est évalué que si l'obligatoire est «${N}PERFECT${N}».`,
    },
    {
      type: 'texte',
      texte: `\`man 3 printf\` dit où ils s'écrivent${N}: entre le \`%\` et la conversion, «${N}there may be (in this order) zero or more flags, an optional minimum field width, an optional precision and an optional length modifier.${N}» Dans \`%-8.5d\`, \`-\` est un flag, \`8\` la largeur, \`.5\` la précision, \`d\` la conversion. Le man décrit aussi une largeur ou une précision données par \`*\` (\`%*d\`)${N}: le bonus ne la cite pas, pas plus que les longueurs (\`l\`, \`h\`). Les trois autres flags, \`#\`, \`+\` et l'espace, ont [leur page](/comprendre/ft_printf/bonus-signes-et-diese).`,
    },
    {
      type: 'texte',
      texte: `Tous les tableaux de cette page viennent du même petit programme. Chaque ligne \`F("%5d", 42)\` appelle \`printf("%5d", 42)\` et affiche trois colonnes${N}: le format tel qu'il est écrit dans le source (\`#fmt\` le recopie entre guillemets), ce qu'écrit \`printf\` entre crochets (pour voir les espaces), et le retour de cet appel. Les crochets ne sont pas comptés dans le retour.`,
    },

    { type: 'titre', id: 'largeur', texte: 'La largeur et -' },
    {
      type: 'texte',
      texte: `Le man, section «${N}Field width${N}»${N}: «${N}If the converted value has fewer characters than the field width, it will be padded with spaces on the left (or right, if the left-adjustment flag has been given).${N}» Le «${N}left-adjustment flag${N}», c'est \`-\`${N}: «${N}The converted value is to be left adjusted on the field boundary.${N}» Prédis chaque ligne, retour compris.`,
    },
    {
      type: 'prediction',
      id: 'table-largeur',
      terminal: 'bash',
      commande: LARGEUR,
      placeholder: 'Les crochets et le retour de chaque ligne',
      sortie: SORTIE_LARGEUR,
      surligner: ['[12345] 5', '[      0x2a] 10'],
      explication: `La largeur est un **minimum**${N}: \`%2d\` de 12345 écrit les cinq chiffres. Le man le dit${N}: «${N}In no case does a nonexistent or small field width cause truncation of a field${N}». Elle s'applique à \`%s\`, \`%c\`, \`%x\` et \`%p\` comme à \`%d\`, et le retour compte les espaces ajoutés${N}: avec une largeur, le retour vaut au moins la largeur.`,
      verif: { commande: LARGEUR, attendu: exacte(SORTIE_LARGEUR) },
    },

    { type: 'titre', id: 'zero', texte: 'Le flag 0' },
    {
      type: 'texte',
      texte: `Le man${N}: «${N}The value should be zero padded. For d, i, o, u, x, X, a, A, e, E, f, F, g, and G conversions, the converted value is padded on the left with zeros rather than blanks.${N}» Le flag \`0\` ne fait rien sans largeur${N}: il change seulement **ce qui remplit**. Regarde surtout les lignes avec -42.`,
    },
    {
      type: 'prediction',
      id: 'table-zero',
      terminal: 'bash',
      commande: ZERO,
      placeholder: `Où vont les zéros quand le nombre est négatif${N}?`,
      sortie: SORTIE_ZERO,
      surligner: ['[-0042] 5', '[-42] 3'],
      explication: `Le signe reste devant${N}: les zéros se placent **entre** le signe et les chiffres, et le signe compte dans la largeur (\`-0042\`, cinq caractères). \`%03d\` de -42 n'ajoute rien${N}: \`-42\` fait déjà trois caractères. Avec \`INT_MIN\`, onze caractères, \`%012d\` ajoute un seul zéro. Sur \`%x\` et \`%u\`, qui n'ont pas de signe, les zéros sont simplement à gauche.`,
      verif: { commande: ZERO, attendu: exacte(SORTIE_ZERO) },
    },

    { type: 'titre', id: 'precision', texte: 'La précision' },
    {
      type: 'texte',
      texte: `Le man, section «${N}Precision${N}»${N}: un point suivi d'un nombre, et «${N}If the precision is given as just '.', the precision is taken to be zero.${N}» Elle donne «${N}the minimum number of digits to appear for d, i, o, u, x, and X conversions${N}» et «${N}the maximum number of characters to be printed from a string for s and S conversions${N}» (\`%S\` n'est pas dans le sujet). Minimum pour les nombres, maximum pour les chaînes${N}: la même syntaxe veut dire deux choses.`,
    },
    {
      type: 'prediction',
      id: 'table-precision',
      terminal: 'bash',
      commande: PRECISION,
      placeholder: `%.5d de -42 écrit-il 5 ou 6 caractères${N}?`,
      sortie: SORTIE_PRECISION,
      surligner: ['[-00042] 6', '[12345] 5', '[he] 2', '[hi] 2'],
      explication: `Sur un entier, la précision compte des **chiffres**, pas des caractères${N}: \`%.5d\` de -42 écrit cinq chiffres **plus** le signe, six en tout, là où \`%05d\` écrivait \`-0042\`, cinq en tout. Elle ne coupe jamais un nombre (\`%.2d\` de 12345). Sur une chaîne, elle **coupe**${N}: \`%.2s\` garde deux caractères, \`%.s\` aucun, et \`%.10s\` de \`hi\` n'ajoute rien. Largeur et précision se combinent${N}: dans le tableau, \`%8.5d\` écrit les cinq chiffres de \`%.5d\`, complétés d'espaces jusqu'à huit caractères, à gauche, ou à droite avec \`-\`.`,
      verif: { commande: PRECISION, attendu: exacte(SORTIE_PRECISION) },
    },

    { type: 'titre', id: 'precision-zero', texte: 'Précision 0 et valeur 0' },
    {
      type: 'texte',
      texte: `Deux phrases du man, dans la description de \`d, i\` et de nouveau dans celle de \`o, u, x, X\`${N}: «${N}The default precision is 1. When 0 is printed with an explicit precision 0, the output is empty.${N}» Le piège classique du bonus \`.\`.`,
    },
    {
      type: 'prediction',
      id: 'table-precision-zero',
      terminal: 'bash',
      commande: PRECISION_ZERO,
      placeholder: `Que reste-t-il de 0 avec une précision 0${N}?`,
      sortie: SORTIE_PRECISION_ZERO,
      surligner: ['[] 0', '[     ] 5'],
      explication: `Sans précision, 0 s'écrit \`0\` (précision par défaut 1, donc au moins un chiffre). Avec une précision 0, écrite \`.0\` ou \`.\` seul, 0 n'écrit **rien** et le retour vaut 0. Seule la valeur 0 est concernée${N}: \`%.0d\` de 7 écrit \`7\`. La largeur, elle, s'applique toujours${N}: \`%5.0d\` de 0 écrit cinq espaces, à droite ou à gauche, on ne le voit pas. Même chose pour \`%x\` et \`%u\`.`,
      verif: { commande: PRECISION_ZERO, attendu: exacte(SORTIE_PRECISION_ZERO) },
    },

    { type: 'titre', id: 'zero-ignore', texte: 'Quand 0 est ignoré' },
    {
      type: 'texte',
      texte: `Deux phrases du man, dans la description du flag \`0\`${N}: «${N}If the 0 and - flags both appear, the 0 flag is ignored. If a precision is given with a numeric conversion (d, i, o, u, x, and X), the 0 flag is ignored.${N}» Ces combinaisons ont donc un sens défini. Mais un compilateur qui connaît \`printf\` te prévient que ton \`0\` ne sert à rien, et sous \`-Werror\`, l'avertissement devient une erreur. Trois lignes à essayer, d'abord avec les options du sujet.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Compiler avec -Werror',
          texte: `\`-c\` compile sans lier, \`grep error\` garde les lignes d'erreur. Le même fichier passe par gcc (\`cc\` du banc), puis par clang.`,
          prediction: {
            id: 'zero-ignore-diag',
            terminal: 'bash',
            commande: IGNORE_DIAG,
            placeholder: `Combien de lignes refuse chaque compilateur${N}?`,
            sortie: SORTIE_IGNORE_DIAG,
            surligner: ["'0' flag ignored with precision", "flag '0' is ignored when flag '-' is present"],
            explication: `gcc refuse les trois lignes${N}; clang 14 ne refuse que \`%-05d\`, et accepte \`0\` avec une précision. Les mots de chaque compilateur disent la même chose que le man${N}: le \`0\` est **ignoré**, pas une erreur de \`printf\`. Le refus vient de \`-Wformat\` (dans \`-Wall\`), qui compare ton format à ce qu'il sait de \`printf\`. \`cc --version\` te dit lequel tu as.`,
            verif: { commande: IGNORE_DIAG, attendu: exacte(SORTIE_IGNORE_DIAG) },
          },
        },
        {
          titre: 'Compiler sans cet avertissement',
          texte: `Pour voir ce qu'écrit l'original, le même programme est compilé avec \`-Wno-format\` en plus${N}: \`-Werror\` reste, seul \`-Wformat\` est coupé.`,
          prediction: {
            id: 'table-zero-ignore',
            terminal: 'bash',
            commande: IGNORE_SANS_WERROR,
            placeholder: 'Ce que devient chaque 0',
            sortie: SORTIE_IGNORE,
            surligner: ['[42   ] 5', '[   00042] 8', '[     ] 5'],
            explication: `\`%-05d\` écrit comme \`%-5d\`${N}: «${N}A - overrides a 0 if both are given.${N}» \`%08.5d\` écrit comme \`%8.5d\`${N}: des espaces autour, et les zéros que tu vois sont ceux de la précision. \`%05.0d\` de 0 écrit comme \`%5.0d\`${N}: cinq espaces, pas cinq zéros. Ton \`ft_printf\` n'a pas ce filet${N}: \`ft_printf("%-05d", 42)\` compile sans un mot, parce que le compilateur ne sait pas que c'est un printf ([Ce qui arrive dans ...](/comprendre/ft_printf/promotions-et-types)).`,
            verif: { commande: IGNORE_SANS_WERROR, attendu: exacte(SORTIE_IGNORE) },
          },
        },
      ],
    },

    { type: 'titre', id: 'hors-definition', texte: 'Là où le man ne définit rien' },
    {
      type: 'texte',
      texte: `Le sujet dit «${N}under all conversions${N}». Le man est moins large. Pour \`0\`${N}: «${N}For other conversions, the behavior is undefined.${N}» (parmi les conversions du sujet, \`%s\`, \`%c\` et \`%p\`). La précision n'a de sens décrit que pour les entiers, les flottants et \`%s\`. Et pour \`%%\`${N}: «${N}The complete conversion specification is '%%'.${N}», donc rien entre les deux \`%\`. Voici ce qu'en disent les compilateurs.`,
    },
    {
      type: 'prediction',
      id: 'diag-hors-definition',
      terminal: 'bash',
      commande: HORS,
      placeholder: 'Quelles lignes chaque compilateur refuse-t-il',
      sortie: SORTIE_HORS,
      surligner: ["flag '0' results in undefined behavior", 'resulting in undefined behavior'],
      explication: `clang le dit en toutes lettres${N}: «${N}undefined behavior${N}». gcc refuse les mêmes cinq lignes, et ne reconnaît même pas \`%5%\` comme une conversion (il lit une conversion sans type, puis \`]\`)${N}; clang, lui, accepte \`%5%\` sans rien dire. Le numéro de ligne est celui de chaque \`printf\` dans \`t.c\`.`,
      verif: { commande: HORS, attendu: exacte(SORTIE_HORS) },
    },
    {
      type: 'texte',
      texte: `Compilé avec \`-Wno-format\`, ce programme s'exécute, et les deux libc ne sont pas d'accord. À titre d'exemple, pour \`%05s\` de \`hi\`, la glibc du banc complète avec des espaces, un Mac à puce Apple (Apple clang 17) avec des zéros (\`000hi\`)${N}; pour \`%5%\`, la glibc écrit \`%\` seul, le Mac \`%\` précédé de quatre espaces. Ce sont des comportements indéfinis${N}: ces valeurs ne sont pas à retenir, et un test qui en dépend donne un résultat différent selon la machine du correcteur.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `«${N}under all conversions${N}» contre «${N}undefined${N}»${N}: le sujet ne tranche pas ce que ton \`ft_printf\` doit écrire pour \`%05s\` ou \`%.3c\`. C'est un choix que tu fais, et que tu sais justifier en soutenance${N}: imiter la glibc (celle du banc, et du cluster, sous Linux x86_64), ou traiter ces cas autrement, en sachant que l'original ne promet rien.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'caractere-nul', texte: 'Largeur et caractère nul' },
    {
      type: 'texte',
      texte: `\`%c\` de \`'\\0'\` écrit un octet nul (voir [Écrire avec write et compter](/comprendre/ft_printf/ecrire-et-compter)). Avec une largeur, combien d'octets${N}? Un terminal n'affiche pas l'octet nul${N}: \`od -An -c\` montre chaque octet, \`\\0\` pour le nul.`,
    },
    {
      type: 'prediction',
      id: 'nul',
      terminal: 'bash',
      commande: NUL,
      placeholder: `Où est le \\0, et que vaut le retour${N}?`,
      sortie: '   [          \\0   ]       3  \\n   [  \\0           ]       3  \\n',
      surligner: ['3'],
      explication: `Le caractère nul compte comme un caractère${N}: \`%3c\` écrit deux espaces puis l'octet nul, \`%-3c\` l'octet nul puis deux espaces, et le retour vaut 3 dans les deux cas. Un tester qui compare avec \`strcmp\` s'arrête au premier octet nul${N}: c'est le retour qui trahit une erreur.`,
      verif: { commande: NUL, attendu: '(?<![\\s\\S])\\s*\\[ +\\\\0 +\\] +3 +\\\\n +\\[ +\\\\0 +\\] +3 +\\\\n\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ton-depot', texte: 'Sur ton dépôt' },
    {
      type: 'texte',
      texte: `Reprends le programme des tableaux dans deux fichiers${N}: \`vrai.c\` tel quel, et \`tien.c\` où la macro appelle \`ft_printf\` au lieu de \`printf\` pour la colonne entre crochets (les deux autres \`printf\` restent). Ajoute tes propres lignes, en particulier les combinaisons de cette page. \`vrai.c\` a besoin de \`-Wno-format\` pour les lignes que gcc refuse${N}; \`tien.c\` n'en a pas besoin. Puis compare, ligne à ligne${N}:`,
    },
    { type: 'commande', terminal: 'bash', commande: 'cc -Wall -Wextra -Werror -Wno-format vrai.c -o vrai && cc -Wall -Wextra -Werror tien.c -I ~/ft_printf -L ~/ft_printf -lftprintf -o tien && diff <(./vrai) <(./tien)' },
    {
      type: 'texte',
      texte: `Remplace \`~/ft_printf\` par le chemin de ton dépôt. Aucune ligne de \`diff\`, c'est le même texte et les mêmes retours. Les deux programmes écrivent dans un pipe${N}: si \`tien.c\` mélange \`printf\` et \`ft_printf\`, le tampon de \`printf\` peut décaler l'ordre des morceaux (voir [Écrire avec write et compter](/comprendre/ft_printf/ecrire-et-compter))${N}; un \`fflush(stdout)\` avant chaque appel de \`ft_printf\` remet tout dans l'ordre du code.`,
    },
  ],
  verifie: [
    {
      question: `Que renvoie \`printf("%.5d", -42)\`${N}?`,
      options: ['5', '6', '3', '7'],
      bonne: 1,
      explication: `La précision compte les chiffres${N}: cinq chiffres, \`00042\`, plus le signe${N}: \`-00042\`, six caractères.`,
      revoir: 'precision',
    },
    {
      question: `Qu'écrit \`printf("%05d", -42)\`${N}?`,
      options: ['`-0042`', '`000-42`', '`-00042`', '`0-042`'],
      bonne: 0,
      explication: `Les zéros vont entre le signe et les chiffres, et le signe compte dans la largeur${N}: cinq caractères en tout.`,
      revoir: 'zero',
    },
    {
      question: `Qu'écrit \`printf("%5.0d", 0)\`${N}?`,
      options: ['`0` précédé de quatre espaces', 'Cinq zéros', 'Cinq espaces', 'Rien, retour 0'],
      bonne: 2,
      explication: `Avec une précision 0, la valeur 0 n'écrit rien${N}; la largeur s'applique quand même et complète avec cinq espaces. Le retour vaut 5.`,
      revoir: 'precision-zero',
    },
    {
      question: `Ton \`ft_printf("%-05d|", 42)\` compile sans avertissement. Pour écrire comme l'original, que doit-il écrire avant le \`|\`${N}?`,
      options: ['`00042`', '`42` précédé de trois espaces', '`42` suivi de trois zéros', '`42` suivi de trois espaces'],
      bonne: 3,
      explication: `«${N}If the 0 and - flags both appear, the 0 flag is ignored.${N}» \`%-05d\` écrit comme \`%-5d\`${N}: 42 à gauche, complété à droite par des espaces.`,
      revoir: 'zero-ignore',
    },
    {
      question: `Que dit \`man 3 printf\` du flag \`0\` avec \`%s\`${N}?`,
      options: ['Il complète la chaîne avec des zéros', 'Il est ignoré, comme avec -', 'Le comportement est indéfini', 'Il remplace la chaîne par des zéros'],
      bonne: 2,
      explication: `«${N}For other conversions, the behavior is undefined.${N}» La glibc et un Mac à puce Apple écrivent d'ailleurs deux choses différentes. Ce que fait ton \`ft_printf\` dans ce cas est un choix à justifier.`,
      revoir: 'hors-definition',
    },
  ],
  defi: `Ton correcteur te demande d'ajouter à ton \`ft_printf\` la largeur donnée par \`*\`${N}: \`%*d\` lit la largeur dans l'argument suivant, un \`int\`, avant la valeur. Ce n'est pas dans le bonus, c'est un test de ce que ton code accepte comme changement. Avant d'écrire une ligne, prédis \`printf("[%*d]", 6, 42)\` et \`printf("[%-*d]", 6, 42)\`, puis vérifie-les avec l'original. Montre-lui, sans IA, combien de fonctions tu as dû modifier, et que ton \`diff\` avec \`printf\` reste vide sur toutes les lignes de cette page.`,
  precedent: { slug: 'libftprintf-et-makefile', titre: 'libftprintf.a, la libft et le Makefile' },
  suivant: { slug: 'bonus-signes-et-diese', titre: `Bonus${N}: #, + et espace` },
}
