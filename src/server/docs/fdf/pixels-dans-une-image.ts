// Page « Pixels dans une image » : matiere dans docs/ressources/fdf-carte.md, concept 7, §5.A.4 et §5.A.5, annexe A (bornes.c, t3.sh, t4.sh).
// Les sorties sont celles de l'image amd64 du banc so_long (gcc 11.4, glibc 2.35, valgrind 3.18.1, MiniLibX Linux f07d00f dans /opt/minilibx-linux) ;
// chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier). Les `verif` graphiques lancent Xvfb elles-memes, attendent xdpyinfo, mettent
// un timeout sur chaque programme et tuent Xvfb a la fin. Le message « Segmentation fault » de bash porte un numero de processus : il est jete (2>/dev/null
// sur le groupe) et seul `exit 139` est verifie. Les lignes de valgrind sont filtrees (grep) et debarrassees du pid et des adresses (sed).
// Ce qui depend de la disposition de la memoire n'est pas une `verif` (carte §5.A.5) : l'abandon de free sur (0, -1) dans le jouet, et l'image MLX loin
// apres la marge (pas de seuil donne, « peut ne rien montrer ou planter »).
// Regle anti-corrigé (carte §5) : mlx_new_image, mlx_get_data_addr et l'adresse d'un pixel renvoient a so_long `images-et-tuiles`, sans les repeter. Deux
// programmes jouets sans carte : `t` (un tableau de 12 caracteres, image de 4 x 3) et `bornes.c` (une image MLX de 10 x 10), qui ecrivent seulement les
// pixels passes en arguments, SANS garde. Aucune fonction d'ecriture de pixel avec sa garde : la garde est une question (section `controler`). Effacer et
// redessiner : la raison (traces) et les choix, ni fonction d'effacement ni boucle de rendu.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const JOUET = `cat > t.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>

/* ./t x y [x y ...] : une image jouet de 4 x 3, un caractere par pixel.
   Ecrit A, B, C... aux seuls pixels donnes en arguments, SANS verifier
   qu'ils sont dans l'image, puis affiche les 3 lignes. Aucune carte. */
int	main(int argc, char **argv)
{
	char	*img;
	int		i;

	img = malloc(4 * 3);
	if (img == NULL)
		return (1);
	i = 0;
	while (i < 4 * 3)
		img[i++] = '.';
	i = 1;
	while (i + 1 < argc)
	{
		img[atoi(argv[i + 1]) * 4 + atoi(argv[i])] = 'A' + i / 2;
		i += 2;
	}
	i = 0;
	while (i < 3)
	{
		printf("%.4s\\n", img + i * 4);
		i++;
	}
	free(img);
	return (0);
}
EOF
cc -Wall -Wextra -Werror t.c -o t || exit 1`

const DANS = `cd "$(mktemp -d)" && ${JOUET}
./t 1 0 3 2`

const DEBORDER = `cd "$(mktemp -d)" && ${JOUET}
./t 4 0; echo --; ./t -1 2; echo --; { ./t 0 3; } 2>/dev/null; echo "exit $?"`

const VALGRIND_JOUET = `cd "$(mktemp -d)" && ${JOUET}
for p in "4 0 -1 2 0 3" "0 -1"; do
	echo "-- ($p)"
	valgrind ./t $p 2>&1 >/dev/null | grep -E 'Invalid|Address|ERROR SUMMARY' | sed -E 's/^==[0-9]+== +//; s/Address 0x[0-9A-Fa-f]+ is //'
done`

const BORNES = `cat > bornes.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>
#include <mlx.h>

/* Une image de 10 x 10. Ecrit UN pixel blanc au point (x, y) donne en
   argument, SANS verifier qu'il est dans l'image, puis relit le pixel (0, 1).
   ./b x y   (Xvfb lance, DISPLAY regle) */
