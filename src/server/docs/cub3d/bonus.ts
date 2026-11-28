// Page « Bonus » : matiere dans docs/ressources/cub3d-carte.md, concept 10, §1.4 (liste exacte du chapitre VII, encadres), §1.5 (fichiers _bonus, deduit),
// §2.1 (« When I'll be older I'll be John Carmack », un point par bonus), §2.3 (None -> 0xFF000000, evenement 6 et masque, mlx_mouse_move, mlx_mouse_hide
// sous valgrind), §5.A.3 (prototypes macOS non verifies), §5.B.1 et §5.B.2 (lodev partie III citee sans lien), annexe A (souris.c, texel.c).
// Les sorties sont celles de l'image amd64 du banc partage avec so_long (gcc 11.4, glibc 2.35, mawk 1.3.4, MiniLibX f07d00f) ; chaque `verif` est rejouee
// par `bash --posix -c`. Bornes : xdpyinfo 10 x 0,3 s, programmes timeout 4 ; aucune verif ne depend d'une duree ni d'une taille d'ecran.
// La souris : souris.c de la carte, sans xdotool. Les deux mouvements sont des mlx_mouse_move faits aux tours 1 et 2 du loop_hook ; mlx_loop appelle XSync
// avant chaque tour, donc les evenements de ces deplacements sont en file avant le tour 4, qui termine. Le resultat ne depend que de l'ordre, pas du temps.
// Regle anti-corrige (carte §5, relecture stricte) : chaque bonus = une idee et UN exemple chiffre par un awk de calculs litteraux ou un jouet qui affiche.
// Aucun test de collision ecrit (une position, une case ; la marge, le glissement et le grand pas sont des questions), aucune fonction de minimap (UN point
// converti en pixel), aucune porte codee (UNE case devant le joueur), aucun tri ni projection de sprites (le z-buffer : l'idee citee de lodev, trois
// comparaisons litterales, puis des questions), aucun gestionnaire de souris qui tourne la camera (le jouet affiche x et y ; lire la souris renvoie a
// fract-ol `souris-et-molette`). « Verrouiller » la souris : dit d'apres la source de la MiniLibX du banc (aucune fonction, XWarpPointer seulement).
// man gettimeofday est absente du banc (relecture d'image-et-rendu) : pas dans `mans`, l'animation renvoie a so_long `bonus-ennemis-animation`.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const MLX = '-I/opt/minilibx-linux -L/opt/minilibx-linux -lmlx -lXext -lX11'

const XVFB = `Xvfb :9 -screen 0 1280x1024x24 2>/dev/null & x=$!; export DISPLAY=:9
for k in 1 2 3 4 5 6 7 8 9 10; do xdpyinfo >/dev/null 2>&1 && break; sleep 0.3; done`

// UNE position, UN pas vers l'est, UNE case : ou arrive le joueur, et a quelle distance de la face x = 3. Aucun test de mur.
const COLLISION = `awk 'BEGIN { printf "arrivee x = %g, case %d, a %g du mur x = 3\\n", 2.7 + 0.25, int(2.7 + 0.25), 3 - (2.7 + 0.25) }'`
const SORTIE_COLLISION = 'arrivee x = 2.95, case 2, a 0.05 du mur x = 3'

// UN point de la carte converti en pixel : 8 pixels par case, coin de la minimap en (10, 10). %d tronque.
const MINIMAP = `awk 'BEGIN { printf "joueur (1,65 ; 1,7) : pixel (%d, %d)\\n", 10 + 1.65 * 8, 10 + 1.7 * 8 }'`
const SORTIE_MINIMAP = 'joueur (1,65 ; 1,7) : pixel (23, 23)'

// UNE case : le point a une distance 1 devant le joueur en (2,5 ; 1,5), direction (0,6 ; 0,8).
const PORTE = `awk 'BEGIN { printf "point a 1 devant : (%g ; %g), case (%d, %d)\\n", 2.5 + 0.6, 1.5 + 0.8, int(2.5 + 0.6), int(1.5 + 0.8) }'`
const SORTIE_PORTE = 'point a 1 devant : (3.1 ; 2.3), case (3, 2)'

