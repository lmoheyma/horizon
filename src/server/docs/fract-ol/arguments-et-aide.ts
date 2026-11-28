// Page « Arguments et message d'aide » : matiere dans docs/ressources/fract-ol-carte.md, concept 2, §1.2, §2.1, §2.3 (lignes strtod, Julia) et §5.B.1.
// Les sorties sont celles de l'image amd64 du banc so_long, partage (gcc 11.4, glibc 2.35, valgrind) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Regle anti-corrige (carte §5) : `strtod` et `atof` sont appeles sur des chaines jouets pour OBSERVER, jamais une conversion ecrite (ni en C, ni en prose
// pas a pas) ; aucun `main` qui aiguille argv vers une fractale : la page pose les cas a decider (§5.B.1), elle ne tranche pas.
// Les trois programmes (args.c, conv.c, sortie.c) sont des jouets independants du projet ; aucune verif ne depend d'un pid (valgrind filtre par grep -o).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const exacte = (sortie: string) => `(?<![\\s\\S])${sortie.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(?![\\s\\S])`

const ARGS = `cd "$(mktemp -d)" && cat > args.c <<'EOF'
#include <stdio.h>

int	main(int ac, char **av)
{
	int	i;

	printf("argc = %d\\n", ac);
	i = 1;
	while (i < ac)
	{
		printf("argv[%d] = [%s]\\n", i, av[i]);
		i++;
	}
	return (0);
}
EOF
cc -Wall -Wextra -Werror args.c -o args
./args julia -0.8 0.156; echo ---
./args julia "-0.8 0.156"; echo ---
./args ""`

const ARGS_SORTIE = 'argc = 4\nargv[1] = [julia]\nargv[2] = [-0.8]\nargv[3] = [0.156]\n---\nargc = 3\nargv[1] = [julia]\nargv[2] = [-0.8 0.156]\n---\nargc = 2\nargv[1] = []'

// conv.c de la carte (annexe A) : strtod et atof de la libc, pour observer ; interdits dans fractol.
const CONV = `cd "$(mktemp -d)" && cat > conv.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>

int	main(int ac, char **av)
{
	char	*fin;
	double	v;
	int		i;

	i = 1;
	while (i < ac)
	{
		v = strtod(av[i], &fin);
		printf("[%s] -> %.17g, reste [%s] ; atof %.17g\\n", av[i], v, fin, atof(av[i]));
		i++;
	}
	return (0);
}
EOF
cc -Wall -Wextra -Werror conv.c -o conv`

const CONV_JOUETS = `${CONV}
./conv 0.285 -0.8 1e2 abc 0 0.5x ""`

const CONV_JOUETS_SORTIE = '[0.285] -> 0.28499999999999998, reste [] ; atof 0.28499999999999998\n[-0.8] -> -0.80000000000000004, reste [] ; atof -0.80000000000000004\n[1e2] -> 100, reste [] ; atof 100\n[abc] -> 0, reste [abc] ; atof 0\n[0] -> 0, reste [] ; atof 0\n[0.5x] -> 0.5, reste [x] ; atof 0.5\n[] -> 0, reste [] ; atof 0'

const CONV_PIEGES = `${CONV}
./conv 1,5 0.1.2 " 0.5" +.5 . 5. -0 nan inf 1e400`

const CONV_PIEGES_SORTIE = '[1,5] -> 1, reste [,5] ; atof 1\n[0.1.2] -> 0.10000000000000001, reste [.2] ; atof 0.10000000000000001\n[ 0.5] -> 0.5, reste [] ; atof 0.5\n[+.5] -> 0.5, reste [] ; atof 0.5\n[.] -> 0, reste [.] ; atof 0\n[5.] -> 5, reste [] ; atof 5\n[-0] -> -0, reste [] ; atof -0\n[nan] -> nan, reste [] ; atof nan\n[inf] -> inf, reste [] ; atof inf\n[1e400] -> inf, reste [] ; atof inf'

