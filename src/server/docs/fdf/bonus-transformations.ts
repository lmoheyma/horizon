// Page « Bonus : transformations » : matiere dans docs/ressources/fdf-carte.md, concept 9, §1.4, §2.1 (bonus de la fiche), §2.3 (rotations arrondies,
// ordre des rotations, molette), §3.1 R7 et R8, §5.A.7, annexe A (rot.awk, derive.c, souris.c, t3.sh, t5.sh).
// Les sorties sont celles de l'image amd64 du banc so_long (gcc 11.4, glibc 2.35, mawk, MiniLibX Linux f07d00f, xdotool 3.20160805) ; chaque `verif` est
// rejouee par `bash --posix -c` (npm run docs:verifier). La `verif` de la molette lance Xvfb, met un timeout sur le programme et sur xdotool, cherche la
// fenetre par son nom, attend (borne : 40 x 0,25 s ; xdotool sous timeout 5) que xwininfo -events montre ButtonPress SANS Exposure (masque pose par mlx_loop, comme `pret` dans
// so_long evenements-et-boucle), puis tue Xvfb. La position (50, 60) est relative a la fenetre (mousemove --window) ; aucun id dans la sortie.
// Ecart a la carte §5.B.10 (« souris : verif null ») : decision du controleur, un jouet qui AFFICHE le bouton recu est permis ; 6 essais identiques.
// Derive : la carte mesurait 360 x 1° sur (100, 0) ; le controleur demande 36 x 10°. Le jouet derive.c fait tourner UN point ecrit en dur, (10, 0),
// arrondi par round() a chaque appui simule, et le compare au meme point recalcule depuis (10, 0) avec l'angle total. (18, 0) -> (18, 0) et
// (5, 5) -> (7, 1), cites dans l'explication, ont ete rejoues au banc avec la meme boucle (hors page, pas de verif).
// Regle anti-corrigé (carte §5, relecture stricte) : les matrices de rotation sont des maths (R8), donnees en notation mathematique avec une trace a la main
// sur UN point (2, 1, 0), 90° puis 30° autour de z. Les awk et le C jouets calculent UN point ecrit en dur, formules ecrites en ligne : aucune fonction de
// rotation, de zoom ou de projection, aucune boucle sur les points d'une carte, aucune struct (la seule boucle de derive.c compte des appuis sur UN point).
// L'ordre des rotations est montre (z puis x contre x puis z), jamais choisi. Ce qu'on garde en memoire (angles ou points tournes) reste une question.
// Molette : le jouet affiche le bouton ; ni gestionnaire de zoom ni formule de zoom vers la souris. Autres projections : nommees et montrees sur un point.
// La formule conique X = x·d / (d + p) va au-dela de la carte (« on divise par la profondeur ») : gardee par le controleur, a trancher par l'auteur dans la PR.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const DEUX_ROTATIONS = `awk 'BEGIN {
	pi = atan2(0, -1); x = 2; y = 1; z = 0
	c = cos(pi / 2); s = sin(pi / 2)
	x1 = x * c - y * s; y1 = x * s + y * c; z1 = z
	printf "90 deg : (%.4f, %.4f, %.4f)\\n", x1, y1, z1
	c = cos(pi / 6); s = sin(pi / 6)
	x2 = x1 * c - y1 * s; y2 = x1 * s + y1 * c; z2 = z1
	printf "30 deg : (%.4f, %.4f, %.4f)\\n", x2, y2, z2
	c = cos(2 * pi / 3); s = sin(2 * pi / 3)
	printf "120 deg d un coup : (%.4f, %.4f, %.4f)\\n", x * c - y * s, x * s + y * c, z
	printf "longueur %.4f puis %.4f\\n", sqrt(x * x + y * y), sqrt(x2 * x2 + y2 * y2)
}'`

const ordre = (x: number, y: number, z: number) => `awk -v x=${x} -v y=${y} -v z=${z} 'BEGIN {
	pi = atan2(0, -1); c = cos(pi / 2); s = sin(pi / 2)
	x1 = x * c - y * s; y1 = x * s + y * c; z1 = z
	x2 = x1; y2 = y1 * c - z1 * s; z2 = y1 * s + z1 * c
	printf "z puis x : (%.4f, %.4f, %.4f)\\n", x2, y2, z2
	x1 = x; y1 = y * c - z * s; z1 = y * s + z * c
	x2 = x1 * c - y1 * s; y2 = x1 * s + y1 * c; z2 = z1
	printf "x puis z : (%.4f, %.4f, %.4f)\\n", x2, y2, z2
}'`

