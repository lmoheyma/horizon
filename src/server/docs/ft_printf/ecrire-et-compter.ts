// Page « Écrire avec write et compter » : matiere dans docs/ressources/ft_printf-carte.md, concept 4, §2.3, §5.4 et §5.5.
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Dans le banc, stdout est un pipe (tampon complet) : chaque prediction qui melange printf et write dit son cas, et le terminal passe par `script -qc`.
// Les citations de man viennent de manpages-dev 5.10-1ubuntu1 (Ubuntu 22.04), extrait au banc avec `apt-get download manpages-dev`.
// Decision de l'auteur (carte §5.4) : le tampon interne vide a chaque appel reste ouvert, la page ne tranche pas.
import type { DocsPage } from '../../../partage/docs.js'

const N = '\u00a0' // espace insecable avant : ; ? ! » et apres «

const CINQ_RETOURS = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	int	r[5];

	r[0] = printf("abc");
	r[1] = printf("%c", '\\0');
	r[2] = printf("%s", "");
	r[3] = printf("%%");
	r[4] = printf("");
	dprintf(2, "%d %d %d %d %d\\n", r[0], r[1], r[2], r[3], r[4]);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -Wno-format-zero-length t.c && ./a.out > /dev/null`

const ORDRE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <unistd.h>

int	main(void)
{
	printf("1-printf ");
	write(1, "2-write ", 8);
	printf("3-printf\\n");
	write(1, "4-write\\n", 8);
	printf("5-printf ");
	write(1, "6-write\\n", 8);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c`
const ORDRE_PIPE = `${ORDRE} && ./a.out | cat`
const ORDRE_TERMINAL = `${ORDRE} && script -qc ./a.out /dev/null | tr -d '\\r'`
const ORDRE_SANS_TAMPON = `${ORDRE} && stdbuf -o0 ./a.out | cat`

const OCTET_NUL = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	int	r;

	r = printf("A%cB", '\\0');
	printf(" %d\\n", r);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out | od -c`

const FERME = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <errno.h>
#include <stdio.h>
#include <string.h>
#include <unistd.h>

int	main(int argc, char **argv)
{
	int	r;

	(void)argv;
	if (argc > 1)
		setbuf(stdout, NULL);
	errno = 0;
	r = printf("abc");
	dprintf(2, "printf -> %d (%s)\\n", r, strerror(errno));
	errno = 0;
	r = fflush(stdout);
	dprintf(2, "fflush -> %d (%s)\\n", r, strerror(errno));
	errno = 0;
	r = write(1, "abc", 3);
	dprintf(2, "write  -> %d (%s)\\n", r, strerror(errno));
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c`
const FERME_TAMPON = `${FERME} && ./a.out >&-`
const FERME_SANS_TAMPON = `${FERME} && ./a.out sans-tampon >&-`

