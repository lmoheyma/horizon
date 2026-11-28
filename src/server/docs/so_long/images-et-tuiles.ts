// Page « Images et tuiles » : matiere dans docs/ressources/so_long-carte.md, concept 7, §2.3 (xpm absent ou casse, MiniLibX b8de9b4, size_line, fenetre plus
// grande que l'ecran), §5.A.2, §5.A.3, §5.B.5 et annexe A (image.c, x/carre.xpm, x/casse.xpm).
// Les sorties sont celles de l'image amd64 du banc so_long (gcc 11.4, MiniLibX Linux f07d00f dans /opt/minilibx-linux) ; chaque `verif` est rejouee
// par `bash --posix -c` (npm run docs:verifier). Les `verif` graphiques lancent Xvfb elles-memes, attendent que xdpyinfo reponde, mettent un timeout sur
// chaque programme et tuent Xvfb a la fin. La taille de l'ecran n'est affichee que dans `ecran`, ou elle est fixee par -screen dans la commande.
// compte.c lit `syscw` (appels a write) dans /proc/self/io, sans rien d'interne a la MiniLibX ni Xlib (strace, ltrace, xtrace absents du banc) ; stdout est un tube,
// les printf partent a la sortie. 1 pour mlx_put_image_to_window : Xvfb offre les pixmaps partages (seul XCopyArea part ; sinon XShmPutImage ou XPutImage, source). `voir` lit en unsigned int : bpp vaut 32 au banc. Pas de xwd au banc (x11-apps absent), donc pas de capture.
// Regle anti-corrigé (carte §5) : les programmes creent une image, chargent un xpm, comptent des ecritures, lisent la taille de l'ecran. Aucun ne lit de
// carte ni ne dessine de grille : la conversion case -> pixel est faite a la main sur une seule case, et les tailles de fenetre sont calculees dans le texte.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const IMAGES_C = `cat > images.c <<'EOF'
#include <mlx.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* ./images ecran | new L H | xpm F... | voir F... (xpm, puis pixels) */
static void	voir(void *img, int w, int h)
{
	char	*p;
	int		bpp;
	int		ligne;
	int		endian;
	int		i;

	p = mlx_get_data_addr(img, &bpp, &ligne, &endian);
	printf("bits_per_pixel %d, size_line %d, endian %d\\n", bpp, ligne, endian);
	i = 0;
	while (i < w * h)
	{
		printf(" %08x", *(unsigned int *)(p + (i / w) * ligne
				+ (i % w) * (bpp / 8)));
		if (++i % w == 0)
			printf("\\n");
	}
}

static void	charger(void *mlx, char *fichier, int afficher)
{
	void	*img;
	int		w;
	int		h;

	w = -1;
	h = -1;
	img = mlx_xpm_file_to_image(mlx, fichier, &w, &h);
	printf("%s -> %s, %d x %d\\n", fichier, img ? "ok" : "NULL", w, h);
	if (img && afficher)
		voir(img, w, h);
	if (img)
		mlx_destroy_image(mlx, img);
}