const SORTIE = `cd "$(mktemp -d)" && cat > sortie.c <<'EOF'
#include <stdlib.h>
#include <unistd.h>

int	main(int ac, char **av)
{
	char	*p;

	(void)av;
	p = malloc(64);
	if (p == NULL)
		return (1);
	if (ac < 2)
	{
		write(2, "il manque un argument\\n", 22);
		exit(1);
	}
	free(p);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -g sortie.c -o sortie
exec 2>&1
valgrind --leak-check=full ./sortie 2>&1 | grep -oE "(in use at exit|still reachable): .*"
./sortie > /dev/null; echo "code $?"
./sortie 2> /dev/null; echo "code $?"
valgrind --leak-check=full ./sortie x 2>&1 | grep -oE "(in use at exit|still reachable): .*"`

const SORTIE_SORTIE = 'in use at exit: 64 bytes in 1 blocks\nstill reachable: 64 bytes in 1 blocks\nil manque un argument\ncode 1\ncode 1\nin use at exit: 0 bytes in 0 blocks'

export const argumentsEtAide: DocsPage = {
  projet: 'fract-ol',
  slug: 'arguments-et-aide',
  titre: "Arguments et message d'aide",
  intro: `Après cette page, tu sauras ce que ton programme reçoit vraiment dans \`argv\`, ce que le sujet exige quand un paramètre manque ou ne va pas, ce que \`strtod\` fait de \`"0.285"\`, de \`"abc"\` ou de \`"1,5"\` (alors que tu n'as pas le droit de l'appeler), et quelles questions trancher avant d'écrire ta propre lecture des nombres.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  mans: ['man 3 strtod', 'man 3 atof', 'man 3 exit'],
  comprendre: [
    { type: 'titre', id: 'argv', texte: 'Ce que reçoit ton programme' },
    {
      type: 'texte',
      texte: `Tout ce que fract-ol reçoit passe par la ligne de commande. Le shell découpe ce que tu tapes en mots et les donne à \`main\` dans \`argv\`, un tableau de **chaînes**${N}; \`argc\` compte ces chaînes, nom du programme compris. Dans \`./fractol julia -0.8 0.156\`, \`-0.8\` n'est pas un nombre${N}: ce sont quatre caractères, \`'-'\`, \`'0'\`, \`'.'\`, \`'8'\`. Le petit programme suivant n'a rien de fract-ol${N}: il affiche ce qu'il reçoit, entre crochets pour voir les espaces.`,
    },
    {
      type: 'prediction',
      id: 'argv-jouet',
      terminal: 'bash',
      commande: ARGS,
      placeholder: 'argc et le contenu de chaque argv, pour les trois lignes',
      sortie: ARGS_SORTIE,
      surligner: ['argv[2] = [-0.8 0.156]', 'argv[1] = []'],
      explication: `Le découpage est fait par le shell, avant que ton programme démarre. Entre guillemets, \`"-0.8 0.156"\` devient **un seul** argument, avec un espace au milieu${N}: \`argc\` vaut 3, pas 4. Et \`""\` est un argument bien réel, de longueur nulle${N}: \`argc\` vaut 2. Ton correcteur peut taper l'un comme l'autre. Que fait ton programme d'un paramètre de Julia vide${N}? D'un argument qui contient deux nombres${N}?`,
      verif: { commande: ARGS, attendu: exacte(ARGS_SORTIE) },
    },

    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet exige, et ce qu\'il te laisse' },
    {
      type: 'texte',
      texte: `Le sujet (VI.1)${N}: «${N}A parameter is passed on the command line to define what type of fractal will be displayed in a window.${N}», «${N}You can handle more parameters to use them as rendering options.${N}», «${N}You must be able to create different Julia sets by passing different parameters to the program.${N}» Et la règle qui compte ici${N}: «${N}If no parameter is provided, or if the parameter is invalid, the program displays a list of available parameters and exits properly.${N}»`,
    },
    {
      type: 'texte',
      texte: `C'est tout. Le sujet ne dit ni comment s'appellent les fractales, ni combien de paramètres prend Julia, ni dans quel ordre, ni ce qu'est un paramètre «${N}invalid${N}», ni où s'affiche la liste, ni avec quel code de retour on quitte. La fiche ne précise pas davantage${N}: «${N}Is the parameter's management implemented according to the subject? Are wrong parameters correctly handled?${N}» Chaque étudiant fixe donc sa règle, et la défend. Voici les cas qu'un correcteur peut essayer${N}; pour chacun, la page pose la question, la réponse est la tienne.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Le nom de la fractale', texte: `\`./fractol\` tout seul, c'est le cas écrit dans le sujet. Mais \`./fractol Mandelbrot\`, avec une majuscule${N}? \`./fractol mandel\`${N}? \`./fractol 1\`${N}? \`./fractol julia mandelbrot\`${N}? Lesquels acceptes-tu, et lesquels affichent la liste${N}?` },
        { titre: 'Le nombre de paramètres de Julia', texte: `Souvent deux, la partie réelle et la partie imaginaire de \`c\`, mais le sujet ne le dit pas. Que fait ton programme sur \`./fractol julia 0.3\`, où il manque un nombre${N}? Sur \`./fractol julia\`, sans aucun nombre (une valeur par défaut, ou la liste${N}?)${N}? Sur \`./fractol julia 0.285 0.01 7\`, avec un nombre de trop${N}?` },
        { titre: 'Les paramètres en trop ailleurs', texte: `\`./fractol mandelbrot 0.3\`${N}: Mandelbrot n'a pas de paramètre \`c\`. Erreur, ou nombre ignoré${N}? Si tu ajoutes des options de rendu («${N}rendering options${N}»), comment les distingues-tu d'un nombre de Julia${N}?` },
        { titre: 'Les nombres mal écrits', texte: `\`abc\`, \`0.2.5\`, \`1,5\` avec une virgule à la française, \`""\`, \`.\`, \`0.5x\`. Et ceux qui sont bien écrits mais étranges${N}: \`+.5\`, \`5.\`, \`-0\`, \`1e3\`, une valeur hors de [-2, 2]. La section suivante montre ce que la libc en fait${N}; ce n'est pas une règle, c'est un point de comparaison.` },
        { titre: 'La liste et la sortie', texte: `Où s'affiche la liste des paramètres, stdout ou stderr${N}? Avec quel code de retour quittes-tu${N}? Qu'est-ce qui est déjà alloué à ce moment-là${N}? La dernière section de «${N}Comprendre${N}» y revient.` },
      ],
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Écris ces réponses **avant** d'écrire le code qui lit \`argv\`${N}: un tableau à deux colonnes, l'argument et ce que fait ton programme. Il te sert deux fois${N}: comme jeu de tests, puis comme réponse en soutenance quand le correcteur tape quelque chose d'inattendu.`,
    },

    { type: 'titre', id: 'strtod', texte: 'Ce que fait strtod, pour comparer' },
    {
      type: 'texte',
      texte: `Lire \`-0.8\` comme un \`double\`, la libc sait le faire${N}: \`atof\` et \`strtod\`, déclarées dans \`<stdlib.h>\`. Toutes deux sont **interdites** dans fract-ol (elles ne sont pas dans la libm, voir la [Vue d'ensemble](/comprendre/fract-ol/vue-ensemble)). On les appelle ici pour une seule raison${N}: voir ce que fait une conversion complète, et ce qu'elle laisse à décider. Le man de \`strtod\`${N}: «${N}If endptr is not NULL, a pointer to the character after the last character used in the conversion${N}» est rangé à l'adresse \`endptr\`. Le programme jouet affiche, pour chaque chaîne, la valeur, ce **reste** que \`strtod\` n'a pas lu, et ce que rend \`atof\`.`,
    },
    {
      type: 'prediction',
      id: 'strtod-jouets',
      terminal: 'bash',
      commande: CONV_JOUETS,
      placeholder: 'Pour chaque chaîne, la valeur, le reste et ce que rend atof',
      sortie: CONV_JOUETS_SORTIE,
      surligner: ['[abc] -> 0, reste [abc] ; atof 0', '[0] -> 0, reste [] ; atof 0', '[] -> 0, reste [] ; atof 0'],
      explication: `\`strtod\` lit le plus long début de chaîne qui ressemble à un nombre et s'arrête au premier caractère qui ne va pas${N}: \`0.5x\` donne 0.5 et laisse \`x\`. Rien ne signale l'échec dans la valeur${N}: sur \`abc\`, il ne lit rien et rend 0${N}; seul le reste le montre. \`atof\`, lui, ne rend **que** la valeur${N}; son man le dit, «${N}except that atof() does not detect errors${N}»${N}: \`abc\` et \`0\` donnent tous deux 0, indiscernables. Regarde aussi la chaîne vide${N}: valeur 0, reste vide, exactement comme \`0\`. Un reste vide ne prouve donc pas qu'un nombre a été lu. Quant à \`0.285\` affiché 0.28499999999999998, ce n'est pas une erreur de \`strtod\`${N}: 0,285 n'a pas d'écriture exacte en \`double\` ([Précision des double](/comprendre/fract-ol/precision-des-double)).`,
      verif: { commande: CONV_JOUETS, attendu: exacte(CONV_JOUETS_SORTIE) },
    },
    {
      type: 'texte',
      texte: `Trois leçons pour ton programme, qui ne disent pas comment l'écrire. D'abord, une conversion qui rend seulement une valeur ne peut pas dire «${N}ce n'était pas un nombre${N}»${N}: il faut une autre information, et c'est à toi de choisir laquelle. Ensuite, s'arrêter au premier caractère inattendu ne dit pas s'il fallait accepter ce début${N}: \`0.5x\` vaut-il 0.5, ou est-ce une erreur${N}? Enfin, \`strtod\` accepte \`1e2\`, qu'aucun correcteur ne tapera sans doute, et bien d'autres formes${N}: ta lecture n'a pas à tout accepter, seulement ce que tu as décidé.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Ta lecture des nombres, c'est ton code. Le point de départ est ce que tu sais déjà de ton \`ft_atoi\` ([Nombres et texte](/comprendre/libft/nombres-et-texte))${N}; ce qui vient après le point, à toi de le trouver. Les valeurs de \`strtod\` servent à vérifier la tienne sur quelques chaînes, pas à la recopier${N}: au dernier chiffre près, tu n'as pas besoin de lui ressembler. Un écart sur le 17e chiffre ne se voit pas à l'écran, sauf tout au fond d'un zoom. En revanche, compare au moins \`-0.8\`, \`0.05\` et \`-0.70176\` avec la valeur de \`strtod\`${N}: un signe ou un chiffre perdu change toute l'image.`,
    },

    { type: 'titre', id: 'julia-du-correcteur', texte: 'Les valeurs que tapera le correcteur' },
    {
      type: 'texte',
      texte: `La fiche, bloc Julia${N}: «${N}Search for some different Julia sets. You should be able to recreate them by passing different parameters to the program.${N}» La galerie de l'article «${N}Julia set${N}» de Wikipedia (le correcteur la trouvera en cherchant) donne notamment \`-0.4 + 0.6i\`, \`0.285 + 0i\`, \`0.285 + 0.01i\`, \`0.45 + 0.1428i\`, \`-0.70176 - 0.3842i\`, \`-0.835 - 0.2321i\`, \`-0.8 + 0.156i\`, \`-0.7269 + 0.1889i\`, \`-0.8i\`, \`0.35 + 0.35i\` et \`0.4 + 0.4i\`.`,
    },
    {
      type: 'texte',
      texte: `Regarde-les avec les yeux de ton programme${N}: jusqu'à cinq décimales, des signes moins devant l'une ou l'autre partie, un zéro après le point (\`0.01\`), une partie imaginaire nulle (\`0.285 + 0i\`), une partie réelle absente (\`-0.8i\`). Comment le correcteur tape-t-il \`-0.8i\` avec ta forme de paramètres${N}? \`0 -0.8\`${N}? Si ton programme n'accepte qu'une décimale, ou refuse \`-0.70176\`, ce test échoue${N}; s'il accepte tout, \`abc\` compris, le test des mauvais paramètres échoue.`,
    },

    { type: 'titre', id: 'sortir', texte: 'Afficher la liste et sortir proprement' },
    {
      type: 'texte',
      texte: `«${N}exits properly${N}»${N}: le sujet ne donne ni la sortie (stdout ou stderr) ni le code de retour. Deux faits t'aident à choisir. Une redirection sépare les deux sorties${N}: \`> /dev/null\` jette stdout, \`2> /dev/null\` jette stderr, et un message d'erreur écrit sur stderr reste visible quand on redirige stdout. Et le code de retour se lit dans \`$?\`${N}: 0 dit «${N}tout va bien${N}» au shell, autre chose dit «${N}échec${N}».`,
    },
    {
      type: 'texte',
      texte: `Reste «${N}properly${N}». La fiche vérifie les fuites («${N}No memory leaks${N}»). Le programme jouet suivant alloue 64 octets, puis, s'il lui manque un argument, écrit un message sur stderr et appelle \`exit(1)\` sans libérer. On le lance sous valgrind, puis avec chaque redirection, puis avec un argument. Le \`exec 2>&1\` du début envoie le stderr du shell au même endroit que son stdout, pour que tout s'affiche dans l'ordre${N}; les redirections de chaque ligne s'appliquent ensuite.`,
    },
    {
      type: 'prediction',
      id: 'exit-et-valgrind',
      terminal: 'bash',
      commande: SORTIE,
      placeholder: 'Ce que dit valgrind, quel message reste visible, et les codes de retour',
      sortie: SORTIE_SORTIE,
      surligner: ['still reachable: 64 bytes in 1 blocks', 'in use at exit: 0 bytes in 0 blocks'],
      explication: `\`exit\` termine le processus sans rien libérer de ce que tu as alloué${N}: valgrind compte 64 octets encore là à la sortie, «${N}still reachable${N}» (le pointeur existait encore, rien n'est «${N}definitely lost${N}»). La fiche demande «${N}No memory leaks${N}» sans dire si ces octets en sont${N}: comment ton correcteur la lira-t-il${N}? Le message, écrit sur le fd 2, reste visible avec \`> /dev/null\` et disparaît avec \`2> /dev/null\`${N}; le code vaut 1 dans les deux cas. Avec un argument, tout est libéré. Question pour ton fract-ol${N}: au moment où tu sais qu'un argument est faux, qu'as-tu déjà alloué ou ouvert (connexion MiniLibX, fenêtre, image)${N}? Moins il y en a, moins il y a à libérer avant de quitter.`,
      verif: { commande: SORTIE, attendu: exacte(SORTIE_SORTIE) },
    },
    {
      type: 'texte',
      texte: `Si quelque chose est déjà ouvert quand tu dois quitter (une fenêtre, une image), l'ordre de destruction de la MiniLibX est expliqué dans [Fermer proprement](/comprendre/so_long/fermer-proprement). Pour la liste elle-même, \`ft_printf\` ou \`write\` suffisent${N}; le sujet n'impose aucun texte. Une bonne liste dit ce qu'on peut taper${N}: les noms acceptés, la forme des paramètres de Julia, un exemple.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'pieges', texte: 'Les chaînes pièges' },
    {
      type: 'texte',
      texte: `Même programme jouet, d'autres chaînes${N}: celles qu'un correcteur peut taper par erreur, par curiosité ou par malice. Prédis, pour chacune, la valeur et le reste avant de lancer.`,
    },
    {
      type: 'prediction',
      id: 'strtod-pieges',
      terminal: 'bash',
      commande: CONV_PIEGES,
      placeholder: 'La valeur et le reste de chacune des dix chaînes',
      sortie: CONV_PIEGES_SORTIE,
      surligner: ['[1,5] -> 1, reste [,5] ; atof 1', '[nan] -> nan, reste [] ; atof nan', '[1e400] -> inf, reste [] ; atof inf'],
      explication: `La virgule arrête la lecture${N}: \`1,5\` vaut 1, et \`atof\` rend 1 sans rien dire. Pour un correcteur francophone, c'est un piège réel${N}: un programme qui lirait comme \`atof\` prendrait \`./fractol julia -0,8 0,156\` pour la Julia de \`c = -0 + 0i\`, sans un mot. Le deuxième point de \`0.1.2\` arrête aussi la lecture. L'espace en tête est sauté, \`+.5\` et \`5.\` sont des nombres complets, \`.\` seul n'en est pas un. Et \`strtod\` accepte des mots, \`nan\` et \`inf\`, ainsi qu'un nombre trop grand pour un \`double\`${N}: \`1e400\` devient l'infini (\`strtod\` met alors \`errno\` à \`ERANGE\`, que ce programme n'affiche pas). Qu'est-ce qu'une Julia de paramètre \`nan\`${N}? Rien qui ressemble à une image${N}: ta règle doit dire si ces chaînes passent.`,
      verif: { commande: CONV_PIEGES, attendu: exacte(CONV_PIEGES_SORTIE) },
    },

    { type: 'titre', id: 'tableau', texte: 'Ton tableau de décisions' },
    {
      type: 'texte',
      texte: `Reprends toutes les chaînes de cette page, celles de \`argv\` et celles de \`strtod\`, et ajoute-les au tableau commencé plus haut. Pour chaque ligne${N}: acceptée ou refusée, avec quelle valeur si elle est acceptée, et ce qui s'affiche sinon. Quand ta lecture des nombres existera, lance ton programme sur chaque ligne et compare${N}; pour les valeurs acceptées, le programme jouet ci-dessus te donne une valeur de référence${N}; la tienne doit s'en approcher à une dizaine de décimales près, le signe et les zéros compris.`,
    },
    {
      type: 'texte',
      texte: `Puis vérifie la sortie de ton fract-ol avec les deux redirections, \`./fractol > /dev/null\` et \`./fractol 2> /dev/null\`, suivies de \`echo $?\`${N}: la liste apparaît-elle là où tu l'as décidé, et le code de retour est-il celui que tu annonceras en soutenance${N}? Enfin, lance \`valgrind --leak-check=full ./fractol abc\`${N}: «${N}in use at exit${N}» doit valoir 0.`,
    },
    {
      type: 'texte',
      texte: `Dernier essai, celui du correcteur${N}: prends trois valeurs de la galerie citée plus haut, dont une avec cinq décimales et une avec deux signes moins, et tape-les dans la forme que ton programme attend. Si tu hésites sur la façon de les écrire, ton correcteur hésitera aussi${N}: ta liste d'aide doit lever ce doute.`,
    },
  ],
  verifie: [
    {
      question: `\`atof("abc")\` et \`atof("0")\` rendent-ils la même chose${N}?`,
      options: [
        `Non${N}: \`atof("abc")\` rend -1 pour signaler l'erreur`,
        `Oui${N}: 0 dans les deux cas, \`atof\` ne signale aucune erreur`,
        `Non${N}: \`atof("abc")\` arrête le programme`,
      ],
      bonne: 1,
      explication: `\`atof\` ne rend que la valeur${N}: «${N}except that atof() does not detect errors${N}». Sur \`abc\`, rien n'est lu et la valeur est 0, comme pour \`0\`. Une conversion qui ne rend qu'une valeur ne peut pas dire qu'elle a échoué.`,
      revoir: 'strtod',
    },
    {
      question: `\`strtod("1,5", &fin)\`${N}: que valent le résultat et \`fin\`${N}?`,
      options: [
        `1.5, et \`fin\` pointe sur la fin de la chaîne`,
        `0, et \`fin\` pointe sur le début de la chaîne`,
        `1, et \`fin\` pointe sur \`",5"\``,
      ],
      bonne: 2,
      explication: `Sans \`setlocale\`, le séparateur décimal est le point. La virgule est le premier caractère qui ne va pas${N}: la lecture s'arrête là, sur 1. \`atof("1,5")\` rend 1 aussi, sans rien dire.`,
      revoir: 'strtod',
    },
    {
      question: `\`strtod("", &fin)\` rend 0 et \`fin\` pointe sur une chaîne vide. Que peux-tu en conclure${N}?`,
      options: [
        `Que la chaîne contenait le nombre 0`,
        `Rien de plus qu'avec \`strtod("0", &fin)\`, qui donne la même valeur et le même reste vide`,
        `Que \`strtod\` a échoué, puisque le résultat vaut 0`,
      ],
      bonne: 1,
      explication: `Valeur 0, reste vide${N}: \`""\` et \`"0"\` donnent la même chose. Un reste vide ne dit pas qu'un nombre a été lu, et une valeur 0 ne dit pas qu'il y a eu une erreur. Ton programme a besoin d'une règle à lui pour la chaîne vide.`,
      revoir: 'strtod',
    },
    {
      question: `\`./fractol\` est lancé sans aucun argument. Que demande le sujet${N}?`,
      options: [
        `Afficher Mandelbrot par défaut`,
        `Afficher la liste des paramètres disponibles et quitter proprement`,
        `Rien de précis${N}: le sujet ne parle que des paramètres invalides`,
      ],
      bonne: 1,
      explication: `«${N}If no parameter is provided, or if the parameter is invalid, the program displays a list of available parameters and exits properly.${N}» Le sujet ne dit pas, en revanche, si la liste va sur stdout ou stderr, ni avec quel code de retour.`,
      revoir: 'sujet',
    },
    {
      question: `Le sujet fixe-t-il le nombre et la forme des paramètres de Julia${N}?`,
      options: [
        `Oui${N}: exactement deux nombres, partie réelle puis partie imaginaire`,
        `Oui${N}: un nombre entre -2 et 2`,
        `Non${N}: il demande seulement de pouvoir créer différentes Julia en passant des paramètres`,
      ],
      bonne: 2,
      explication: `«${N}You must be able to create different Julia sets by passing different parameters to the program.${N}» Deux nombres est le choix le plus courant, pas une règle. Ce que tu choisis, tu le défends, et ta liste d'aide le montre.`,
      revoir: 'sujet',
    },
    {
      question: `Ton programme appelle \`exit(1)\` sur un argument faux, après un \`malloc\` dont le pointeur est encore dans une variable de \`main\`, jamais libéré. Que dit valgrind${N}?`,
      options: [
        `Rien${N}: \`exit\` libère toute la mémoire allouée`,
        `Les octets sont «${N}still reachable${N}»${N}: encore là à la sortie, même si rien n'est «${N}definitely lost${N}»`,
        `Le programme plante avant la fin`,
      ],
      bonne: 1,
      explication: `\`exit\` ne libère rien de ce que tu as alloué. Valgrind compte ces octets «${N}in use at exit${N}». Le plus simple${N}: avoir le moins de choses allouées possible au moment où tu sais qu'un argument est faux.`,
      revoir: 'sortir',
    },
  ],
  defi: `Ton correcteur te demande d'accepter aussi la virgule comme séparateur décimal (\`./fractol julia -0,8 0,156\` doit donner la même image que \`-0.8 0.156\`), ou de refuser, avec un message, une partie réelle hors de [-2, 2]. Fais l'une des deux dans ton fract-ol, sans IA, en quelques minutes${N}: combien de fonctions as-tu touchées, et \`abc\`, \`""\` et \`0.2.5\` affichent-ils toujours la liste avant de quitter proprement${N}?`,
  precedent: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  suivant: { slug: 'nombres-complexes', titre: 'Nombres complexes' },
}