int	main(int argc, char **argv)
{
	void	*mlx;
	void	*img;
	char	*p;
	int		v[3];
	long	o;

	if (argc < 3)
		return (1);
	mlx = mlx_init();
	if (mlx == NULL)
		return (1);
	img = mlx_new_image(mlx, 10, 10);
	p = mlx_get_data_addr(img, &v[0], &v[1], &v[2]);
	o = (long)atoi(argv[2]) * v[1] + (long)atoi(argv[1]) * (v[0] / 8);
	printf("size_line %d, pixel (%s, %s) -> octet %ld (l'image en a %d)\\n",
		v[1], argv[1], argv[2], o, v[1] * 10);
	fflush(stdout);
	*(unsigned int *)(p + o) = 0x00FFFFFF;
	printf("pixel (0, 1) = %08x\\n", *(unsigned int *)(p + v[1]));
	mlx_destroy_image(mlx, img);
	mlx_destroy_display(mlx);
	free(mlx);
	return (0);
}
EOF
cc -Wall -Wextra -Werror bornes.c -I/opt/minilibx-linux -L/opt/minilibx-linux -lmlx -lXext -lX11 -o b || exit 1`

const XVFB = `Xvfb :9 -screen 0 1280x1024x24 2>/dev/null & x=$!; export DISPLAY=:9
for k in 1 2 3 4 5 6 7 8 9 10; do xdpyinfo >/dev/null 2>&1 && break; sleep 0.5; done
xdpyinfo >/dev/null 2>&1 || { echo "Xvfb absent"; exit 1; }`

const MLX_DROITE = `cd "$(mktemp -d)" && ${BORNES}
${XVFB}
timeout 10 ./b 3 2
timeout 10 ./b 10 0
kill $x`

const MLX_DEHORS = `cd "$(mktemp -d)" && ${BORNES}
${XVFB}
timeout 10 ./b 0 10; echo "exit $?"
timeout 10 ./b 0 41; echo "exit $?"
{ timeout 10 ./b 0 -1; } 2>/dev/null; echo "exit $?"
kill $x`

const VALGRIND_SHM = `cd "$(mktemp -d)" && ${BORNES}
${XVFB}
echo "MIT-SHM : $(xdpyinfo | grep -c MIT-SHM)"
timeout 15 valgrind ./b 0 41 2>&1 | grep -E 'pixel|Invalid|Address|ERROR SUMMARY' | sed -E 's/^==[0-9]+== +//; s/Address 0x[0-9A-Fa-f]+ is //'
kill $x`

const VALGRIND_MLX = `cd "$(mktemp -d)" && ${BORNES}
Xvfb :8 -screen 0 1280x1024x24 -extension MIT-SHM 2>/dev/null & y=$!; export DISPLAY=:8
for k in 1 2 3 4 5 6 7 8 9 10; do xdpyinfo >/dev/null 2>&1 && break; sleep 0.5; done
xdpyinfo >/dev/null 2>&1 || { echo "Xvfb absent"; exit 1; }
echo "MIT-SHM : $(xdpyinfo | grep -c MIT-SHM)"
timeout 15 valgrind ./b 0 42 2>&1 | grep -E 'pixel|Invalid|Address|ERROR SUMMARY' | sed -E 's/^==[0-9]+== +//; s/Address 0x[0-9A-Fa-f]+ is //'
kill $y`

const TRACES = `cd "$(mktemp -d)" && ${JOUET}
./t 1 1 2 1`

const ESSAI = `cd "$(mktemp -d)" && ${JOUET}
./t 6 0 -3 2 5 2
valgrind ./t 6 0 -3 2 5 2 2>&1 >/dev/null | grep -E 'Invalid|ERROR SUMMARY' | sed -E 's/^==[0-9]+== +//'`

const ZERO = 'ERROR SUMMARY: 0 errors from 0 contexts (suppressed: 0 from 0)'
const UNE = 'ERROR SUMMARY: 1 errors from 1 contexts (suppressed: 0 from 0)'
const R_ZERO = 'ERROR SUMMARY: 0 errors from 0 contexts \\(suppressed: 0 from 0\\)'
const R_UNE = 'ERROR SUMMARY: 1 errors from 1 contexts \\(suppressed: 0 from 0\\)'

export const pixelsDansUneImage: DocsPage = {
  projet: 'fdf',
  slug: 'pixels-dans-une-image',
  titre: 'Pixels dans une image',
  intro: `Après cette page, tu sauras pourquoi l'octet d'un pixel ne connaît ni la largeur ni la hauteur de l'image, ce que devient un pixel trop à droite, trop bas ou au-dessus, pourquoi valgrind peut se taire alors que tu écris hors de l'image, et pourquoi une image doit repartir propre avant d'être redessinée. Ce que ton programme fait d'un pixel hors de l'image reste ta décision${N}: la page pose la question, elle ne donne aucune fonction qui écrit un pixel.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'tracer-un-segment', titre: 'Tracer un segment' },
  mans: ['man ./man/man3/mlx_new_image.3', 'man ./man/man3/mlx_pixel_put.3'],
  comprendre: [
    { type: 'titre', id: 'deja-vu', texte: 'Ce que so_long a déjà montré' },
    {
      type: 'texte',
      texte: `Le sujet, au chapitre VI.2${N}: «${N}The use of the images of the MiniLibX library is mandatory.${N}» Créer une image avec \`mlx_new_image\`, obtenir son adresse et \`size_line\` avec \`mlx_get_data_addr\`, trouver l'octet du pixel \`(x, y)\` en \`y × size_line + x × (bits_per_pixel / 8)\`, l'envoyer avec \`mlx_put_image_to_window\`, et pourquoi pas \`mlx_pixel_put\`${N}: tout cela est dans [Images et tuiles](/comprendre/so_long/images-et-tuiles), avec ses expériences. Cette page part de là. Ce qui change avec FdF${N}: so_long posait des tuiles entières à des places connues, toutes dans la fenêtre. FdF écrit des pixels **un par un**, ceux de chaque segment, à des places qui sortent d'un calcul (échelle, décalage, projection, zoom). Certains tombent dehors${N}; la suite regarde ce qui arrive alors.`,
    },

    { type: 'titre', id: 'la-formule', texte: 'La formule ne connaît pas les bords' },
    {
      type: 'texte',
      texte: `Une image est un seul ruban d'octets${N}: la ligne 0, puis la ligne 1 collée derrière, et ainsi de suite. Dans \`y × size_line + x × 4\`, ni la largeur ni la hauteur n'apparaissent${N}; \`size_line\` est la longueur d'une ligne, pas une borne. Pour le voir sans serveur X, une image jouet de 4 × 3${N}: un tableau de 12 caractères alloué par \`malloc\`, un caractère par pixel, le pixel \`(x, y)\` dans la case \`y × 4 + x\`. Le programme \`t\` écrit \`A\`, \`B\`… aux pixels passés en arguments, sans rien vérifier, puis affiche les trois lignes. Il ne lit aucune carte et ne trace rien${N}: il n'écrit que les pixels qu'on lui donne. D'abord deux pixels dans l'image${N}: \`A\` en \`(1, 0)\`, \`B\` en \`(3, 2)\`.`,
    },
    {
      type: 'prediction',
      id: 'dans-l-image',
      terminal: 'bash',
      commande: DANS,
      placeholder: 'Les trois lignes de l\'image jouet',
      sortie: '.A..\n....\n...B',
      surligner: ['.A..', '...B'],
      explication: `\`A\` dans la case 1, deuxième de la première ligne${N}; \`B\` dans la case 2 × 4 + 3 = 11, la dernière des 12. Un pixel de l'image a sa case, et une seule. À quelles conditions sur \`x\` et \`y\` un pixel est-il dans cette image de 4 × 3${N}? La suite montre ce que deviennent les autres.`,
      verif: { commande: DANS, attendu: '(?<![\\s\\S])\\.A\\.\\.\\n\\.{4}\\n\\.{3}B\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'deborder', texte: 'Trop à droite, trop à gauche, trop bas' },
    {
      type: 'texte',
      texte: `Trois pixels hors de l'image, un par appel${N}: \`(4, 0)\`, un cran à droite du bord${N}; \`(-1, 2)\`, un cran à gauche${N}; \`(0, 3)\`, une ligne sous la dernière. Calcule la case de chacun avant de lancer.`,
    },
    {
      type: 'prediction',
      id: 'deborder-jouet',
      terminal: 'bash',
      commande: DEBORDER,
      placeholder: 'Où apparaît chaque lettre, si elle apparaît',
      sortie: '....\nA...\n....\n--\n....\n...A\n....\n--\n....\n....\n....\nexit 0',
      surligner: ['A...', '...A', 'exit 0'],
      explication: `\`(4, 0)\` tombe dans la case 4, la première de la ligne 1${N}: le pixel réapparaît **à gauche, une ligne plus bas**. \`(-1, 2)\` tombe dans la case 2 × 4 − 1 = 7, la dernière de la ligne 1${N}: à droite, une ligne plus haut. Ces deux-là écrivent **dans** le tableau, mais au mauvais endroit. Sur un fil de fer, c'est un segment qui sort par le bord droit et revient par le bord gauche, décalé d'une ligne. \`(0, 3)\` tombe dans la case 12, après le tableau${N}: rien ne s'affiche, et au banc le programme finit bien (le \`2>/dev/null\` jetterait le message de bash s'il plantait). L'octet écrit appartient à la mémoire que \`malloc\` garde autour du bloc. Au banc, rien ne se passe${N}; avec un autre bloc ou plus loin, le même programme peut planter.`,
      verif: { commande: DEBORDER, attendu: '(?<![\\s\\S])\\.{4}\\nA\\.{3}\\n\\.{4}\\n--\\n\\.{4}\\n\\.{3}A\\n\\.{4}\\n--\\n(?:\\.{4}\\n\\.{4}\\n\\.{4}\\n)?exit (?:0|134|139)\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'valgrind-jouet', texte: 'Ce que valgrind voit, sur un malloc' },
    {
      type: 'texte',
      texte: `valgrind connaît la taille de chaque bloc rendu par \`malloc\`. Les trois mêmes pixels passent sous valgrind, cette fois dans **un seul** lancement, puis \`(0, -1)\`, une ligne au-dessus de la première, dans un second${N}: valgrind regroupe les erreurs d'une même ligne de code et n'en détaille que la première. La commande ne garde que ses lignes utiles.`,
    },
    {
      type: 'prediction',
      id: 'jouet-sous-valgrind',
      terminal: 'bash',
      commande: VALGRIND_JOUET,
      placeholder: `Pour chaque pixel${N}: une erreur ou aucune`,
      sortie: `-- (4 0 -1 2 0 3)\nInvalid write of size 1\n0 bytes after a block of size 12 alloc'd\n${UNE}\n-- (0 -1)\nInvalid write of size 1\n4 bytes before a block of size 12 alloc'd\n${UNE}`,
      surligner: ['1 errors', "0 bytes after a block of size 12 alloc'd", "4 bytes before a block of size 12 alloc'd"],
      explication: `Trois écritures, dont deux hors de l'image, et **une** erreur. valgrind voit ce qui sort du bloc, dessous (\`0 bytes after\`, juste après la case 11) comme dessus (\`4 bytes before\`${N}: \`y = -1\` recule d'une ligne entière, 4 cases). Il ne voit **pas** \`(4, 0)\` ni \`(-1, 2)\`${N}: écrire dans la case 4 ou 7 d'un bloc de 12 est permis. Il ne sait pas que ce bloc est une image de 4 de large. Sans valgrind, \`(0, -1)\` écrit dans les octets que \`malloc\` range juste avant le bloc${N}; au banc, \`free\` s'en aperçoit et arrête le programme (\`double free or corruption\`), mais rien ne promet qu'il le remarque à chaque fois.`,
      verif: { commande: VALGRIND_JOUET, attendu: `(?<![\\s\\S])-- \\(4 0 -1 2 0 3\\)\\nInvalid write of size 1\\n0 bytes after a block of size 12 alloc'd\\n${R_UNE}\\n-- \\(0 -1\\)\\nInvalid write of size 1\\n4 bytes before a block of size 12 alloc'd\\n${R_UNE}\\s*(?![\\s\\S])` },
    },

    { type: 'titre', id: 'image-mlx', texte: 'La même chose dans une image MiniLibX' },
    {
      type: 'texte',
      texte: `\`bornes.c\` crée une image de 10 × 10, écrit **un** pixel blanc (\`0x00FFFFFF\`) au point donné en argument, sans vérifier, puis relit le pixel \`(0, 1)\`. Il affiche aussi \`size_line\` et l'octet calculé. Il tourne sous Xvfb, comme les programmes de so_long, et ne dessine rien d'autre. D'abord \`(3, 2)\`, dans l'image, puis \`(10, 0)\`, un cran à droite du bord.`,
    },
    {
      type: 'prediction',
      id: 'mlx-droite',
      terminal: 'bash',
      commande: MLX_DROITE,
      placeholder: 'L\'octet de chaque pixel, et la couleur relue en (0, 1)',
      sortie: "size_line 40, pixel (3, 2) -> octet 92 (l'image en a 400)\npixel (0, 1) = 00000000\nsize_line 40, pixel (10, 0) -> octet 40 (l'image en a 400)\npixel (0, 1) = 00ffffff",
      surligner: ['octet 40', 'pixel (0, 1) = 00ffffff'],
      explication: `Une ligne de 10 pixels de 4 octets fait 40 octets. \`(3, 2)\`${N}: 2 × 40 + 3 × 4 = 92, et \`(0, 1)\` reste noir (une image neuve est à zéro au banc, la man page ne le promet pas). \`(10, 0)\`${N}: l'octet 40, c'est-à-dire le début de la ligne 1${N}: le pixel \`(0, 1)\` est devenu blanc. Même mécanisme que la case 4 du jouet, avec un vrai \`size_line\`.`,
      verif: { commande: MLX_DROITE, attendu: "(?<![\\s\\S])size_line 40, pixel \\(3, 2\\) -> octet 92 \\(l'image en a 400\\)\\npixel \\(0, 1\\) = 00000000\\nsize_line 40, pixel \\(10, 0\\) -> octet 40 \\(l'image en a 400\\)\\npixel \\(0, 1\\) = 00ffffff\\s*(?![\\s\\S])" },
    },
    {
      type: 'texte',
      texte: `Dessous et dessus, maintenant${N}: \`(0, 10)\`, la ligne juste sous l'image${N}; \`(0, 41)\`, bien plus bas${N}; \`(0, -1)\`, la ligne au-dessus. Le message «${N}Segmentation fault${N}» de bash est jeté par \`2>/dev/null\` (il contient un numéro de processus)${N}; reste le code de sortie.`,
    },
    {
      type: 'prediction',
      id: 'mlx-dehors',
      terminal: 'bash',
      commande: MLX_DEHORS,
      placeholder: 'L\'octet et le code de sortie de chaque appel',
      sortie: "size_line 40, pixel (0, 10) -> octet 400 (l'image en a 400)\npixel (0, 1) = 00000000\nexit 0\nsize_line 40, pixel (0, 41) -> octet 1640 (l'image en a 400)\npixel (0, 1) = 00000000\nexit 0\nsize_line 40, pixel (0, -1) -> octet -40 (l'image en a 400)\nexit 139",
      surligner: ['octet 1640', 'exit 0', 'exit 139'],
      explication: `Les octets 400 et 1640 sont après les 400 octets de l'image, et rien ne se plaint. La source de la MiniLibX (\`mlx_new_image.c\`) explique en partie pourquoi${N}: elle alloue \`(largeur + 32) × hauteur × 4\` octets, ici 1680, une marge que \`size_line\` ne montre pas. Ces écritures tombent dans la marge, invisibles à l'écran. Plus loin, le programme peut continuer comme si de rien n'était, ou planter${N}: ça dépend de ce qui se trouve là en mémoire, pas d'un seuil. \`(0, -1)\` donne l'octet -40, avant l'image${N}: au banc, \`exit 139\`, soit 128 + 11, le signal 11, \`SIGSEGV\`. Ce n'est pas une règle${N}: ce qui se trouve sous le premier octet dépend de ce qui est en mémoire à cet endroit, et rien ne promet le plantage. Écrire hors de l'image est un comportement indéfini${N}; le plantage n'en est qu'un résultat possible, le silence en est un autre.`,
      verif: { commande: MLX_DEHORS, attendu: "(?<![\\s\\S])size_line 40, pixel \\(0, 10\\) -> octet 400 \\(l'image en a 400\\)\\npixel \\(0, 1\\) = 00000000\\nexit 0\\nsize_line 40, pixel \\(0, 41\\) -> octet 1640 \\(l'image en a 400\\)\\npixel \\(0, 1\\) = 00000000\\nexit 0\\nsize_line 40, pixel \\(0, -1\\) -> octet -40 \\(l'image en a 400\\)\\n(?:pixel \\(0, 1\\) = [0-9a-f]{8}\\n)?exit (?:0|139)\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'valgrind-mlx', texte: 'Ce que valgrind ne voit pas' },
    {
      type: 'texte',
      texte: `Quand le serveur X le permet, la MiniLibX ne fait pas de \`malloc\` pour l'image${N}: elle la place dans une mémoire **partagée** avec le serveur (l'extension MIT-SHM, lu dans \`mlx_new_image.c\`). valgrind ne suit pas cette mémoire-là. Xvfb offre l'extension par défaut${N}; lancé avec \`-extension MIT-SHM\`, il la retire, et la MiniLibX se rabat sur un \`malloc\`. Chaque commande affiche d'abord si le serveur annonce MIT-SHM (1 oui, 0 non), puis passe \`bornes\` sous valgrind. D'abord \`(0, 41)\`, avec la mémoire partagée.`,
    },
    {
      type: 'prediction',
      id: 'mlx-shm-valgrind',
      terminal: 'bash',
      commande: VALGRIND_SHM,
      placeholder: `Une erreur ou aucune`,
      sortie: `MIT-SHM : 1\nsize_line 40, pixel (0, 41) -> octet 1640 (l'image en a 400)\npixel (0, 1) = 00000000\n${ZERO}`,
      surligner: ['0 errors'],
      explication: `Avec la mémoire partagée, l'octet 1640, à plus de quatre fois la taille de l'image depuis son début, ne fait **aucune** erreur${N}: valgrind ne sait pas que cette mémoire est une image.`,
      verif: { commande: VALGRIND_SHM, attendu: `(?<![\\s\\S])MIT-SHM : 1\\nsize_line 40, pixel \\(0, 41\\) -> octet 1640 \\(l'image en a 400\\)\\npixel \\(0, 1\\) = 00000000\\n${R_ZERO}\\s*(?![\\s\\S])` },
    },
    {
      type: 'texte',
      texte: `Puis \`(0, 42)\`, sur un serveur sans MIT-SHM, où l'image vient d'un \`malloc\`.`,
    },
    {
      type: 'prediction',
      id: 'mlx-sous-valgrind',
      terminal: 'bash',
      commande: VALGRIND_MLX,
      placeholder: `Une erreur ou aucune, et sur quel bloc`,
      sortie: `MIT-SHM : 0\nsize_line 40, pixel (0, 42) -> octet 1680 (l'image en a 400)\nInvalid write of size 4\n0 bytes after a block of size 1,680 alloc'd\npixel (0, 1) = 00000000\n${UNE}`,
      surligner: ["0 bytes after a block of size 1,680 alloc'd"],
      explication: `Sans mémoire partagée, valgrind voit un bloc de 1680 octets, la marge comprise, et ne se plaint qu'à partir de l'octet 1680${N}: tout ce qui tombe dans la marge passe. Ajoute la case 4 du jouet, que valgrind ne voyait pas non plus. Un valgrind propre ne prouve donc **pas** que tes pixels restent dans l'image${N}; la seule preuve est un contrôle dans ton code, que tu sais montrer à ton correcteur.`,
      verif: { commande: VALGRIND_MLX, attendu: `(?<![\\s\\S])MIT-SHM : 0\\nsize_line 40, pixel \\(0, 42\\) -> octet 1680 \\(l'image en a 400\\)\\nInvalid write of size 4\\n0 bytes after a block of size 1,680 alloc'd\\npixel \\(0, 1\\) = 00000000\\n${R_UNE}\\s*(?![\\s\\S])` },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `valgrind reste l'outil des fuites, et de tes propres \`malloc\`${N}: la grille, les lignes lues. Pour l'image, il ne vérifie pas tes bornes. Ce qu'il dit d'une image non détruite est dans [Fermer proprement](/comprendre/so_long/fermer-proprement).`,
    },

    { type: 'titre', id: 'controler', texte: `Que faire d'un pixel hors de l'image${N}?` },
    {
      type: 'texte',
      texte: `Quand un pixel est-il dans l'image, et contre quelles dimensions le juges-tu${N}: celles de l'**image**, qui ne sont pas forcément celles de la fenêtre. Ce que ton programme fait des autres, et où il le décide, c'est à toi. Quelques questions pour trancher${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: `Un test sur l'octet suffit-il${N}?`, texte: `Un seul test sur l'octet, \`0 ≤ octet < size_line × hauteur\`, laisse passer lesquels des pixels du jouet${N}? Reprends \`(4, 0)\` et \`(-1, 2)\`. Que faut-il tester d'autre${N}?` },
        { titre: 'Avant ou après l\'arrondi', texte: `\`(int)(-0.6)\` vaut 0${N}: un point un peu à gauche de l'image passe le test \`x >= 0\` s'il est fait après la conversion. [Repères et coordonnées](/comprendre/fdf/reperes-et-coordonnees) le montre. Ton test porte-t-il sur le \`double\` ou sur l'\`int\`${N}?` },
        { titre: 'À chaque pixel, ou au segment', texte: `Tu peux contrôler chaque pixel au moment de l'écrire, ou couper le segment aux bords de l'image avant de le tracer. Le premier est court${N}; le second évite de calculer des milliers de pixels hors champ quand le zoom est fort. Lequel prends-tu, et sais-tu dire pourquoi${N}?` },
        { titre: 'Sauter ou ramener', texte: `Si un pixel hors champ est ramené au bord (\`x\` devient \`largeur − 1\`), que voit-on sur le bord de l'image quand la carte déborde${N}? Et s'il est simplement sauté${N}?` },
      ],
    },

    { type: 'titre', id: 'redessiner', texte: 'Effacer avant de redessiner' },
    {
      type: 'texte',
      texte: `Chaque zoom, déplacement ou rotation du bonus redessine tout le fil de fer, souvent dans la même image. Or une image n'est que de la mémoire${N}: entre deux dessins, rien ne l'efface. Dans le jouet, un point \`A\` en \`(1, 1)\`${N}; puis la vue se décale d'un pixel vers la droite, et le même point est écrit, \`B\`, en \`(2, 1)\`, dans la même image.`,
    },
    {
      type: 'prediction',
      id: 'traces',
      terminal: 'bash',
      commande: TRACES,
      placeholder: 'Ce qui reste dans l\'image',
      sortie: '....\n.AB.\n....',
      surligner: ['.AB.'],
      explication: `Le nouveau point est là, l'ancien aussi. Sur un fil de fer, c'est tout l'ancien dessin qui reste sous le nouveau, et chaque touche en ajoute une couche${N}: des traînées. Il faut donc repartir d'une image propre avant chaque dessin. La remettre entière à la couleur du fond, ou en créer une neuve${N}? Une image neuve par dessin sans \`mlx_destroy_image\` sur l'ancienne, c'est une fuite à chaque touche. Et sur \`julia.fdf\`, combien de pixels repeins-tu à chaque fois, pour combien de pixels de dessin${N}? Le choix est le tien.`,
      verif: { commande: TRACES, attendu: '(?<![\\s\\S])\\.{4}\\n\\.AB\\.\\n\\.{4}\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Effacer l'image ne suffit pas à l'afficher${N}: c'est \`mlx_put_image_to_window\`, une fois le dessin fini, qui l'envoie. Et le serveur X ne garde pas forcément ce qu'il a affiché${N}: le sujet veut que «${N}Window management must remain smooth (e.g., switching to another window, minimizing, etc.).${N}» Ce que cela demande à ta fenêtre est dans [Images et tuiles](/comprendre/so_long/images-et-tuiles) et [Événements et boucle](/comprendre/so_long/evenements-et-boucle).`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'a-toi', texte: 'Trois pixels, à prédire' },
    {
      type: 'texte',
      texte: `Dans le jouet de 4 × 3${N}: \`A\` en \`(6, 0)\`, \`B\` en \`(-3, 2)\`, \`C\` en \`(5, 2)\`. Pour chacun, calcule la case, dis où la lettre s'affiche, si elle s'affiche, et combien d'erreurs valgrind compte. Les programmes de cette page appellent \`printf\` et \`atoi\` pour la démonstration${N}: le sujet ne les autorise pas dans ton rendu.`,
    },
    {
      type: 'prediction',
      id: 'trois-pixels',
      terminal: 'bash',
      commande: ESSAI,
      placeholder: 'Les trois lignes, puis ce que dit valgrind',
      sortie: `....\n.BA.\n....\nInvalid write of size 1\n${UNE}`,
      surligner: ['.BA.', 'Invalid write of size 1'],
      explication: `\`(6, 0)\`${N}: case 6, soit \`(2, 1)\`, une ligne plus bas. \`(-3, 2)\`${N}: 8 − 3 = 5, soit \`(1, 1)\`, une ligne plus haut. Les deux finissent côte à côte sur la ligne du milieu, sans aucune erreur pour valgrind. \`(5, 2)\`${N}: case 13, après le bloc${N}: invisible, et c'est la seule que valgrind signale.`,
      verif: { commande: ESSAI, attendu: `(?<![\\s\\S])\\.{4}\\n\\.BA\\.\\n\\.{4}\\nInvalid write of size 1\\n${R_UNE}\\s*(?![\\s\\S])` },
    },

    { type: 'titre', id: 'sur-papier', texte: 'L\'image de 10 × 10, sur papier' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Quatre octets', texte: `Avec \`size_line\` 40 et 4 octets par pixel, calcule l'octet de \`(12, 3)\`, \`(-2, 5)\`, \`(9, 9)\` et \`(0, 10)\`. Pour chacun${N}: quel pixel de l'image est touché à la place, ou est-ce hors des 400 octets${N}? \`bornes.c\` affiche l'octet${N}: lance-le pour contrôler tes calculs.` },
        { titre: 'Le symptôme', texte: `Sur ton fil de fer, un trait sort par le bord droit et revient par le bord gauche, une ligne plus bas. Quel pixel du jouet fait la même chose, et quelle condition manque${N}?` },
      ],
    },

    { type: 'titre', id: 'tes-choix', texte: 'Tes choix, par écrit' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Le contrôle', texte: `Où se fait-il (à chaque pixel, ou au segment)${N}? Sur le \`double\` ou sur l'\`int\`${N}? Que devient un pixel refusé${N}? Une phrase pour chaque réponse, avec ta raison.` },
        { titre: 'La preuve', texte: `Comment montres-tu à ton correcteur qu'aucun pixel ne sort${N}? valgrind n'est pas la réponse${N}: choisis une carte et un réglage (zoom fort, décalage qui pousse la carte à moitié dehors) qui feraient sortir des pixels, et regarde les quatre bords.` },
        { titre: 'L\'effacement', texte: `Remise à la couleur du fond ou image neuve${N}? Si image neuve, où l'ancienne est-elle détruite${N}? Combien de pixels par dessin, pour \`42.fdf\` et pour \`julia.fdf\`${N}?` },
      ],
    },
  ],
  verifie: [
    {
      question: `Image de 10 × 10, 4 octets par pixel, \`size_line\` 40. Écrire au pixel \`(10, 0)\` sans contrôle touche${N}:`,
      options: [`rien${N}: la MiniLibX ignore ce pixel`, `le pixel \`(0, 1)\``, `le pixel \`(9, 0)\``],
      bonne: 1,
      explication: `10 × 4 = 40, l'octet où commence la ligne 1${N}: le pixel \`(0, 1)\`. La formule ne connaît pas la largeur.`,
      revoir: 'image-mlx',
    },
    {
      question: `Et au pixel \`(0, -1)\`${N}?`,
      options: [`Le pixel \`(0, 0)\``, `Rien${N}: une écriture avant l'image est toujours sans effet`, `L'octet -40, avant l'image${N}: comportement indéfini, rien ne promet ce qui arrive`],
      bonne: 2,
      explication: `\`-1 × 40\` recule d'une ligne avant le premier octet, hors de la mémoire de l'image. Au banc, le programme meurt du signal 11 (\`exit 139\`)${N}; c'est un résultat possible, pas une promesse.`,
      revoir: 'image-mlx',
    },
    {
      question: `valgrind ne signale aucune erreur. Tes pixels restent-ils dans l'image${N}?`,
      options: [`Oui${N}: valgrind voit toute écriture hors d'un bloc`, `Pas forcément${N}: un pixel trop à droite reste dans le bloc, et l'image MiniLibX a une marge, ou n'est pas un \`malloc\` du tout`, `Oui, si le programme ne plante pas`],
      bonne: 1,
      explication: `\`(4, 0)\` dans le jouet et \`(0, 41)\` dans l'image MiniLibX passent sans erreur${N}; en mémoire partagée, valgrind ne voit rien de l'image.`,
      revoir: 'valgrind-mlx',
    },
    {
      question: `Dans le jouet de 4 × 3, où s'écrit le pixel \`(-1, 2)\`${N}?`,
      options: [`Nulle part${N}: il est hors de l'image`, `En \`(3, 1)\`, à droite, une ligne plus haut`, `En \`(0, 2)\``],
      bonne: 1,
      explication: `2 × 4 − 1 = 7, la dernière case de la ligne 1. Dans le tableau, au mauvais endroit, et valgrind ne dit rien.`,
      revoir: 'deborder',
    },
    {
      question: `Pourquoi effacer l'image avant de redessiner après un zoom${N}?`,
      options: [`Sinon l'ancien dessin reste dessous`, `Parce que \`mlx_put_image_to_window\` refuse une image déjà affichée`, `Pour libérer sa mémoire`],
      bonne: 0,
      explication: `L'image est de la mémoire${N}: ce qui y a été écrit reste tant que rien ne l'écrase. Le nouveau dessin s'ajoute à l'ancien.`,
      revoir: 'redessiner',
    },
  ],
  defi: `Ton correcteur te demande d'ajouter un cadre d'un pixel autour de l'image, ou de ne dessiner que la moitié gauche de la fenêtre, sans IA. Pour le cadre${N}: quels pixels exactement, et ton contrôle des bornes les laisse-t-il passer${N}? Pour la moitié${N}: à quel endroit de ton code une seule valeur suffit-elle à changer${N}?`,
  precedent: { slug: 'tracer-un-segment', titre: 'Tracer un segment' },
  suivant: { slug: 'couleurs-et-degrades', titre: 'Couleurs et dégradés' },
}
