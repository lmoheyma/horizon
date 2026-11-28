// Page « Une carte en mémoire » : matiere dans docs/ressources/so_long-carte.md, concept 3, §5 et annexe A (grille.c).
// Les sorties sont celles de l'image amd64 du banc so_long (gcc 11.4, glibc 2.35, valgrind 3.18.1) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Citation MiniLibX : commentaire de mlx.h (commit f07d00f du banc). N1570 6.4.5p7 n'est pas cite mot pour mot (carte §5.A.12) : la page dit seulement « comportement indefini ».
// Regle anti-corrigé (carte §5) : aucun programme ne lit un fichier ni ne charge une carte. Toutes les grilles sont des jouets ecrits en dur (litteraux, ou strdup
// de litteraux) ; les programmes affichent, ecrivent une case ou liberent. Aucune fonction de copie de grille : la copie avant de marquer reste une idee,
// montree par le piege g2 = g et par strdup d'une seule ligne ; la copie entiere n'est donnee que par l'etape « Les fleches » (a dessiner). Le rectangle, les murs et le parcours sont laisses aux pages valider-une-carte et chemin-valide.
// Double free sans valgrind : « free(): double free detected in tcache 2 », code 134, observe au banc (glibc 2.35) ; en prose sans `verif`, le message depend de la glibc.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const COORD = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	char	*g[] = {"11111", "1P0C1", "100E1", "11111", NULL};
	int		y;

	printf("g[1][3] = %c\\n", g[1][3]);
	printf("g[3][1] = %c\\n", g[3][1]);
	y = 0;
	while (g[y])
	{
		printf("y = %d : %s\\n", y, g[y]);
		y++;
	}
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const TAILLE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <string.h>

