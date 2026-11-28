// Page « Lire les arguments » : matiere dans docs/ressources/push_swap-carte.md, concept 3, §1.2, §2.3, §5.B.4 et annexe A (conv.c).
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Sujet v10.1 cite au mot pres ; citations de strtol(3) et atoi(3) (man-pages 5.10, Ubuntu 22.04) et du brouillon N1570.
// Anti-corrige (carte 5.C) : aucun code ne convertit ni ne valide un argument. args.c affiche argv, conv.c (annexe A, recopie tel quel)
// appelle atoi et strtol, interdites dans le projet, pour observer ce qu'un convertisseur doit signaler. Aucune recherche de doublons.
// Les valeurs d'atoi hors limites sont un comportement indefini : la page le dit a cote de chaque valeur montree.
import type { DocsPage } from '../../../partage/docs.js'
import { exacte } from './sim.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const ARGV = `cd "$(mktemp -d)" && cat > args.c <<'EOF'
#include <stdio.h>

int	main(int argc, char **argv)
{
	int	i;

	printf("argc = %d :", argc);
	i = 1;
	while (i < argc)
		printf(" [%s]", argv[i++]);
	printf("\\n");
	return (0);
}
EOF
cc -Wall -Wextra -Werror args.c -o args
ARG="4 67 3 87 23"
./args $ARG
./args "$ARG"
./args " 1  2 "
./args ""
VIDE=""
./args $VIDE
mkdir d && cd d && touch f1 f2 && ../args *`

const CONV = `cd "$(mktemp -d)" && cat > conv.c <<'EOF'
/* conv.c : observe atoi et strtol de la libc sur des chaines limites.
   Ces fonctions sont INTERDITES dans push_swap (seuls read, write, malloc,
   free, exit, et la libft). On les appelle pour comparer, comme getline
   dans la carte get_next_line. Ne valide rien, ne decide rien. */
#include <errno.h>
#include <limits.h>
#include <stdio.h>
#include <stdlib.h>

