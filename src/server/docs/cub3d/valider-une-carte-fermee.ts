// Page « Valider une carte fermée » : matiere dans docs/ressources/cub3d-carte.md, concept 3, §1.2, §2.1 (« Modify the map »), §2.2, §2.3 (ligne courte, carte du sujet), §5.B.6 et §5.B.11.
// Les sorties sont celles de l'image amd64 du banc partage avec so_long (gcc 11.4, glibc 2.35, coreutils 8.32, valgrind 3.18) ; chaque `verif` est rejouee par `bash --posix -c`.
// Regle anti-corrigé (carte §5, relecture stricte) : aucun validateur de carte fermee, ni flood fill, ni regle generale sur les voisins des 0, ni prose pas a pas.
// Les cartes jouets sont montrees avec cat -A et tr ; une case et ses voisines sont decoupees par sed -n (trois lignes) et cut -c (trois colonnes), puis cat -A :
// aucun outil n'encode de garde des bornes ni de boucle sur les voisines (relecture stricte, C1) ; une case absente se voit comme une ligne plus courte.
// courte.c lit une seule case d'une grille en dur (ligne_courte.c de la carte). La definition de « fermee » (espaces, lignes courtes), 4 ou 8 voisins (ruling §5.B.11 :
// pas tranche, cas diagonal de Cub3D_tester), le nombre de joueurs et les caracteres invalides sont des questions. Le parcours renvoie a so_long `chemin-valide`, dont
// la justification par les quatre deplacements du joueur ne vaut pas pour cub3D ; comme dans la relecture so_long, ni ordre des controles ni copie de la grille.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const SUJET = `cd "$(mktemp -d)"
printf '        1111111111111111111111111\\n        1000000000110000000000001\\n        1011000001110000000000001\\n        1001000000000000000000001\\n111111111011000001110000000000001\\n100000000011000001110111111111111\\n11110111111111011100000010001\\n11110111111111011101010010001\\n11000000110101011100000010001\\n10000000000000001100000010001\\n10000000000000001101010010001\\n11000001110101011111011110N0111\\n11110111 1110101 101111010001\\n11111111 1111111 111111111111\\n' > carte.txt
echo '(7, 4)'; sed -n '4,6p' carte.txt | cut -c7-9 | cat -A
echo '(30, 11)'; sed -n '11,13p' carte.txt | cut -c30-32 | cat -A
echo '(8, 12)'; sed -n '12,14p' carte.txt | cut -c8-10 | cat -A`

const OUVERTE = `cd "$(mktemp -d)"
printf ' 111\\n1101\\n1001\\n1111\\n' > ferme.cub
printf ' 111\\n1101\\n1001\\n11 1\\n' > ouverte.cub
cat -A ferme.cub; echo ---; cat -A ouverte.cub
echo '(0, 0)'; sed -n '1,2p' ferme.cub | cut -c1-2 | cat -A
echo '(2, 2)'; sed -n '2,4p' ouverte.cub | cut -c2-4 | cat -A`

const COURTE = `cd "$(mktemp -d)"
printf '111111\\n100001\\n1001\\n111111\\n' > courte.cub
cat -A courte.cub
echo '(4, 1)'; sed -n '1,3p' courte.cub | cut -c4-6 | cat -A`

const COURTE_C = `cd "$(mktemp -d)"
cat > courte.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int\tmain(int argc, char **argv)
{
\tchar\t*g[3];
\tint\t\tx;

\tif (argc != 2)
\t\treturn (1);
\tg[0] = strdup("111111");
\tg[1] = strdup("1001");
\tg[2] = strdup("111111");
\tx = atoi(argv[1]);
\tprintf("g[1][%d] = %d\\n", x, g[1][x]);
\tfree(g[0]);
\tfree(g[1]);
\tfree(g[2]);
\treturn (0);
}
EOF
cc -Wall -Wextra -Werror -g courte.c -o a
./a 3
./a 4
valgrind -q ./a 5 2>&1 | head -3`

const DIAG = `cd "$(mktemp -d)"
printf ' 1111\\n100001\\n100001\\n 1111\\n' > diag.cub
cat -A diag.cub
echo '(1, 1)'; sed -n '1,3p' diag.cub | cut -c1-3 | cat -A
echo '(4, 1)'; sed -n '1,3p' diag.cub | cut -c4-6 | cat -A`

const LETTRES = `cd "$(mktemp -d)"
printf '1111111\\n1N000S1\\n10020\\t1\\n1111111\\n' > lettres.cub
cat -A lettres.cub
tr -d '01\\n' < lettres.cub | cat -A; echo`

export const validerUneCarteFermee: DocsPage = {
  projet: 'cub3d',
  slug: 'valider-une-carte-fermee',
  titre: 'Valider une carte fermée',
  intro: `Après cette page, tu sauras pourquoi la lecture «${N}des 1 sur tout le bord${N}» de so_long ne tient pas pour cub3D, quelles questions posent un espace et une ligne plus courte que sa voisine, et pourquoi «${N}4 ou 8 voisins${N}» est un choix que tu devras défendre. Tu auras vu, avec valgrind, ce que coûte une case lue au-delà de la fin d'une ligne. La page montre des cartes, et une case à la fois avec ses voisines${N}; elle ne dit pas comment ton programme les vérifie.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'lire-le-fichier-cub', titre: 'Lire le fichier .cub' },
  mans: ['man 1 valgrind', 'man 3 strlen'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet dit de la carte' },
    {
      type: 'texte',
      texte: `Quatre phrases. «${N}The map must be composed of only 6 possible characters: 0 for an empty space, 1 for a wall, and N,S,E or W for the player's start position and spawning orientation.${N}» «${N}The map must be closed/surrounded by walls, if not the program must return an error.${N}» «${N}The map must be parsed as it looks in the file. Spaces are a valid part of the map and are up to you to handle.${N}» «${N}You must be able to parse any kind of map, as long as it respects the rules of the map.${N}» La fiche de correction ajoute un test${N}: «${N}Modify the map. The program must not show any strange behaviors and it must stay functional if the map is well configured, if not it must raise an error.${N}» Le correcteur édite donc ta carte devant toi.`,
    },
    {
      type: 'texte',
      texte: `so_long a déjà posé les bases, et elles valent ici${N}: une case \`(x, y)\` est \`carte[y][x]\`, la ligne d'abord ([Une carte en mémoire](/comprendre/so_long/grille-en-memoire))${N}; «${N}entourée de murs${N}» lue sur une carte rectangulaire ([Les règles d'une carte valide](/comprendre/so_long/valider-une-carte))${N}; l'idée du pot de peinture qui se répand dans une grille, tracée à la main ([Chemin valide${N}: parcourir une grille](/comprendre/so_long/chemin-valide)). Relis-les si besoin${N}: cette page regarde ce qui est **nouveau**, des espaces et des lignes de longueurs différentes.`,
    },
    {
      type: 'texte',
      texte: `Pour regarder une case \`(x, y)\`, comptée à partir de 0 comme dans \`carte[y][x]\`, les commandes de cette page découpent le fichier${N}: \`sed -n\` garde trois lignes, \`cut -c\` trois colonnes, et \`cat -A\` met un \`$\` à chaque fin de ligne. \`sed\` et \`cut\` comptent à partir de 1${N}: la case \`(7, 4)\` est au centre de \`sed -n '4,6p' | cut -c7-9\`. Un espace se voit à sa place, avant le \`$\`${N}; une case qui n'existe pas ne se voit pas du tout${N}: la ligne découpée est plus courte, ou réduite à son \`$\`. Pour une case de la première ligne ou de la première colonne, le découpage n'a que deux lignes ou deux colonnes. Rien ici ne juge${N}: c'est toi qui dis si la case est fermée.`,
    },

    { type: 'titre', id: 'rectangle', texte: 'La carte du sujet n\'est pas un rectangle' },
    {
      type: 'texte',
      texte: `La [Vue d'ensemble](/comprendre/cub3d/vue-ensemble) a mesuré les 14 lignes de la carte du sujet${N}: de 29 à 33 caractères, huit espaces en tête des quatre premières, la ligne du joueur (31) plus longue que ses voisines (29), deux espaces à l'intérieur des deux dernières. Cette carte est l'exemple que le sujet donne${N}: **toute** définition de «${N}closed${N}» qui la refuse est fausse. Regarde trois de ses cases${N}: \`(7, 4)\`, un \`1\`${N}; \`(30, 11)\`, le dernier \`1\` de la ligne du joueur${N}; \`(8, 12)\`, un espace.`,
    },
    {
      type: 'prediction',
      id: 'trois-cases',
      terminal: 'bash',
      commande: SUJET,
      placeholder: 'Les trois découpages, espaces et lignes courtes compris',
      sortie: '(7, 4)\n  1$\n111$\n000$\n(30, 11)\n$\n11$\n$\n(8, 12)\n111$\n1 1$\n1 1$',
      surligner: ['  1$', '1 1$'],
      explication: `Le \`1\` en \`(7, 4)\` touche deux espaces au-dessus de lui. Le \`1\` en \`(30, 11)\` n'a **aucune** case au-dessus ni au-dessous${N}: les lignes 10 et 12 s'arrêtent à 29 caractères, et \`cut\` n'en rend que le \`$\`. Avec la lecture de so_long («${N}des 1 sur la première et la dernière ligne, la première et la dernière colonne${N}»), cette carte tombe dès sa première ligne, qui commence par huit espaces${N}; et «${N}la dernière colonne${N}» n'existe pas quand les lignes n'ont pas la même longueur. Les \`1\` ont donc le droit de toucher le vide. L'espace en \`(8, 12)\`, lui, n'a que des \`1\` et un autre espace autour de lui${N}: est-il **dedans** ou **dehors**${N}? Et la réponse change-t-elle quelque chose${N}? Écris maintenant, en une phrase, ce que «${N}fermée${N}» veut dire pour toi. La suite la met à l'épreuve.`,
      verif: { commande: SUJET, attendu: '(?<![\\s\\S])\\(7, 4\\)\\n  1\\$\\n111\\$\\n000\\$\\n\\(30, 11\\)\\n\\$\\n11\\$\\n\\$\\n\\(8, 12\\)\\n111\\$\\n1 1\\$\\n1 1\\$\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'espaces', texte: 'Un espace, dedans ou dehors' },
    {
      type: 'texte',
      texte: `Deux cartes jouets de quatre lignes, qui ne diffèrent que d'un octet${N}: la dernière ligne de \`ouverte.cub\` a un espace là où \`ferme.cub\` a un \`1\`. On regarde l'espace du coin de \`ferme.cub\`, puis le \`0\` qui est juste au-dessus de l'espace de \`ouverte.cub\`.`,
    },
    {
      type: 'prediction',
      id: 'ouverte',
      terminal: 'bash',
      commande: OUVERTE,
      placeholder: 'Ce que montrent les deux découpages, et quelle carte te paraît fermée',
      sortie: ' 111$\n1101$\n1001$\n1111$\n---\n 111$\n1101$\n1001$\n11 1$\n(0, 0)\n 1$\n11$\n(2, 2)\n101$\n001$\n1 1$',
      surligner: ['11 1$', '1 1$'],
      explication: `Dans \`ferme.cub\`, l'espace \`(0, 0)\` est dans le coin${N}: le découpage n'a que deux lignes et deux colonnes, et l'espace touche deux \`1\` et le bord. Dans \`ouverte.cub\`, la case \`(2, 2)\` est un \`0\`, et sa voisine du bas est un espace, sur la dernière ligne. Que verrait un joueur debout en \`(2, 2)\`, tourné vers le bas${N}? Le sujet dit seulement que les espaces sont «${N}up to you to handle${N}». Un espace, est-ce du vide, un mur qu'on ne dessine pas, ou un sol${N}? Ta phrase de tout à l'heure classe-t-elle ces deux cartes comme tu l'attends${N}?`,
      verif: { commande: OUVERTE, attendu: '(?<![\\s\\S]) 111\\$\\n1101\\$\\n1001\\$\\n1111\\$\\n---\\n 111\\$\\n1101\\$\\n1001\\$\\n11 1\\$\\n\\(0, 0\\)\\n 1\\$\\n11\\$\\n\\(2, 2\\)\\n101\\$\\n001\\$\\n1 1\\$\\s*(?![\\s\\S])' },
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Un espace au milieu', texte: `Une pièce de 7 sur 7, des \`1\` tout autour, des \`0\` dedans, et un pilier au centre${N}: la ligne du milieu est \`101 101\`, avec un espace en \`(3, 3)\` entouré de quatre \`1\`. La carte est-elle fermée${N}? Ta phrase le dit-elle, ou faut-il la préciser${N}?` },
        { titre: 'Le même, contre un 0', texte: `Même pièce, mais l'espace est en \`(3, 1)\`, sur la deuxième ligne \`100 001\`${N}: il touche deux \`0\`. Fermée ou ouverte${N}? Si ta réponse diffère du cas précédent, qu'est-ce qui, dans ta phrase, fait la différence${N}?` },
        { titre: 'L\'espace du sujet', texte: `Reviens à \`(8, 12)\` dans la carte du sujet. Ses voisines du bas sont un espace, sur la dernière ligne. Ta phrase garde-t-elle cette carte valide${N}?` },
      ],
    },

    { type: 'titre', id: 'courte', texte: 'Une ligne plus courte que sa voisine' },
    {
      type: 'texte',
      texte: `\`courte.cub\` a quatre lignes${N}; la troisième n'a que quatre caractères. On regarde la case \`(4, 1)\`, un \`0\` de la deuxième ligne.`,
    },
    {
      type: 'prediction',
      id: 'sous-la-case',
      terminal: 'bash',
      commande: COURTE,
      placeholder: 'La ligne du bas du découpage, avec des 1, des espaces ou rien',
      sortie: '111111$\n100001$\n1001$\n111111$\n(4, 1)\n111$\n001$\n1$',
      surligner: ['1001$'],
      explication: `Sous \`(4, 1)\`, il n'y a **pas de case**${N}: la ligne 2 s'arrête en \`x = 3\`, et \`cut\` ne rend que son dernier \`1\`. Ni espace ni mur, rien. Le joueur debout en \`(4, 1)\` peut-il aller vers le bas${N}? Le sujet ne parle pas de ce cas, mais «${N}parsed as it looks in the file${N}» dit que la carte est ce que le fichier montre${N}: dans un éditeur, sous ce \`0\`, il y a du blanc. Pour toi, «${N}pas de case${N}» et «${N}un espace${N}», est-ce la même chose${N}?`,
      verif: { commande: COURTE, attendu: '(?<![\\s\\S])111111\\$\\n100001\\$\\n1001\\$\\n111111\\$\\n\\(4, 1\\)\\n111\\$\\n001\\$\\n1\\$\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `\`cut\` ne rend rien, sans se plaindre. En C, une ligne de la carte est une chaîne, et une case au-delà de sa fin est un octet qui n'est pas à toi. \`courte.c\` ne lit aucun fichier${N}: trois chaînes écrites en dur, comme les trois premières lignes d'une carte, et il affiche **une** case \`g[1][x]\` de la ligne courte \`"1001"\`, pour le \`x\` donné en argument.`,
    },
    {
      type: 'prediction',
      id: 'valgrind',
      terminal: 'bash',
      commande: COURTE_C,
      placeholder: 'g[1][3], g[1][4], puis ce que dit valgrind pour g[1][5]',
      sortie: "g[1][3] = 49\ng[1][4] = 0\n==17== Invalid read of size 1\n==17==    at 0x109256: main (courte.c:16)\n==17==  Address 0x4a8b095 is 0 bytes after a block of size 5 alloc'd",
      surligner: ['g[1][4] = 0', 'Invalid read of size 1', '0 bytes after a block of size 5'],
      explication: `\`g[1][3]\` est le dernier \`1\` (49 en ASCII). \`g[1][4]\` est le \`\\0\` qui finit la chaîne${N}: un octet à toi, qui vaut 0 et n'est aucun des six caractères de la carte. \`g[1][5]\` est **après** le bloc de 5 octets alloué par \`strdup\`${N}: valgrind le voit, le programme, lui, peut afficher n'importe quoi et ne rien montrer d'anormal (le numéro \`==17==\` et les adresses changent d'une fois à l'autre). Dans \`courte.cub\`, si la ligne est rangée sans son \`\\n\`, regarder sous \`(4, 1)\` tombe sur le \`\\0\`${N}; une ligne d'un caractère de moins, et c'est la lecture invalide. Qu'est-ce qui, dans **ton** programme, garantit qu'il ne lit jamais une case qui n'existe pas${N}? Écris ta réponse avant ton code.`,
      verif: { commande: COURTE_C, attendu: "(?<![\\s\\S])g\\[1\\]\\[3\\] = 49\\ng\\[1\\]\\[4\\] = 0\\n==\\d+== Invalid read of size 1\\n==\\d+==    at 0x[0-9a-f]+: main \\(courte\\.c:16\\)\\n==\\d+==  Address 0x[0-9a-f]+ is 0 bytes after a block of size 5 alloc'd\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'diagonale', texte: 'Quatre voisins ou huit' },
    {
      type: 'texte',
      texte: `Une case a quatre voisines par les côtés et quatre par les coins. Lesquelles comptent pour dire qu'une case «${N}touche${N}» l'extérieur${N}? Le sujet ne le dit pas. \`diag.cub\` a des coins vides, comme \`diagonal_wall_edge.cub\` de Cub3D_tester. On regarde ses deux \`0\` de la deuxième ligne qui sont près d'un coin.`,
    },
    {
      type: 'prediction',
      id: 'coins',
      terminal: 'bash',
      commande: DIAG,
      placeholder: 'Ce qui touche (1, 1) et (4, 1), par les côtés puis par les coins',
      sortie: ' 1111$\n100001$\n100001$\n 1111$\n(1, 1)\n 11$\n100$\n100$\n(4, 1)\n11$\n001$\n001$',
      surligner: [' 11$'],
      explication: `Par les côtés, \`(1, 1)\` ne touche que des \`1\` et des \`0\`. Par le coin du haut à gauche, elle touche l'espace \`(0, 0)\`. Même chose pour \`(4, 1)\`, dont le coin du haut à droite n'est **pas une case** (la première ligne n'a que cinq caractères${N}: \`cut\` n'en rend que deux). Avec 8 voisines, si l'espace et «${N}pas de case${N}» comptent comme dehors, cette carte est ouverte${N}; avec 4, rien ne l'ouvre. Cub3D_tester, le tester le plus récent, tient \`diagonal_wall_edge.cub\` pour **valide**${N}: c'est la convention d'un tester, pas une phrase du sujet.`,
      verif: { commande: DIAG, attendu: '(?<![\\s\\S]) 1111\\$\\n100001\\$\\n100001\\$\\n 1111\\$\\n\\(1, 1\\)\\n 11\\$\\n100\\$\\n100\\$\\n\\(4, 1\\)\\n11\\$\\n001\\$\\n001\\$\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Deux arguments, à peser toi-même. Pour **4**${N}: un rayon traverse la grille case par case, en passant toujours d'une case à la suivante par un **côté** ([Lancer un rayon](/comprendre/cub3d/lancer-un-rayon) le fait à la main)${N}; pour aller de \`(1, 1)\` à \`(0, 0)\`, il traverse \`(1, 0)\` ou \`(0, 1)\`, deux murs. Pour **8**${N}: un rayon qui passe **exactement** par le coin, que voit-il${N}? Et un correcteur qui regarde la carte voit un trou dans le dessin. Dans so_long, [Chemin valide](/comprendre/so_long/chemin-valide) tranche pour 4 parce que le joueur ne se déplace que dans quatre directions, d'une case à l'autre. Le joueur de cub3D a une position en nombres à virgule et se déplace en biais${N}: cet argument-là ne se transpose pas tel quel. Choisis, et prépare la phrase qui défend ton choix devant \`diag.cub\`.`,
    },

    { type: 'titre', id: 'joueur', texte: 'Un joueur, six caractères' },
    {
      type: 'texte',
      texte: `\`lettres.cub\` est entourée de \`1\` et n'a pas d'espace. \`cat -A\` montre ce qu'un éditeur cache, et \`tr -d '01\\n'\` efface les \`0\`, les \`1\` et les fins de ligne pour ne laisser que le reste, comme dans so_long.`,
    },
    {
      type: 'prediction',
      id: 'lettres',
      terminal: 'bash',
      commande: LETTRES,
      placeholder: 'Ce qui reste après tr, et ce que le sujet en dit',
      sortie: '1111111$\n1N000S1$\n10020^I1$\n1111111$\nNS2^I',
      surligner: ['NS2^I'],
      explication: `Il reste \`N\`, \`S\`, un \`2\` et une tabulation. Combien de joueurs${N}? Le sujet écrit «${N}the player's start position${N}», au singulier, sans «${N}exactly one${N}»${N}: deux lettres, est-ce deux joueurs, ou un joueur et un caractère en trop${N}? Et zéro${N}? Le \`2\` désignait un sprite dans la version 2020 du sujet, et beaucoup de cartes de testers anciens en contiennent${N}: relis les «${N}6 possible characters${N}». La tabulation n'est pas un espace, et la phrase des «${N}6 possible characters${N}» l'exclut comme le \`2\`${N}: l'accepter est un écart au sujet, à défendre (c'est l'un des défis), et alors pourquoi pas dans les éléments ([Lire le fichier .cub](/comprendre/cub3d/lire-le-fichier-cub))${N}? Pour chacun, écris le message que tu afficheras.`,
      verif: { commande: LETTRES, attendu: '(?<![\\s\\S])1111111\\$\\n1N000S1\\$\\n10020\\^I1\\$\\n1111111\\$\\nNS2\\^I\\s*(?![\\s\\S])' },
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Un joueur sur le bord', texte: `La première ligne \`1N11\`${N}: le joueur est sur le bord, au-dessus de lui il n'y a pas de case. La carte est-elle fermée${N}? Ta phrase traite-t-elle la lettre du joueur comme un \`0\`, ou autrement${N}? Cub3D_tester refuse un \`N\` dans le coin haut gauche.` },
        { titre: 'Une ligne vide dans la carte', texte: `[Lire le fichier .cub](/comprendre/cub3d/lire-le-fichier-cub) l'a posée${N}: «${N}Except for the map content${N}». Une carte coupée en deux par une ligne vide, est-ce une carte en deux morceaux ou une erreur${N}?` },
        { titre: 'Deux pièces', texte: `Une carte avec deux pièces séparées par un mur plein${N}: le joueur est dans la première, fermée${N}; la seconde a un \`0\` sur le bord. Le sujet dit «${N}The map must be closed${N}», la carte, pas «${N}la pièce du joueur${N}». Fermée ou non${N}? Et si la seconde pièce est fermée mais que le joueur ne peut pas l'atteindre${N}? Si tu veux regarder ce que le joueur peut atteindre, l'idée du pot de peinture est dans [Chemin valide](/comprendre/so_long/chemin-valide), à faire à la main sur une grille jouet.` },
      ],
    },

    { type: 'titre', id: 'non-dit', texte: 'Ce que le sujet ne tranche pas' },
    {
      type: 'texte',
      texte: `Relus ensemble, les points où tu choisis${N}: ce qu'est un espace (vide, mur ou sol)${N}; si «${N}pas de case${N}» au-delà d'une ligne courte compte comme un espace${N}; 4 ou 8 voisines${N}; le nombre de joueurs (tous les testers lus refusent zéro et deux)${N}; une carte fermée dont une partie ne s'atteint pas. La tabulation et le \`\\r\` dans la carte n'en font pas partie${N}: la phrase des six caractères les exclut, et les accepter est un écart à défendre. Chaque choix tient s'il est **écrit**, **le même partout**, et si tu sais le défendre sur une carte que le correcteur modifie devant toi.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Les testers n'ont pas tous le même format${N}: 25 des 35 cartes «${N}MAP${N}» de humblEgo contiennent le \`2\` de 2020, et un programme qui refuse le \`2\` les refuse toutes pour cette raison, y compris celles qui devaient tester une carte ouverte. Un OK sur ces cartes ne prouve rien sur ta fermeture${N}: regarde-les avec \`cat -A\` avant de les croire.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'papier', texte: 'Ta définition, sur papier' },
    {
      type: 'texte',
      texte: `Recopie ta phrase de la section «${N}La carte du sujet n'est pas un rectangle${N}». Puis, **sans écrire de code**, dessine une carte jouet par cas de cette page${N}: \`ferme.cub\`, \`ouverte.cub\`, le pilier creux, l'espace contre un \`0\`, \`courte.cub\`, \`diag.cub\`, le joueur sur le bord, les deux pièces. À côté de chacune, écris fermée, ouverte ou «${N}à choisir${N}», et la phrase du sujet ou ta règle qui le justifie. Si ta phrase ne suffit pas à répondre, réécris-la, et recommence depuis la première carte.`,
    },
    { type: 'titre', id: 'dossier', texte: 'Ton dossier de cartes' },
    {
      type: 'texte',
      texte: `Ajoute ces cartes au dossier de \`.cub\` commencé avec la [Vue d'ensemble](/comprendre/cub3d/vue-ensemble), avec \`printf\`, et les six éléments devant. Pour chacune, note **avant** de lancer ton programme ce qu'il doit répondre. Puis modifie la carte du sujet comme le ferait un correcteur${N}: un \`1\` du bord remplacé par un \`0\`, puis par un espace${N}; le \`N\` déplacé sur la dernière ligne${N}; une ligne raccourcie de deux caractères. Lance ton programme sous valgrind sur chacune${N}: aucune ne doit donner «${N}Invalid read${N}».`,
    },
  ],
  verifie: [
    {
      question: `Une carte dont les lignes n'ont pas toutes la même longueur peut-elle être valide${N}?`,
      options: [
        `Non${N}: comme dans so_long, la carte doit être rectangulaire`,
        `Oui${N}: la carte d'exemple du sujet a des lignes de 29 à 33 caractères`,
        `Oui, mais seulement si les lignes courtes sont complétées par des \`1\` dans le fichier`,
      ],
      bonne: 1,
      explication: `«${N}The map must be parsed as it looks in the file${N}», et l'exemple du sujet n'est pas un rectangle. Toute définition de «${N}closed${N}» doit l'accepter.`,
      revoir: 'rectangle',
    },
    {
      question: `Dans la carte du sujet, le \`1\` en \`(30, 11)\` n'a aucune case au-dessus ni au-dessous. La carte est-elle ouverte à cet endroit${N}?`,
      options: [
        `Oui${N}: une case qui touche le vide ouvre la carte`,
        `Non${N}: c'est un \`1\`, et la carte du sujet est l'exemple qu'il donne`,
        `On ne peut pas savoir sans lancer le programme`,
      ],
      bonne: 1,
      explication: `Les \`1\` ont le droit de toucher le vide${N}: sinon l'exemple du sujet serait refusé. Quelles cases n'ont pas ce droit${N}: c'est ta phrase qui le dit.`,
      revoir: 'rectangle',
    },
    {
      question: `Le caractère \`2\` est-il permis dans la carte en version 12.0${N}?`,
      options: [
        `Oui, il désigne un sprite`,
        `Non${N}: «${N}only 6 possible characters${N}», plus l'espace`,
        `Oui, s'il est entouré de \`1\``,
      ],
      bonne: 1,
      explication: `Le \`2\` était le sprite du sujet de 2020. En v12.0, la carte n'a que \`0\`, \`1\`, \`N\`, \`S\`, \`E\`, \`W\`, et les espaces, «${N}a valid part of the map${N}».`,
      revoir: 'joueur',
    },
    {
      question: `Sur la ligne \`"1001"\` allouée par \`strdup\`, que donne la lecture de \`ligne[5]\` sous valgrind${N}?`,
      options: [
        `Rien${N}: c'est un espace`,
        `0, comme \`ligne[4]\``,
        `«${N}Invalid read of size 1${N}»${N}: l'octet est après le bloc de 5 octets`,
        `Le programme s'arrête toujours sur un segfault`,
      ],
      bonne: 2,
      explication: `\`ligne[4]\` est le \`\\0\`, dans le bloc${N}; \`ligne[5]\` est après. valgrind le voit${N}; le programme peut ne rien montrer, ce qui rend le bug invisible sans lui.`,
      revoir: 'courte',
    },
    {
      question: `Un \`0\` qui ne touche un espace que par un coin (\`diag.cub\`)${N}: que dit le sujet${N}?`,
      options: [
        `La carte est ouverte${N}: il faut toujours regarder 8 voisines`,
        `La carte est fermée${N}: il faut regarder 4 voisines`,
        `Le sujet ne tranche pas${N}; Cub3D_tester tient cette carte pour valide, et c'est un choix à défendre`,
      ],
      bonne: 2,
      explication: `Le sujet ne parle pas de voisines. Avec 8, et si l'espace compte comme dehors, la carte est ouverte${N}; avec 4, non. Cub3D_tester accepte \`diagonal_wall_edge.cub\`${N}: une convention de tester. Ton choix, ton argument.`,
      revoir: 'diagonale',
    },
  ],
  defi: `Ton correcteur te demande d'accepter la tabulation comme un espace dans la carte, ou d'afficher dans le message d'erreur les coordonnées \`(x, y)\` de la case qui ouvre la carte. Fais l'un des deux dans ton cub3D, sans IA, et chronomètre-toi${N}: combien de fonctions as-tu touchées, et la carte du sujet est-elle toujours acceptée${N}?`,
  precedent: { slug: 'lire-le-fichier-cub', titre: 'Lire le fichier .cub' },
  suivant: { slug: 'joueur-direction-et-plan', titre: 'Joueur, direction et plan caméra' },
}