int	main(void)
{
	char	*g[] = {"11111", "1P0C1", "100E1", "11111", NULL};
	int		h;

	h = 0;
	while (g[h])
		h++;
	printf("hauteur = %d, largeur = %zu\\n", h, strlen(g[0]));
	printf("sizeof(g) / sizeof(g[0]) = %zu\\n", sizeof(g) / sizeof(g[0]));
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const BORDS = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	char	*g[] = {"111", "1P1", "111", NULL};

	printf("g[1][3] == 0 : %d\\n", g[1][3] == '\\0');
	printf("g[3] == NULL : %d\\n", g[3] == NULL);
	printf("lecture de g[3][0]...\\n");
	fflush(stdout);
	printf("%c\\n", g[3][0]);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out; echo "code de sortie : $?"`

const LITTERAL = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	char	*g[] = {"111", "1P1", "111", NULL};

	printf("ecriture dans g[1][1]...\\n");
	fflush(stdout);
	g[1][1] = '0';
	printf("g[1] = %s\\n", g[1]);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out; echo "code de sortie : $?"`

const A_PLAT = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int	main(void)
{
	char	**g;
	char	**g2;

	g = malloc(4 * sizeof(char *));
	g[0] = strdup("111");
	g[1] = strdup("1P1");
	g[2] = strdup("111");
	g[3] = NULL;
	g2 = g;
	g2[1][1] = '*';
	printf("g2[1] = %s, g[1] = %s\\n", g2[1], g[1]);
	printf("g == g2 : %d\\n", g == g2);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const UNE_LIGNE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int	main(void)
{
	char	*g[] = {"111", "1P1", "111", NULL};
	char	*ligne;

	ligne = strdup(g[1]);
	ligne[1] = '*';
	printf("ligne = %s, g[1] = %s\\n", ligne, g[1]);
	free(ligne);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -g t.c && valgrind -q --leak-check=full ./a.out`

const DOUBLE_FREE = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdlib.h>
#include <string.h>

int	main(void)
{
	char	**g;
	char	**g2;

	g = malloc(4 * sizeof(char *));
	g[0] = strdup("111");
	g[1] = strdup("1P1");
	g[2] = strdup("111");
	g[3] = NULL;
	g2 = g;
	free(g[0]);
	free(g[1]);
	free(g[2]);
	free(g);
	free(g2);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -g t.c && valgrind -q ./a.out 2>&1 | grep -E 'Invalid free|free.d'`

const SIZEOF_FONCTION = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

void	taille(char **g)
{
	printf("dans taille : %zu\\n", sizeof(g) / sizeof(g[0]));
}

int	main(void)
{
	char	*g[] = {"111", "1P1", "111", NULL};

	printf("dans main : %zu\\n", sizeof(g) / sizeof(g[0]));
	taille(g);
	return (0);
}
EOF
cc -Wall -Wextra t.c 2>&1 | grep -o 'warning: .*' ; ./a.out`

export const grilleEnMemoire: DocsPage = {
  projet: 'so_long',
  slug: 'grille-en-memoire',
  titre: 'Une carte en mémoire',
  intro: `Après cette page, tu sauras dessiner une carte rangée en tableau de chaînes, lire une case avec \`g[y][x]\` sans inverser les deux, donner la hauteur et la largeur d'une grille, et dire ce qu'il y a juste après son bord. Tu sauras pourquoi on n'écrit pas dans une grille de littéraux, pourquoi \`g2 = g\` ne copie rien, et comment libérer une grille sans fuite ni double \`free\`. Toutes les grilles de la page sont des jouets écrits en dur${N}: aucune ne vient d'un fichier.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'lire-le-fichier-ber', titre: 'Lire le fichier .ber' },
  mans: ['man 3 strdup', 'man 3 malloc', 'man 3 free'],
  comprendre: [
    { type: 'titre', id: 'tableau', texte: 'Un tableau de chaînes, une chaîne par ligne' },
    {
      type: 'texte',
      texte: `Le sujet ne dit pas comment ranger la carte. Il dit seulement «${N}The map must be rectangular.${N}» et «${N}You must be able to parse any kind of map, as long as it respects the above rules.${N}» La forme la plus simple est celle que tu connais depuis \`ft_split\`${N}: un \`char **\`, un tableau de pointeurs dont chaque case pointe vers une ligne, et un \`NULL\` dans la case après la dernière. C'est une forme possible, pas une obligation${N}: un seul bloc de \`largeur × hauteur\` caractères, où la case \`(x, y)\` est à l'indice \`y × largeur + x\`, marche aussi.`,
    },
    {
      type: 'texte',
      texte: `Ce qu'il faut savoir du \`char **\` est dans [char ** et ft_split](/comprendre/libft/tableaux-de-chaines)${N}: le tableau ne contient que des adresses (8 octets chacune), chaque ligne est un bloc à part avec son \`\\0\`, et libérer, c'est un \`free\` par ligne, puis un pour le tableau, dans cet ordre. Si un de ces points te semble flou, relis-la avant la suite${N}: cette page s'en sert sans le redire. Pour regarder une grille sans lire de fichier, on l'écrit en dur${N}: \`char *g[] = {"11111", "1P0C1", "100E1", "11111", NULL};\`. C'est un tableau de 5 pointeurs, posé dans \`main\`, dont les quatre premiers pointent vers des **littéraux** de chaîne. On y reviendra${N}: ces littéraux ne se modifient pas.`,
    },

    { type: 'titre', id: 'y-x', texte: `Ligne d'abord${N}: g[y][x]` },
    {
      type: 'texte',
      texte: `\`g[1]\` est la ligne d'indice 1, une chaîne. \`g[1][3]\` est le caractère d'indice 3 de cette chaîne. Le premier indice choisit donc la **ligne**, \`y\`${N}; le second la **colonne**, \`x\`. On écrit \`(x, y)\` en parlant, \`g[y][x]\` en C. Le programme affiche deux cases, puis chaque ligne avec son \`y\`.`,
    },
    {
      type: 'prediction',
      id: 'coordonnees',
      terminal: 'bash',
      commande: COORD,
      placeholder: `Le caractère de g[1][3], celui de g[3][1]`,
      sortie: 'g[1][3] = C\ng[3][1] = 1\ny = 0 : 11111\ny = 1 : 1P0C1\ny = 2 : 100E1\ny = 3 : 11111',
      surligner: ['g[1][3] = C', 'g[3][1] = 1'],
      explication: `\`g[1][3]\`${N}: ligne 1, colonne 3, le \`C\`. \`g[3][1]\`${N}: ligne 3, colonne 1, un mur de la dernière ligne. Inverser les deux indices ne fait pas d'erreur de compilation, ni souvent de plantage${N}: on lit une autre case, ou, si la grille n'est pas carrée, en dehors de la grille (ici, \`g[4][1]\` au lieu de \`g[1][4]\` passe par le \`NULL\` et plante). Le \`y\` grandit en descendant, comme les lignes d'un fichier. C'est aussi le repère de la MiniLibX, qui le dit dans \`mlx.h\`${N}: «${N}origin for x & y is top left corner of the window${N}», «${N}y down is positive${N}». Une case \`(x, y)\` de ta grille et un point \`(x, y)\` de la fenêtre se lisent dans le même sens${N}: le passage de l'un à l'autre est pour [Images et tuiles](/comprendre/so_long/images-et-tuiles).`,
      verif: { commande: COORD, attendu: '(?<![\\s\\S])g\\[1\\]\\[3\\] = C\\ng\\[3\\]\\[1\\] = 1\\ny = 0 : 11111\\ny = 1 : 1P0C1\\ny = 2 : 100E1\\ny = 3 : 11111\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'taille', texte: 'Hauteur et largeur' },
    {
      type: 'texte',
      texte: `La **hauteur** est le nombre de lignes${N}: on compte les pointeurs jusqu'au \`NULL\`. La **largeur** est le nombre de cases d'une ligne${N}: sa longueur, sans \`\\n\`. Le programme les calcule, puis essaie une autre façon de compter les lignes, avec \`sizeof\`.`,
    },
    {
      type: 'prediction',
      id: 'hauteur-largeur',
      terminal: 'bash',
      commande: TAILLE,
      placeholder: `La hauteur, la largeur, et ce que donne sizeof`,
      sortie: 'hauteur = 4, largeur = 5\nsizeof(g) / sizeof(g[0]) = 5',
      surligner: ['sizeof(g) / sizeof(g[0]) = 5'],
      explication: `4 lignes de 5 cases. \`sizeof\` dit 5${N}: il compte les cases du tableau, et le \`NULL\` en occupe une. Surtout, il ne marche qu'ici, sur un tableau déclaré dans la même fonction${N}: la section Essaie le passe à une fonction. Une grille lue dans un fichier, allouée avec \`malloc\`, n'est jamais un tableau pour \`sizeof\`${N}: la hauteur se compte. \`strlen(g[0])\` ne donne que la largeur de la **première** ligne${N}; «${N}rectangular${N}» demande que toutes aient la même, et ce que tu vérifies est pour [Les règles d'une carte valide](/comprendre/so_long/valider-une-carte).`,
      verif: { commande: TAILLE, attendu: '(?<![\\s\\S])hauteur = 4, largeur = 5\\nsizeof\\(g\\) / sizeof\\(g\\[0\\]\\) = 5\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Une ligne rendue par get_next_line garde son \`\\n\`, sauf la dernière du fichier si elle n'en a pas (voir [Lire le fichier .ber](/comprendre/so_long/lire-le-fichier-ber)). Dans ta grille, une ligne vaut-elle \`"11111\\n"\` ou \`"11111"\`${N}? Choisis, et que tout ton code le sache${N}: la largeur, le dessin et la fenêtre en dépendent.`,
    },

    { type: 'titre', id: 'bords', texte: 'Juste après le bord' },
    {
      type: 'texte',
      texte: `Sur une grille de 3 lignes de 3 cases, \`x\` va de 0 à 2 et \`y\` de 0 à 2. Que vaut \`g[1][3]\`, juste à droite de la ligne 1${N}? Et \`g[3]\`, juste sous la dernière ligne${N}? Le programme les regarde, puis lit \`g[3][0]\`.`,
    },
    {
      type: 'prediction',
      id: 'apres-le-bord',
      terminal: 'bash',
      commande: BORDS,
      placeholder: `Les deux tests, puis ce qui arrive à la lecture`,
      sortie: 'g[1][3] == 0 : 1\ng[3] == NULL : 1\nlecture de g[3][0]...\ncode de sortie : 139',
      surligner: ['code de sortie : 139'],
      explication: `À droite, \`g[1][3]\` est le \`\\0\` de la ligne${N}: il existe, on peut le lire, mais ce n'est pas une case. Dessous, \`g[3]\` est le \`NULL\`, et lire \`g[3][0]\`, c'est lire à l'adresse 0${N}: Segmentation fault, code 139 (128 + 11, le numéro du signal). Plus loin, \`g[1][4]\`, \`g[4]\` ou \`g[-1]\`, il n'y a plus rien de prévu${N}: c'est un accès hors limites, un comportement indéfini, qui peut planter ou rendre n'importe quel octet. Une case n'existe que si \`0 <= y < hauteur\` et \`0 <= x < largeur\`. Garde la question pour [Chemin valide](/comprendre/so_long/chemin-valide)${N}: si quelque chose avance de case en case, qu'est-ce qui l'empêche d'arriver au bord, puis de le dépasser${N}?`,
      verif: { commande: BORDS, attendu: '(?<![\\s\\S])g\\[1\\]\\[3\\] == 0 : 1\\ng\\[3\\] == NULL : 1\\nlecture de g\\[3\\]\\[0\\]\\.\\.\\.\\n(.*Segmentation fault.*\\n)?code de sortie : 139\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'litteral', texte: 'Un littéral ne se modifie pas' },
    {
      type: 'texte',
      texte: `Dans le jeu, la carte change${N}: un \`C\` ramassé devient un \`0\`, le \`P\` se déplace, si tu choisis de les écrire dans la grille. Essayons sur la grille jouet${N}: le joueur quitte sa case, \`g[1][1] = '0'\`. Ça compile sans un warning.`,
    },
    {
      type: 'prediction',
      id: 'ecrire-litteral',
      terminal: 'bash',
      commande: LITTERAL,
      placeholder: `La ligne g[1] affichée, ou autre chose`,
      sortie: 'ecriture dans g[1][1]...\ncode de sortie : 139',
      surligner: ['code de sortie : 139'],
      explication: `Segmentation fault. \`"1P1"\` est un littéral${N}: la norme C dit que modifier un littéral de chaîne est un comportement indéfini (C11, 6.4.5). Sous Linux, ils sont rangés dans une zone en lecture seule, et l'écriture plante${N}; la carte l'a vu sur macOS${N}: Bus error (code 138). Le \`fflush\` sert à voir la première ligne avant le plantage. Une grille construite en lisant un fichier n'a pas ce problème${N}: chaque ligne vient de \`malloc\` (ta get_next_line l'alloue), et elle t'appartient. Le piège est donc pour tes **tests**${N}: une grille jouet en littéraux se lit, elle ne s'écrit pas. Pour un test qui écrit, fais \`strdup\` de chaque ligne.`,
      verif: { commande: LITTERAL, attendu: '(?<![\\s\\S])ecriture dans g\\[1\\]\\[1\\]\\.\\.\\.\\n(.*Segmentation fault.*\\n)?code de sortie : 139\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'copie', texte: `Marquer sans abîmer${N}: la question de la copie` },
    {
      type: 'texte',
      texte: `La page [Chemin valide](/comprendre/so_long/chemin-valide) parle de parcourir la carte en **marquant** les cases déjà vues. Marquer, c'est écrire dans la grille. Or, après la vérification, le jeu a besoin de la carte d'origine, avec ses \`C\`, son \`E\` et son \`P\` à leur place. D'où une idée${N}: marquer une **copie**, et garder l'originale intacte. Encore faut-il que ce soit une vraie copie.`,
    },
    {
      type: 'texte',
      texte: `Premier réflexe${N}: \`g2 = g\`. Le programme construit une grille jouet modifiable (\`strdup\` de trois littéraux), fait \`g2 = g\`, écrit une \`*\` dans \`g2\` et affiche les deux grilles. Il ne parcourt rien.`,
    },
    {
      type: 'prediction',
      id: 'a-plat',
      terminal: 'bash',
      commande: A_PLAT,
      placeholder: `Ce que contient g[1] après l'écriture dans g2[1]`,
      sortie: 'g2[1] = 1*1, g[1] = 1*1\ng == g2 : 1',
      surligner: ['g[1] = 1*1', 'g == g2 : 1'],
      explication: `\`g2 = g\` copie **une adresse**, 8 octets. \`g\` et \`g2\` désignent le même tableau, donc les mêmes lignes${N}: écrire par l'un, c'est écrire dans l'autre. Même piège un cran plus bas${N}: un nouveau tableau de pointeurs dont chaque case reçoit \`g[y]\` est bien un autre tableau, mais ses cases pointent vers les mêmes lignes. Dessine les deux cas sur papier, flèches comprises.`,
      verif: { commande: A_PLAT, attendu: '(?<![\\s\\S])g2\\[1\\] = 1\\*1, g\\[1\\] = 1\\*1\\ng == g2 : 1\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Ce qui sépare deux lignes, c'est deux blocs de mémoire. \`strdup\` en fait un nouveau${N}: le programme suivant copie **une seule** ligne d'une grille de littéraux et écrit dans la copie.`,
    },
    {
      type: 'prediction',
      id: 'une-ligne',
      terminal: 'bash',
      commande: UNE_LIGNE,
      placeholder: `La copie, l'originale, et ce que dit valgrind`,
      sortie: 'ligne = 1*1, g[1] = 1P1',
      surligner: ['g[1] = 1P1'],
      explication: `La copie change, l'originale non, et valgrind (\`-q\` n'affiche que les erreurs) ne dit rien. Et l'écriture ne plante pas${N}: elle se fait dans le bloc de \`strdup\`, pas dans le littéral. Que faut-il de plus pour qu'une grille **entière** ne partage rien avec l'originale${N}? Ta réponse est la troisième flèche de l'étape «${N}Les flèches${N}», dans Essaie. Combien d'allocations pour une grille de \`h\` lignes, et que fait ta copie si l'une d'elles échoue au milieu${N}? La deuxième question est celle de la section «${N}Une allocation échoue au milieu${N}» de [char ** et ft_split](/comprendre/libft/tableaux-de-chaines).`,
      verif: { commande: UNE_LIGNE, attendu: '(?<![\\s\\S])ligne = 1\\*1, g\\[1\\] = 1P1\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'liberation', texte: 'Libérer une grille, et seulement une fois' },
    {
      type: 'texte',
      texte: `«${N}Memory leaks will not be tolerated.${N}» Une grille, c'est \`hauteur + 1\` blocs${N}: les lignes et le tableau. Une copie en fait autant. Deux erreurs reviennent. La première${N}: libérer les lignes et oublier le tableau. Sur la grille jouet de trois lignes, valgrind compte alors un bloc perdu de 32 octets, le tableau (4 pointeurs de 8 octets, \`NULL\` compris)${N}: la boucle qui libère les lignes s'arrête au \`NULL\`, et le tableau qui le contient se libère **après** elle. La seconde vient de la copie à plat. Avec \`g2 = g\`, on croit avoir deux grilles, on libère donc «${N}les deux${N}»${N}: les lignes et le tableau de \`g\`, puis \`free(g2)\`. On ne garde que les erreurs de valgrind.`,
    },
    {
      type: 'prediction',
      id: 'double-free',
      terminal: 'bash',
      commande: DOUBLE_FREE,
      placeholder: `L'erreur de valgrind, et sur quel bloc`,
      sortie: "==1== Invalid free() / delete / delete[] / realloc()\n==1==  Address 0x4a8b040 is 0 bytes inside a block of size 32 free'd",
      surligner: ['Invalid free()', "block of size 32 free'd"],
      explication: `\`free(g2)\` rend une deuxième fois le bloc de 32 octets que \`free(g)\` vient de rendre${N}: un double \`free\`, que valgrind appelle «${N}Invalid free${N}». Sans valgrind, la glibc arrête souvent le programme avec «${N}free(): double free detected in tcache 2${N}» (code 134, le signal 6, \`SIGABRT\`), mais ce n'est pas garanti. La règle est la même que dans [malloc, calloc et à qui appartient la mémoire](/comprendre/libft/allocation-et-propriete)${N}: chaque bloc a **un** propriétaire, qui le libère une fois. Avec une vraie copie, il y a deux grilles, donc deux libérations complètes. Avec \`g2 = g\`, il n'y en a qu'une.`,
      verif: { commande: DOUBLE_FREE, attendu: "(?<![\\s\\S])==\\d+== Invalid free\\(\\) / delete / delete\\[\\] / realloc\\(\\)\\n==\\d+== +Address 0x[0-9A-Fa-f]+ is 0 bytes inside a block of size 32 free'd\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'a-cote', texte: 'Ce qu\'on garde à côté de la grille' },
    {
      type: 'texte',
      texte: `La grille dit ce qu'il y a sur chaque case. Le jeu a besoin d'autres choses${N}: où est le joueur, combien de collectibles restent, combien de mouvements il a faits (le sujet veut ce nombre «${N}displayed in the shell${N}»), et plus tard la fenêtre et les images. Les relire dans la grille à chaque touche, ou les garder à part${N}? C'est ton choix, et la façon dont tes fonctions y accéderont aussi.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'sizeof-fonction', texte: 'sizeof dans une fonction' },
    {
      type: 'texte',
      texte: `Même calcul qu'au-dessus, mais une fois dans \`main\` et une fois dans une fonction qui reçoit la grille. Le programme est compilé sans \`-Werror\`, pour voir le warning de \`cc\` et lancer quand même.`,
    },
    {
      type: 'prediction',
      id: 'sizeof',
      terminal: 'bash',
      commande: SIZEOF_FONCTION,
      placeholder: `Le nombre affiché dans main, puis dans taille`,
      sortie: "warning: division 'sizeof (char **) / sizeof (char *)' does not compute the number of array elements [-Wsizeof-pointer-div]\ndans main : 4\ndans taille : 1",
      surligner: ['dans taille : 1'],
      explication: `Dans \`main\`, \`g\` est un tableau de 4 pointeurs${N}: 32 / 8 = 4. Passé à \`taille\`, il devient un \`char **\`, un seul pointeur${N}: 8 / 8 = 1, quelle que soit la grille. \`cc\` le voit et prévient${N}; avec \`-Werror\`, comme au cluster, ça ne compile pas. Une hauteur ne se calcule pas avec \`sizeof\`.`,
      verif: { commande: SIZEOF_FONCTION, attendu: "(?<![\\s\\S])warning: division 'sizeof \\(char \\*\\*\\) / sizeof \\(char \\*\\)' does not compute the number of array elements \\[-Wsizeof-pointer-div\\]\\ndans main : 4\\ndans taille : 1\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'sur-papier', texte: 'Sur papier, puis au clavier' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Les coordonnées', texte: `Sur une grille jouet de 4 lignes de 7 cases, dessinée à la main, place un \`P\`, un \`C\` et un \`E\`. Écris \`g[?][?]\` pour chacun, puis l'inverse${N}: pour \`g[2][5]\`, montre la case. Fais-le aussi pour une case juste après le bord droit et une juste sous la grille, et dis ce qu'il y a à ces adresses.` },
        { titre: 'Les flèches', texte: `Dessine en mémoire une grille de 3 lignes, puis, à côté, trois «${N}copies${N}»${N}: \`g2 = g\`, un nouveau tableau qui reçoit les mêmes adresses, et un nouveau tableau dont chaque ligne vient de \`strdup\`. Pour chacune${N}: une écriture dans la copie change-t-elle \`g\`${N}? Combien de \`free\` en tout à la fin, sans fuite ni double \`free\`${N}?` },
        { titre: 'Au clavier', texte: `Reprends le programme de la section «${N}Ligne d'abord${N}» et ajoute une fonction qui affiche une grille jouet avec les numéros de colonne au-dessus et de ligne à gauche. Ensuite, avec une grille faite de \`strdup\`, écris une \`*\` à une case que tu choisis par \`(x, y)\`, affiche, libère, et passe-le sous valgrind.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Dans \`char *g[] = {"111", "1a1", "111", NULL}\`, où est \`a\`${N}?`,
      options: [`\`g[1][1]\``, `\`g[0][1]\``, `\`g[1][0]\``],
      bonne: 0,
      explication: `Ligne d'indice 1, colonne d'indice 1. Les indices commencent à 0${N}: la première ligne est \`g[0]\`.`,
      revoir: 'y-x',
    },
    {
      question: `La case de la ligne 2, colonne 0${N}?`,
      options: [`\`g[0][2]\``, `\`g[2][0]\``, `\`g[2][2]\``],
      bonne: 1,
      explication: `\`g[y][x]\`${N}: la ligne d'abord, la colonne ensuite. \`g[0][2]\` est la colonne 2 de la ligne 0.`,
      revoir: 'y-x',
    },
    {
      question: `Peut-on écrire \`g[1][1] = 'x';\` dans la grille de la première question${N}?`,
      options: [
        `Oui${N}: \`g\` est un tableau déclaré dans \`main\``,
        `Non${N}: les lignes sont des littéraux, les modifier est un comportement indéfini`,
        `Oui, mais seulement avec \`-Werror\` désactivé`,
      ],
      bonne: 1,
      explication: `Le tableau de pointeurs est modifiable, pas les chaînes vers lesquelles il pointe. Au banc, l'écriture donne Segmentation fault. Pour écrire, \`strdup\` chaque ligne.`,
      revoir: 'litteral',
    },
    {
      question: `Une grille \`g\` vient de \`malloc\` et \`strdup\`. On fait \`g2 = g\`, puis \`g2[1][1] = '*'\`. Que devient \`g[1][1]\`${N}?`,
      options: [
        `Rien${N}: \`g2\` est une copie`,
        `\`'*'\`${N}: \`g\` et \`g2\` désignent les mêmes lignes`,
        `Le programme plante`,
      ],
      bonne: 1,
      explication: `\`g2 = g\` copie une adresse. Pour marquer sans abîmer, il faut d'autres blocs, pas une autre adresse (voir la section sur la copie). Et, à la fin, une seule libération pour \`g\` et \`g2\` réunis.`,
      revoir: 'copie',
    },
    {
      question: `Une grille de 5 lignes, chacune allouée, dans un tableau alloué. Combien d'appels à \`free\`${N}?`,
      options: [`1`, `5`, `6`],
      bonne: 2,
      explication: `Un par ligne, puis un pour le tableau, après les lignes${N}: 6. Avec \`free(g)\` seul, les 5 lignes fuient${N}; sans lui, c'est le tableau.`,
      revoir: 'liberation',
    },
  ],
  defi: `Ton correcteur te demande d'afficher la carte dans le shell à chaque mouvement, ou de garder, pour chaque case, le nombre de fois où le joueur y est passé. Fais l'un des deux, sans IA, et chronomètre-toi. Où ranges-tu ces compteurs, et qui les libère${N}?`,
  precedent: { slug: 'lire-le-fichier-ber', titre: 'Lire le fichier .ber' },
  suivant: { slug: 'valider-une-carte', titre: 'Les règles d\'une carte valide' },
}