int	main(int argc, char **argv)
{
	int		i;
	long	l;
	char	*fin;

	printf("INT_MIN = %d, INT_MAX = %d, LONG_MAX = %ld, sizeof(long) = %zu\\n",
		INT_MIN, INT_MAX, LONG_MAX, sizeof(long));
	i = 1;
	while (i < argc)
	{
		errno = 0;
		l = strtol(argv[i], &fin, 10);
		printf("[%s] atoi=%d | strtol=%ld errno=%s reste=[%s] | (int)strtol=%d\\n",
			argv[i], atoi(argv[i]), l, errno == ERANGE ? "ERANGE" : "0",
			fin, (int)l);
		i++;
	}
	return (0);
}
EOF
cc -Wall -Wextra -Werror conv.c -o conv`

const BORNES = `${CONV}
./conv 2147483647 -2147483648 2147483648 -2147483649`

const LONG = `${CONV}
./conv 9223372036854775808 99999999999999999999`

const DOUANE = `${CONV}
./conv "" " 42" "42 " "3+3" "+" "-" "--1" "12abc" "0x1A" "1e3"`

const DOUBLONS = `${CONV}
./conv 1 01 00042 +42 -0 0`

const CODE = `cd "$(mktemp -d)"
erreur() { printf 'Error\\n' >&2; return 1; }
erreur 2> err.txt
echo "seul : code $?"
erreur 2> err.txt | wc -l
echo "dans le pipe : code $?"
printf 'err.txt : '; cat err.txt`

const ENTETE = 'INT_MIN = -2147483648, INT_MAX = 2147483647, LONG_MAX = 9223372036854775807, sizeof(long) = 8'

const SORTIE_ARGV = [
  'argc = 6 : [4] [67] [3] [87] [23]',
  'argc = 2 : [4 67 3 87 23]',
  'argc = 2 : [ 1  2 ]',
  'argc = 2 : []',
  'argc = 1 :',
  'argc = 3 : [f1] [f2]',
]

const SORTIE_BORNES = [
  ENTETE,
  '[2147483647] atoi=2147483647 | strtol=2147483647 errno=0 reste=[] | (int)strtol=2147483647',
  '[-2147483648] atoi=-2147483648 | strtol=-2147483648 errno=0 reste=[] | (int)strtol=-2147483648',
  '[2147483648] atoi=-2147483648 | strtol=2147483648 errno=0 reste=[] | (int)strtol=-2147483648',
  '[-2147483649] atoi=2147483647 | strtol=-2147483649 errno=0 reste=[] | (int)strtol=2147483647',
]

const SORTIE_LONG = [
  ENTETE,
  '[9223372036854775808] atoi=-1 | strtol=9223372036854775807 errno=ERANGE reste=[] | (int)strtol=-1',
  '[99999999999999999999] atoi=-1 | strtol=9223372036854775807 errno=ERANGE reste=[] | (int)strtol=-1',
]

const SORTIE_DOUANE = [
  ENTETE,
  '[] atoi=0 | strtol=0 errno=0 reste=[] | (int)strtol=0',
  '[ 42] atoi=42 | strtol=42 errno=0 reste=[] | (int)strtol=42',
  '[42 ] atoi=42 | strtol=42 errno=0 reste=[ ] | (int)strtol=42',
  '[3+3] atoi=3 | strtol=3 errno=0 reste=[+3] | (int)strtol=3',
  '[+] atoi=0 | strtol=0 errno=0 reste=[+] | (int)strtol=0',
  '[-] atoi=0 | strtol=0 errno=0 reste=[-] | (int)strtol=0',
  '[--1] atoi=0 | strtol=0 errno=0 reste=[--1] | (int)strtol=0',
  '[12abc] atoi=12 | strtol=12 errno=0 reste=[abc] | (int)strtol=12',
  '[0x1A] atoi=0 | strtol=0 errno=0 reste=[x1A] | (int)strtol=0',
  '[1e3] atoi=1 | strtol=1 errno=0 reste=[e3] | (int)strtol=1',
]

const SORTIE_DOUBLONS = [
  ENTETE,
  '[1] atoi=1 | strtol=1 errno=0 reste=[] | (int)strtol=1',
  '[01] atoi=1 | strtol=1 errno=0 reste=[] | (int)strtol=1',
  '[00042] atoi=42 | strtol=42 errno=0 reste=[] | (int)strtol=42',
  '[+42] atoi=42 | strtol=42 errno=0 reste=[] | (int)strtol=42',
  '[-0] atoi=0 | strtol=0 errno=0 reste=[] | (int)strtol=0',
  '[0] atoi=0 | strtol=0 errno=0 reste=[] | (int)strtol=0',
]

const SORTIE_CODE = ['seul : code 1', '0', 'dans le pipe : code 0', 'err.txt : Error']

export const argumentsEtErreurs: DocsPage = {
  projet: 'push_swap',
  slug: 'arguments-et-erreurs',
  titre: 'Lire les arguments',
  intro: `Après cette page, tu sauras ce que le shell a déjà fait de tes arguments avant \`main\`, pourquoi un nombre trop grand pour un \`int\` peut passer inaperçu même avec \`strtol\`, pourquoi \`1\` et \`01\` se ressemblent plus qu'il n'y paraît, où va \`Error\`, et quels cas le sujet te laisse trancher.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  mans: ['man 3 strtol', 'man 3 atoi'],
  comprendre: [
    {
      type: 'encadre',
      ton: 'attention',
      texte: `\`atoi\` et \`strtol\` sont **interdites** dans push_swap${N}: le sujet n'autorise que «${N}read, write, malloc, free, exit${N}», ta libft et «${N}ft_printf or any equivalent YOU coded${N}». Cette page les **appelle** quand même, pour observer ce qu'un convertisseur devrait te signaler. Elle ne te donne aucun code de conversion ni de vérification${N}: ça, c'est ton projet.`,
    },

    { type: 'titre', id: 'argv', texte: 'Ce que reçoit main' },
    {
      type: 'texte',
      texte: `Le sujet${N}: «${N}You have to write a program named push_swap that takes as an argument the stack a formatted as a list of integers.${N}» Ces arguments arrivent dans \`argv\`, mais **après** le passage du shell${N}: il découpe sur les espaces ce qui n'est pas entre guillemets, retire les guillemets, développe \`*\` en noms de fichiers. Ton programme ne voit jamais la ligne que tu as tapée, seulement le résultat. Le petit programme ci-dessous affiche \`argc\` et chaque \`argv[i]\` entre crochets, rien de plus.`,
    },
    {
      type: 'prediction',
      id: 'ce-que-voit-main',
      terminal: 'bash',
      commande: ARGV,
      placeholder: `Pour chacune des six lignes, la valeur de \`argc\` et les arguments reçus`,
      sortie: SORTIE_ARGV.join('\n'),
      surligner: ['argc = 6', 'argc = 2 : [4 67 3 87 23]', 'argc = 1 :'],
      explication: `\`$ARG\` sans guillemets devient **cinq** arguments${N}; \`"$ARG"\`, **un seul**, espaces compris. C'est pour cela que le sujet écrit \`./push_swap $ARG\` sans guillemets. \`""\` est un vrai argument, vide${N}; \`$VIDE\` sans guillemets ne donne **rien**${N}: ton programme ne reçoit aucun argument et doit se taire («${N}If no parameters are specified, the program must not display anything${N}»). Enfin \`*\` est devenu \`f1 f2\` avant même que \`main\` commence. Note que \`argc\` compte aussi \`argv[0]\`, le nom du programme.`,
      verif: { commande: ARGV, attendu: exacte(SORTIE_ARGV) },
    },

    { type: 'titre', id: 'entier', texte: `Ce qu'est un «${N}entier${N}» ici` },
    {
      type: 'texte',
      texte: `«${N}Errors include, for example: some arguments not being integers, some arguments exceeding the integer limits, and/or the presence of duplicates.${N}» Les «${N}integer limits${N}» sont celles d'un \`int\`${N}: de \`INT_MIN\`, -2147483648, à \`INT_MAX\`, 2147483647, sur ta machine. Le standard n'en garantit que ±32767 ([N1570](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf), 5.2.4.2.1)${N}; un \`int\` de 32 bits est la règle sur les machines de 42, mais c'est \`<limits.h>\` qui fait foi. Les deux bornes sont des entiers **valides**${N}: \`-2147483648\` doit passer.`,
    },
    {
      type: 'texte',
      texte: `Comment \`atoi\` lit une chaîne (blancs, un signe, des chiffres jusqu'au premier qui n'en est pas un) et pourquoi elle ne signale rien, la page libft [Nombres et texte](/comprendre/libft/nombres-et-texte) le montre${N}; on ne le refait pas ici. Le programme \`conv\` de cette page affiche, pour chaque argument, ce que rendent \`atoi\` et \`strtol\`, l'\`errno\` laissé par \`strtol\`, ce qui **reste** après les chiffres lus, et la valeur de \`strtol\` convertie en \`int\`. Sa première ligne rappelle les bornes et la taille d'un \`long\`. Premier essai${N}: les deux bornes, puis un cran au-delà de chacune.`,
    },
    {
      type: 'prediction',
      id: 'un-cran-trop-loin',
      terminal: 'bash',
      commande: BORNES,
      placeholder: `Pour 2147483648 et -2147483649${N}: ce que rend \`atoi\`, ce que rend \`strtol\`, et l'\`errno\``,
      sortie: SORTIE_BORNES.join('\n'),
      surligner: ['[2147483648] atoi=-2147483648', 'strtol=2147483648 errno=0', 'sizeof(long) = 8'],
      explication: `Les deux bornes passent partout. Au-delà, \`atoi\` a rendu ici -2147483648 et 2147483647${N}: deux entiers **valides**, sans aucun signal. Ne retiens pas ces valeurs${N}: c'est un comportement **indéfini** («${N}If the value of the result cannot be represented, the behavior is undefined${N}», N1570 7.22.1)${N}; la glibc 2.35 a fait cela ce jour-là, une autre libc peut faire autre chose. Plus surprenant${N}: \`strtol\` rend la valeur exacte avec \`errno\` à 0. Normal, un \`long\` fait 8 octets ici, et 2147483648 y tient. Pour \`strtol\`, ce n'est pas un dépassement${N}; pour push_swap, si. La borne de l'\`int\` est une vérification **en plus**. La dernière colonne, enfin, convertit ce \`long\` en \`int\`${N}: le résultat est «${N}implementation-defined${N}» (N1570 6.3.1.3), pas indéfini, mais tout aussi faux pour toi.`,
      verif: { commande: BORNES, attendu: exacte(SORTIE_BORNES) },
    },
    {
      type: 'texte',
      texte: `Et si le nombre ne tient même pas dans un \`long\`${N}? Le man de \`strtol\` (RETURN VALUE)${N}: «${N}If an overflow occurs, strtol() returns LONG_MAX. In both cases, errno is set to ERANGE.${N}» On essaie \`LONG_MAX + 1\`, puis vingt chiffres.`,
    },
    {
      type: 'prediction',
      id: 'plus-grand-qu-un-long',
      terminal: 'bash',
      commande: LONG,
      placeholder: `Ce que rend \`strtol\` pour les deux nombres, et l'\`errno\``,
      sortie: SORTIE_LONG.join('\n'),
      surligner: ['strtol=9223372036854775807 errno=ERANGE'],
      explication: `Les deux nombres donnent la même valeur, \`LONG_MAX\`, avec \`ERANGE\`${N}: \`strtol\` s'est arrêtée de grandir au bon moment et l'a dit. Un nombre de vingt chiffres ne tient dans aucun type entier standard de ta machine${N}: une conversion qui accumule les chiffres dans un \`long\` puis compare à \`INT_MAX\` **après** coup a déjà débordé. Quand détecter que c'est trop, c'est à toi de le décider. \`atoi\` rend -1 aux deux${N}: indéfini, encore.`,
      verif: { commande: LONG, attendu: exacte(SORTIE_LONG) },
    },

    { type: 'titre', id: 'reste', texte: 'Ce qui reste après les chiffres' },
    {
      type: 'texte',
      texte: `Un argument comme \`12abc\` n'est pas un entier. \`atoi\` rend 12 et se tait. \`strtol\` aussi rend 12, mais elle dit **où** elle s'est arrêtée${N}: «${N}If endptr is not NULL, strtol() stores the address of the first invalid character in *endptr. If there were no digits at all, strtol() stores the original value of nptr in *endptr (and returns 0).${N}» C'est la colonne \`reste\` de \`conv\`. \`strtol\` te dit donc deux choses qu'\`atoi\` ne dit pas${N}: si elle a lu au moins un chiffre, et ce qui suit les chiffres lus. Au passage, \`"0"\`, \`"-"\` et \`""\` rendent tous 0. Ce que ton programme fait de ces informations, c'est à toi de le décider${N}; l'onglet Essaie te fait classer dix chaînes de ce genre.`,
    },

    { type: 'titre', id: 'doublons', texte: 'Un doublon se juge sur la valeur' },
    {
      type: 'texte',
      texte: `«${N}The stack a contains a random number of unique negative and/or positive integers.${N}» Les nombres sont **uniques**, et «${N}the presence of duplicates${N}» est une erreur. Mais unique en quoi${N}? Le sujet ne le précise pas. Une pile contient des entiers, pas des chaînes${N}: \`1\` et \`01\`, une fois lus, sont le même nombre. Juger les doublons sur la **valeur** est donc la lecture qu'on en déduit${N}; ce n'est pas une phrase du sujet, mais c'est aussi celle des testers (gemartin99 attend \`Error\` pour \`8 008 12\`, \`0 -0 1 -1\`, \`1 +1 -1\`). \`conv\` montre ce que deviennent quelques écritures.`,
    },
    {
      type: 'prediction',
      id: 'memes-valeurs',
      terminal: 'bash',
      commande: DOUBLONS,
      placeholder: `La valeur de chaque argument, puis les paires qui feraient doublon`,
      sortie: SORTIE_DOUBLONS.join('\n'),
      surligner: ['[01] atoi=1', '[+42] atoi=42', '[-0] atoi=0'],
      explication: `Trois paires${N}: \`1\` et \`01\`, \`00042\` et \`+42\`, \`-0\` et \`0\`. Six écritures, trois valeurs. Un programme qui compare les arguments comme des chaînes ne verrait aucun doublon ici${N}; comparer après conversion les voit tous. Reste un choix en amont${N}: si tu refuses \`+42\` (le sujet ne dit pas qu'il faut l'accepter), la question du doublon ne se pose plus pour lui.`,
      verif: { commande: DOUBLONS, attendu: exacte(SORTIE_DOUBLONS) },
    },

    { type: 'titre', id: 'error', texte: 'Error, stderr et code de retour' },
    {
      type: 'texte',
      texte: `«${N}In case of error, it must display "Error" followed by an '\\n' on the standard error.${N}» La [Vue d'ensemble](/comprendre/push_swap/vue-ensemble) a montré pourquoi la sortie d'erreur${N}: \`Error\` ne doit pas entrer dans le pipe vers \`wc -l\` ou le checker. Une erreur n'est donc pas «${N}une liste vide d'opérations${N}»${N}: rien sur la sortie standard, \`Error\` sur la sortie d'erreur. Et le **code de retour**${N}? Le sujet n'en dit rien. \`exit\` est autorisé, rendre autre chose que 0 sur une erreur est une habitude défendable, pas une exigence. Ici, \`erreur\` joue un programme qui écrit \`Error\` et rend 1, seul puis dans un pipe.`,
    },
    {
      type: 'prediction',
      id: 'code-dans-le-pipe',
      terminal: 'bash',
      commande: CODE,
      placeholder: `Le code de retour affiché seul, puis dans le pipe`,
      sortie: SORTIE_CODE.join('\n'),
      surligner: ['seul : code 1', 'dans le pipe : code 0'],
      explication: `Seul, \`$?\` vaut 1. Dans \`erreur | wc -l\`, \`$?\` est le code de la **dernière** commande du pipe, \`wc\`, qui a réussi${N}: 0. Un test qui lance \`./push_swap 1 1 | wc -l\` ne voit donc jamais ton code de retour, seulement ce qui passe sur la sortie standard${N}; certains testers comparent le texte de \`2>&1\` à \`Error\` exactement (laisarena). Ce qui compte, c'est le texte, et le bon canal.`,
      verif: { commande: CODE, attendu: exacte(SORTIE_CODE) },
    },
    {
      type: 'texte',
      texte: `La feuille de correction teste quatre cas${N}: des paramètres non numériques, un doublon, un nombre «${N}greater than MAXINT${N}», et aucun paramètre (rien, et le prompt revient). Elle ne teste pas le côté négatif${N}; le sujet, lui, dit «${N}exceeding the integer limits${N}», les deux bornes. Et quitter sur une erreur ne dispense pas de libérer${N}: [Mémoire et sorties](/comprendre/push_swap/memoire-et-sorties) y revient.`,
    },

    { type: 'titre', id: 'ambigus', texte: 'Ce que le sujet te laisse choisir' },
    {
      type: 'texte',
      texte: `Pour \`push_swap\`, le sujet se tait sur plusieurs entrées. Pour chacune, voici ce qu'on sait${N}; à toi de choisir, et de savoir défendre ton choix en soutenance.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: `Plusieurs nombres dans un argument`, texte: `\`./push_swap "3 2 1"\`${N}: rien dans la partie obligatoire. Seul l'encadré du checker dit «${N}It is mandatory to manage errors but it is up to you to decide how you want to parse the arguments.${N}» Si tu acceptes, que fais-tu de \`" 1  2 "\`, de \`"3 2" 1\`${N}? Si tu refuses, \`"$ARG"\` avec guillemets donnera \`Error\`.` },
        { titre: `Un signe +`, texte: `\`+5\`${N}: le sujet ne dit ni oui ni non. \`atoi\` et \`strtol\` l'acceptent${N}; un \`+\` **seul**, en revanche, n'a aucun chiffre. gemartin99 attend \`Error\` pour \`+\`, \`-\`, \`--123\` et \`3+3\`${N}: ce sont des **conventions de testers**, pas des phrases du sujet.` },
        { titre: `Des espaces autour`, texte: `\`" 42"\`${N}: \`strtol\` saute les blancs en tête («${N}The string may begin with an arbitrary amount of white space${N}»), mais pas ceux de la fin (\`reste=[ ]\` pour \`"42 "\`). Le sujet ne dit rien. Accepter l'un et refuser l'autre est un choix qu'il faudra expliquer.` },
        { titre: `La chaîne vide`, texte: `\`./push_swap ""\`${N}: un argument, vide, sans aucun chiffre. Le sujet ne donne qu'un exemple, pour le bonus${N}: \`./checker "" 1\` → \`Error\`. gemartin99 attend aussi \`Error\` pour \`push_swap\`. Ne confonds pas avec \`ARG=""; ./push_swap $ARG\`${N}: là, aucun argument, donc rien à afficher.` },
      ],
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Quel que soit ton choix, garde le **même** pour \`push_swap\` et pour ton \`checker\`${N}: \`./push_swap $ARG | ./checker $ARG\` doit lire la même pile des deux côtés. Écris tes choix quelque part (un commentaire, une ligne de README)${N}: en soutenance, «${N}le sujet ne le dit pas, j'ai choisi ceci parce que…${N}» est une réponse solide.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'douane', texte: 'La douane' },
    {
      type: 'texte',
      texte: `Dix chaînes passent par \`conv\`. Pour chacune, tu cherches deux choses${N}: ce que \`strtol\` a lu, et ce qui **reste**. Puis tu la classes${N}: accepté, \`Error\`, ou «${N}le sujet se tait, à moi de choisir${N}».`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Fais ton tableau', texte: `Trois colonnes sur papier${N}: la chaîne, le \`reste\` que tu attends, ton verdict. Les chaînes${N}: \`""\`, \`" 42"\`, \`"42 "\`, \`"3+3"\`, \`"+"\`, \`"-"\`, \`"--1"\`, \`"12abc"\`, \`"0x1A"\`, \`"1e3"\`. Rappel du man${N}: des blancs, **un** signe facultatif, des chiffres en base 10.` },
        {
          titre: 'Compare avec conv',
          texte: `Lance \`conv\` et compare colonne par colonne. Chaque \`reste\` non vide est un caractère que \`strtol\` n'a pas lu.`,
          prediction: {
            id: 'dix-chaines',
            terminal: 'bash',
            commande: DOUANE,
            placeholder: `Le \`reste\` de chaque chaîne`,
            sortie: SORTIE_DOUANE.join('\n'),
            surligner: ['reste=[+3]', 'reste=[--1]', 'reste=[x1A]', '[] atoi=0'],
            explication: `\`"0x1A"\` et \`"1e3"\` ne sont pas lus en hexadécimal ni en notation scientifique${N}: en base 10, \`x\` et \`e\` arrêtent la lecture. \`"+"\`, \`"-"\` et \`"--1"\` gardent toute la chaîne en \`reste\`${N}: **aucun** chiffre lu, et pourtant \`atoi\` rend 0, un entier valide. Piège inverse pour \`""\`${N}: \`reste\` est vide, comme pour un nombre bien lu, mais aucun chiffre n'a été lu non plus. Pour \`" 42"\` et \`"42 "\`, le sujet se tait${N}; pour \`""\`, il se tait aussi pour \`push_swap\`, seul l'exemple du checker (\`./checker "" 1\` → \`Error\`) en parle (voir l'onglet Comprendre). Et les sept autres${N}: lesquels ton programme accepte-t-il, et quelle phrase du sujet invoques-tu pour chacun${N}?`,
            verif: { commande: DOUANE, attendu: exacte(SORTIE_DOUANE) },
          },
        },
      ],
    },

    { type: 'titre', id: 'ton-programme', texte: 'Sur ton push_swap' },
    {
      type: 'texte',
      texte: `Une fois ta lecture écrite, ces commandes la mettent à l'épreuve. Lance-les dans le dossier de ton projet, après \`make\`.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Deux canaux séparés', texte: `La première ligne doit afficher \`0\`${N}: rien sur la sortie standard. La deuxième doit montrer \`Error\`, qui vient de la sortie d'erreur.`, commande: { terminal: 'bash', commande: `./push_swap 1 1 2>/dev/null | wc -l\n./push_swap 1 1` } },
        { titre: 'Les bornes', texte: `Les deux premières piles ne sont pas triées${N}: elles doivent donner des opérations, pas \`Error\`. Les deux dernières, \`Error\`.`, commande: { terminal: 'bash', commande: `./push_swap 0 -2147483648\n./push_swap 2147483647 0\n./push_swap 0 2147483648\n./push_swap 0 -2147483649` } },
        { titre: 'Les doublons déguisés', texte: `Chaque ligne contient deux fois la même valeur. Qu'affiche ton programme${N}? Si une ligne passe, est-ce un choix (tu refuses \`+\`${N}?) ou un oubli${N}?`, commande: { terminal: 'bash', commande: `./push_swap 1 01\n./push_swap 0 -0\n./push_swap 42 +42\n./push_swap 8 008 12` } },
        { titre: 'Tes choix', texte: `Lance tes quatre cas ouverts et vérifie que ton programme fait ce que tu as décidé. Puis les mêmes avec ton \`checker\`, si tu fais le bonus. Ensuite seulement, un tester comme [gemartin99](https://github.com/gemartin99/Push-Swap-Tester)${N}: s'il réclame \`Error\` là où tu as choisi d'accepter, tu sais pourquoi.`, commande: { terminal: 'bash', commande: `./push_swap "3 2 1"\n./push_swap +5 1\n./push_swap " 42" 1\n./push_swap ""` } },
      ],
    },
    {
      type: 'texte',
      texte: `**Ouvre le man.** \`man 3 strtol\`${N}: DESCRIPTION, RETURN VALUE, et NOTES pour \`errno\` qu'il faut remettre à 0 avant l'appel. \`man 3 atoi\`${N}: DESCRIPTION et BUGS. En ligne${N}: [strtol(3)](https://manpages.ubuntu.com/manpages/jammy/man3/strtol.3.html) et [atoi(3)](https://manpages.ubuntu.com/manpages/jammy/man3/atoi.3.html), version Ubuntu 22.04.`,
    },
  ],
  verifie: [
    {
      question: `Que vaut \`atoi("2147483648")\`${N}?`,
      options: [
        `\`2147483647\`, \`atoi\` s'arrête à \`INT_MAX\``,
        `Rien de garanti${N}: c'est un comportement indéfini, même si le banc a montré -2147483648`,
        `\`0\`, et \`errno\` vaut \`ERANGE\``,
      ],
      bonne: 1,
      explication: `«${N}If the value of the result cannot be represented, the behavior is undefined.${N}» (N1570 7.22.1). La glibc a rendu -2147483648 au banc${N}: un exemple, pas une valeur à retenir. \`atoi\` ne touche pas à \`errno\` pour signaler quoi que ce soit${N}: «${N}atoi() does not detect errors${N}».`,
      revoir: 'entier',
    },
    {
      question: `Sur Linux x86_64, \`strtol("2147483648", &fin, 10)\` met-elle \`errno\` à \`ERANGE\`${N}?`,
      options: [
        `Oui, le nombre dépasse \`INT_MAX\``,
        `Oui, mais seulement si \`fin\` vaut \`NULL\``,
        `Non${N}: un \`long\` fait 64 bits, le nombre y tient`,
      ],
      bonne: 2,
      explication: `\`strtol\` ne connaît que les bornes d'un \`long\`. 2147483648 y tient, donc \`errno\` reste à 0 et la valeur est exacte. Pour push_swap, la borne de l'\`int\` est une vérification en plus.`,
      revoir: 'entier',
    },
    {
      question: `\`./push_swap -2147483648 0\`${N}: que doit faire le programme${N}?`,
      options: [
        `Accepter${N}: -2147483648 est \`INT_MIN\`, un entier valide`,
        `\`Error\`${N}: le nombre dépasse les limites`,
        `\`Error\`${N}: un nombre négatif ne peut pas être au sommet`,
      ],
      bonne: 0,
      explication: `\`INT_MIN\` vaut -2147483648 sur ta machine${N}: c'est une borne, pas un dépassement. Le sujet parle de «${N}negative and/or positive integers${N}».`,
      revoir: 'entier',
    },
    {
      question: `\`./push_swap 1 01\`${N}: d'après la lecture que fait cette page, sur quoi juger s'il y a un doublon${N}?`,
      options: [
        `Sur l'écriture${N}: \`"1"\` et \`"01"\` sont deux chaînes différentes`,
        `Sur la valeur${N}: les deux valent 1, c'est un doublon (lecture déduite, celle des testers)`,
        `Sur la longueur${N}: deux nombres de longueur différente ne sont jamais égaux`,
      ],
      bonne: 1,
      explication: `La pile contient des entiers, et le sujet les veut «${N}unique${N}». Il ne dit pas explicitement que \`01\` est un doublon de \`1\`${N}: c'est une lecture déduite, confortée par les testers (gemartin99 refuse \`8 008 12\`).`,
      revoir: 'doublons',
    },
    {
      question: `Le sujet dit-il si \`./push_swap +5 1\` est valide${N}?`,
      options: [
        `Oui, il exige d'accepter le signe \`+\``,
        `Oui, il exige \`Error\` pour tout signe \`+\``,
        `Non${N}: c'est à toi de choisir et de défendre ton choix`,
      ],
      bonne: 2,
      explication: `Le sujet ne parle ni de \`+\`, ni des espaces, ni de plusieurs nombres par argument pour \`push_swap\`. Ce que refusent certains testers (\`+\` seul, \`""\`) sont des conventions de testers.`,
      revoir: 'ambigus',
    },
    {
      question: `Ton programme rencontre un doublon. Que doit-il afficher, et où${N}?`,
      options: [
        `\`Error\` suivi de \`\\n\` sur la sortie d'erreur, rien sur la sortie standard`,
        `\`Error\` sur la sortie standard, pour que le checker le lise`,
        `Rien${N}: un code de retour non nul suffit`,
      ],
      bonne: 0,
      explication: `«${N}it must display "Error" followed by an '\\n' on the standard error.${N}» Le code de retour, le sujet n'en parle pas, et dans un pipe personne ne le voit.`,
      revoir: 'error',
    },
  ],
  defi: `Modification de soutenance${N}: ton correcteur te demande d'afficher, sur la sortie d'erreur et **avant** \`Error\`, l'argument qui a provoqué l'erreur (\`Error\` seul reste la sortie normale, la fiche l'attend ainsi). Où ton code sait-il **quel** argument est fautif${N}? Pour un doublon, lequel des deux affiches-tu${N}? Variante${N}: accepte aussi l'hexadécimal (\`0x1A\` vaut 26). Que deviennent tes bornes, tes doublons (\`26\` et \`0x1A\`), et \`0x\` seul${N}?`,
  precedent: { slug: 'piles-et-operations', titre: 'Deux piles, onze opérations' },
  suivant: { slug: 'mesurer-et-verifier', titre: 'Mesurer et vérifier' },
}