int	main(int ac, char **av)
{
	void	*mlx;
	void	*img;
	int		w;
	int		h;
	int		i;

	mlx = mlx_init();
	if (!mlx || ac < 2)
		return (1);
	if (!strcmp(av[1], "ecran"))
	{
		mlx_get_screen_size(mlx, &w, &h);
		printf("ecran : %d x %d\\n", w, h);
	}
	else if (!strcmp(av[1], "new") && ac == 4)
	{
		img = mlx_new_image(mlx, atoi(av[2]), atoi(av[3]));
		printf("mlx_new_image(%s, %s) : ", av[2], av[3]);
		if (img)
			voir(img, 0, 0);
		if (img)
			mlx_destroy_image(mlx, img);
	}
	i = 1;
	while (strcmp(av[1], "ecran") && strcmp(av[1], "new") && ++i < ac)
		charger(mlx, av[i], !strcmp(av[1], "voir"));
	mlx_destroy_display(mlx);
	free(mlx);
	return (0);
}
EOF`

const XPM = `cat > carre.xpm <<'EOF'
/* XPM */
static char *carre[] = {
"4 4 2 1",
". c #000000",
"# c #FF0000",
"####",
"#..#",
"#..#",
"####"
};
EOF
cat > casse.xpm <<'EOF'
/* XPM */
static char *casse[] = {
"4 4",
"####"
};
EOF
cat > fleche.xpm <<'EOF'
/* XPM */
static char *fleche[] = {
"5 3 3 1",
"  c None",
"# c #FF0000",
"o c #0000FF",
"  #  ",
" ### ",
"ooooo"
};
EOF`

const CC = 'cc -Wall -Wextra -Werror images.c -I/opt/minilibx-linux -L/opt/minilibx-linux -lmlx -lXext -lX11 -o images || exit 1'

const XVFB = `Xvfb :9 -screen 0 1280x1024x24 2>/dev/null & x=$!; export DISPLAY=:9
for k in 1 2 3 4 5 6 7 8 9 10; do xdpyinfo >/dev/null 2>&1 && break; sleep 0.5; done`

const NOUVELLE = `cd "$(mktemp -d)" && ${IMAGES_C}
${CC}
${XVFB}
timeout 10 ./images new 10 10
timeout 10 ./images new 13 7
kill $x`

const CHARGER = `cd "$(mktemp -d)" && ${IMAGES_C}
${XPM}
${CC}
${XVFB}
timeout 10 ./images xpm carre.xpm absent.xpm casse.xpm; echo "exit $?"
kill $x`

const VOIR = `cd "$(mktemp -d)" && ${IMAGES_C}
${XPM}
${CC}
${XVFB}
timeout 10 ./images voir carre.xpm fleche.xpm
kill $x`

const COMPTE = `cd "$(mktemp -d)" && cat > compte.c <<'EOF'
#include <mlx.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* Mesure (Linux) : le nombre d'appels a write du programme jusqu'ici */
static unsigned long	ecritures(void)
{
	FILE			*f;
	char			ligne[64];
	unsigned long	n;

	n = 0;
	f = fopen("/proc/self/io", "r");
	while (f && fgets(ligne, sizeof(ligne), f))
		if (!strncmp(ligne, "syscw: ", 7))
			n = strtoul(ligne + 7, NULL, 10);
	if (f)
		fclose(f);
	return (n);
}

