// Page « Une grille de hauteurs » : matiere dans docs/ressources/fdf-carte.md, concept 3, §2.3 (pylone, tres grandes cartes, rotations arrondies), §5.A.2 et §5.B.2.
// Les sorties sont celles de l'image amd64 du banc so_long (gcc 11.4, glibc 2.35, valgrind 3.18.1) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Les faits sur les cartes de l'intra (42, t1, mars, julia, pylone, plat) viennent du releve de la carte (§2.3, annexe A « cartes ») : le banc n'a pas ces fichiers, aucune `verif` n'en depend.
// Regle anti-corrigé (carte §5) : aucune struct de point ni de carte, aucune fonction qui alloue, remplit ou libere une grille. Le tableau [y][x] se montre sur des
// tableaux jouets d'int ecrits en dur (int g[3][4], int g[2][5]) ; la carte jouet n'est lue que par awk sur une ligne ou un champ. Le seul malloc est une ligne
// jouet de 3 int, pour montrer une lecture hors du bloc sous valgrind. Ce qu'on garde par point, la forme de la grille et la facon de lire une carte de taille
// inconnue restent des questions ; les tailles se calculent (octets par point x points) en arithmetique shell. La formule du nombre de segments n'est pas donnee.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const COORD = `cd "$(mktemp -d)"
printf '0 0 0 0\\n0 10 10 0\\n0 0 5 0\\n' > jouet.fdf
awk 'NR == 1 {print "largeur", NF} END {print "hauteur", NR}' jouet.fdf
awk 'NR == 2 {print $3}' jouet.fdf
awk 'NR == 3 {print $3}' jouet.fdf`

const TABLEAU = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	int	g[3][4] = {{0, 0, 0, 0}, {0, 10, 10, 0}, {0, 0, 5, 0}};

	printf("g[2][1] = %d, g[1][2] = %d\\n", g[2][1], g[1][2]);
	printf("sizeof(g) = %zu, sizeof(g[0]) = %zu\\n", sizeof(g), sizeof(g[0]));
	printf("g[0][1] est %td int apres g[0][0]\\n", &g[0][1] - &g[0][0]);
	printf("g[1][0] est %td int apres g[0][0]\\n", &g[1][0] - &g[0][0]);
	printf("g[2][2] est %td int apres g[0][0]\\n", &g[2][2] - &g[0][0]);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c && ./a.out`

const POIDS = `OCTETS=8
for c in "42 19 11" "t1 200 200" "mars 200 116" "julia 500 500"; do
	set -- $c
	echo "$1 : $(($2 * $3)) points, $(($2 * $3 * OCTETS)) octets"
done`

const COURTE = `cd "$(mktemp -d)"
printf '1 2 3 4\\n1 2 3\\n1 2 3 4\\n1 2 3 4\\n' > courte.fdf
awk '{print NF}' courte.fdf | sort -n | uniq -c
awk 'NF != 4 {print "ligne " NR " : " NF " nombres"}' courte.fdf`

const HORS = `cd "$(mktemp -d)" && cat > h.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>

int	main(void)
{
	int				*ligne;
	volatile int	v;

	ligne = malloc(3 * sizeof(int));
	if (!ligne)
		return (1);
	ligne[0] = 0;
	ligne[1] = 7;
	ligne[2] = 0;
	v = ligne[3];
	(void)v;
	printf("fin\\n");
	free(ligne);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -g h.c -o h && ./h; echo "exit $?"
valgrind ./h 2>&1 | grep -oE 'Invalid read of size 4|0 bytes after a block of size 12|ERROR SUMMARY: [0-9]+ errors'`

const DECALAGE = `cd "$(mktemp -d)" && cat > d.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	int	g[2][5] = {{0, 0, 3, 0, 0}, {0, 3, 9, 3, 0}};

	printf("g[1][2] = %d, a %td int du debut\\n", g[1][2], &g[1][2] - &g[0][0]);
	printf("g[0][4] = %d, a %td int du debut\\n", g[0][4], &g[0][4] - &g[0][0]);
	printf("g[1][0] = %d, a %td int du debut\\n", g[1][0], &g[1][0] - &g[0][0]);
	printf("sizeof(g) = %zu\\n", sizeof(g));
	return (0);
}
EOF
cc -Wall -Wextra -Werror d.c && ./a.out`