const ORDRE = ordre(1, 0, 0)

const ORDRE_ESSAI = ordre(1, 2, 3)

const DERIVE = `cd "$(mktemp -d)" && cat > d.c <<'EOF'
#include <stdio.h>
#include <math.h>

int	main(void)
{
	double	x;
	double	y;
	double	t;
	int		i;

	x = 10;
	y = 0;
	i = 0;
	while (i++ < 36)
	{
		t = round(x * cos(M_PI / 18) - y * sin(M_PI / 18));
		y = round(x * sin(M_PI / 18) + y * cos(M_PI / 18));
		x = t;
		if (i == 1 || i == 9 || i == 36)
			printf("%2d appuis : (%d, %d), depuis (10, 0) avec %3d deg : (%d, %d)\\n",
				i, (int)x, (int)y, i * 10,
				(int)round(10 * cos(i * M_PI / 18)), (int)round(10 * sin(i * M_PI / 18)));
	}
	return (0);
}
EOF
cc -Wall -Wextra -Werror d.c -lm && ./a.out`

const SOURIS = `cd "$(mktemp -d)" && cat > souris.c <<'EOF'
#include <mlx.h>
#include <stdio.h>
#include <stdlib.h>

/* ./souris : affiche le bouton recu et la position du pointeur.
   Le bouton 3 termine la boucle. Rien a voir avec FdF. */
static int	clic(int bouton, int x, int y, void *mlx)
{
	printf("bouton %d en (%d, %d)\\n", bouton, x, y);
	if (bouton == 3)
		mlx_loop_end(mlx);
	return (0);
}

int	main(void)
{
	void	*mlx;
	void	*win;

	setbuf(stdout, NULL);
	mlx = mlx_init();
	if (!mlx)
		return (1);
	win = mlx_new_window(mlx, 200, 200, "souris");
	if (!win)
		return (mlx_destroy_display(mlx), free(mlx), 1);
	mlx_mouse_hook(win, clic, mlx);
	mlx_loop(mlx);
	mlx_destroy_window(mlx, win);
	mlx_destroy_display(mlx);
	free(mlx);
	printf("sortie propre\\n");
	return (0);
}
EOF
cc -Wall -Wextra -Werror souris.c -I/opt/minilibx-linux -L/opt/minilibx-linux -lmlx -lXext -lX11 -o souris || exit 1
Xvfb :9 -screen 0 1280x1024x24 2>/dev/null & x=$!; export DISPLAY=:9
for k in 1 2 3 4 5 6 7 8 9 10; do xdpyinfo >/dev/null 2>&1 && break; sleep 0.5; done
xdpyinfo >/dev/null 2>&1 || { echo "Xvfb absent"; exit 1; }
pret() { k=0; while [ $k -lt 40 ]; do
  e=$(xwininfo -events -name souris 2>/dev/null | awk '/Someone wants/{f=1;next} /Do not/{f=0} f{print "masque : " $1}')
  case $e in *ButtonPress*) case $e in *Exposure*) ;; *) echo "$e"; return 0 ;; esac ;; esac
  k=$((k+1)); sleep 0.25; done; return 1; }
timeout 10 ./souris & p=$!
pret && timeout 5 xdotool search --name '^souris$' mousemove --sync --window %1 50 60 click 4 click 4 click 5 click 1 click 3
wait $p; echo "exit $?"
kill $x`

const CONIQUE = `awk 'BEGIN {
	d = 10; x = 4
	p = 0; printf "profondeur %3d : X = %g\\n", p, x * d / (d + p)
	p = 10; printf "profondeur %3d : X = %g\\n", p, x * d / (d + p)
	p = -5; printf "profondeur %3d : X = %g\\n", p, x * d / (d + p)
	p = -10; printf "profondeur %3d : X = %g\\n", p, x * d / (d + p)
}'`