// UN sprite a la distance 3 devant trois colonnes dont les murs sont a 2, 4 et 1 : trois comparaisons ecrites en dur (1 = le sprite est devant).
const COLONNES = `awk 'BEGIN { printf "colonnes 1, 2, 3 : %d %d %d\\n", 3 < 2, 3 < 4, 3 < 1 }'`
const SORTIE_COLONNES = 'colonnes 1, 2, 3 : 0 1 0'

// UN xpm de 2 x 1 : un pixel rouge, un pixel None. On lit les deux texels, rien d'autre.
const TEXEL = `cd "$(mktemp -d)" && printf '/* XPM */\\nstatic char *deux[] = {\\n"2 1 2 1",\\n"r c #FF0000",\\n". c None",\\n"r."\\n};\\n' > deux.xpm
cat > texel.c <<'EOF'
#include <mlx.h>
#include <stdio.h>
#include <stdlib.h>

int\tmain(void)
{
\tvoid\t*mlx;
\tvoid\t*img;
\tchar\t*addr;
\tint\t\tv[5];

\tmlx = mlx_init();
\tif (!mlx)
\t\treturn (1);
\timg = mlx_xpm_file_to_image(mlx, "deux.xpm", &v[0], &v[1]);
\tif (img)
\t{
\t\taddr = mlx_get_data_addr(img, &v[2], &v[3], &v[4]);
\t\tprintf("texel (0, 0) = 0x%08X\\n", *(unsigned int *)addr);
\t\tprintf("texel (1, 0) = 0x%08X\\n", *(unsigned int *)(addr + v[2] / 8));
\t\tmlx_destroy_image(mlx, img);
\t}
\tmlx_destroy_display(mlx);
\tfree(mlx);
\treturn (0);
}
EOF
cc -Wall -Wextra -Werror texel.c ${MLX} -o texel || exit 1
${XVFB}
timeout 4 ./texel
kill $x`
const SORTIE_TEXEL = 'texel (0, 0) = 0x00FF0000\ntexel (1, 0) = 0xFF000000'

// L'evenement 6 avec le masque 0 puis 1L << 6. Le pointeur est pose par mlx_mouse_move en (200, 100), puis au centre (160, 100) ; la fonction affiche x et y.
const SOURIS = `cd "$(mktemp -d)" && cat > souris.c <<'EOF'
#include <mlx.h>
#include <stdio.h>
#include <stdlib.h>

typedef struct s_app
{
\tvoid\t*mlx;
\tvoid\t*win;
\tint\t\ttour;
}\tt_app;

static int\tbouge(int x, int y, void *param)
{
\t(void)param;
\tprintf("  evenement 6 : x = %d, y = %d\\n", x, y);
\treturn (0);
}

/* Tour 1 : le pointeur est pose en (200, 100) ; tour 2 : en (160, 100), le centre */
static int\ttour(void *param)
{
\tt_app\t*a;

\ta = param;
\ta->tour++;
\tif (a->tour == 1)
\t\tmlx_mouse_move(a->mlx, a->win, 200, 100);
\tif (a->tour == 2)
\t\tmlx_mouse_move(a->mlx, a->win, 160, 100);
\tif (a->tour == 4)
\t\tmlx_loop_end(a->mlx);
\treturn (0);
}

int\tmain(int ac, char **av)
{
\tt_app\ta;
\tlong\tmasque;

\ta.tour = 0;
\ta.mlx = mlx_init();
\tif (!a.mlx || ac != 2)
\t\treturn (1);
\tmasque = 0;
\tif (av[1][0] == '1')
\t\tmasque = 1L << 6;
\tprintf("masque %ld :\\n", masque);
\ta.win = mlx_new_window(a.mlx, 320, 200, "souris");
\tmlx_hook(a.win, 6, masque, bouge, &a);
\tmlx_loop_hook(a.mlx, tour, &a);
\tmlx_loop(a.mlx);
\tmlx_destroy_window(a.mlx, a.win);
\tmlx_destroy_display(a.mlx);
\tfree(a.mlx);
\treturn (0);
}
EOF
cc -Wall -Wextra -Werror souris.c ${MLX} -o souris || exit 1
${XVFB}
timeout 4 ./souris 0
timeout 4 ./souris 1
kill $x`
const SORTIE_SOURIS = 'masque 0 :\nmasque 64 :\n  evenement 6 : x = 200, y = 100\n  evenement 6 : x = 160, y = 100'

