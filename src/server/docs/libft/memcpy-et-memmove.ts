// Page « memcpy, memmove et le chevauchement » : matiere dans docs/ressources/libft-carte.md, section 4, concept 6.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, clang 14, glibc 2.35, valgrind 3.18.1) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Le resultat de memcpy avec chevauchement est un comportement indefini : les regex le figent exprès, une derive doit casser le verificateur et faire relire la page.
// valgrind arm64 (« Source and destination overlap in memcpy ») vient du conteneur arm64 natif, pas du verificateur.
// Les citations de man viennent de manpages-dev 5.10 (Ubuntu 22.04).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const MEMMOVE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <string.h>

int	main(void)
{
	char	a[] = "0123456789";

	memmove(a + 2, a, 5);
	printf("%s\\n", a);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const SOURCE_DEUX = `cat > t.c <<'EOF'
#include <stdio.h>
#include <string.h>

int	main(void)
{
	char	a[] = "0123456789";
	char	b[] = "0123456789";

	memcpy(a + 2, a, 5);
	memmove(b + 2, b, 5);
	printf("%s %s\\n", a, b);
	return (0);
}
EOF`

const DEUX = `cd "$(mktemp -d)" && ${SOURCE_DEUX}
cc -Wall -Wextra -Werror t.c && ./a.out`

const CLANG = `cd "$(mktemp -d)" && ${SOURCE_DEUX}
clang -Wall -Wextra -Werror t.c && ./a.out`

const OPTIMISE = `cd "$(mktemp -d)" && ${SOURCE_DEUX}
cc -O2 -Wall -Wextra -Werror t.c`

const RESTRICT = `grep -A1 -E 'memcpy \\(void|memmove \\(void' /usr/include/string.h`

const VALGRIND = `cd "$(mktemp -d)" && ${SOURCE_DEUX}
cc -Wall -Wextra -Werror t.c && valgrind -q ./a.out`

const ASAN = `cd "$(mktemp -d)" && ${SOURCE_DEUX}
cc -Wall -Wextra -Werror -fsanitize=address t.c && ./a.out 2>&1 | head -2`

const AUTRE_SENS = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <string.h>

int	main(void)
{
	char	a[] = "0123456789";
	char	b[] = "0123456789";

	memcpy(a, a + 2, 5);
	memmove(b, b + 2, 5);
	printf("%s %s\\n", a, b);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out && clang -Wall -Wextra -Werror t.c && ./a.out`

export const memcpyEtMemmove: DocsPage = {
  projet: 'libft',
  slug: 'memcpy-et-memmove',
  titre: 'memcpy, memmove et le chevauchement',
  intro: `Après cette page, tu sauras repérer deux zones qui se chevauchent, ce que le man et le standard C promettent alors pour \`memcpy\` et pour \`memmove\`, et pourquoi comparer ton \`ft_memcpy\` à \`memcpy\` sur ce cas ne prouve rien.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'mem-et-str', titre: 'La famille mem* et la famille str*' },
  mans: ['man 3 memcpy', 'man 3 memmove'],
  comprendre: [
    { type: 'titre', id: 'chevauchement', texte: 'Deux zones qui se recouvrent' },
    {
      type: 'texte',
      texte: `\`memcpy\` et \`memmove\` ont le même prototype, d'après leur man${N}: \`void *memcpy(void *dest, const void *src, size_t n);\`, idem pour \`memmove\`. Les deux copient \`n\` octets de \`src\` vers \`dest\` et renvoient \`dest\`. Elles diffèrent sur un seul cas${N}: quand les deux zones partagent des octets.`,
    },
    {
      type: 'texte',
      texte: `Prends \`char a[] = "0123456789"\` et l'appel \`memcpy(a + 2, a, 5)\`. La source, ce sont les index 0 à 4 (\`01234\`). La destination, les index 2 à 6 (\`23456\`). Les index 2, 3 et 4 appartiennent aux deux${N}: ils doivent être **lus** comme source et **écrits** comme destination. Deux zones se chevauchent dès qu'un octet est dans les deux${N}; avec \`a + 5\` comme destination, elles se touchent sans se chevaucher.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Sur papier',
          texte: `Écris \`0123456789\` sur une ligne, avec l'index sous chaque chiffre. Recopie les 5 octets un par un, du premier au dernier${N}: \`a[2]\` reçoit \`a[0]\`, \`a[3]\` reçoit \`a[1]\`, puis \`a[4]\` reçoit \`a[2]\`. Avant cette troisième copie, que contient \`a[2]\`${N}? Termine les cinq copies et note la chaîne obtenue.`,
        },
        {
          titre: 'Ce que fait memmove',
          texte: `Le programme fait la même copie avec \`memmove\`. Les programmes de cette page s'écrivent dans un dossier vide créé par \`mktemp -d\`${N}: à la fin, \`cd -\` te ramène où tu étais.`,
          prediction: {
            id: 'memmove',
            terminal: 'bash',
            commande: MEMMOVE,
            placeholder: 'La chaîne après memmove',
            sortie: '0101234789',
            surligner: ['0101234789'],
            explication: `Les index 2 à 6 contiennent maintenant \`01234\`, les cinq octets que la source contenait **avant** l'appel. Sur papier, tu as sans doute obtenu \`0101010789\`${N}: \`a[2]\` avait déjà reçu \`0\` quand tu l'as lu comme source, et \`a[3]\` déjà reçu \`1\`. Un octet lu après avoir été écrasé, c'est tout le problème du chevauchement.`,
            verif: { commande: MEMMOVE, attendu: '(?<![\\s\\S])0101234789\\s*(?![\\s\\S])' },
          },
        },
      ],
    },

    { type: 'titre', id: 'regle', texte: 'Ce que promettent le man et le standard' },
    {
      type: 'texte',
      texte: `Le man de \`memcpy\` est court${N}: «${N}The memory areas must not overlap. Use memmove(3) if the memory areas do overlap.${N}» Ses NOTES précisent${N}: «${N}POSIX and the C standards are explicit that employing memcpy() with overlapping areas produces undefined behavior.${N}» Le standard ([N1570](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf), 7.24.2.1)${N}: «${N}If copying takes place between objects that overlap, the behavior is undefined.${N}»`,
    },
    {
      type: 'texte',
      texte: `Le man de \`memmove\`, lui${N}: «${N}The memory areas may overlap: copying takes place as though the bytes in src are first copied into a temporary array that does not overlap src or dest, and the bytes are then copied from the temporary array to dest.${N}» «${N}As though${N}», «${N}comme si${N}»${N}: le man décrit le **résultat**, celui de la copie à partir d'un instantané de la source. Il ne dit pas comment l'obtenir${N}; pour ta \`ft_memmove\`, c'est ton choix de conception, dans les règles du sujet.`,
    },
    {
      type: 'texte',
      texte: `Le programme fait la même copie avec les deux fonctions, \`memcpy\` sur \`a\` et \`memmove\` sur une copie \`b\`, puis affiche \`a\` et \`b\`. Devine.`,
    },
    {
      type: 'prediction',
      id: 'deux',
      terminal: 'bash',
      commande: DEUX,
      placeholder: 'a après memcpy, b après memmove',
      sortie: '0101234789 0101234789',
      surligner: ['0101234789 0101234789'],
      explication: `Ici, \`memcpy\` donne le même résultat que \`memmove\`. Ce n'est pas une promesse${N}: pour \`memcpy\`, ce cas est un **comportement indéfini**, et ce que tu vois n'est pas garanti. La glibc choisit sa version de \`memcpy\` selon le processeur${N}: au cluster, ou avec une autre version de la glibc, le résultat peut changer. La section suivante le montre sans changer de machine.`,
      verif: { commande: DEUX, attendu: '(?<![\\s\\S])0101234789 0101234789\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'indefini', texte: 'Indéfini, même source, autre résultat' },
    {
      type: 'texte',
      texte: `Le man de \`memcpy\` raconte, dans ses NOTES, ce que l'on risque à compter sur un résultat observé${N}: «${N}in glibc 2.13 a performance optimization of memcpy() on some platforms (including x86-64) included changing the order in which bytes were copied from src to dest. This change revealed breakages in a number of applications that performed copying with overlapping areas.${N}» Des programmes qui «${N}marchaient${N}» ont cassé à la mise à jour de la glibc, sans qu'on touche à leur code. Pas besoin d'attendre une mise à jour pour le voir${N}: compile le même fichier avec clang au lieu de gcc.`,
    },
    {
      type: 'prediction',
      id: 'clang',
      terminal: 'bash',
      commande: CLANG,
      placeholder: 'a après memcpy, b après memmove',
      sortie: '0101232789 0101234789',
      surligner: ['0101232789'],
      explication: `Même source, autre résultat pour \`memcpy\`${N}: \`0101232789\`. clang n'appelle pas la glibc ici${N}: comme la taille est une constante, il remplace l'appel par ses propres instructions. Elles copient d'abord 4 octets d'un coup (\`0123\` vers les index 2 à 5), puis relisent l'index 4, qui contient désormais \`2\`, et l'écrivent à l'index 6. Avec \`-fno-builtin\`, clang appelle vraiment \`memcpy\` de la glibc, et la ligne redevient \`0101234789 0101234789\`. Les deux compilateurs ont raison${N}: ce cas n'a pas de bonne réponse. \`memmove\`, lui, donne \`0101234789\` dans tous les cas. Ton \`cc\` est peut-être clang${N}: \`cc --version\` te le dit.`,
      verif: { commande: CLANG, attendu: '(?<![\\s\\S])0101232789 0101234789\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Le compilateur peut aussi le voir. Dès que l'on optimise (\`-O1\`, \`-O2\`…), gcc analyse davantage le code${N}: quand les adresses et la taille sont connues à la compilation, il repère le chevauchement. Que devient la compilation avec les flags du sujet${N}?`,
    },
    {
      type: 'prediction',
      id: 'optimise',
      terminal: 'bash',
      commande: OPTIMISE,
      placeholder: 'Compile, ou pas, et pourquoi',
      sortie: `In file included from /usr/include/string.h:535,
                 from t.c:2:
In function 'memcpy',
    inlined from 'main' at t.c:9:2:
/usr/include/x86_64-linux-gnu/bits/string_fortified.h:29:10: error: '__builtin_memcpy' accessing 5 bytes at offsets 2 and 0 overlaps 3 bytes at offset 2 [-Werror=restrict]
   29 |   return __builtin___memcpy_chk (__dest, __src, __len,
      |          ^~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
   30 |                                  __glibc_objsize0 (__dest));
      |                                  ~~~~~~~~~~~~~~~~~~~~~~~~~~
cc1: all warnings being treated as errors`,
      surligner: ['overlaps 3 bytes at offset 2', '-Werror=restrict'],
      explication: `\`-Wall\` contient \`-Wrestrict\`, et \`-Werror\` en fait une erreur${N}: «${N}accessing 5 bytes at offsets 2 and 0 overlaps 3 bytes${N}», les index 2, 3 et 4. Le message passe par \`string_fortified.h\` parce qu'Ubuntu active \`_FORTIFY_SOURCE\` dès que l'on optimise${N}; sans lui (\`-U_FORTIFY_SOURCE\`), gcc signale la même chose à la ligne 9 de \`t.c\`. Sans \`-Werror\`, le programme compile et affiche \`0101232789\`, comme avec clang. N'en tire pas de règle${N}: gcc ne le signale que dès que l'on optimise (\`-O1\`, \`-O2\`…)${N}; sans optimisation (\`-O0\`, le défaut), il ne dit rien, clang non plus, même avec \`-O2\`, et dès que la taille ou les adresses dépendent des données, aucun compilateur ne peut le savoir.`,
      verif: { commande: OPTIMISE, attendu: `overlaps 3 bytes at offset 2 \\[-Werror=restrict\\]\\n[\\s\\S]*cc1: all warnings being treated as errors` },
    },

    { type: 'titre', id: 'restrict', texte: 'restrict, la promesse écrite dans le prototype' },
    {
      type: 'texte',
      texte: `Pourquoi \`-Wrestrict\`${N}? Le nom vient d'un mot-clé du C99 que l'on trouve dans l'en-tête de la glibc. Devine lequel des deux prototypes le porte.`,
    },
    {
      type: 'prediction',
      id: 'prototypes',
      terminal: 'bash',
      commande: RESTRICT,
      placeholder: `restrict sur memcpy, sur memmove, sur les deux${N}?`,
      sortie: `extern void *memcpy (void *__restrict __dest, const void *__restrict __src,
\t\t     size_t __n) __THROW __nonnull ((1, 2));
--
extern void *memmove (void *__dest, const void *__src, size_t __n)
     __THROW __nonnull ((1, 2));`,
      surligner: ['__restrict __dest', '__restrict __src', 'memmove (void *__dest'],
      explication: `Seul \`memcpy\` porte \`__restrict\` (\`__restrict\` est l'orthographe de la glibc, qui marche aussi hors C99). Un pointeur \`restrict\` est une **promesse** faite au compilateur${N}: pendant l'appel, les octets qu'on modifie à travers lui ne sont lus ou écrits par aucun autre pointeur. Pour \`memcpy\`, cela veut dire${N}: \`dest\` et \`src\` ne se chevauchent pas. C'est la même promesse que celle sur laquelle clang s'appuie quand il remplace l'appel${N}: il connaît \`memcpy\` et la règle du standard, avec ou sans ce mot dans l'en-tête (avec \`-fno-builtin\`, l'en-tête garde \`__restrict\` et le résultat redevient \`0101234789\`). \`memmove\` ne fait pas cette promesse. Le détail est sur [cppreference](https://en.cppreference.com/w/c/language/restrict). Sous macOS, l'en-tête est celui d'Apple et la sortie diffère${N}: lance-la au cluster.`,
      verif: { commande: RESTRICT, attendu: '(?<![\\s\\S])extern void \\*memcpy \\(void \\*__restrict __dest, const void \\*__restrict __src,\\n\\s+size_t __n\\)[^\\n]*\\n--\\nextern void \\*memmove \\(void \\*__dest, const void \\*__src, size_t __n\\)\\n[^\\n]*\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Le sujet interdit d'écrire ce mot-clé${N}: «${N}Some of the function prototypes you need to reimplement use the 'restrict' qualifier. This keyword is part of the C99 standard. Therefore, it is forbidden to include it in your own prototypes and to compile your code with the -std=c99 flag.${N}» Ton \`ft_memcpy\` n'a donc pas \`restrict\`, mais la règle du man reste${N}: un appel avec chevauchement est un comportement indéfini, et ce que ta fonction en fait n'a pas à ressembler à ce que fait \`memcpy\`.`,
    },

    { type: 'titre', id: 'detecter', texte: `Le voir à l'exécution` },
    {
      type: 'texte',
      texte: `valgrind sait signaler un \`memcpy\` qui se chevauche. Sur le programme à deux fonctions compilé sans optimisation, devine ce qu'il affiche avec \`-q\`, qui ne garde que les erreurs.`,
    },
    {
      type: 'prediction',
      id: 'valgrind',
      terminal: 'bash',
      commande: VALGRIND,
      placeholder: 'La sortie du programme, et une erreur de valgrind ou pas',
      sortie: '0101234789 0101234789',
      surligner: ['0101234789 0101234789'],
      explication: `Rien de plus que le programme, sur x86_64${N}; et sa première chaîne reste un résultat non garanti. valgrind 3.18 ne vérifie le chevauchement que dans les versions de \`memcpy\` qu'il reconnaît comme telles. Ici, la glibc a choisi pour le processeur une version que valgrind traite comme \`memmove\`, sans vérification. Sur une machine Linux arm64, le même programme fait écrire à valgrind «${N}Source and destination overlap in memcpy(…)${N}». Ne compte pas sur lui pour ce cas.`,
      verif: { commande: VALGRIND, attendu: '(?<![\\s\\S])0101234789 0101234789\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `AddressSanitizer, activé par \`-fsanitize=address\`, remplace \`memcpy\` par une version qui vérifie les deux zones avant de copier. Il arrête le programme à la première erreur. On ne garde que les deux premières lignes de son rapport.`,
    },
    {
      type: 'prediction',
      id: 'asan',
      terminal: 'bash',
      commande: ASAN,
      placeholder: `Le programme affiche-t-il ses deux chaînes${N}?`,
      sortie: `=================================================================
==19==ERROR: AddressSanitizer: memcpy-param-overlap: memory ranges [0x7ffffffc3a32,0x7ffffffc3a37) and [0x7ffffffc3a30, 0x7ffffffc3a35) overlap`,
      surligner: ['memcpy-param-overlap'],
      explication: `Le programme s'arrête dans \`memcpy\`, avant le \`printf\`. Les deux plages font 5 octets et commencent à 2 octets d'écart${N}: \`dest\` = \`src\` + 2. Les adresses et le numéro entre \`==\` changent d'un lancement à l'autre. AddressSanitizer marche aussi avec clang, et sous macOS, où valgrind ne tourne pas sur les versions récentes. Il ne voit que les appels que ton programme fait vraiment${N}: un test qui ne passe jamais par le cas qui chevauche ne le déclenche pas.`,
      verif: { commande: ASAN, attendu: '(?<![\\s\\S])=+\\n==\\d+==ERROR: AddressSanitizer: memcpy-param-overlap: memory ranges \\[0x[0-9a-f]+,0x[0-9a-f]+\\) and \\[0x[0-9a-f]+, 0x[0-9a-f]+\\) overlap\\s*(?![\\s\\S])' },
    },
  ],
  essaie: [
    { type: 'titre', id: 'autre-sens', texte: 'La destination avant la source' },
    {
      type: 'texte',
      texte: `Cette fois, la destination commence **avant** la source${N}: \`memcpy(a, a + 2, 5)\` lit les index 2 à 6 et écrit les index 0 à 4. Les index 2, 3 et 4 sont encore dans les deux zones. Le programme est compilé avec gcc, puis avec clang. Devine les deux lignes.`,
    },
    {
      type: 'prediction',
      id: 'destination-avant',
      terminal: 'bash',
      commande: AUTRE_SENS,
      placeholder: 'a après memcpy, b après memmove, avec gcc puis clang',
      sortie: '2345656789 2345656789\n2345656789 2345656789',
      surligner: ['2345656789 2345656789'],
      explication: `Les index 0 à 4 contiennent \`23456\`, avec les deux fonctions et les deux compilateurs. Rien n'a changé pour autant${N}: les zones se chevauchent, l'appel à \`memcpy\` reste un comportement indéfini, et un autre compilateur, une autre option ou une autre glibc peut répondre autrement. Avant de passer à la suite, reprends ton papier${N}: pourquoi, à ton avis, clang a-t-il cassé le premier cas et pas celui-ci${N}? Réponds avec les index lus et écrits, pas avec du code.`,
      verif: { commande: AUTRE_SENS, attendu: '(?<![\\s\\S])2345656789 2345656789\\n2345656789 2345656789\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'tes-tests', texte: 'Tes tests' },
    {
      type: 'texte',
      texte: `Pour \`ft_memmove\`, compare à \`memmove\`, jamais à \`memcpy\`. Couvre la destination après la source, la destination avant la source, des zones qui se touchent sans se chevaucher, \`dest\` égal à \`src\`, \`n\` = 0, et vérifie la valeur de retour. Le [libftTester de Tripouille](https://github.com/Tripouille/libftTester) teste \`memmove\` dans les deux sens. Pour \`ft_memcpy\`, compare à \`memcpy\` uniquement sur des zones qui ne se chevauchent pas${N}: sur les autres, aucun résultat n'est attendu. Compile tes tests avec \`-fsanitize=address\` pour qu'un \`memcpy\` qui chevauche, dans ton code de test ou ailleurs, s'arrête au lieu de passer en silence.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** Dans \`man 3 memcpy\`, lis la section NOTES jusqu'au bout${N}: après l'histoire de la glibc 2.13, elle explique ce que la 2.14 a fait pour les anciens programmes. Dans \`man 3 memmove\`, relis la DESCRIPTION et la phrase «${N}as though${N}». Les deux pages sont sur man7.org${N}: [memcpy(3)](https://man7.org/linux/man-pages/man3/memcpy.3.html), [memmove(3)](https://man7.org/linux/man-pages/man3/memmove.3.html). Ce que le standard appelle un comportement indéfini est décrit sur [cppreference](https://en.cppreference.com/w/c/language/behavior).`,
    },
  ],
  verifie: [
    {
      question: `Avec \`char a[10]\`, lequel de ces appels fait se chevaucher la source et la destination${N}?`,
      options: ['memcpy(a + 5, a, 5)', 'memcpy(a + 4, a, 5)', 'memcpy(a, a + 5, 5)'],
      bonne: 1,
      explication: `La source couvre les index 0 à 4, la destination les index 4 à 8${N}: l'index 4 est dans les deux. Avec un écart de 5, les zones se touchent sans partager d'octet.`,
      revoir: 'chevauchement',
    },
    {
      question: `Que contient \`a\` après \`char a[] = "0123456789"; memmove(a + 2, a, 5);\`${N}?`,
      options: ['"0101010789"', `On ne peut pas savoir${N}: c'est un comportement indéfini`, '"0101234789"'],
      bonne: 2,
      explication: `\`memmove\` copie «${N}as though${N}» la source passait par un tableau temporaire${N}: les index 2 à 6 reçoivent \`01234\`, l'état de la source avant l'appel. \`0101010789\` est ce que donne une copie octet par octet qui lit des octets déjà écrasés.`,
      revoir: 'regle',
    },
    {
      question: `Sur ta machine, \`memcpy\` avec chevauchement donne le même résultat que \`memmove\`. Que doit faire ton \`ft_memcpy\` dans ce cas${N}?`,
      options: [`Rien de précis${N}: le cas est indéfini`, 'Donner le même résultat que memcpy', 'Renvoyer NULL'],
      bonne: 0,
      explication: `Le man et le standard le disent indéfini. clang donne déjà un autre résultat que gcc sur le même source${N}: il n'y a pas de résultat à imiter.`,
      revoir: 'indefini',
    },
    {
      question: `Dans \`/usr/include/string.h\`, que promet le \`__restrict\` des paramètres de \`memcpy\`${N}?`,
      options: ['Que les pointeurs ne sont pas NULL', 'Que n est plus grand que 0', `Que les zones ne se chevauchent pas`],
      bonne: 2,
      explication: `Un pointeur \`restrict\` promet qu'aucun autre pointeur n'accède aux octets qu'on modifie à travers lui pendant l'appel. \`memmove\` n'a pas de \`restrict\`. (Le non-NULL, c'est l'attribut \`__nonnull\` de la ligne suivante.)`,
      revoir: 'restrict',
    },
    {
      question: `Sur x86_64, quelle option a fait signaler le \`memcpy\` qui chevauche, sans optimisation, à l'exécution${N}?`,
      options: ['-Wall -Wextra -Werror', '-fsanitize=address', '-fno-builtin'],
      bonne: 1,
      explication: `AddressSanitizer vérifie les deux zones à chaque appel et arrête le programme avec \`memcpy-param-overlap\`. Les flags du sujet ne disent rien sans optimisation (\`-O0\`, le défaut), et \`-fno-builtin\` change seulement qui fait la copie.`,
      revoir: 'detecter',
    },
  ],
  defi: `Une fois ta libft écrite, ton correcteur te demande une fonction de plus${N}: \`ft_bcopy\`, avec le prototype de \`bcopy\` (\`man 3 bcopy\`, déclarée dans \`<strings.h>\`). Avant d'écrire, lis son man et réponds${N}: dans quel ordre sont ses arguments, que renvoie-t-elle, et que promet-elle quand les zones se chevauchent${N}? Fais-le sans IA, dans un fichier à part. Compare-la ensuite à l'original, avec la destination après la source, puis avant, et compile ce test avec \`-fsanitize=address\`. Enfin, supprime ce fichier${N}: le sujet interdit de rendre des fichiers qui ne servent pas.`,
  precedent: { slug: 'mem-et-str', titre: 'La famille mem* et la famille str*' },
  suivant: { slug: 'strlcpy-et-strlcat', titre: `Copie bornée${N}: strlcpy et strlcat` },
}