export const ecrireEtCompter: DocsPage = {
  projet: 'ft_printf',
  slug: 'ecrire-et-compter',
  titre: 'Écrire avec write et compter',
  intro: `Après cette page, tu sauras ce que compte exactement la valeur de retour de \`printf\`, pourquoi l'original n'écrit pas quand tu crois, ce que le sujet veut dire par «${N}buffer management${N}», et ce qui se passe quand l'écriture échoue.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  mans: ['man 3 printf', 'man 2 write', 'man 3 setbuf'],
  comprendre: [
    { type: 'titre', id: 'compter', texte: 'Le retour compte des octets' },
    {
      type: 'texte',
      texte: `La [Vue d'ensemble](/comprendre/ft_printf/vue-ensemble) a montré que \`printf("abc")\` renvoie 3 et que \`printf("%d%%%s", 42, "zz")\` renvoie 5. La section RETURN VALUE de \`man 3 printf\` (5.10, celle d'Ubuntu 22.04) le dit ainsi${N}: «${N}Upon successful return, these functions return the number of characters printed (excluding the null byte used to end output to strings).${N}» Un «${N}character${N}» est ici un \`char\`, donc un octet. La parenthèse concerne \`sprintf\` et \`snprintf\`, qui écrivent dans une chaîne et la terminent par un \`'\\0'\` qu'ils ne comptent pas. \`printf\` n'écrit pas de chaîne C${N}: il produit des octets destinés au fd 1, et chacun compte, **même un octet nul**.`,
    },
    {
      type: 'texte',
      texte: `Le programme suivant range cinq retours, puis les affiche sur le fd 2. Le texte de \`printf\` part dans \`/dev/null\`${N}: seuls les retours restent à l'écran. Un détail${N}: gcc refuse \`printf("")\` sous \`-Wall\` («${N}zero-length gnu_printf format string${N}», option \`-Wformat-zero-length\`)${N}; la commande coupe **cet avertissement-là** avec \`-Wno-format-zero-length\`, et garde tous les autres. clang, lui, ne dit rien.`,
    },
    {
      type: 'prediction',
      id: 'cinq-retours',
      terminal: 'bash',
      commande: CINQ_RETOURS,
      placeholder: `Les cinq retours, dans l'ordre`,
      sortie: '3 1 0 1 0',
      surligner: ['1 0 1 0'],
      explication: `\`"abc"\`${N}: 3 octets. \`%c\` de \`'\\0'\`${N}: **1**, l'octet nul est écrit et compté. \`%s\` de \`""\`${N}: 0, la chaîne est vide. \`%%\`${N}: 1, un seul \`%\` écrit. \`""\`${N}: 0. Le retour ne compte ni les arguments, ni les conversions, ni les \`%\` du format${N}: seulement ce qui sort.`,
      verif: { commande: CINQ_RETOURS, attendu: '(?<![\\s\\S])3 1 0 1 0\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `\`%c\` de \`'\\0'\` est le cas qui trahit un code qui traite le caractère comme une **chaîne C**${N}: une chaîne s'arrête au premier \`'\\0'\`, donc rien ne sort et le retour vaut 0 au lieu de 1. Le [printfTester de Tripouille](https://github.com/Tripouille/printfTester) compare les sorties comme des chaînes${N}: il ne voit pas l'octet manquant, seul le retour le trahit. [Francinette](https://github.com/xicodomingues/francinette) compare octet par octet. Et la copie publique de la feuille de correction refait tous les tests en vérifiant le retour, dans son bloc «${N}Soyons fous${N}».`,
    },

    { type: 'titre', id: 'write', texte: 'write envoie tout de suite' },
    {
      type: 'texte',
      texte: `Parmi les fonctions autorisées, une seule écrit${N}: \`write\`. Tu la connais depuis libft${N}: elle envoie les octets d'un tampon vers un fd et renvoie leur nombre, ou -1 avec \`errno\`. La page [File descriptors et write](/comprendre/libft/file-descriptors-et-write) cite son man et ses erreurs${N}; elle n'est pas répétée ici. Ce qui compte pour cette page${N}: \`write\` est un **appel système**. Elle ne garde rien en mémoire, les octets partent quand tu l'appelles. \`printf\`, lui, ne fonctionne pas ainsi.`,
    },

    { type: 'titre', id: 'tampon', texte: "Le tampon de l'original" },
    {
      type: 'texte',
      texte: `\`printf\` appartient à stdio, qui range le texte dans un **tampon** (buffer) et l'envoie plus tard, d'un seul \`write\`. \`man 3 setbuf\` décrit trois modes${N}: «${N}When an output stream is unbuffered, information appears on the destination file or terminal as soon as written; when it is block buffered many characters are saved up and written as a block; when it is line buffered characters are saved up until a newline is output or input is read from any stream attached to a terminal device (typically stdin).${N}» Vers un terminal, stdout est line buffered${N}; vers un pipe ou un fichier, block buffered. La page libft [File descriptors et write](/comprendre/libft/file-descriptors-et-write) le montre sur trois lettres${N}; voici six messages, et trois façons de lancer le même programme.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Vers un pipe',
          texte: `Le programme alterne \`printf\` et \`write\`, numérotés dans l'ordre du code. Sa sortie passe par un pipe vers \`cat\`, comme quand un tester la capture. stdout est donc **block buffered**.`,
          prediction: {
            id: 'ordre-pipe',
            terminal: 'bash',
            commande: ORDRE_PIPE,
            placeholder: 'Les six messages, dans leur ordre de sortie',
            sortie: '2-write 4-write\n6-write\n1-printf 3-printf\n5-printf ',
            surligner: ['2-write 4-write\n6-write'],
            explication: `Les trois \`write\` sortent d'abord, dans l'ordre. Le texte des trois \`printf\` attend dans le tampon, même après le \`\\n\` de \`3-printf\`${N}: vers un pipe, le \`\\n\` ne vide rien. Il ne part qu'à la fin du programme, quand \`exit\` vide le tampon. \`5-printf \` n'a pas de \`\\n\`${N}: ton invite de commande s'affiche juste derrière.`,
            verif: { commande: ORDRE_PIPE, attendu: '(?<![\\s\\S])2-write 4-write\\n6-write\\n1-printf 3-printf\\n5-printf\\s*(?![\\s\\S])' },
          },
        },
        {
          titre: 'Vers un terminal',
          texte: `Le même programme, lancé dans un terminal${N}: stdout est **line buffered**. Le banc n'a pas de terminal, alors \`script -qc ./a.out /dev/null\` en crée un (un pseudo-terminal), et \`tr -d '\\r'\` retire les retours chariot qu'il ajoute. Chez toi, \`./a.out\` suffit${N}; sous macOS, \`script\` s'écrit \`script -q /dev/null ./a.out\`.`,
          prediction: {
            id: 'ordre-terminal',
            terminal: 'bash',
            commande: ORDRE_TERMINAL,
            placeholder: 'Et dans un terminal',
            sortie: '2-write 1-printf 3-printf\n4-write\n6-write\n5-printf',
            surligner: ['2-write 1-printf', '6-write\n5-printf'],
            explication: `\`2-write\` passe devant \`1-printf \`, qui attend un \`\\n\`. Le \`\\n\` de \`3-printf\` vide le tampon${N}: \`1-printf 3-printf\` sort d'un coup. Puis \`4-write\`, puis \`6-write\` passe devant \`5-printf \`, qui n'a pas de \`\\n\` et ne sort qu'à la fin. Le même binaire, deux ordres différents${N}: seule la destination de stdout a changé.`,
            verif: { commande: ORDRE_TERMINAL, attendu: '(?<![\\s\\S])2-write 1-printf 3-printf\\n4-write\\n6-write\\n5-printf\\s*(?![\\s\\S])' },
          },
        },
        {
          titre: 'Sans tampon',
          texte: `\`stdbuf -o0\` lance le programme avec un stdout **unbuffered**, sans le recompiler. La sortie repasse par un pipe.`,
          prediction: {
            id: 'ordre-sans-tampon',
            terminal: 'bash',
            commande: ORDRE_SANS_TAMPON,
            placeholder: 'Et sans tampon',
            sortie: '1-printf 2-write 3-printf\n4-write\n5-printf 6-write',
            surligner: ['1-printf 2-write 3-printf'],
            explication: `L'ordre du code. Sans tampon, chaque \`printf\` écrit avant de rendre la main, comme \`write\`. Le pipe n'y change plus rien.`,
            verif: { commande: ORDRE_SANS_TAMPON, attendu: '(?<![\\s\\S])1-printf 2-write 3-printf\\n4-write\\n5-printf 6-write\\s*(?![\\s\\S])' },
          },
        },
      ],
    },
    {
      type: 'texte',
      texte: `Deux conséquences pour tes tests. Si ton \`main\` appelle \`printf\` puis \`ft_printf\` sur le même stdout, et que tu lis le résultat dans un pipe ou un fichier, l'ordre peut mentir${N}: appelle \`fflush(stdout)\` entre les deux, ou sépare les sorties. Et le printfTester de Tripouille appelle \`setbuf(stdout, NULL)\`${N}: son \`printf\` de référence tourne **sans tampon**, comme dans la troisième étape.`,
    },

    { type: 'titre', id: 'sujet-tampon', texte: `«${N}Do not implement the buffer management${N}»` },
    {
      type: 'texte',
      texte: `Le sujet 12.1 le dit en une phrase${N}: «${N}Do not implement the buffer management of the original printf().${N}» Le «${N}buffer management${N}» de l'original, c'est ce que tu viens de voir${N}: un tampon que stdio garde, qu'il vide à un \`\\n\` vers un terminal, quand il est plein, au \`fflush\` ou à la fin du programme, et dont le mode dépend de la destination. Ton \`ft_printf\` ne reproduit pas ce mécanisme.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Une question revient${N}: un tampon **interne à un appel**, rempli pendant \`ft_printf\` et vidé avec \`write\` avant que la fonction rende la main, tombe-t-il sous cette phrase${N}? Le sujet ne le dit pas. C'est une interprétation qui se discute en soutenance, et cette page ne la tranche pas. Quel que soit ton choix, prépare-toi à dire comment tu as lu la phrase, et pourquoi. Ton README doit de toute façon justifier «${N}the chosen algorithm and data structure${N}».`,
    },

    { type: 'titre', id: 'echec', texte: "Quand l'écriture échoue" },
    {
      type: 'texte',
      texte: `Si stdout est fermé (\`./a.out >&-\` dans le shell) ou plein (\`> /dev/full\`), \`write\` renvoie -1 avec \`errno\` à \`EBADF\` ou \`ENOSPC\`. Et \`printf\`${N}? Tout dépend de son tampon, et tu le mesures dans l'onglet Essaie${N}:
- **avec tampon**, \`printf("abc")\` range \`abc\` en mémoire et renvoie **3**${N}: rien n'a été écrit, donc rien n'a échoué. L'erreur arrive plus tard, au \`fflush\`, qui renvoie -1${N};
- **sans tampon** (\`setbuf(stdout, NULL)\`), \`printf("abc")\` écrit pendant l'appel, voit l'échec, et renvoie **-1**.

L'original donne donc deux réponses pour le même appel, selon son tampon. Sans le tampon de stdio, ton \`ft_printf\` écrit pendant l'appel${N}: c'est du second cas qu'il se rapproche.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Que doit renvoyer \`ft_printf\` quand un \`write\` échoue${N}? Le sujet ne le dit pas. \`man 3 printf\` (5.10) dit «${N}If an output error is encountered, a negative value is returned.${N}»${N}; -1 en est la lecture naturelle, et le mode \`--strict\` de Francinette fait échouer chaque \`write\` tour à tour en exigeant -1. C'est une **convention de tester**, cohérente avec le man, pas une règle du sujet${N}: le \`printf\` bufferisé renvoie 3 dans le même cas. Ce que tu renvoies est un choix, à justifier en soutenance.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'octet-nul', texte: "Voir l'octet nul" },
    {
      type: 'texte',
      texte: `Ton terminal n'affiche rien pour un octet nul. \`od -c\` affiche chaque octet reçu, un par colonne, et écrit \`\\0\` pour l'octet nul et \`\\n\` pour la fin de ligne. Le programme écrit \`A\`, \`%c\` de \`'\\0'\`, \`B\`, puis le retour de ce premier \`printf\`. Tout passe par le même \`printf\`, donc l'ordre ne bouge pas. Comme les autres, il s'écrit dans un dossier vide créé par \`mktemp -d\`${N}: \`cd -\` te ramène ensuite où tu étais.`,
    },
    {
      type: 'prediction',
      id: 'od-c',
      terminal: 'bash',
      commande: OCTET_NUL,
      placeholder: `Les octets que montre od -c, et le retour`,
      sortie: '0000000   A  \\0   B       3  \\n\n0000006',
      surligner: ['\\0', '3'],
      explication: `Trois octets pour \`"A%cB"\`${N}: \`A\`, \`\\0\`, \`B\`, et un retour de 3. Puis l'espace, le \`3\` et le \`\\n\` du second \`printf\`. Le \`0000006\` de la dernière ligne est le nombre total d'octets reçus par \`od\`, en octal. Fais le même test avec ton \`ft_printf\`${N}: sans \`od -c\`, tu ne saurais pas si l'octet nul est sorti.`,
      verif: { commande: OCTET_NUL, attendu: '(?<![\\s\\S])0000000\\s+A\\s+\\\\0\\s+B\\s+3\\s+\\\\n\\n0000006\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'stdout-ferme', texte: 'stdout fermé' },
    {
      type: 'texte',
      texte: `\`>&-\` demande au shell de **fermer** le fd 1 avant de lancer le programme. Celui-ci appelle \`printf("abc")\`, puis \`fflush(stdout)\`, puis \`write(1, "abc", 3)\`, et note chaque retour sur le fd 2, resté ouvert. Avec un argument, il appelle d'abord \`setbuf(stdout, NULL)\`${N}: «${N}setbuf(stream, NULL)${N}» équivaut, dit \`man 3 setbuf\`, à mettre le flux en \`_IONBF\`, sans tampon. Les retours n'ont rien d'aléatoire${N}: prédis-les.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Avec le tampon',
          texte: `Sans argument${N}: stdout garde son tampon.`,
          prediction: {
            id: 'ferme-tampon',
            terminal: 'bash',
            commande: FERME_TAMPON,
            placeholder: 'Les trois retours',
            sortie: 'printf -> 3 (Success)\nfflush -> -1 (Bad file descriptor)\nwrite  -> -1 (Bad file descriptor)',
            surligner: ['printf -> 3', 'fflush -> -1'],
            explication: `\`printf\` renvoie 3${N}: il a rangé \`abc\` dans le tampon, sans rien écrire. L'échec n'apparaît qu'au \`fflush\`, qui tente le vrai \`write\`${N}: -1, \`EBADF\` («${N}Bad file descriptor${N}»). Le \`write\` direct échoue tout de suite. Avec \`> /dev/full\` à la place de \`>&-\`, on obtient les mêmes retours, avec «${N}No space left on device${N}».`,
            verif: { commande: FERME_TAMPON, attendu: '(?<![\\s\\S])printf -> 3 \\(Success\\)\\nfflush -> -1 \\(Bad file descriptor\\)\\nwrite  -> -1 \\(Bad file descriptor\\)\\s*(?![\\s\\S])' },
          },
        },
        {
          titre: 'Sans tampon',
          texte: `Avec un argument${N}: \`setbuf(stdout, NULL)\` avant le premier \`printf\`.`,
          prediction: {
            id: 'ferme-sans-tampon',
            terminal: 'bash',
            commande: FERME_SANS_TAMPON,
            placeholder: 'Les trois retours, maintenant',
            sortie: 'printf -> -1 (Bad file descriptor)\nfflush -> 0 (Success)\nwrite  -> -1 (Bad file descriptor)',
            surligner: ['printf -> -1'],
            explication: `\`printf\` écrit pendant l'appel, voit l'échec et renvoie -1. \`fflush\` n'a plus rien à vider${N}: 0. Lance ton \`ft_printf\` de la même façon (\`>&-\`, puis \`> /dev/full\`) et regarde ce qu'il renvoie${N}: c'est cette valeur que tu devras justifier.`,
            verif: { commande: FERME_SANS_TAMPON, attendu: '(?<![\\s\\S])printf -> -1 \\(Bad file descriptor\\)\\nfflush -> 0 \\(Success\\)\\nwrite  -> -1 \\(Bad file descriptor\\)\\s*(?![\\s\\S])' },
          },
        },
      ],
    },
  ],
  verifie: [
    {
      question: `Que renvoie \`printf("%c", '\\0')\`${N}?`,
      options: ['0', '1', '-1', '2'],
      bonne: 1,
      explication: `L'octet nul est écrit et compté${N}: 1. Un code qui traite le caractère comme une chaîne C n'écrit rien et renvoie 0${N}; Tripouille ne voit pas l'octet manquant, mais il voit le retour.`,
      revoir: 'compter',
    },
    {
      question: `stdout est fermé (\`>&-\`) et garde son tampon par défaut. Que renvoie \`printf("abc")\`${N}?`,
      options: [
        `3${N}: le texte attend dans le tampon, rien n'est encore écrit`,
        `-1${N}: le fd 1 est fermé, l'écriture échoue tout de suite`,
        `0${N}: aucun octet n'a pu atteindre le fd 1`,
        `Rien${N}: le programme s'arrête sur un signal au premier octet`,
      ],
      bonne: 0,
      explication: `Avec tampon, \`printf\` n'écrit rien pendant l'appel${N}: il renvoie 3, et c'est le \`fflush\` (ou la fin du programme) qui échoue. Sans tampon, il aurait renvoyé -1.`,
      revoir: 'echec',
    },
    {
      question: `La sortie passe par un pipe. Qu'affiche \`printf("1 "); write(1, "2 ", 2);\`${N}?`,
      options: ['`1 2 `', '`1 ` seulement', '`2 1 `', '`2 ` seulement'],
      bonne: 2,
      explication: `Vers un pipe, stdout est block buffered${N}: \`1 \` attend dans le tampon jusqu'à la fin du programme, \`2 \` part tout de suite avec \`write\`. Dans un terminal, ce serait aussi \`2 1 \`, faute de \`\\n\`.`,
      revoir: 'tampon',
    },
    {
      question: `Que dit le sujet de la valeur que doit renvoyer \`ft_printf\` quand un \`write\` échoue${N}?`,
      options: [
        `Il exige -1${N}: la valeur d'erreur de \`write\``,
        `Il exige 0${N}: aucun caractère n'est passé`,
        `Il exige le nombre d'octets écrits avant l'échec`,
        `Rien${N}: -1 est une convention de tester`,
      ],
      bonne: 3,
      explication: `Le sujet n'en parle pas. Le man dit «${N}a negative value${N}», Francinette \`--strict\` exige -1, et le \`printf\` bufferisé renvoie 3 dans le même cas. Ton choix se justifie en soutenance.`,
      revoir: 'echec',
    },
  ],
  defi: `Ton correcteur te demande que \`ft_printf\` s'arrête dès qu'un \`write\` échoue, sans rien écrire de plus, et renvoie -1. Fais-le dans ton ft_printf, sans IA, puis teste-le avec \`>&-\` et \`> /dev/full\`${N}: combien d'endroits de ton code as-tu dû toucher, et que renvoie maintenant \`ft_printf("%c", '\\0')\` quand stdout est ouvert${N}?`,
  precedent: { slug: 'promotions-et-types', titre: `Ce qui arrive dans ...${N}: promotions et types` },
  suivant: { slug: 'bases-et-representation', titre: `Bases et représentation${N}: %d %i %u %x %X` },
}