export const bonusTransformations: DocsPage = {
  projet: 'fdf',
  slug: 'bonus-transformations',
  titre: `Bonus${N}: transformations`,
  intro: `Après cette page, tu sauras écrire les trois rotations autour de \`x\`, \`y\` et \`z\` en notation mathématique et les vérifier à la main sur un point, montrer que l'ordre de deux rotations change le résultat, expliquer pourquoi un point tourné et arrondi à chaque appui finit par se déformer, dire ce que reçoit \`mlx_mouse_hook\` quand on tourne la molette, et nommer deux autres projections. Le reste du bonus est à toi${N}: la page ne fait jamais tourner, zoomer ni projeter une carte.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'projection-isometrique', titre: 'La projection isométrique' },
  mans: ['man ./man/man3/mlx_loop.3', 'man 3 cos', 'man 3 round'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que dit le sujet' },
    {
      type: 'texte',
      texte: `Le chapitre VIII tient en cinq lignes${N}: «${N}Include one extra projection (such as parallel or conic)!${N}», «${N}Zoom in and out.${N}», «${N}Translate your model.${N}», «${N}Rotate your model.${N}» et «${N}Add one more bonus of your choice.${N}» Avec deux avertissements${N}: «${N}Don't spend too much time on this assignment!${N}» et «${N}The bonus part will only be assessed if the mandatory part is PERFECT.${N}» La feuille de correction (capture de 2023) note le zoom «${N}à l'aide du clavier ou de la souris${N}», et la rotation de même, au clavier ou à la souris. Le chapitre IV demande des fichiers \`_bonus.{c/h}\` et une règle \`bonus\`.`,
    },
    {
      type: 'texte',
      texte: `Les quatre premiers bonus sont des **transformations** d'un point${N}: zoomer, c'est changer l'échelle (multiplier)${N}; translater, c'est changer le décalage (ajouter)${N}; ces deux-là sont dans [Repères et coordonnées](/comprendre/fdf/reperes-et-coordonnees). Tourner, c'est une rotation, le gros de cette page. Une autre projection, ce sont d'autres coefficients, ou une autre forme, comme dans [La projection isométrique](/comprendre/fdf/projection-isometrique).`,
    },

    { type: 'titre', id: 'rotations', texte: 'Trois rotations' },
    {
      type: 'texte',
      texte: `Une rotation d'angle \`θ\` autour d'un axe laisse la coordonnée de cet axe intacte et fait tourner les deux autres dans leur plan. Les formules sont des mathématiques publiques, celles de la [page Wikipedia «${N}Rotation matrix${N}»](https://en.wikipedia.org/wiki/Rotation_matrix), pour un repère direct et un angle compté positivement dans le sens qui va de \`x\` vers \`y\` autour de \`z\`, de \`y\` vers \`z\` autour de \`x\`, et de \`z\` vers \`x\` autour de \`y\`.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Autour de z', texte: `\`x' = x·cos θ − y·sin θ\`, \`y' = x·sin θ + y·cos θ\`, \`z' = z\`. En matrice, ligne par ligne${N}: \`(cos θ, −sin θ, 0)\`, \`(sin θ, cos θ, 0)\`, \`(0, 0, 1)\`. C'est la carte qui tourne sur la table, l'altitude ne bouge pas.` },
        { titre: 'Autour de x', texte: `\`x' = x\`, \`y' = y·cos θ − z·sin θ\`, \`z' = y·sin θ + z·cos θ\`. Lignes${N}: \`(1, 0, 0)\`, \`(0, cos θ, −sin θ)\`, \`(0, sin θ, cos θ)\`. La carte bascule vers toi ou loin de toi.` },
        { titre: 'Autour de y', texte: `\`x' = x·cos θ + z·sin θ\`, \`y' = y\`, \`z' = −x·sin θ + z·cos θ\`. Lignes${N}: \`(cos θ, 0, sin θ)\`, \`(0, 1, 0)\`, \`(−sin θ, 0, cos θ)\`. Attention au signe${N}: il n'est pas à la même place que pour les deux autres, parce que l'angle va ici de \`z\` vers \`x\`.` },
      ],
    },
    {
      type: 'texte',
      texte: `Avant tout programme, une trace sur **un** point, \`(2, 1, 0)\`, tourné de 90° autour de \`z\`, puis de 30° encore. Avec \`cos 90° = 0\`, \`sin 90° = 1\`, \`cos 30° ≈ 0,8660\`, \`sin 30° = 0,5\`.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: '90°', texte: `\`x' = 2 × 0 − 1 × 1 = −1\`, \`y' = 2 × 1 + 1 × 0 = 2\`, \`z' = 0\`. Le point passe en \`(−1, 2, 0)\`${N}: un quart de tour dans le sens de \`x\` vers \`y\`.` },
        { titre: `Puis 30°`, texte: `On repart de \`(−1, 2, 0)\`. \`x'' = −1 × 0,8660 − 2 × 0,5 = −1,8660\`, \`y'' = −1 × 0,5 + 2 × 0,8660 = 1,2321\`, \`z'' = 0\`.` },
        { titre: 'Les contrôles', texte: `Une rotation ne change pas la distance à l'axe${N}: \`√(2² + 1²) = √5 ≈ 2,2361\` au départ, et \`√(1,8660² + 1,2321²) ≈ √5\` à l'arrivée. Et deux rotations autour du **même** axe s'additionnent${N}: 90° puis 30°, c'est 120° d'un coup.` },
      ],
    },
    {
      type: 'prediction',
      id: 'deux-rotations',
      terminal: 'bash',
      commande: DEUX_ROTATIONS,
      placeholder: 'Le point après 90°, après 30° de plus, après 120° d\'un coup, et les deux longueurs',
      sortie: '90 deg : (-1.0000, 2.0000, 0.0000)\n30 deg : (-1.8660, 1.2321, 0.0000)\n120 deg d un coup : (-1.8660, 1.2321, 0.0000)\nlongueur 2.2361 puis 2.2361',
      surligner: ['120 deg d un coup : (-1.8660, 1.2321, 0.0000)'],
      explication: `Ce \`awk\` ne fait que recopier la trace, pour **un** point écrit en dur${N}: les formules autour de \`z\` y sont écrites deux fois, en ligne, avec les angles en radians (\`pi / 2\`, \`pi / 6\`). Les deux chemins arrivent au même point, et la longueur reste 2,2361. Sur ton écran, \`Y\` descend${N}: une rotation «${N}positive${N}» autour de \`z\`, vue de dessus, tourne-t-elle dans le sens des aiguilles d'une montre ou dans l'autre${N}? Vérifie-le sur ton dessin plutôt que de le supposer.`,
      verif: { commande: DEUX_ROTATIONS, attendu: '(?<![\\s\\S])90 deg : \\(-1\\.0000, 2\\.0000, 0\\.0000\\)\\n30 deg : \\(-1\\.8660, 1\\.2321, 0\\.0000\\)\\n120 deg d un coup : \\(-1\\.8660, 1\\.2321, 0\\.0000\\)\\nlongueur 2\\.2361 puis 2\\.2361\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Ces formules tournent autour de l'**origine** \`(0, 0, 0)\`, c'est-à-dire autour du coin \`(0, 0)\` de la carte. Tourner \`42.fdf\` de 90° autour de \`z\` envoie son coin \`(18, 0, 0)\` en \`(0, 18, 0)\` et son coin \`(18, 10, 0)\` en \`(−10, 18, 0)\`${N}: la carte pivote sur un coin. Est-ce le point autour duquel tu veux la voir tourner${N}? Et avant ou après la projection, l'échelle, le décalage${N}? La page ne répond pas${N}; écris ta réponse avant de coder.`,
    },

    { type: 'titre', id: 'ordre', texte: 'L\'ordre compte' },
    {
      type: 'texte',
      texte: `Autour d'un même axe, l'ordre ne change rien. Autour de deux axes différents, si. Trace sur **un** point, \`(1, 0, 0)\`, avec deux rotations de 90°, autour de \`z\` et autour de \`x\`, dans les deux ordres. Avant de lancer, fais-la sur papier.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: `z, puis x`, texte: `Autour de \`z\`${N}: \`x' = 1 × 0 − 0 × 1 = 0\`, \`y' = 1 × 1 + 0 = 1\`, \`z' = 0\`, donc \`(0, 1, 0)\`. Puis autour de \`x\`${N}: \`x'' = 0\`, \`y'' = 1 × 0 − 0 × 1 = 0\`, \`z'' = 1 × 1 + 0 = 1\`, donc \`(0, 0, 1)\`.` },
        { titre: `x, puis z`, texte: `Autour de \`x\`${N}: le point est **sur** l'axe \`x\`, il ne bouge pas${N}: \`(1, 0, 0)\`. Ce n'est pas une erreur, c'est ce que fait une rotation à un point de son axe. Puis autour de \`z\`${N}: \`(0, 1, 0)\`.` },
      ],
    },
    {
      type: 'prediction',
      id: 'ordre-des-rotations',
      terminal: 'bash',
      commande: ORDRE,
      placeholder: 'Le point d\'arrivée dans chaque ordre',
      sortie: 'z puis x : (0.0000, 0.0000, 1.0000)\nx puis z : (0.0000, 1.0000, 0.0000)',
      surligner: ['z puis x : (0.0000, 0.0000, 1.0000)', 'x puis z : (0.0000, 1.0000, 0.0000)'],
      explication: `Mêmes deux rotations, deux points d'arrivée${N}: les rotations autour d'axes différents ne **commutent** pas. Dans ton programme, si la vue tourne autour de deux ou trois axes, il y a un ordre, que tu l'aies choisi ou non. Lequel${N}? Et l'appliques-tu toujours dans le même ordre, quelle que soit la touche appuyée en dernier${N}? La page ne choisit pas${N}: les deux se défendent, à condition de savoir lequel est le tien et ce qu'il fait.`,
      verif: { commande: ORDRE, attendu: '(?<![\\s\\S])z puis x : \\(0\\.0000, 0\\.0000, 1\\.0000\\)\\nx puis z : \\(0\\.0000, 1\\.0000, 0\\.0000\\)\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'derive', texte: 'Un point qui dérive' },
    {
      type: 'texte',
      texte: `Une touche fait tourner la vue de 10°. Trente-six appuis font un tour complet${N}: la carte doit revenir à son départ. Ce jouet simule les appuis sur **un** point, \`(10, 0)\`, de deux façons. D'un côté, il tourne de 10° le point de l'appui précédent, déjà **arrondi** à l'entier (avec \`round\`, comme un pixel). De l'autre, il repart chaque fois de \`(10, 0)\`, avec l'angle total, et n'arrondit qu'à la fin. Il affiche le 1er, le 9e et le 36e appui. Premier appui, à la main${N}: \`10 × cos 10° ≈ 9,848\` → 10, \`10 × sin 10° ≈ 1,736\` → 2.`,
    },
    {
      type: 'prediction',
      id: 'derive-des-arrondis',
      terminal: 'bash',
      commande: DERIVE,
      placeholder: 'Les deux points après 1, 9 et 36 appuis',
      sortie: ' 1 appuis : (10, 2), depuis (10, 0) avec  10 deg : (10, 2)\n 9 appuis : (0, 11), depuis (10, 0) avec  90 deg : (0, 10)\n36 appuis : (11, 0), depuis (10, 0) avec 360 deg : (10, 0)',
      surligner: ['36 appuis : (11, 0)', 'avec 360 deg : (10, 0)'],
      explication: `Au premier appui, les deux s'accordent. Mais \`(10, 2)\` est déjà à \`√104 ≈ 10,2\` de l'origine au lieu de 10${N}: l'arrondi a ajouté un peu, et l'appui suivant tourne ce point-là, erreur comprise. Après 9 appuis, un quart de tour, le point arrondi est en \`(0, 11)\` au lieu de \`(0, 10)\`${N}; après 36, en \`(11, 0)\`${N}: ce point s'est éloigné de 10 % de l'origine sans qu'on zoome. Recalculé depuis le départ avec 360°, il revient en \`(10, 0)\`. Sur une carte entière, chaque point dérive à sa façon, et la forme se déforme${N}: avec la même boucle, \`(18, 0)\` revient pile à sa place, \`(5, 5)\` finit en \`(7, 1)\`. La boucle du jouet compte des appuis sur **un** point${N}; ce n'est pas un modèle de programme.`,
      verif: { commande: DERIVE, attendu: '(?<![\\s\\S]) 1 appuis : \\(10, 2\\), depuis \\(10, 0\\) avec  10 deg : \\(10, 2\\)\\n 9 appuis : \\(0, 11\\), depuis \\(10, 0\\) avec  90 deg : \\(0, 10\\)\\n36 appuis : \\(11, 0\\), depuis \\(10, 0\\) avec 360 deg : \\(10, 0\\)\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `La question que ce jouet te pose${N}: entre deux appuis, que gardes-tu en mémoire${N}? L'**angle** (et les autres réglages), en laissant la carte telle qu'elle a été lue, ou les **points tournés**, en remplaçant les précédents${N}? Si tu gardes des points tournés, en \`int\` ou en \`double\`${N}? Et peux-tu encore, dans chaque cas, revenir à la vue de départ (une touche «${N}reset${N}», un classique de soutenance)${N}? Écris ta réponse et ce qu'elle coûte, avant de coder${N}; [Une grille de hauteurs](/comprendre/fdf/grille-de-hauteurs) posait déjà la question de ce qu'on garde pour chaque point.`,
    },

    { type: 'titre', id: 'molette', texte: 'La molette est un bouton' },
    {
      type: 'texte',
      texte: `Sous X11, la molette n'envoie pas de «${N}défilement${N}»${N}: chaque cran est un **clic** sur un bouton numéroté, 4 ou 5 (\`Button4\` et \`Button5\` dans \`X11/X.h\`, à côté de 1, 2 et 3 pour gauche, milieu et droite). Le prototype attendu est dans \`mlx.h\`${N}: \`int (*)(int button, int x, int y, void *param)\`, avec la position du pointeur dans la fenêtre. Le branchement d'un hook, \`param\`, les masques et la sortie de la boucle sont dans [Événements et boucle](/comprendre/so_long/evenements-et-boucle)${N}; ici, seulement ce que reçoit le hook de souris.`,
    },
    {
      type: 'texte',
      texte: `\`souris.c\` affiche le bouton reçu et la position, et sort au clic droit. Au banc, \`xdotool\` place le pointeur en \`(50, 60)\` dans la fenêtre, puis clique${N}: deux crans de molette dans un sens, un dans l'autre, un clic gauche, un clic droit. \`pret\` attend que la fenêtre ait son masque définitif, comme dans so_long.`,
    },
    {
      type: 'prediction',
      id: 'molette-boutons',
      terminal: 'bash',
      commande: SOURIS,
      placeholder: 'Le masque, puis le bouton reçu pour chaque clic',
      sortie: 'masque : ButtonPress\nbouton 4 en (50, 60)\nbouton 4 en (50, 60)\nbouton 5 en (50, 60)\nbouton 1 en (50, 60)\nbouton 3 en (50, 60)\nsortie propre\nexit 0',
      surligner: ['bouton 4 en (50, 60)', 'bouton 5 en (50, 60)'],
      explication: `Chaque cran arrive comme un clic, 4 ou 5, avec la position du pointeur. Par convention X11, 4 est la molette vers le haut et 5 vers le bas${N}; le banc ne le prouve pas (\`xdotool\` clique directement sur le numéro), et un pavé tactile ou macOS peut se comporter autrement (non vérifié ici). \`mlx_mouse_hook\` demande \`ButtonPress\`${N}: le relâchement du bouton n'appelle rien. Que fait ton programme d'un cran${N}? Il multiplie ou il ajoute à l'échelle${N}? Que vaut l'échelle après vingt crans vers le bas${N}: zéro, négative${N}? Et qu'est-ce qui doit rester fixe à l'écran pendant le zoom${N}: le coin, le centre, le point sous le pointeur${N}?`,
      verif: { commande: SOURIS, attendu: '(?<![\\s\\S])masque : ButtonPress\\nbouton 4 en \\(50, 60\\)\\nbouton 4 en \\(50, 60\\)\\nbouton 5 en \\(50, 60\\)\\nbouton 1 en \\(50, 60\\)\\nbouton 3 en \\(50, 60\\)\\nsortie propre\\nexit 0\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Chaque cran, chaque touche change la vue, et toute la carte est à redessiner${N}: l'ancienne image doit disparaître (voir [Pixels dans une image](/comprendre/fdf/pixels-dans-une-image)), et le dessin doit rester fluide sur \`julia.fdf\`, 250${N}000 points. La fiche le note sous «${N}Graphic responsive${N}».`,
    },

    { type: 'titre', id: 'autre-projection', texte: 'Une autre projection' },
    {
      type: 'texte',
      texte: `Le sujet cite deux familles${N}: **parallèle** et **conique**. Une projection parallèle garde la forme à six coefficients de [La projection isométrique](/comprendre/fdf/projection-isometrique)${N}: l'isométrique en est une. La plus simple est la **vue de dessus**${N}: \`X = x\`, \`Y = y\`, des coefficients 0 et 1. À la main, \`(2, 1, 5)\` tombe en \`(2, 1)\`${N}: l'altitude a disparu. À quoi ressemble \`42.fdf\` vue de dessus${N}? Le «${N}42${N}» s'y voit-il encore${N}?`,
    },
    {
      type: 'texte',
      texte: `Une projection **conique**, ou en perspective, montre plus petit ce qui est plus loin. Avec un œil à la distance \`d\` devant le plan de l'écran et un point à la profondeur \`p\` derrière ce plan, une forme courante est \`X = x·d / (d + p)\`, et de même pour \`Y\`. On **divise** par la profondeur${N}: ce n'est plus la forme \`a·x + b·y + c·z\`. Ce \`awk\` calcule \`X\` pour **un** point, \`x = 4\`, \`d = 10\`, à quatre profondeurs. Prédis surtout la dernière.`,
    },
    {
      type: 'prediction',
      id: 'conique-un-point',
      terminal: 'bash',
      commande: CONIQUE,
      placeholder: 'X à chaque profondeur',
      sortie: 'profondeur   0 : X = 4\nprofondeur  10 : X = 2\nprofondeur  -5 : X = 8\nprofondeur -10 : X = inf',
      surligner: ['profondeur -10 : X = inf'],
      explication: `À la main${N}: \`4 × 10 / 10 = 4\` sur le plan, \`4 × 10 / 20 = 2\` deux fois plus loin, \`4 × 10 / 5 = 8\` plus près. À \`p = −10\`, le point est **à la place de l'œil**${N}: \`d + p = 0\`, et la division donne l'infini (en C, en \`double\`, aussi${N}; en \`int\`, un comportement indéfini, qui plante sur le banc (SIGFPE), comme le \`dx = 0\` de [Tracer un segment](/comprendre/fdf/tracer-un-segment)). Et derrière l'œil, \`d + p < 0\`${N}: le point passe de l'autre côté, retourné. Que fait ta projection de ces points-là${N}? Où places-tu l'œil, et par rapport à quoi${N}?`,
      verif: { commande: CONIQUE, attendu: '(?<![\\s\\S])profondeur   0 : X = 4\\nprofondeur  10 : X = 2\\nprofondeur  -5 : X = 8\\nprofondeur -10 : X = inf\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Cette page calcule **un** point à la fois, à la main ou par un jouet${N}: aucune fonction de rotation, de zoom ou de projection, aucune boucle sur une carte. Où ranger tes angles, ton échelle et ton décalage, dans quel ordre les appliquer, autour de quel point tourner, et comment les relier aux touches et à la molette, c'est ton bonus.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'ordre-a-la-main', texte: 'L\'ordre, sur un autre point' },
    {
      type: 'texte',
      texte: `Prends \`(1, 2, 3)\`. Sur papier, tourne-le de 90° autour de \`z\` puis de 90° autour de \`x\`${N}; puis dans l'autre ordre. Aucun des deux axes ne laisse ce point en place, cette fois. Vérifie ensuite avec le même \`awk\`, sur ce seul point.`,
    },
    {
      type: 'prediction',
      id: 'ordre-essai',
      terminal: 'bash',
      commande: ORDRE_ESSAI,
      placeholder: 'Le point d\'arrivée dans chaque ordre',
      sortie: 'z puis x : (-2.0000, -3.0000, 1.0000)\nx puis z : (3.0000, 1.0000, 2.0000)',
      surligner: ['z puis x : (-2.0000, -3.0000, 1.0000)'],
      explication: `\`z\` d'abord${N}: \`(1, 2, 3)\` → \`(−2, 1, 3)\`, puis \`x\`${N}: \`y'' = 1 × 0 − 3 × 1 = −3\`, \`z'' = 1 × 1 + 3 × 0 = 1\`, donc \`(−2, −3, 1)\`. \`x\` d'abord${N}: \`(1, −3, 2)\`, puis \`z\`${N}: \`x'' = 1 × 0 − (−3) × 1 = 3\`, \`y'' = 1 × 1 + 0 = 1\`, donc \`(3, 1, 2)\`. Les trois coordonnées diffèrent. Les longueurs, elles, sont égales${N}: \`√14\` dans les deux cas.`,
      verif: { commande: ORDRE_ESSAI, attendu: '(?<![\\s\\S])z puis x : \\(-2\\.0000, -3\\.0000, 1\\.0000\\)\\nx puis z : \\(3\\.0000, 1\\.0000, 2\\.0000\\)\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'deuxieme-appui', texte: 'Le deuxième appui, à la main' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Arrondi', texte: `Tourne \`(10, 2)\`, le point arrondi du premier appui, de 10° autour de \`z\`, avec \`cos 10° ≈ 0,9848\` et \`sin 10° ≈ 0,1736\`. Arrondis. Tu dois trouver \`(9,501${N}; 3,706)\`, donc \`(10, 4)\`.` },
        { titre: 'Depuis le départ', texte: `Tourne \`(10, 0)\` de 20° d'un coup (\`cos 20° ≈ 0,9397\`, \`sin 20° ≈ 0,3420\`). Tu dois trouver \`(9,397${N}; 3,420)\`, donc \`(9, 3)\`. Deux appuis suffisent pour que les deux méthodes ne donnent plus le même pixel.` },
        { titre: 'Ta réponse', texte: `Avec ce que tu gardes en mémoire dans ton programme, lequel des deux calculs fait-il${N}? Et si tu gardais des points tournés en \`double\`, sans arrondir, la dérive disparaîtrait-elle, ou deviendrait-elle seulement invisible${N}?` },
      ],
    },

    { type: 'titre', id: 'vue-de-face', texte: 'Vue de face, sur papier' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Les coefficients', texte: `Une vue de face regarde la carte le long de l'axe \`y\`${N}: \`X\` suit \`x\`, et \`Y\` suit l'altitude. Écris tes six coefficients, pour un écran dont le \`Y\` descend.` },
        { titre: 'Un point', texte: `Projette \`(2, 1, 5)\`. Tu dois trouver \`(2${N}; −5)\`${N}: le \`y\` de la carte a disparu, et l'altitude monte à l'écran parce que son signe est inversé, comme le \`− z\` de l'isométrique.` },
        { titre: 'La carte', texte: `Vue de face, combien de points de \`42.fdf\` tombent sur le même pixel${N}? Ce que tu vois est-il encore un fil de fer lisible${N}?` },
      ],
    },

    { type: 'titre', id: 'tes-choix', texte: 'Tes choix, par écrit' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'La mémoire', texte: `Ce que tu gardes entre deux appuis (angles et réglages, ou points tournés), et comment tu reviens à la vue de départ.` },
        { titre: 'Les rotations', texte: `Autour de quels axes, dans quel ordre, autour de quel point de la carte, avant ou après l'échelle et le décalage. Une trace sur un point qui le prouve.` },
        { titre: 'Le zoom', texte: `Clavier, molette ou les deux${N}; ce que fait un cran${N}; les bornes de l'échelle${N}; ce qui reste fixe à l'écran.` },
        { titre: 'La projection', texte: `Laquelle en plus de l'isométrique, ses coefficients ou sa forme, et ce que tu fais d'un point derrière l'œil si c'est une perspective.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Tourner \`(2, 1, 0)\` de 90° autour de \`z\` donne${N}:`,
      options: [`\`(1, −2, 0)\``, `\`(−1, 2, 0)\``, `\`(2, 0, 1)\``],
      bonne: 1,
      explication: `\`x' = 2 × 0 − 1 × 1 = −1\`, \`y' = 2 × 1 + 1 × 0 = 2\`, \`z\` ne change pas.`,
      revoir: 'rotations',
    },
    {
      question: `Deux rotations de 90°, autour de \`z\` puis de \`x\`, donnent-elles le même point que dans l'ordre inverse${N}?`,
      options: [
        `Oui${N}: l'ordre d'une multiplication ne compte pas`,
        `Non${N}: autour d'axes différents, les rotations ne commutent pas`,
        `Seulement si les angles sont égaux`,
      ],
      bonne: 1,
      explication: `\`(1, 0, 0)\` finit en \`(0, 0, 1)\` dans un ordre et en \`(0, 1, 0)\` dans l'autre, avec deux angles égaux.`,
      revoir: 'ordre',
    },
    {
      question: `\`(10, 0)\` tourné 36 fois de 10°, arrondi à l'entier à chaque fois, revient en${N}:`,
      options: [`\`(10, 0)\`, un tour complet`, `\`(11, 0)\`${N}: les arrondis se sont accumulés`, `\`(0, 10)\``],
      bonne: 1,
      explication: `Chaque appui tourne un point déjà arrondi, erreur comprise. Recalculé depuis \`(10, 0)\` avec 360°, le point revient en \`(10, 0)\`.`,
      revoir: 'derive',
    },
    {
      question: `Sous X11, que reçoit le hook de \`mlx_mouse_hook\` pour un cran de molette${N}?`,
      options: [
        `Un bouton, 4 ou 5, avec la position du pointeur`,
        `Un keysym, comme une touche`,
        `Rien${N}: il faut \`mlx_hook\` avec un événement de défilement`,
      ],
      bonne: 0,
      explication: `La molette est un bouton${N}: 4 vers le haut, 5 vers le bas par convention X11. Le hook reçoit aussi \`x\` et \`y\` dans la fenêtre.`,
      revoir: 'molette',
    },
    {
      question: `Une projection conique s'écrit-elle \`X = a·x + b·y + c·z\`${N}?`,
      options: [
        `Oui, avec d'autres coefficients`,
        `Non${N}: elle divise par la profondeur`,
        `Oui, si l'œil est loin`,
      ],
      bonne: 1,
      explication: `La perspective divise par \`d + p\`${N}: un point plus loin est dessiné plus petit, et un point à la place de l'œil donne une division par zéro.`,
      revoir: 'autre-projection',
    },
  ],
  defi: `Ton correcteur te demande d'ajouter une touche qui remet la vue de départ, ou d'inverser le sens de la molette. Fais l'un des deux, sans IA, et chronomètre-toi. Pour la touche${N}: que dois-tu remettre à zéro, et le peux-tu sans relire la carte${N}? Pour la molette${N}: à combien d'endroits de ton code as-tu touché${N}?`,
  precedent: { slug: 'couleurs-et-degrades', titre: 'Couleurs et dégradés' },
  suivant: null,
}