export const grilleDeHauteurs: DocsPage = {
  projet: 'fdf',
  slug: 'grille-de-hauteurs',
  titre: 'Une grille de hauteurs',
  intro: `Après cette page, tu sauras ce que sont la largeur et la hauteur d'une carte, retrouver un point par \`[y][x]\` et dire où il tombe en mémoire, calculer ce que pèse une carte de 250${N}000 points selon ce que tu gardes pour chacun, et ce que la ligne courte de \`pylone.fdf\` impose à ta grille. La forme de ta grille reste la tienne${N}: la page pose les questions, elle ne donne ni structure ni fonction qui la remplit.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'lire-une-carte-fdf', titre: 'Lire une carte .fdf' },
  mans: ['man 3 malloc'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que dit le sujet' },
    {
      type: 'texte',
      texte: `Le sujet décrit le fichier en trois puces${N}: «${N}Each number represents a point in space: • The horizontal position corresponds to its abscissa. • The vertical position corresponds to its ordinate. • The value corresponds to its altitude.${N}» Le rang d'un nombre dans sa ligne est son abscisse, \`x\`${N}; le numéro de sa ligne est son ordonnée, \`y\`${N}; le nombre lui-même est son altitude, \`z\`. Ni \`x\` ni \`y\` ne sont écrits dans le fichier${N}: ils sont la **position** du nombre.`,
    },
    {
      type: 'texte',
      texte: `La **largeur** d'une carte est son nombre de points par ligne, sa **hauteur** son nombre de lignes. \`42.fdf\` fait 19 × 11${N}; dans les cartes de l'intra (copies publiques), \`t1.fdf\` fait 200 × 200, \`mars.fdf\` 200 × 116, \`julia.fdf\` 500 × 500. En C, on compte à partir de 0${N}: \`x\` va de 0 à largeur − 1, \`y\` de 0 à hauteur − 1. awk, lui, compte à partir de 1.`,
    },
    {
      type: 'prediction',
      id: 'coordonnees',
      terminal: 'bash',
      commande: COORD,
      placeholder: 'La largeur, la hauteur, puis les deux altitudes',
      sortie: 'largeur 4\nhauteur 3\n10\n5',
      surligner: ['largeur 4', 'hauteur 3'],
      explication: `4 × 3. \`NR == 2\` est la **deuxième** ligne pour awk, donc \`y = 1\`${N}; \`$3\` est le troisième champ, donc \`x = 2\`. Le point \`(x = 2, y = 1)\` a l'altitude 10, le point \`(2, 2)\` l'altitude 5. Un décalage de 1 entre la numérotation d'un outil et celle de ton code donne un point voisin, sans aucune erreur${N}: ton fil de fer serait juste faux.`,
      verif: { commande: COORD, attendu: '(?<![\\s\\S])largeur 4\\nhauteur 3\\n10\\n5\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'y-puis-x', texte: `[y][x]${N}: la ligne d'abord` },
    {
      type: 'texte',
      texte: `Comme dans so_long ([Une carte en mémoire](/comprendre/so_long/grille-en-memoire)), un tableau à deux dimensions s'indexe **ligne d'abord**${N}: \`g[y][x]\`. Ce programme recopie à la main les nombres de \`jouet.fdf\` dans un tableau d'\`int\` écrit en dur${N}; il ne lit aucun fichier. Il affiche deux cases, des tailles, et l'écart en mémoire entre la première case et trois autres (\`%td\` affiche une différence de pointeurs, comptée en \`int\`).`,
    },
    {
      type: 'prediction',
      id: 'tableau-jouet',
      terminal: 'bash',
      commande: TABLEAU,
      placeholder: 'Les deux cases, les deux tailles, puis les trois écarts',
      sortie: 'g[2][1] = 0, g[1][2] = 10\nsizeof(g) = 48, sizeof(g[0]) = 16\ng[0][1] est 1 int apres g[0][0]\ng[1][0] est 4 int apres g[0][0]\ng[2][2] est 10 int apres g[0][0]',
      surligner: ['g[1][2] = 10', 'est 4 int', 'est 10 int'],
      explication: `\`g[1][2]\` vaut 10, c'est le point \`(x = 2, y = 1)\` d'awk. \`g[2][1]\` vaut 0${N}: c'est le point \`(1, 2)\`, un autre, et rien ne prévient de l'inversion. \`sizeof(g)\` vaut 48 pour 12 cases${N}: un \`int\` fait 4 octets ici, une ligne 16. Les écarts montrent comment les cases sont rangées${N}: les lignes **bout à bout**. \`g[0][1]\` suit \`g[0][0]\`, \`g[1][0]\` commence 4 cases plus loin, une ligne entière, et \`g[2][2]\` est à 2 × 4 + 2 = 10. La case \`[y][x]\` est à \`y × largeur + x\` du début${N}: tu retrouveras ce calcul pour les pixels, dans [Pixels dans une image](/comprendre/fdf/pixels-dans-une-image).`,
      verif: { commande: TABLEAU, attendu: '(?<![\\s\\S])g\\[2\\]\\[1\\] = 0, g\\[1\\]\\[2\\] = 10\\nsizeof\\(g\\) = 48, sizeof\\(g\\[0\\]\\) = 16\\ng\\[0\\]\\[1\\] est 1 int apres g\\[0\\]\\[0\\]\\ng\\[1\\]\\[0\\] est 4 int apres g\\[0\\]\\[0\\]\\ng\\[2\\]\\[2\\] est 10 int apres g\\[0\\]\\[0\\]\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `\`int g[3][4]\` n'existe que si 3 et 4 sont connus à la compilation. La largeur et la hauteur d'une carte n'arrivent qu'à l'exécution. Deux formes se défendent${N}: un tableau de lignes allouées une par une, comme le \`char **\` de so_long mais d'\`int\`${N}; ou un seul bloc de largeur × hauteur cases, où tu calcules toi-même \`y × largeur + x\`. Combien de \`malloc\` pour chacune, combien de \`free\`, et que libérer si le \`malloc\` de la trentième ligne échoue${N}? C'est la question de \`ft_split\`, dans [char ** et ft_split](/comprendre/libft/tableaux-de-chaines), et valgrind la tranche comme dans [Mémoire et fuites](/comprendre/get_next_line/memoire-et-fuites).`,
    },

    { type: 'titre', id: 'par-point', texte: `Que garder pour chaque point${N}?` },
    {
      type: 'texte',
      texte: `Une fois les nombres convertis, le texte de la carte ne sert plus. Ce qui reste, c'est ce que tu décides de garder pour chaque case. Aucune réponse n'est imposée${N}; chacune se défend en soutenance.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'L\'altitude', texte: `Les cartes de l'intra vont de -67 (\`10-70.fdf\`) à 252 (\`t1.fdf\`). Quel type la contient sans perte${N}? Un \`char\` suffirait-il${N}?` },
        { titre: 'La couleur', texte: `Certaines cartes en ont sur quelques points seulement, d'autres nulle part. Un point sans couleur écrite, faut-il le distinguer plus tard d'un point écrit avec ta couleur par défaut${N}? Si oui, comment${N}? [Couleurs et dégradés](/comprendre/fdf/couleurs-et-degrades) en a besoin.` },
        { titre: 'x et y', texte: `Ils sont déjà l'indice de la case. Les ranger aussi dans la case, est-ce utile, ou une deuxième copie qui peut contredire la première${N}?` },
        { titre: 'Les coordonnées à l\'écran', texte: `Ce que deviendra chaque point une fois projeté (pages suivantes)${N}: le recalculer à chaque dessin, ou le garder à côté${N}? Et si tu remplaces les nombres de la carte par des valeurs tournées, peux-tu encore revenir à la carte de départ${N}? La page [Bonus${N}: transformations](/comprendre/fdf/bonus-transformations) montre ce que deviennent des rotations répétées et arrondies.` },
        { titre: 'La largeur et la hauteur', texte: `Chaque fonction qui parcourt la grille en a besoin. Le sujet${N}: «${N}Global variables are forbidden.${N}» Où les ranger pour qu'elles voyagent avec la grille${N}?` },
      ],
    },

    { type: 'titre', id: 'taille', texte: 'Ce que pèse une grande carte' },
    {
      type: 'texte',
      texte: `Le poids de ta grille, c'est le nombre de points fois les octets que tu gardes par point. Ici, une **hypothèse**${N}: deux \`int\` par point, 8 octets. Change \`OCTETS\` pour ta propre réponse à la section précédente.`,
    },
    {
      type: 'prediction',
      id: 'poids',
      terminal: 'bash',
      commande: POIDS,
      placeholder: 'Points et octets des quatre cartes',
      sortie: '42 : 209 points, 1672 octets\nt1 : 40000 points, 320000 octets\nmars : 23200 points, 185600 octets\njulia : 250000 points, 2000000 octets',
      surligner: ['250000 points', '2000000 octets'],
      explication: `\`julia.fdf\`${N}: 250${N}000 points, 2 Mo avec deux \`int\` par point${N}; le fichier texte, lui, fait 2,8 Mo. Sur le tas, 2 Mo ne posent aucun problème. Un tableau **local**, lui, vit sur la pile, souvent limitée à 8 Mio (\`ulimit -s\` affiche alors 8192)${N}: c'est [BUFFER_SIZE](/comprendre/get_next_line/buffer-size) qui le montre. Et un tableau local de taille fixe devrait prévoir la plus grande carte qu'on te donnera${N}: laquelle${N}?`,
      verif: { commande: POIDS, attendu: '(?<![\\s\\S])42 : 209 points, 1672 octets\\nt1 : 40000 points, 320000 octets\\nmars : 23200 points, 185600 octets\\njulia : 250000 points, 2000000 octets\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Reste une question que la page ne tranche pas${N}: tu ne connais ni la largeur ni la hauteur avant d'avoir lu le fichier. Comment ranger des lignes dont tu ne sais pas encore combien il y en aura${N}? Plusieurs réponses existent${N}; la tienne doit marcher sur \`julia.fdf\` et se défendre en soutenance.`,
    },

    { type: 'titre', id: 'pylone', texte: 'La ligne 20 de pylone.fdf' },
    {
      type: 'texte',
      texte: `Dans les copies publiques des cartes de l'intra, \`pylone.fdf\` a 46 lignes de 48 nombres et sa ligne 20 n'en a que 47${N}; [Lire une carte .fdf](/comprendre/fdf/lire-une-carte-fdf) a montré pourquoi un découpage sur l'espace ne le voit pas. Que cette ligne soit encore dans le \`maps.zip\` actuel reste à vérifier. Pour awk, la ligne courte se trouve en deux commandes${N}:`,
    },
    {
      type: 'prediction',
      id: 'ligne-courte',
      terminal: 'bash',
      commande: COURTE,
      placeholder: 'Combien de lignes de chaque longueur, et laquelle est courte',
      sortie: '      1 3\n      3 4\nligne 2 : 3 nombres',
      surligner: ['1 3', 'ligne 2 : 3 nombres'],
      explication: `Une ligne de 3, trois de 4${N}: \`uniq -c\` donne, pour chaque longueur, combien de lignes l'ont. awk dit «${N}ligne 2${N}»${N}: en C, c'est \`y = 1\`. Sur \`pylone.fdf\`, la ligne 20 d'awk est donc \`y = 19\`. Si ta largeur vaut 48, prise sur la première ligne, que contient la case \`[19][47]\`${N}?`,
      verif: { commande: COURTE, attendu: '(?<![\\s\\S])\\s*1 3\\n\\s*3 4\\nligne 2 : 3 nombres\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Ce programme alloue **une** ligne jouet de 3 \`int\` et lit la quatrième case, celle qui n'existe pas. Il le lance seul, puis sous valgrind, dont on ne garde que trois morceaux de phrase.`,
    },
    {
      type: 'prediction',
      id: 'hors-de-la-ligne',
      terminal: 'bash',
      commande: HORS,
      placeholder: 'Le programme plante-t-il, et ce que dit valgrind',
      sortie: 'fin\nexit 0\nInvalid read of size 4\n0 bytes after a block of size 12\nERROR SUMMARY: 1 errors',
      surligner: ['exit 0', 'Invalid read of size 4', '0 bytes after a block of size 12'],
      explication: `Seul, le programme affiche «${N}fin${N}» et sort avec 0${N}: rien ne se voit. valgrind, lui, voit une lecture de 4 octets **juste après** le bloc de 12 octets alloué, une case de trop. La valeur lue est ce qui traînait là${N}: sur \`pylone.fdf\`, ce serait l'altitude d'un point qui n'existe pas, dessiné quand même. Ici valgrind la voit parce que la ligne vient de \`malloc\`${N}; plus loin du bloc, il peut ne rien voir, ou le programme planter.`,
      verif: { commande: HORS, attendu: '(?<![\\s\\S])fin\\nexit 0\\nInvalid read of size 4\\n0 bytes after a block of size 12\\nERROR SUMMARY: 1 errors\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Le sujet suppose la carte «${N}properly formatted${N}» et ajoute «${N}this doesn't mean that your program should crash when run${N}». Trois choix se défendent, aucun n'est imposé${N}: **refuser** la carte avec un message${N}; prendre la longueur de la ligne **la plus courte**, et perdre le dernier point des 46 autres${N}; **compléter** la ligne courte, mais avec quelle altitude${N}: 0, la valeur voisine${N}? La seule exigence${N}: ne jamais lire hors de ce que tu as rangé. Un correcteur peut lancer \`pylone.fdf\`${N}; ton choix, tu le dis avant lui.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Une carte vide, ou une ligne vide, donne une largeur ou une hauteur de 0. Une fenêtre ou une image de taille 0 fait tuer le programme par le serveur X (\`BadValue\`), sans repasser par ton code${N}: [MiniLibX${N}: compiler et ouvrir](/comprendre/so_long/minilibx-compiler-et-ouvrir) le montre. Que fait ton programme d'un fichier vide${N}?`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'decalage', texte: 'Où tombe une case' },
    {
      type: 'texte',
      texte: `Un autre tableau jouet, 2 lignes de 5, écrit en dur. Pour chaque case, prédis sa valeur et son écart avec \`g[0][0]\`, puis la taille du tableau.`,
    },
    {
      type: 'prediction',
      id: 'case-et-ecart',
      terminal: 'bash',
      commande: DECALAGE,
      placeholder: 'Valeur et écart de chaque case, puis sizeof(g)',
      sortie: 'g[1][2] = 9, a 7 int du debut\ng[0][4] = 0, a 4 int du debut\ng[1][0] = 0, a 5 int du debut\nsizeof(g) = 40',
      surligner: ['a 7 int', 'a 5 int'],
      explication: `\`g[1][2]\` est à 1 × 5 + 2 = 7, et vaut 9, le sommet. \`g[0][4]\`, dernière case de la première ligne, est à 4${N}; \`g[1][0]\`, première de la deuxième, juste après, à 5. 10 cases de 4 octets, 40. Si tu as écrit 1 × 2 + 2, tu as multiplié par la hauteur au lieu de la largeur.`,
      verif: { commande: DECALAGE, attendu: '(?<![\\s\\S])g\\[1\\]\\[2\\] = 9, a 7 int du debut\\ng\\[0\\]\\[4\\] = 0, a 4 int du debut\\ng\\[1\\]\\[0\\] = 0, a 5 int du debut\\nsizeof\\(g\\) = 40\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'vraies-cartes', texte: 'Les cartes de l\'intra' },
    {
      type: 'texte',
      texte: `Dans le dossier des cartes de l'intra (copies publiques), récupéré comme dans [Lire une carte .fdf](/comprendre/fdf/lire-une-carte-fdf), affiche la largeur de la première ligne, la hauteur et le nombre de points de chaque carte, puis cherche la ligne courte de \`pylone.fdf\`.`,
    },
    {
      type: 'commande',
      terminal: 'bash',
      commande: `for f in *.fdf; do awk 'NR == 1 {l = NF} END {print FILENAME " : " l " x " NR " = " l * NR " points"}' "$f"; done
awk '{print NF}' pylone.fdf | sort -n | uniq -c
awk 'NF == 47 {print "ligne", NR}' pylone.fdf`,
    },
    {
      type: 'texte',
      texte: `Tu dois trouver \`julia.fdf : 500 x 500 = 250000 points\`, \`plat.fdf : 10 x 14\` (la hauteur d'awk, pas celle de \`wc -l\`), et pour \`pylone.fdf\` une ligne de 47, 46 de 48, la ligne 20. Multiplie ensuite le nombre de points de la plus grande carte par **tes** octets par point.`,
    },

    { type: 'titre', id: 'segments', texte: `Combien de segments${N}?` },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Sur papier, 3 × 2', texte: `Dessine 3 points sur 2 lignes et relie chaque point à son voisin de droite et à son voisin du dessous. Compte les segments${N}: tu dois en trouver 7.` },
        { titre: 'La formule', texte: `Combien de segments horizontaux dans une ligne de largeur \`L\`${N}? Combien de lignes${N}? Même question pour les verticaux. Écris le total pour une grille \`L × H\`, et vérifie qu'il donne 7 pour 3 × 2.` },
        { titre: 'Les grandes cartes', texte: `Applique-la à \`julia.fdf\`${N}: tu dois trouver 499${N}000. Puis à \`42.fdf\`. C'est le nombre de segments que ton programme trace à chaque dessin${N}; [Tracer un segment](/comprendre/fdf/tracer-un-segment) montre ce que coûte un seul.` },
      ],
    },

    { type: 'titre', id: 'tes-choix', texte: 'Tes choix, par écrit' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Par point', texte: `Écris ce que tu gardes pour chaque point, avec le type de chaque valeur, et le poids de \`julia.fdf\` qui en découle.` },
        { titre: 'La forme', texte: `Un bloc ou des lignes${N}? Combien de \`malloc\` et de \`free\` pour \`42.fdf\`${N}? Que libères-tu si un \`malloc\` échoue au milieu${N}? Vérifie-le sous valgrind sur ton propre code.` },
        { titre: 'pylone.fdf', texte: `Refuser, la plus courte ou compléter${N}: ton choix en une phrase, et la preuve que ton programme ne lit pas la case \`[19][47]\`${N}: valgrind propre sur \`pylone.fdf\`.` },
      ],
    },
  ],
  verifie: [
    {
      question: `En comptant à partir de 0, le point de la colonne 3, ligne 2${N}: quelle case${N}?`,
      options: [
        `\`g[3][2]\`${N}: la colonne d'abord`,
        `\`g[2][3]\`${N}: la ligne d'abord`,
        `Les deux${N}: le tableau est symétrique`,
      ],
      bonne: 1,
      explication: `Un tableau rangé ligne d'abord s'indexe \`[y][x]\`. \`g[3][2]\` désigne un autre point, colonne 2, ligne 3, s'il existe, et rien ne signale l'erreur.`,
      revoir: 'y-puis-x',
    },
    {
      question: `Dans \`int g[3][4]\`, à combien d'\`int\` de \`g[0][0]\` se trouve \`g[1][2]\`${N}?`,
      options: [
        `5${N}: 1 × 3 + 2`,
        `6${N}: 1 × 4 + 2`,
        `9${N}: 2 × 4 + 1`,
      ],
      bonne: 1,
      explication: `Les lignes sont rangées bout à bout, chacune de 4 cases${N}: \`y × largeur + x\` = 1 × 4 + 2 = 6. Multiplier par la hauteur, 3, est l'erreur classique.`,
      revoir: 'y-puis-x',
    },
    {
      question: `\`julia.fdf\` fait 500 × 500. Avec deux \`int\` de 4 octets par point, combien pèse la grille${N}?`,
      options: [
        `250${N}000 octets`,
        `2${N}000${N}000 octets`,
        `2,8 Mo, la taille du fichier`,
      ],
      bonne: 1,
      explication: `250${N}000 points × 8 octets = 2${N}000${N}000. Le fichier texte, 2,8 Mo, ne compte plus une fois les nombres convertis.`,
      revoir: 'taille',
    },
    {
      question: `\`pylone.fdf\`, dans les copies publiques des cartes de l'intra, est-elle régulière${N}?`,
      options: [
        `Oui${N}: 47 lignes de 48 nombres`,
        `Non${N}: sa ligne 20 a 47 nombres`,
        `Oui${N}: le sujet garantit des cartes «${N}properly formatted${N}»`,
      ],
      bonne: 1,
      explication: `46 lignes de 48 et une de 47. Lire 48 valeurs sur cette ligne, c'est lire une case qui n'existe pas${N}: refuser, prendre la plus courte ou compléter, mais jamais lire hors du tableau.`,
      revoir: 'pylone',
    },
    {
      question: `Combien de segments relient les points d'une grille de 3 × 2${N}?`,
      options: [`5`, `6`, `7`],
      bonne: 2,
      explication: `On les compte sur le dessin${N}: 7. La formule pour une grille quelconque, c'est l'Essaie qui la demande.`,
      revoir: null,
    },
  ],
  defi: `Ton correcteur te demande d'afficher dans le terminal l'altitude minimale et maximale de la carte, ou de garder aussi, pour chaque point, si une couleur était écrite dans le fichier. Fais l'un des deux, sans IA, et chronomètre-toi. Sur \`10-70.fdf\`, ton minimum est-il bien négatif${N}?`,
  precedent: { slug: 'lire-une-carte-fdf', titre: 'Lire une carte .fdf' },
  suivant: { slug: 'reperes-et-coordonnees', titre: 'Repères et coordonnées' },
}