// Sortie exacte, du debut a la fin : la sortie affichee et la regex ne peuvent pas diverger.
const exacte = (s: string) => '(?<![\\s\\S])' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\n/g, '\\n') + '\\s*(?![\\s\\S])'

export const bonus: DocsPage = {
  projet: 'cub3d',
  slug: 'bonus',
  titre: 'Bonus',
  intro: `Après cette page, tu sauras ce que chacune des cinq lignes du bonus demande de **comprendre** avant d'écrire du code${N}: pourquoi le joueur n'est pas un point, où tombe une case sur une minimap, ce qu'est une porte pour un rayon, pourquoi un sprite oblige à garder une profondeur par colonne, et ce que reçoit ton programme quand il replace lui-même la souris. Chaque bonus a **un** exemple chiffré${N}; la façon de l'écrire est à toi.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'image-et-rendu', titre: 'Image et rendu' },
  mans: ['man ./man/man3/mlx.3', 'man ./man/man3/mlx_loop.3'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que demandent le sujet et la fiche' },
    {
      type: 'texte',
      texte: `Le chapitre VII tient en cinq lignes${N}: «${N}Wall collisions.${N}», «${N}A minimap system.${N}», «${N}Doors which can open and close.${N}», «${N}Animated sprites.${N}», «${N}Rotate the point of view with the mouse.${N}» Puis${N}: «${N}You are allowed to use other functions or add symbols on the map to complete the bonus part as long as their use is justified during your evaluation. You are also allowed to modify the expected scene file format to fit your needs. Be smart!${N}»`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `«${N}Bonuses will be evaluated only if your mandatory part is perfect.${N}» Et plus loin${N}: «${N}if your mandatory part does not obtain ALL the points during the grading, your bonuses will be entirely IGNORED.${N}» La fiche (capture de 2023) donne ensuite «${N}one point for each bonus implemented and fully functional${N}», de 0 à 5. Un bonus à moitié fait ne vaut rien${N}; une partie obligatoire qui plante sur une carte tordue fait tout perdre.`,
    },
    {
      type: 'texte',
      texte: `Le Makefile a déjà une règle \`bonus\` dans le tableau du sujet. Les règles communes demandent des fichiers \`_bonus.{c/h}\` «${N}unless the subject specifies otherwise${N}»${N}; le chapitre VII ne dit rien des fichiers, donc garder les \`_bonus\` est la lecture prudente. Les images du chapitre VIII (sol texturé, barre de vie, arme) ne sont pas dans la liste${N}: elles ne rapportent aucun point.`,
    },

    { type: 'titre', id: 'collisions', texte: `Collisions${N}: le joueur n'est pas un point` },
    {
      type: 'texte',
      texte: `L'idée tient en une phrase${N}: refuser un pas qui ferait entrer le joueur dans un mur. Mais un joueur réduit à un point peut s'arrêter **contre** un mur, à une distance aussi petite qu'on veut, et [Distance et fisheye](/comprendre/cub3d/distance-et-fisheye) a montré ce que donne une distance presque nulle. Prends un joueur en \`(2,7${N}; 1,5)\`, tourné vers l'est, un pas de 0,25, et un mur dans la case \`(3, 1)\`. Où arrive-t-il, dans quelle case, et à quelle distance de la face \`x = 3\`${N}?`,
    },
    {
      type: 'prediction',
      id: 'collision',
      terminal: 'bash',
      commande: COLLISION,
      placeholder: 'La position d\'arrivée, sa case, et la distance au mur',
      sortie: SORTIE_COLLISION,
      surligner: ['case 2', '0.05'],
      explication: `La case d'arrivée, \`(2, 1)\`, est vide${N}: regarder seulement cette case accepte le pas. Le joueur est alors à **0,05** du mur. Le rayon du milieu de l'écran le touche à 0,05${N}: quelle hauteur de colonne, avec le 480 de [Distance et fisheye](/comprendre/cub3d/distance-et-fisheye)${N}? Et au pas suivant, à quoi ressemble l'écran${N}? D'où l'idée d'une **marge**${N}: le joueur occupe un petit disque, et c'est ce disque qui ne doit pas entrer dans le mur. Quelle marge choisis-tu, quel point testes-tu, et pourquoi la marge doit-elle rester bien en dessous de 0,5${N}? Ce \`awk\` ne connaît aucune carte${N}: il fait une addition et une soustraction, nombres écrits en dur.`,
      verif: { commande: COLLISION, attendu: exacte(SORTIE_COLLISION) },
    },
    {
      type: 'texte',
      texte: `Deux autres questions, à trancher avant de coder. Le **grand pas** de [Déplacement et rotation](/comprendre/cub3d/deplacement-et-rotation)${N}: un pas de 1,2 saute un mur d'une case sans jamais s'arrêter dedans${N}; ta règle l'attrape-t-elle${N}? Et le **glissement**${N}: un joueur qui avance en biais contre un mur s'arrête-t-il net, ou longe-t-il le mur${N}? L'idée courante est de regarder le déplacement en \`x\` et celui en \`y\` **séparément**${N}; l'essai sur papier, plus bas, te fait voir ce qu'elle change.`,
    },

    { type: 'titre', id: 'minimap', texte: `Minimap${N}: un second dessin` },
    {
      type: 'texte',
      texte: `Une minimap, c'est la carte vue de dessus, dessinée **dans la même image** que la vue, **après** elle, pour qu'elle passe devant. Le passage d'une case à un rectangle de pixels est celui des tuiles de so_long ([Images et tuiles](/comprendre/so_long/images-et-tuiles))${N}: une taille de case en pixels, un coin de départ. La différence${N}: le joueur n'est plus au centre d'une case, il est n'importe où. Avec 8 pixels par case et le coin de la minimap en \`(10, 10)\`, où tombe le joueur de [Déplacement et rotation](/comprendre/cub3d/deplacement-et-rotation), arrivé en \`(1,65${N}; 1,7)\`${N}?`,
    },
    {
      type: 'prediction',
      id: 'minimap-pixel',
      terminal: 'bash',
      commande: MINIMAP,
      placeholder: 'Le pixel du joueur sur la minimap',
      sortie: SORTIE_MINIMAP,
      surligner: ['(23, 23)'],
      explication: `\`10 + 1,65 × 8 = 23,2\` et \`10 + 1,7 × 8 = 23,6\`${N}: \`%d\` d'\`awk\` tronque, et les deux donnent 23. Arrondir aurait donné 24 pour le second. Un pixel d'écart se voit-il${N}? Sur une case de 8 pixels, oui, quand le joueur longe un mur. Et la carte du sujet${N}: 33 cases de large, 14 de haut, à 8 pixels par case, combien de pixels, et tient-elle dans une fenêtre de 320 × 200${N}? Si ta minimap ne montre qu'un morceau de la carte autour du joueur, que deviennent ces calculs${N}?`,
      verif: { commande: MINIMAP, attendu: exacte(SORTIE_MINIMAP) },
    },
    {
      type: 'texte',
      texte: `Ce que [Image et rendu](/comprendre/cub3d/image-et-rendu) a compté vaut ici aussi${N}: une minimap de la carte du sujet ajoute-t-elle beaucoup aux 921${N}600 pixels d'une vue de 1${N}280 × 720${N}? Et si tu choisis plutôt une seconde image MiniLibX pour la minimap, la crées-tu une fois, ou à chaque vue${N}? Le correcteur regarde \`top\`.`,
    },

    { type: 'titre', id: 'portes', texte: `Portes${N}: une case qui change` },
    {
      type: 'texte',
      texte: `Une porte n'existe pas dans le \`.cub\` du sujet${N}: c'est un **symbole** que tu ajoutes, comme le permet le chapitre VII, «${N}as long as their use is justified${N}». Pour un rayon, une porte fermée est un mur, une porte ouverte est une case vide. Pour le joueur, une touche change son état **s'il est à côté**. Que veut dire «${N}à côté${N}»${N}? Prends un joueur en \`(2,5${N}; 1,5)\`, dans la case \`(2, 1)\`, qui regarde selon \`(0,6${N}; 0,8)\`. Quel point se trouve à une distance 1 devant lui, et dans quelle case${N}?`,
    },
    {
      type: 'prediction',
      id: 'porte-devant',
      terminal: 'bash',
      commande: PORTE,
      placeholder: 'Le point à une distance 1 devant le joueur, et sa case',
      sortie: SORTIE_PORTE,
      surligner: ['case (3, 2)'],
      explication: `Le point \`(3,1${N}; 2,3)\` est dans la case \`(3, 2)\`, en **diagonale** de celle du joueur. Une porte en \`(3, 1)\`, juste à l'est du joueur, n'est donc pas «${N}devant${N}» selon ce point${N}; une porte en \`(3, 2)\` l'est, alors qu'elle ne touche la case du joueur que par un coin. Ta règle${N}: les quatre cases voisines, la case visée par le regard, une distance${N}? Laquelle sais-tu défendre quand le correcteur se place de biais devant une porte${N}?`,
      verif: { commande: PORTE, attendu: exacte(SORTIE_PORTE) },
    },
    {
      type: 'texte',
      texte: `Une porte touche aussi les pages d'avant. [Valider une carte fermée](/comprendre/cub3d/valider-une-carte-fermee)${N}: une porte au bord de la carte, ouverte, laisse-t-elle sortir les rayons et le joueur${N}? Ta définition de «${N}closed${N}» doit le dire. [Textures des murs](/comprendre/cub3d/textures-des-murs)${N}: quelle texture sur une porte fermée${N}? Une cinquième, déclarée dans le \`.cub\`, change le format${N}: le sujet le permet, ton parser doit suivre. Et si le joueur se tient **dans** la case de la porte quand elle se ferme${N}?`,
    },

    { type: 'titre', id: 'sprites', texte: `Sprites${N}: une profondeur par colonne` },
    {
      type: 'texte',
      texte: `Un sprite est un objet qui n'est pas un mur${N}: il est dans une case, mais les rayons le traversent. Il se dessine **après** les murs, et seulement dans les colonnes où il est **plus proche** que le mur de cette colonne. Lodev, cité sans lien pour la même raison que dans [Joueur, direction et plan caméra](/comprendre/cub3d/joueur-direction-et-plan) (sa page des sprites contient, elle aussi, le code complet)${N}: «${N}While raycasting the walls, store the perpendicular distance of each vertical stripe in a 1D ZBuffer${N}». Une profondeur par colonne, gardée pendant les murs. Prends trois colonnes où le mur est à 2, 4 et 1, et un sprite à la distance 3 qui les couvre toutes. Dans lesquelles est-il visible${N}?`,
    },
    {
      type: 'prediction',
      id: 'sprite-colonnes',
      terminal: 'bash',
      commande: COLONNES,
      placeholder: 'Pour chaque colonne, 1 si le sprite est devant le mur, 0 sinon',
      sortie: SORTIE_COLONNES,
      surligner: ['0 1 0'],
      explication: `Seulement la **deuxième**${N}: son mur est à 4, derrière le sprite. Dans la première et la troisième, le mur est plus proche (2 et 1) et cache le sprite. Ces trois comparaisons sont écrites en dur${N}: pour les faire, ton programme doit **avoir encore** la profondeur de chaque colonne quand vient le sprite. Combien de valeurs pour une fenêtre de 640 de large, et pourquoi la perpendiculaire de la citation, et pas l'euclidienne, d'après [Distance et fisheye](/comprendre/cub3d/distance-et-fisheye)${N}? Et la distance du sprite, se mesure-t-elle de la même façon${N}?`,
      verif: { commande: COLONNES, attendu: exacte(SORTIE_COLONNES) },
    },
    {
      type: 'texte',
      texte: `Un sprite n'est pas rectangulaire${N}: autour de l'objet, son xpm a des pixels **transparents**, écrits \`None\`. La MiniLibX Linux ne les saute pas pour toi. Que vaut un pixel \`None\` quand tu le lis${N}? \`texel.c\` charge un xpm de 2 × 1, un pixel rouge et un pixel \`None\`, et lit les deux, comme dans [Images et tuiles](/comprendre/so_long/images-et-tuiles).`,
    },
    {
      type: 'prediction',
      id: 'texel-none',
      terminal: 'bash',
      commande: TEXEL,
      placeholder: 'La valeur des deux texels, en hexadécimal',
      sortie: SORTIE_TEXEL,
      surligner: ['0xFF000000'],
      explication: `Le rouge vaut \`0x00FF0000\`, comme dans [Couleurs et dégradés](/comprendre/fdf/couleurs-et-degrades). Le \`None\` vaut **\`0xFF000000\`**${N}: la source de la MiniLibX écrit «${N}if (col==-1) col = 0xFF000000;${N}». Ce n'est pas du noir (\`0x00000000\`)${N}: c'est l'octet de poids fort qui le marque. Si ton programme compare la couleur à \`0\` pour savoir s'il saute un pixel, saute-t-il le \`None\`${N}? Et un sprite qui a du noir **et** du transparent, comment ton programme les distingue-t-il${N}?`,
      verif: { commande: TEXEL, attendu: exacte(SORTIE_TEXEL) },
    },
    {
      type: 'texte',
      texte: `**Animé**, enfin${N}: plusieurs images du même sprite, et l'image affichée change avec le temps. Mesurer le temps avec \`gettimeofday\`, choisir l'image selon le temps écoulé plutôt que selon le nombre de tours de boucle${N}: tout est dans [Bonus${N}: ennemis et animation](/comprendre/so_long/bonus-ennemis-animation) de so_long. Restent deux questions à toi. Deux sprites dans la même colonne, l'un derrière l'autre${N}: lequel dessines-tu en premier, et pourquoi l'ordre compte-t-il${N}? Et si ta vue n'est refaite que quand le joueur bouge ([Image et rendu](/comprendre/cub3d/image-et-rendu)), qui fait avancer l'animation quand il ne bouge pas${N}?`,
    },

    { type: 'titre', id: 'souris', texte: `Souris${N}: le recentrage est un mouvement` },
    {
      type: 'texte',
      texte: `Recevoir la souris, le bouton, la molette et leurs coordonnées${N}: [La souris et la molette](/comprendre/fract-ol/souris-et-molette) de fract-ol. Pour un mouvement, c'est l'événement 6 (\`MotionNotify\`) avec \`mlx_hook\`, et, comme pour les touches dans [Événements et boucle](/comprendre/so_long/evenements-et-boucle), le **masque** compte sous Linux. Tourner la vue avec la souris pose une question de plus${N}: le pointeur atteint vite le bord de la fenêtre, alors on le **replace** au centre avec \`mlx_mouse_move\`. Que reçoit ton programme à ce moment-là${N}?`,
    },
    {
      type: 'texte',
      texte: `\`souris.c\` ouvre une fenêtre de 320 × 200 et accroche à l'événement 6 une fonction qui affiche \`x\` et \`y\`, d'abord avec le masque 0, puis avec \`1L << 6\`. Il ne tourne rien. Au premier tour de boucle, il pose le pointeur en \`(200, 100)\`, comme si la main avait bougé${N}; au deuxième, il le replace au centre, \`(160, 100)\`. Au banc, de vrais mouvements envoyés par \`xdotool\` donnent eux aussi un événement 6 chacun, avec le masque, et aucun sans.`,
    },
    {
      type: 'prediction',
      id: 'souris-recentrage',
      terminal: 'bash',
      commande: SOURIS,
      placeholder: 'Les événements 6 reçus avec chaque masque',
      sortie: SORTIE_SOURIS,
      surligner: ['masque 0 :', 'x = 160, y = 100'],
      explication: `Avec le masque 0, **rien**${N}: la fonction n'est jamais appelée. Avec \`1L << 6\` (64), deux événements, et le second est le **recentrage**${N}: \`mlx_mouse_move\` appelle \`XWarpPointer\`, et le serveur X traite ce saut comme un mouvement. Si ta vue tourne de «${N}position − centre${N}», le premier donne \`200 − 160 = 40\` et le second \`160 − 160 = 0\`${N}: le recentrage est sans effet. Si elle tourne de «${N}position − position précédente${N}», le second donne \`160 − 200 = −40\`${N}: la vue revient d'où elle était partie. Lequel des deux calculs fais-tu, et qu'arrive-t-il si la main bouge entre ton \`mlx_mouse_move\` et l'événement qu'il produit${N}?`,
      verif: { commande: SOURIS, attendu: exacte(SORTIE_SOURIS) },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `**La MiniLibX du banc ne sait pas verrouiller la souris.** Son \`mlx.h\` (commit \`f07d00f\`) a, en plus de \`mlx_mouse_hook\` (les boutons, vus dans fract-ol), quatre fonctions qui agissent sur le pointeur${N}: \`mlx_mouse_get_pos\`, \`mlx_mouse_move\`, \`mlx_mouse_hide\` et \`mlx_mouse_show\`, qui prennent toutes \`(mlx, win, …)\`. Aucune ne retient le pointeur dans la fenêtre${N}: \`mlx_mouse_move\` le **déplace** (\`XWarpPointer\`), \`mlx_mouse_hide\` lui donne un curseur vide **sur ta fenêtre**. Un mouvement assez rapide sort donc de la fenêtre avant ton recentrage, et, sans bouton enfoncé, une fenêtre ne reçoit l'événement 6 que tant que le pointeur est dedans (règle de X11${N}; au banc, un \`mlx_mouse_move\` hors de la fenêtre n'en produit aucun). Un bouton tenu fait exception${N}: X11 continue d'envoyer les mouvements à la fenêtre, avec des coordonnées hors de ses bords. \`mlx_mouse_hide\` puis \`mlx_mouse_show\` passent valgrind sans fuite au banc. Sur macOS, les prototypes ne sont pas les mêmes${N}: à vérifier sur ta MiniLibX, ils n'ont pas été essayés au banc.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'sur-papier', texte: 'Quatre cas, sur papier' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Glisser', texte: `Joueur en \`(2,7${N}; 1,5)\`, direction \`(0,6${N}; 0,8)\`, pas de 0,5. Le mur est en \`(3, 1)\`. Calcule l'arrivée et sa case. Puis le déplacement en \`x\` seul, depuis \`(2,7${N}; 1,5)\`, et celui en \`y\` seul${N}: dans quelle case tombe chacun${N}? Avec une règle qui refuse tout le pas, où est le joueur${N}? Avec une règle qui juge \`x\` et \`y\` à part${N}?` },
        { titre: 'Deux sprites', texte: `Une colonne, un mur à 5, un sprite A à 2 et un sprite B à 4, tous deux sans pixel transparent dans cette colonne. Dessine B puis A, puis A puis B${N}: que voit-on dans chaque cas${N}? Qu'en conclus-tu sur l'ordre${N}?` },
        { titre: 'La porte au bord', texte: `Dessine une carte de 5 × 4 dont la seule ouverture vers le vide est une porte sur le bord droit. Fermée, la carte est-elle «${N}closed${N}»${N}? Ouverte${N}? Écris la phrase que tu diras en soutenance.` },
        { titre: 'La souris qui part', texte: `Fenêtre de 640 de large, centre en 320. La main va d'un coup de 320 à 700, hors de la fenêtre, sans bouton enfoncé. Quel dernier \`x\` ton programme a-t-il reçu, et de combien la vue a-t-elle tourné${N}?` },
      ],
    },

    { type: 'titre', id: 'dans-ton-cub3d', texte: 'Dans ton cub3D' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Contre un mur', texte: `Avance droit contre un mur, puis en biais, puis tourne sur place collé au mur. L'image reste-t-elle lisible, et le joueur longe-t-il le mur${N}? Essaie aussi un coin intérieur et un coin extérieur.` },
        { titre: 'La minimap', texte: `Mets la minimap à côté de la vue et marche le long d'un mur${N}: le point du joueur touche-t-il le mur sur la minimap quand il le touche dans la vue${N}?` },
        { titre: 'La mémoire', texte: `Lance \`top\`, ouvre et ferme une porte vingt fois, laisse tourner l'animation une minute, bouge la souris. La mémoire reste-t-elle stable, comme le demande la fiche${N}?` },
        { titre: 'Valgrind', texte: `Sous valgrind, joue avec chaque bonus, puis quitte par ESC et par la croix. Les images du sprite sont-elles toutes détruites, et le curseur caché est-il rendu${N}?` },
      ],
    },
  ],
  verifie: [
    {
      question: `Ta partie obligatoire perd un point à la soutenance. Que deviennent tes bonus${N}?`,
      options: [
        `Ils sont notés normalement`,
        `Ils sont ignorés`,
        `Ils comptent pour moitié`,
      ],
      bonne: 1,
      explication: `«${N}if your mandatory part does not obtain ALL the points during the grading, your bonuses will be entirely IGNORED.${N}»`,
      revoir: 'sujet',
    },
    {
      question: `Un joueur arrive à 0,05 d'un mur, dans une case vide. Pourquoi est-ce un problème${N}?`,
      options: [
        `Ce n'en est pas un${N}: la case d'arrivée est vide`,
        `Le mur est presque à distance nulle${N}: la colonne devient immense, et au pas suivant le joueur peut se retrouver contre la face`,
        `La MiniLibX refuse les positions non entières`,
      ],
      bonne: 1,
      explication: `Regarder la seule case d'arrivée accepte le pas. Une marge autour du joueur évite qu'il s'approche du mur au point de rendre la distance presque nulle.`,
      revoir: 'collisions',
    },
    {
      question: `Que faut-il avoir gardé pour savoir si un sprite est caché par un mur${N}?`,
      options: [
        `La texture du mur`,
        `La position du joueur au tour précédent`,
        `La profondeur du mur dans chaque colonne`,
        `Le nombre de sprites de la carte`,
      ],
      bonne: 2,
      explication: `Le sprite est visible dans une colonne seulement s'il est plus proche que le mur de cette colonne${N}: il faut la profondeur de chaque colonne, gardée pendant les murs.`,
      revoir: 'sprites',
    },
    {
      question: `Que vaut un pixel \`None\` d'un xpm lu par la MiniLibX Linux${N}?`,
      options: ['`0xFF000000`', '`0x00000000`, du noir', '`0xFFFFFFFF`', 'Le xpm est refusé'],
      bonne: 0,
      explication: `\`texel.c\` lit \`0xFF000000\`${N}: l'octet de poids fort marque le transparent. Le comparer au noir ne marche pas.`,
      revoir: 'sprites',
    },
    {
      question: `\`mlx_hook(win, 6, 0, f, p)\` sous Linux${N}: \`f\` est-elle appelée quand la souris bouge${N}?`,
      options: [
        `Oui, l'événement 6 suffit`,
        `Oui, mais seulement si le pointeur est caché`,
        `Non${N}: sans le masque \`1L << 6\`, aucun événement 6 n'arrive`,
      ],
      bonne: 2,
      explication: `Avec le masque 0, \`souris.c\` ne reçoit rien${N}; avec \`1L << 6\`, chaque mouvement.`,
      revoir: 'souris',
    },
    {
      question: `\`mlx_mouse_move\` replace le pointeur au centre. Ton programme reçoit-il un événement 6${N}?`,
      options: [
        `Non, seuls les mouvements de la main en produisent`,
        `Oui, au centre${N}: le recentrage est un mouvement comme un autre`,
        `Oui, mais avec les coordonnées d'avant le saut`,
      ],
      bonne: 1,
      explication: `Au banc, après \`mlx_mouse_move\` en \`(160, 100)\`, l'événement 6 arrive avec \`x = 160, y = 100\`. Selon ton calcul, il est sans effet ou il annule la rotation.`,
      revoir: 'souris',
    },
  ],
  defi: `Ton correcteur te demande de faire clignoter la minimap quand le joueur touche un mur, ou de ralentir l'animation du sprite de moitié. Fais l'un des deux dans ton cub3D, sans IA, et chronomètre-toi${N}: où ton programme sait-il qu'un pas a été refusé, et combien d'endroits connaissent la vitesse de l'animation${N}?`,
  precedent: { slug: 'image-et-rendu', titre: 'Image et rendu' },
  suivant: null,
}