int	main(void)
{
	void			*mlx;
	void			*win;
	void			*img;
	char			*p;
	int				v[3];
	int				i;
	unsigned long	avant;

	mlx = mlx_init();
	if (!mlx)
		return (1);
	win = mlx_new_window(mlx, 64, 32, "compte");
	img = mlx_new_image(mlx, 32, 32);
	p = mlx_get_data_addr(img, &v[0], &v[1], &v[2]);
	avant = ecritures();
	i = -1;
	while (++i < 32 * 32)
		mlx_pixel_put(mlx, win, i % 32, i / 32, 0xFF0000);
	printf("1024 mlx_pixel_put -> ecritures : %lu\\n", ecritures() - avant);
	avant = ecritures();
	i = -1;
	while (++i < 32 * 32)
		*(unsigned int *)(p + i / 32 * v[1] + i % 32 * (v[0] / 8)) = 0xFF0000;
	printf("1024 pixels dans l'image -> ecritures : %lu\\n", ecritures() - avant);
	avant = ecritures();
	mlx_put_image_to_window(mlx, win, img, 32, 0);
	printf("1 mlx_put_image_to_window -> ecritures : %lu\\n", ecritures() - avant);
	mlx_destroy_image(mlx, img);
	mlx_destroy_window(mlx, win);
	mlx_destroy_display(mlx);
	free(mlx);
	return (0);
}
EOF
cc -Wall -Wextra -Werror compte.c -I/opt/minilibx-linux -L/opt/minilibx-linux -lmlx -lXext -lX11 -o compte || exit 1
${XVFB}
timeout 10 ./compte; echo "exit $?"
kill $x`

const ECRAN = `cd "$(mktemp -d)" && ${IMAGES_C}
${CC}
${XVFB}
Xvfb :8 -screen 0 800x600x24 2>/dev/null & y=$!; for k in 1 2 3 4 5 6 7 8 9 10; do DISPLAY=:8 xdpyinfo >/dev/null 2>&1 && break; sleep 0.5; done
timeout 10 ./images ecran
DISPLAY=:8 timeout 10 ./images ecran
kill $x $y`

const ABIME = `cd "$(mktemp -d)" && ${IMAGES_C}
${XPM}
sed '7s/\\.\\./xx/' carre.xpm > inconnu.xpm
sed '8,9d' carre.xpm > manque.xpm
${CC}
${XVFB}
timeout 10 ./images voir inconnu.xpm manque.xpm; echo "exit $?"
kill $x`

export const imagesEtTuiles: DocsPage = {
  projet: 'so_long',
  slug: 'images-et-tuiles',
  titre: 'Images et tuiles',
  intro: `Après cette page, tu sauras créer une image et y trouver un pixel avec \`size_line\`, charger un xpm et reconnaître un échec, dire pourquoi la fiche refuse le dessin pixel par pixel, passer d'une case à un pixel, lire la taille de l'écran, et pourquoi une fenêtre doit pouvoir se redessiner.`,
  duree: '25 min avec les tests',
  prerequis: { slug: 'minilibx-compiler-et-ouvrir', titre: `MiniLibX${N}: compiler et ouvrir` },
  mans: ['man ./man/man3/mlx_new_image.3', 'man ./man/man3/mlx_pixel_put.3'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet demande' },
    {
      type: 'texte',
      texte: `Deux phrases du chapitre V.2${N}: «${N}Your program has to display the image in a window.${N}» et «${N}The use of the images of the MiniLibX is mandatory.${N}» La feuille de correction (capture de 2023) le contrôle dans ton code${N}: «${N}Take a look at the code and check whether the student uses the images from the MLX to draw the image instead of putting pixels one by one. ;)${N}» Les textures font partie du rendu. Le sujet propose d'en trouver sur des «${N}platforms like: itch.io${N}», et demande d'«${N}ensure that you respect other people's work${N}»${N}: lis la licence de chaque image que tu prends. Tous les programmes de cette page ouvrent une connexion, comme \`ouvre.c\` dans [MiniLibX${N}: compiler et ouvrir](/comprendre/so_long/minilibx-compiler-et-ouvrir), puis créent ou chargent des images. Aucun ne dessine de carte${N}: ça, c'est ton projet.`,
    },
    { type: 'titre', id: 'image', texte: `Une image, c'est de la mémoire` },
    {
      type: 'texte',
      texte: `\`mlx_new_image(mlx, largeur, hauteur)\` crée une image vide et rend son identifiant, ou \`NULL\`. La man page \`mlx_new_image.3\`${N}: «${N}The user can draw inside the image (see below), and can dump the image inside a specified window at any time to display it on the screen.${N}» Pour dessiner dedans, \`mlx_get_data_addr(img, &bpp, &size_line, &endian)\` rend l'adresse du premier pixel et remplit trois entiers${N}: \`bits_per_pixel\`, la place d'un pixel en bits${N}; \`size_line\`, «${N}the number of bytes used to store one line of the image in memory${N}»${N}; \`endian\`, l'ordre des octets d'une couleur (0 pour petit-boutiste).`,
    },
    {
      type: 'prediction',
      id: 'new-image',
      terminal: 'bash',
      commande: NOUVELLE,
      placeholder: 'bits_per_pixel et size_line pour 10 × 10, puis pour 13 × 7',
      sortie: 'mlx_new_image(10, 10) : bits_per_pixel 32, size_line 40, endian 0\nmlx_new_image(13, 7) : bits_per_pixel 32, size_line 52, endian 0',
      surligner: ['size_line 40', 'size_line 52'],
      explication: `32 bits, donc 4 octets par pixel${N}; une ligne de 10 pixels prend 40 octets, une ligne de 13 en prend 52. La hauteur ne change rien à \`size_line\`. La suite de la man page dit comment s'en servir${N}: «${N}Add size_line to the adress to get the begining of the second line.${N}» Le pixel \`(x, y)\` de l'image commence donc à l'octet \`y × size_line + x × (bits_per_pixel / 8)\`. Ici, \`size_line\` vaut 4 fois la largeur, mais la man page ne le promet pas${N}: un autre serveur peut ajouter des octets en fin de ligne. Écris \`size_line\`, pas \`largeur × 4\`.`,
      verif: { commande: NOUVELLE, attendu: '(?<![\\s\\S])mlx_new_image\\(10, 10\\) : bits_per_pixel 32, size_line 40, endian 0\\nmlx_new_image\\(13, 7\\) : bits_per_pixel 32, size_line 52, endian 0\\s*(?![\\s\\S])' },
    },
    { type: 'titre', id: 'xpm', texte: 'Charger un xpm' },
    {
      type: 'texte',
      texte: `Dessiner un mur pixel par pixel dans une image vide, personne ne le fait${N}: on charge un fichier. \`mlx_xpm_file_to_image(mlx, fichier, &largeur, &hauteur)\` crée une image à partir d'un fichier **XPM** et écrit sa taille dans les deux entiers. Un xpm est un fichier texte, écrit comme un tableau de chaînes en C. Dans \`carre.xpm\`, la première chaîne, \`"4 4 2 1"\`, donne la largeur, la hauteur, le nombre de couleurs et le nombre de caractères par pixel${N}; viennent ensuite une ligne par couleur (\`"# c #FF0000"${N}: le caractère \`#\` est rouge), puis une chaîne par ligne de pixels. Tu peux l'ouvrir dans ton éditeur et le modifier à la main. La MiniLibX n'en lit pas tous les dialectes${N}: «${N}Note that MiniLibX does not use the standard Xpm library to deal with xpm images. You may not be able to read all types of xpm images. It however handles transparency.${N}» La commande charge trois fichiers${N}: \`carre.xpm\`, un fichier qui n'existe pas, et \`casse.xpm\`, dont l'en-tête s'arrête à \`"4 4"\`. Le programme met \`-1\` dans la largeur et la hauteur avant chaque appel.`,
    },
    {
      type: 'prediction',
      id: 'charger-xpm',
      terminal: 'bash',
      commande: CHARGER,
      placeholder: `Ce que rend chaque appel, et la taille lue`,
      sortie: 'carre.xpm -> ok, 4 x 4\nabsent.xpm -> NULL, -1 x -1\ncasse.xpm -> NULL, -1 x -1\nexit 0',
      surligner: ['NULL, -1 x -1'],
      explication: `Le fichier absent et le fichier cassé donnent \`NULL\`, comme promis${N}: «${N}will return NULL if an error occurs${N}». Au banc, la largeur et la hauteur restent à \`-1\`${N}: la fonction n'y touche pas quand elle échoue, et la man page ne dit rien de plus. Ne lis donc ces deux entiers qu'après avoir testé le retour. Une texture qui manque est une erreur comme une autre${N}: un \`NULL\` passé à \`mlx_put_image_to_window\` fait planter le programme plus loin, souvent quand la fenêtre est déjà ouverte. Le chemin du fichier est relatif au dossier d'où tu lances le programme, pas à celui de l'exécutable.`,
      verif: { commande: CHARGER, attendu: '(?<![\\s\\S])carre\\.xpm -> ok, 4 x 4\\nabsent\\.xpm -> NULL, -1 x -1\\ncasse\\.xpm -> NULL, -1 x -1\\nexit 0\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Ce \`NULL\` sur un xpm cassé date d'un correctif du 2026-06-20 (commit \`f07d00f\`, «${N}prevent segfault when parsing xpm with malformed header${N}»). Lié à la MiniLibX du commit précédent (\`b8de9b4\`), le même programme finit en **Segmentation fault**. L'archive fournie par l'école peut être plus ancienne que le banc${N}: ne rends que des xpm que tu as chargés toi-même, sur le poste où tu seras corrigé.`,
    },
    {
      type: 'texte',
      texte: `Une image chargée vit jusqu'à \`mlx_destroy_image\`. Charge chaque texture **une fois**, au début, et garde son pointeur${N}: la recharger à chaque dessin relit le fichier et crée une nouvelle image à chaque fois. Chaque image créée se détruit avant \`mlx_destroy_display\`${N}; ce que valgrind voit sinon est dans [Fermer proprement](/comprendre/so_long/fermer-proprement). Que contient l'image chargée${N}? Le mode \`voir\` relit ses pixels, ligne par ligne, avec \`size_line\`, et les affiche en hexadécimal. Le second fichier, \`fleche.xpm\`, a trois couleurs, dont une spéciale${N}: \`"  c None"\`, le caractère espace, transparent.`,
    },
    {
      type: 'prediction',
      id: 'voir-pixels',
      terminal: 'bash',
      commande: VOIR,
      placeholder: 'La valeur du rouge, et celle des pixels transparents',
      sortie: 'carre.xpm -> ok, 4 x 4\nbits_per_pixel 32, size_line 16, endian 0\n 00ff0000 00ff0000 00ff0000 00ff0000\n 00ff0000 00000000 00000000 00ff0000\n 00ff0000 00000000 00000000 00ff0000\n 00ff0000 00ff0000 00ff0000 00ff0000\nfleche.xpm -> ok, 5 x 3\nbits_per_pixel 32, size_line 20, endian 0\n ff000000 ff000000 00ff0000 ff000000 ff000000\n ff000000 00ff0000 00ff0000 00ff0000 ff000000\n 000000ff 000000ff 000000ff 000000ff 000000ff',
      surligner: ['00ff0000', 'ff000000'],
      explication: `On retrouve le dessin des deux fichiers. Une couleur est un entier \`0xRRGGBB\`${N}: rouge \`00ff0000\`, bleu \`000000ff\`, noir \`00000000\`, comme dans la man page \`mlx_pixel_put.3\`, où le bleu est l'octet de poids faible. Les pixels \`None\` valent \`ff000000\`${N}: l'octet de poids fort est mis. D'après la source (\`mlx_xpm.c\`), la MiniLibX garde en plus un masque des pixels transparents, et \`mlx_put_image_to_window\` ne copie pas ceux-là${N}: ce qui était déjà dans la fenêtre reste visible dessous. Un joueur sur un fond d'herbe, c'est ça. Ce masque n'existe que pour un xpm${N}; dans une image de \`mlx_new_image\`, écrire \`ff000000\` ne rend rien transparent (lu dans la source, pas mesuré ici).`,
      verif: { commande: VOIR, attendu: '(?<![\\s\\S])carre\\.xpm -> ok, 4 x 4\\nbits_per_pixel 32, size_line 16, endian 0\\n 00ff0000 00ff0000 00ff0000 00ff0000\\n 00ff0000 00000000 00000000 00ff0000\\n 00ff0000 00000000 00000000 00ff0000\\n 00ff0000 00ff0000 00ff0000 00ff0000\\nfleche\\.xpm -> ok, 5 x 3\\nbits_per_pixel 32, size_line 20, endian 0\\n ff000000 ff000000 00ff0000 ff000000 ff000000\\n ff000000 00ff0000 00ff0000 00ff0000 ff000000\\n 000000ff 000000ff 000000ff 000000ff 000000ff\\s*(?![\\s\\S])' },
    },
    { type: 'titre', id: 'pixel-put', texte: 'Pourquoi pas mlx_pixel_put' },
    {
      type: 'texte',
      texte: `\`mlx_pixel_put(mlx, win, x, y, couleur)\` dessine un pixel directement dans la fenêtre. Mais le dessin se fait chez le serveur X, pas dans ton programme${N}: chaque appel est un ordre envoyé par la connexion. Dans la source de la MiniLibX Linux, \`mlx_pixel_put\` change la couleur de dessin, dessine un point, puis, hors de \`mlx_loop\`, vide le tampon de la connexion. Une image, elle, se remplit dans la mémoire de ton programme, et \`mlx_put_image_to_window\` l'envoie d'un coup. Plutôt qu'une durée, qui dépend de la machine, \`compte.c\` compte les **envois** du programme vers le serveur, pour un même carré rouge de 32 × 32${N}: d'abord avec 1024 \`mlx_pixel_put\`, puis en écrivant les 1024 pixels dans une image, puis en envoyant cette image. Il lit pour ça la ligne \`syscw\` de \`/proc/self/io\`, que Linux tient pour chaque processus${N}: le nombre d'appels à \`write\` faits jusque-là. Les \`printf\` du programme, eux, partent tous à la fin (sa sortie est un tube)${N}: ils ne faussent pas le compte. C'est un outil de mesure, propre à Linux, pas une pièce de so_long.`,
    },
    {
      type: 'prediction',
      id: 'compte-requetes',
      terminal: 'bash',
      commande: COMPTE,
      placeholder: 'Combien d\'envois dans chacun des trois cas',
      sortie: "1024 mlx_pixel_put -> ecritures : 1024\n1024 pixels dans l'image -> ecritures : 0\n1 mlx_put_image_to_window -> ecritures : 1\nexit 0",
      surligner: ['ecritures : 1024', 'ecritures : 0', 'ecritures : 1'],
      explication: `Un envoi par \`mlx_pixel_put\`${N}: hors de \`mlx_loop\`, chaque appel vide le tampon de la connexion. Dans \`mlx_loop\`, la MiniLibX ne le vide plus à chaque appel${N}: les points partent groupés, mais restent 1024 requêtes que le serveur traite une à une (lu dans la source, pas mesuré). Écrire dans l'image ne coûte **aucun** envoi, c'est de la mémoire${N}; l'envoyer en coûte un. Au banc, Xvfb partage la mémoire de l'image avec le programme, et seule la copie vers la fenêtre part. Sans ce partage, la MiniLibX envoie d'abord l'image au serveur${N}: par \`XShmPutImage\`, dont les pixels restent en mémoire partagée, ou, sans mémoire partagée du tout (par exemple à travers le réseau), par \`XPutImage\`, avec tous les pixels dans la connexion (lu dans \`mlx_put_image_to_window.c\`, pas mesuré). Une tuile de 32 px dessinée pixel par pixel, c'est mille requêtes au lieu d'une ou deux${N}; une fenêtre de 416 × 160, plus de 66${N}000. Et la fiche te le reprochera de toute façon.`,
      verif: { commande: COMPTE, attendu: "(?<![\\s\\S])1024 mlx_pixel_put -> ecritures : 1024\\n1024 pixels dans l'image -> ecritures : 0\\n1 mlx_put_image_to_window -> ecritures : 1\\nexit 0\\s*(?![\\s\\S])" },
    },
    { type: 'titre', id: 'case-pixel', texte: `D'une case à un pixel` },
    {
      type: 'texte',
      texte: `\`mlx_put_image_to_window(mlx, win, img, x, y)\` pose l'image avec son coin haut-gauche au point \`(x, y)\` de la fenêtre. Le repère est celui de la man page \`mlx_pixel_put.3\`${N}: «${N}The origin (0,0) is the upper left corner of the window, the x and y axis respectively pointing right and down.${N}» C'est le même sens que les lignes et colonnes de ta grille (voir [Une carte en mémoire](/comprendre/so_long/grille-en-memoire))${N}: \`x\` la colonne, \`y\` la ligne. Avec des tuiles carrées de 32 px, la colonne 0 occupe les pixels 0 à 31, la colonne 1 les pixels 32 à 63, et ainsi de suite. Prends la case \`(3, 2)\`${N}: trois tuiles à sa gauche, deux au-dessus. Son coin haut-gauche est au pixel \`(3 × 32, 2 × 32)\`, soit \`(96, 64)\`, et elle couvre jusqu'au pixel \`(127, 95)\`. La fenêtre, elle, doit faire autant de tuiles de large que la carte a de colonnes${N}: la carte d'exemple du sujet, 13 colonnes sur 5 lignes, demande 416 × 160 pixels en tuiles de 32. Que tes images fassent bien la taille que tu crois${N}: c'est ce que rendent la largeur et la hauteur de \`mlx_xpm_file_to_image\`. L'erreur la plus courante ici est d'inverser \`x\` et \`y\`, ou ligne et colonne, à un seul endroit. Sur une carte carrée, rien ne se voit${N}; teste toujours une carte nettement plus large que haute.`,
    },
    { type: 'titre', id: 'ecran', texte: `La taille de l'écran` },
    {
      type: 'texte',
      texte: `La page précédente l'a montré${N}: \`mlx_new_window\` ouvre une fenêtre de 5000 × 4000 sur un écran de 1280 × 1024 sans broncher. La MiniLibX Linux a une fonction pour connaître l'écran, déclarée dans \`mlx.h\` mais absente des man pages${N}: \`mlx_get_screen_size(mlx, &largeur, &hauteur)\`. Elle demande au serveur X la taille de sa fenêtre racine. Ne te sers pas de sa valeur de retour${N}: au commit \`f07d00f\`, la fonction n'a pas d'instruction \`return\`. La commande lance deux serveurs Xvfb, d'écrans différents, et le même programme sur chacun.`,
    },
    {
      type: 'prediction',
      id: 'taille-ecran',
      terminal: 'bash',
      commande: ECRAN,
      placeholder: 'Ce que lit le programme sur chaque serveur',
      sortie: 'ecran : 1280 x 1024\necran : 800 x 600',
      surligner: ['1280 x 1024', '800 x 600'],
      explication: `La taille vient du serveur auquel tu es connecté, ici fixée par l'option \`-screen\` de chaque Xvfb. Sur ton poste, elle dépend de ton écran${N}: ne l'écris jamais en dur. Sur un écran de 1280 × 1024, des tuiles de 32 px laissent au plus 40 colonnes et 32 lignes${N}; des tuiles de 64, 20 sur 16. Le second exemple du sujet, 34 colonnes sur 6 lignes, donne en tuiles de 64 une fenêtre de 2176 pixels de large, plus large qu'un écran de 1920. Sur un bureau, la barre de titre et les panneaux prennent aussi leur place${N}: garde une marge. Et quand la carte ne tient pas${N}? Le sujet se tait. La refuser avec un \`Error\\n\` explicite, faire défiler la vue autour du joueur, ou réduire la taille des tuiles${N}: les trois se défendent, et le premier est le plus simple. Ce qui ne se défend pas, c'est une fenêtre qui déborde sans que tu saches dire pourquoi. Sur macOS, la présence de \`mlx_get_screen_size\` n'a pas été vérifiée.`,
      verif: { commande: ECRAN, attendu: '(?<![\\s\\S])ecran : 1280 x 1024\\necran : 800 x 600\\s*(?![\\s\\S])' },
    },
    { type: 'titre', id: 'redessiner', texte: 'Redessiner' },
    {
      type: 'texte',
      texte: `Le serveur X ne promet pas de garder ce que tu as posé dans une fenêtre. La man page \`mlx_loop.3\` compte parmi les événements le cas où «${N}A part of the window should be re-drawn (this is called an "expose" event, and it is your program's job to handle it).${N}» Le sujet veut que «${N}Window management must remain smooth (switching to another window, minimizing, etc.)${N}», et la fiche (capture de 2023) le teste${N}: «${N}Hide all or parts of the window either by using another window or by using the screen's borders. Then, minimize the window and maximize it back. In all cases, the content of the window must remain consistent.${N}» C'est là que les images paient${N}: tes textures restent en mémoire, et reposer une image ne coûte qu'une ou deux requêtes (deux pour un xpm transparent, d'après la source). Redessiner la fenêtre quand le serveur le demande (\`mlx_expose_hook\`), ou après chaque changement, coûte peu. Ce qu'un bureau Ubuntu garde d'une fenêtre cachée n'a **pas** été mesuré pour cette page${N}: le banc n'a pas de gestionnaire de fenêtres. Fais le test de la fiche sur ton poste, pas seulement à la soutenance. Les hooks et la boucle sont dans [Événements et boucle](/comprendre/so_long/evenements-et-boucle).`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'xpm-abime', texte: 'Un xpm abîmé, pas forcément refusé' },
    {
      type: 'texte',
      texte: `\`NULL\` ne couvre pas tous les défauts. Deux variantes de \`carre.xpm\`${N}: \`inconnu.xpm\` utilise un caractère, \`x\`, absent de la table des couleurs${N}; \`manque.xpm\` annonce 4 lignes de pixels et n'en donne que 2.`,
    },
    {
      type: 'prediction',
      id: 'xpm-variantes',
      terminal: 'bash',
      commande: ABIME,
      placeholder: 'Lequel des deux est refusé, et que deviennent les x',
      sortie: 'inconnu.xpm -> ok, 4 x 4\nbits_per_pixel 32, size_line 16, endian 0\n 00ff0000 00ff0000 00ff0000 00ff0000\n 00ff0000 00000000 00000000 00ff0000\n 00ff0000 00000000 00000000 00ff0000\n 00ff0000 00ff0000 00ff0000 00ff0000\nmanque.xpm -> NULL, -1 x -1\nexit 0',
      surligner: ['inconnu.xpm -> ok', 'manque.xpm -> NULL'],
      explication: `Les lignes manquantes sont détectées, le caractère inconnu non${N}: l'image se charge, et les deux \`x\` restent à zéro, donc noirs (au banc). Rien ne te prévient${N}; seul ton œil verra une texture fausse. Un xpm exporté par un logiciel de dessin peut aussi utiliser une forme que la MiniLibX ne lit pas${N}: essaie chaque texture, regarde-la à l'écran, et garde dans ton dépôt celles qui marchent.`,
      verif: { commande: ABIME, attendu: '(?<![\\s\\S])inconnu\\.xpm -> ok, 4 x 4\\nbits_per_pixel 32, size_line 16, endian 0\\n 00ff0000 00ff0000 00ff0000 00ff0000\\n 00ff0000 [0-9a-f]{8} [0-9a-f]{8} 00ff0000\\n 00ff0000 00000000 00000000 00ff0000\\n 00ff0000 00ff0000 00ff0000 00ff0000\\nmanque\\.xpm -> NULL, -1 x -1\\nexit 0\\s*(?![\\s\\S])' },
    },
    { type: 'titre', id: 'a-la-main', texte: 'À la main, puis sur ton poste' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Une case, deux tailles', texte: `Sur papier${N}: la case \`(5, 1)\` en tuiles de 32 px, puis de 48. Où commence-t-elle, où finit-elle${N}? Puis la même question pour \`(1, 5)\`. Si tes deux réponses se ressemblent, relis le repère.` },
        { titre: 'Ta plus grande carte', texte: `Calcule la taille de la fenêtre pour la plus grande carte que tu comptes rendre, avec tes tuiles, et compare-la à ce que rend \`mlx_get_screen_size\` sur ton poste. Décide maintenant de ce que fait ton programme si elle ne tient pas, et note pourquoi.` },
        { titre: 'Tes textures à la loupe', texte: `Passe chacune de tes textures au mode \`voir\` d'\`images.c\`${N}: largeur, hauteur, et un coup d'œil aux valeurs. Une texture de 31 × 32 dans une grille de 32 laisse une colonne de pixels vide à chaque case.` },
        { titre: 'Le test de la fiche', texte: `Quand tu sauras garder une fenêtre ouverte ([Événements et boucle](/comprendre/so_long/evenements-et-boucle)), pose une image, puis passe une autre fenêtre devant, pousse-la à moitié hors de l'écran, minimise-la, ramène-la. Note ce qui disparaît${N}: c'est ce que ton so_long devra redessiner.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Que rend \`mlx_xpm_file_to_image\` pour un fichier absent${N}?`,
      options: [`Une image vide de 0 × 0`, `\`NULL\`, et au banc la largeur et la hauteur ne sont pas touchées`, `Rien${N}: le programme s'arrête avec une erreur X`],
      bonne: 1,
      explication: `«${N}will return NULL if an error occurs${N}». Les deux entiers gardent la valeur qu'ils avaient${N}: on ne les lit qu'après avoir testé le retour.`,
      revoir: 'xpm',
    },
    {
      question: `Dans une image, comment passe-t-on du pixel \`(x, y)\` au pixel \`(x, y + 1)\`${N}?`,
      options: [`On ajoute \`size_line\` octets à son adresse`, `On ajoute \`largeur × 4\` octets, toujours`, `On ajoute \`bits_per_pixel\` octets`],
      bonne: 0,
      explication: `«${N}Add size_line to the adress to get the begining of the second line.${N}» Au banc, \`size_line\` vaut 4 fois la largeur, mais rien ne le garantit ailleurs.`,
      revoir: 'image',
    },
    {
      question: `Avec des tuiles de 32 px, où se pose l'image de la case \`(x = 3, y = 2)\`${N}?`,
      options: [`Au pixel \`(64, 96)\``, `Au pixel \`(96, 64)\``, `Au pixel \`(3, 2)\``],
      bonne: 1,
      explication: `\`x\` est la colonne, \`y\` la ligne${N}: \`(3 × 32, 2 × 32)\`. \`(64, 96)\` est l'erreur classique, \`x\` et \`y\` inversés.`,
      revoir: 'case-pixel',
    },
    {
      question: `Pourquoi la fiche refuse-t-elle un dessin fait avec \`mlx_pixel_put\`${N}?`,
      options: [`\`mlx_pixel_put\` n'existe pas sous Linux`, `Chaque pixel est une requête envoyée au serveur X, alors qu'une image se remplit en mémoire et part d'un coup`, `\`mlx_pixel_put\` ne sait pas dessiner en rouge`],
      bonne: 1,
      explication: `Au banc, 1024 \`mlx_pixel_put\` font 1024 envois au serveur, écrire 1024 pixels dans une image n'en fait aucun, et l'envoyer en fait un. Le sujet rend les images obligatoires, la fiche le vérifie dans le code.`,
      revoir: 'pixel-put',
    },
  ],
  defi: `Ton correcteur te demande de doubler la taille de tes tuiles, ou de remplacer une texture par un fichier qu'il te donne, sans IA. Pour les tuiles${N}: combien d'endroits de ton code connaissent la taille d'une tuile, et ta plus grande carte tient-elle encore à l'écran${N}? Pour la texture${N}: que fait ton programme si son fichier ne se charge pas, et la fenêtre est-elle déjà ouverte à ce moment-là${N}?`,
  precedent: { slug: 'minilibx-compiler-et-ouvrir', titre: `MiniLibX${N}: compiler et ouvrir` },
  suivant: { slug: 'evenements-et-boucle', titre: 'Événements et boucle' },
}
