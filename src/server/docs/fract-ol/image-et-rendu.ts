// Page « Image et rendu » : matiere dans docs/ressources/fract-ol-carte.md, concept 9, §2.3 et §5. Banc amd64 de so_long (gcc 11.4, MiniLibX f07d00f, valgrind 3.18.1).
// AUCUNE verif ne mesure une duree : le cout se montre en appels a write (syscw, comme compte.c de so_long), en segments partages (/proc/sysvipc/shm) et en calcul.
// Segment d'une image : (largeur + 32) x hauteur x 4, lu dans mlx_new_image.c. Bornes : xdpyinfo 3 s, pret 5 s, programme timeout 4 (8 pour expose, 12 sous valgrind), xdotool timeout 5 ; pire cas de chaque verif < 15 s compilation comprise.
// expose.c : xdotool windowunmap/windowmap fait redemander le dessin (Xvfb sans backing store) ; `pret` attend le masque de mlx_loop sans rien afficher.
// Regle anti-corrige : aucun rendu, aucune adresse de pixel ; vue.c pose 4 800 fois le pixel (0, 0) (6 lignes ; les 480 000 de la fenetre restent un calcul en prose) ou remplit l'image d'un gris uni (memset). Quand recalculer : questions.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const exacte = (sortie: string) => `(?<![\\s\\S])${sortie.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(?![\\s\\S])`

const VUE_C = `cat > vue.c <<'EOF'
#include <mlx.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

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

/* Mesure (Linux) : les segments de memoire partagee et leur taille totale */
static void	partage(void)
{
	FILE			*f;
	char			ligne[256];
	unsigned long	taille;
	unsigned long	total;
	int				n;

	n = -1;
	total = 0;
	f = fopen("/proc/sysvipc/shm", "r");
	while (f && fgets(ligne, sizeof(ligne), f))
		if (++n > 0 && sscanf(ligne, "%*s %*s %*s %lu", &taille) == 1)
			total += taille;
	if (f)
		fclose(f);
	printf("memoire partagee : segments %d, octets %lu\\n", n, total);
}

int	main(int ac, char **av)
{
	void			*mlx;
	void			*win;
	void			*img;
	int				k;
	int				i;
	int				v[3];
	unsigned long	avant;

	mlx = mlx_init();
	if (!mlx || ac != 3)
		return (1);
	win = mlx_new_window(mlx, 800, 600, "vue");
	img = NULL;
	if (strcmp(av[1], "pixel"))
		img = mlx_new_image(mlx, 800, 600);
	k = 0;
	while (++k <= atoi(av[2]))
	{
		if (!strcmp(av[1], "neuve") && k > 1)
			img = mlx_new_image(mlx, 800, 600);
		avant = ecritures();
		i = -1;
		while (!img && ++i < 800 * 6)
			mlx_pixel_put(mlx, win, 0, 0, 0x404040 * k);
		if (img)
			memset(mlx_get_data_addr(img, &v[0], &v[1], &v[2]), 0x40 * k, v[1] * 600);
		if (img)
			mlx_put_image_to_window(mlx, win, img, 0, 0);
		printf("%s, vue %d -> ecritures : %lu\\n", av[1], k, ecritures() - avant);
	}
	partage();
	if (img)
		mlx_destroy_image(mlx, img);
	mlx_destroy_window(mlx, win);
	mlx_destroy_display(mlx);
	free(mlx);
	return (0);
}
EOF`

const MLX = '-I/opt/minilibx-linux -L/opt/minilibx-linux -lmlx -lXext -lX11'

const XVFB = `Xvfb :9 -screen 0 1280x1024x24 2>/dev/null & x=$!; export DISPLAY=:9
for k in 1 2 3 4 5 6 7 8 9 10; do xdpyinfo >/dev/null 2>&1 && break; sleep 0.3; done`

const PREPARE_VUE = `cd "$(mktemp -d)" && ${VUE_C}
cc -Wall -Wextra -Werror vue.c ${MLX} -o vue || exit 1
${XVFB}`

const ENVOIS = `${PREPARE_VUE}
timeout 4 ./vue pixel 1; echo "exit $?"
timeout 4 ./vue image 2; echo "exit $?"
kill $x`

const ENVOIS_SORTIE = `pixel, vue 1 -> ecritures : 4800
memoire partagee : segments 0, octets 0
exit 0
image, vue 1 -> ecritures : 1
image, vue 2 -> ecritures : 1
memoire partagee : segments 1, octets 1996800
exit 0`

const NEUVE = `${PREPARE_VUE}
timeout 12 valgrind --leak-check=full --log-file=v.txt ./vue neuve 2 > o.txt; e=$?
grep memoire o.txt; echo "exit $e"
sed 's/^==[0-9]*== *//' v.txt | grep -E '^(definitely|indirectly) lost:'
kill $x`

// Sous valgrind, syscw compte aussi les ecritures de valgrind : seule la ligne memoire du programme est gardee.
const NEUVE_SORTIE = `memoire partagee : segments 2, octets 3993600
exit 0
definitely lost: 88 bytes in 1 blocks
indirectly lost: 136 bytes in 1 blocks`

const COUT = `awk 'BEGIN {
	printf "800 x 600 : %d pixels\\n", 800 * 600
	printf "800 x 600, max 50 : %d iterations au plus\\n", 800 * 600 * 50
	printf "800 x 600, max 100 : %d iterations au plus\\n", 800 * 600 * 100
	printf "1600 x 1200, max 100 : %d iterations au plus\\n", 1600 * 1200 * 100
}'`

const COUT_SORTIE = `800 x 600 : 480000 pixels
800 x 600, max 50 : 24000000 iterations au plus
800 x 600, max 100 : 48000000 iterations au plus
1600 x 1200, max 100 : 192000000 iterations au plus`

const MOITIE = `awk 'BEGIN { printf "800 x 800, max 100, la moitie dedans : au moins %d iterations\\n", 800 * 800 / 2 * 100 }'`

const MOITIE_SORTIE = '800 x 800, max 100, la moitie dedans : au moins 32000000 iterations'

const EXPOSE = `cd "$(mktemp -d)" && cat > expose.c <<'EOF'
#include <mlx.h>
#include <stdio.h>
#include <stdlib.h>

/* ./expose : compte les Expose recus et affiche les touches. ESC termine
   la boucle. La fenetre reste vide : rien a voir avec fract-ol. */
typedef struct s_app
{
	void	*mlx;
	int		expose;
}	t_app;

static int	expose(void *param)
{
	t_app	*a;

	a = param;
	printf("Expose numero %d\\n", ++a->expose);
	return (0);
}

static int	touche(int keysym, void *param)
{
	printf("touche %d\\n", keysym);
	if (keysym == 65307)
		mlx_loop_end(((t_app *)param)->mlx);
	return (0);
}

int	main(void)
{
	t_app	a;
	void	*win;

	setbuf(stdout, NULL);
	a.expose = 0;
	a.mlx = mlx_init();
	if (!a.mlx)
		return (1);
	win = mlx_new_window(a.mlx, 400, 300, "expose");
	if (!win)
		return (mlx_destroy_display(a.mlx), free(a.mlx), 1);
	mlx_expose_hook(win, expose, &a);
	mlx_key_hook(win, touche, &a);
	mlx_loop(a.mlx);
	mlx_destroy_window(a.mlx, win);
	mlx_destroy_display(a.mlx);
	free(a.mlx);
	return (0);
}
EOF
cc -Wall -Wextra -Werror expose.c ${MLX} -o expose || exit 1
${XVFB}
pret() { k=0; while [ $k -lt 20 ]; do
  e=$(xwininfo -events -name expose 2>/dev/null | awk '/Someone wants/{f=1;next} /Do not/{f=0} f{print $1}')
  case $e in *Exposure*) case $e in *ButtonPress*) ;; *) return 0 ;; esac ;; esac
  k=$((k+1)); sleep 0.25; done; return 1; }
timeout 8 ./expose & p=$!
pret && timeout 5 xdotool search --sync --name '^expose$' \\
  windowfocus --sync %1 key a \\
  windowunmap --sync %1 windowmap --sync %1 \\
  windowunmap --sync %1 windowmap --sync %1 \\
  windowfocus --sync %1 key Escape >/dev/null || kill $p
wait $p; echo "exit $?"
kill $x`

const EXPOSE_SORTIE = `Expose numero 1
touche 97
Expose numero 2
Expose numero 3
touche 65307
exit 0`

export const imageEtRendu: DocsPage = {
  projet: 'fract-ol',
  slug: 'image-et-rendu',
  titre: 'Image et rendu',
  intro: `Après cette page, tu sauras combien d'envois au serveur X coûte une fenêtre entière dessinée pixel par pixel, combien d'itérations peut demander une seule image, ce que coûte une image neuve à chaque cran, et quelles questions te poser pour décider quand ton image doit être refaite. Aucune fractale n'est dessinée ici${N}: les programmes jouets remplissent une fenêtre d'une couleur unie, ou la laissent vide.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'souris-et-molette', titre: 'La souris et la molette' },
  mans: ['man ./man/man3/mlx_new_image.3', 'man 2 gettimeofday'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet demande' },
    {
      type: 'texte',
      texte: `Le chapitre VI.2, mot pour mot${N}: «${N}The use of the images of the MiniLibX library is mandatory.${N}» La fiche de correction le vérifie en lisant ton code (la phrase est citée dans [Vue d'ensemble](/comprendre/fract-ol/vue-ensemble)). Créer une image, trouver un pixel avec \`size_line\`, ranger une couleur \`0xRRGGBB\`, l'envoyer avec \`mlx_put_image_to_window\`${N}: tout cela est dans [Images et tuiles](/comprendre/so_long/images-et-tuiles), avec \`compte.c\`, qui compte les envois au serveur pour un carré de 32 × 32. Cette page ne le reprend pas. Elle regarde ce qui change dans fract-ol${N}: dans so_long, un mouvement change deux cases${N}; ici, un cran de molette change le rectangle du plan, donc potentiellement **tous** les pixels de la fenêtre.`,
    },

    { type: 'titre', id: 'pixel-put', texte: 'Une fenêtre entière, à chaque cran' },
    {
      type: 'texte',
      texte: `\`vue.c\` reprend la mesure de \`compte.c\` (la ligne \`syscw\` de \`/proc/self/io\`, le nombre d'appels à \`write\` du programme) à l'échelle d'une fenêtre de fract-ol, 800 × 600. Il fait deux vues successives${N}: en mode \`pixel\`, 4${N}800 \`mlx_pixel_put\` par vue, autant que de pixels dans 6 lignes de la fenêtre (toujours le même pixel${N}: seul le nombre d'appels compte ici, et la fenêtre entière en demanderait cent fois plus)${N}; en mode \`image\`, il remplit **une** image, créée au début, d'un gris uni avec \`memset\`, puis l'envoie. Trouver un pixel précis dans l'image, c'est [Images et tuiles](/comprendre/so_long/images-et-tuiles). À la fin, il lit aussi \`/proc/sysvipc/shm\`, la liste des segments de mémoire partagée que Linux tient, et en affiche le nombre et la taille totale. Combien d'envois par vue dans chaque mode${N}?`,
    },
    {
      type: 'prediction',
      id: 'envois',
      terminal: 'bash',
      commande: ENVOIS,
      placeholder: 'Le nombre d\'envois par vue avec mlx_pixel_put, puis avec une image',
      sortie: ENVOIS_SORTIE,
      surligner: ['ecritures : 4800', 'ecritures : 1'],
      explication: `**4${N}800** envois par vue en mode \`pixel\`, un par appel, donc 800 × 600 = 480${N}000 pour toute la fenêtre${N}; **1** en mode \`image\`. Dans fract-ol, la vue suivante, c'est le cran suivant${N}: avec \`mlx_pixel_put\`, chaque cran de molette redemande 480${N}000 requêtes au serveur. Dans \`mlx_loop\`, la MiniLibX les regroupe avant d'écrire, mais le serveur les traite toujours une à une ([Images et tuiles](/comprendre/so_long/images-et-tuiles) le lit dans la source). L'image, elle, vit dans un segment de mémoire partagée avec le serveur X${N}: **1${N}996${N}800** octets, un peu plus que 800 × 600 × 4 = 1${N}920${N}000, parce que la MiniLibX réserve 32 pixels de plus par ligne (\`(largeur + 32) × hauteur × 4\`, lu dans \`mlx_new_image.c\`). Sans mémoire partagée (\`ssh -X\`, par exemple), ces pixels partent dans la connexion à chaque envoi (lu dans la source, pas mesuré).`,
      verif: { commande: ENVOIS, attendu: exacte(ENVOIS_SORTIE) },
    },

    { type: 'titre', id: 'cout', texte: `Le vrai prix${N}: les itérations` },
    {
      type: 'texte',
      texte: `Avec une image, l'envoi ne coûte presque rien. Ce qui coûte, c'est ce que ton programme calcule pour savoir quelle couleur mettre. Le nombre de tours d'un point, et le maximum que tu choisis, c'est [Itérer et s'échapper](/comprendre/fract-ol/iteration-et-echappement)${N}: un point qui ne s'échappe jamais fait **tous** les tours, jusqu'au maximum. Le pire cas d'une image est donc une multiplication${N}: nombre de pixels × maximum, soit largeur × hauteur × maximum. Prédis, pour une fenêtre de 800 × 600 avec un maximum de 50, puis de 100, puis pour une fenêtre deux fois plus large et deux fois plus haute.`,
    },
    {
      type: 'prediction',
      id: 'cout-iterations',
      terminal: 'bash',
      commande: COUT,
      placeholder: 'Le nombre de pixels, puis le nombre d\'itérations au plus par image',
      sortie: COUT_SORTIE,
      surligner: ['48000000', '192000000'],
      explication: `48 millions d'itérations au plus pour une image de 800 × 600 avec un maximum de 100. Le coût suit le maximum, et la surface${N}: doubler la largeur **et** la hauteur multiplie la surface, donc le pire cas, par **quatre**. Ce pire cas est atteint par chaque point qui reste dedans${N}: une vue où l'ensemble occupe la moitié de la fenêtre en coûte au moins la moitié. Et plus tu zoomes près du bord, plus tu voudras monter le maximum ([Itérer et s'échapper](/comprendre/fract-ol/iteration-et-echappement), section «${N}Combien de tours${N}»)${N}: l'image coûte plus cher au moment où l'on zoome le plus. La page ne donne aucune durée${N}: elle dépend de ta machine et de ton code, et tu la mesureras toi-même (plus bas).`,
      verif: { commande: COUT, attendu: exacte(COUT_SORTIE) },
    },

    { type: 'titre', id: 'une-image', texte: 'Une image, pas une par cran' },
    {
      type: 'texte',
      texte: `Puisque chaque cran demande une nouvelle vue, pourquoi pas une nouvelle image${N}? En mode \`neuve\`, \`vue.c\` crée une image neuve à chaque vue, sans détruire la précédente, et ne détruit que la dernière en sortant. Deux vues, sous valgrind. Combien de segments à la fin, et que voit valgrind${N}?`,
    },
    {
      type: 'prediction',
      id: 'image-neuve',
      terminal: 'bash',
      commande: NEUVE,
      placeholder: 'Les segments de mémoire partagée après deux vues, et ce que valgrind compte comme perdu',
      sortie: NEUVE_SORTIE,
      surligner: ['segments 2, octets 3993600', 'definitely lost: 88 bytes in 1 blocks'],
      explication: `Deux segments, près de 4 Mo, pour une seule fenêtre. Valgrind, lui, ne voit que **88** octets perdus (et 136 indirectement)${N}: la structure de la première image, jamais détruite, plus ce qu'elle pointe. Les pixels sont dans la mémoire partagée, hors du tas que surveille valgrind (le même constat que [Fermer proprement](/comprendre/so_long/fermer-proprement), section «${N}Chaque image a son mlx_destroy_image${N}»). Le rapport dit donc «${N}88 bytes${N}» là où chaque cran garde en vie 2 Mo de plus, tant que le programme tourne${N}: cent crans, 200 Mo. D'après la source, ils ne sont rendus qu'à \`mlx_destroy_image\` ou à la fin de la connexion. Une ligne «${N}definitely lost${N}» qui grandit avec le nombre de crans, c'est ce symptôme. Une seule image suffit${N}: celle du début, que tu réécris.`,
      verif: { commande: NEUVE, attendu: exacte(NEUVE_SORTIE) },
    },

    { type: 'titre', id: 'quand', texte: 'Quand refaire l\'image' },
    {
      type: 'texte',
      texte: `Reste la question qui décide du prix total${N}: **combien de fois** ton programme refait-il ses 48 millions d'itérations${N}? Avant d'écrire une ligne, prends chaque événement que ta fenêtre peut recevoir, et demande-toi s'il change ce que montre la fenêtre.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Un cran de molette', texte: `Le rectangle du plan a changé ([Du pixel au plan complexe](/comprendre/fract-ol/du-pixel-au-plan)). L'image en mémoire montre-t-elle encore la bonne portion${N}? Et un cran du bouton 6 ou 7, que ton hook ignore ([La souris et la molette](/comprendre/fract-ol/souris-et-molette))${N}?` },
        { titre: 'La souris qui bouge sans clic', texte: `Ta fenêtre reçoit-elle seulement cet événement${N}? Quel hook, quel masque faudrait-il pour qu'elle le reçoive, et dans la partie obligatoire, qu'en ferais-tu${N}?` },
        { titre: 'Une touche sans effet', texte: `Le correcteur tape \`a\`. Le hook de clavier est appelé (l'expérience ci-dessous le montre). Qu'est-ce qui a changé dans la vue${N}?` },
        { titre: 'Un tour de boucle sans événement', texte: `Un \`mlx_loop_hook\` est appelé des milliers de fois par seconde, même quand rien ne bouge ([Bonus${N}: ennemis et animation](/comprendre/so_long/bonus-ennemis-animation) de so_long le compte). S'il refaisait l'image à chaque tour, combien d'itérations par seconde${N}? Et la partie obligatoire de fract-ol a-t-elle besoin d'un \`loop_hook\`${N}?` },
        { titre: 'La fenêtre découverte', texte: `Une autre fenêtre est passée devant, ou la tienne a été minimisée. Le serveur X te demande de redessiner${N}: c'est l'événement Expose. La vue a-t-elle changé${N}? L'image en mémoire est-elle encore juste${N}?` },
      ],
    },
    {
      type: 'texte',
      texte: `Le dernier cas mérite une expérience. La man page \`mlx_loop.3\` le décrit${N}: «${N}A part of the window should be re-drawn (this is called an "expose" event, and it is your program's job to handle it).${N}» \`expose.c\` branche \`mlx_expose_hook\` (prototype \`int (*)(void *)\` dans le \`mlx.h\` du banc) sur une fonction qui compte ses appels, et un hook de clavier qui affiche chaque touche. Le banc n'a pas de gestionnaire de fenêtres pour cacher la fenêtre${N}: \`xdotool\` tape \`a\`, puis la retire de l'écran et la remet (\`windowunmap\`, \`windowmap\`), deux fois, puis tape ESC. Combien d'Expose, et quand${N}?`,
    },
    {
      type: 'prediction',
      id: 'expose',
      terminal: 'bash',
      commande: EXPOSE,
      placeholder: 'Le nombre d\'Expose reçus, et à quels moments',
      sortie: EXPOSE_SORTIE,
      surligner: ['Expose numero 1', 'Expose numero 2', 'Expose numero 3'],
      explication: `Un Expose au premier affichage, avant toute action, puis **un à chaque retour** de la fenêtre${N}: Xvfb ne garde pas son contenu, il demande au programme de le redessiner. La touche \`a\` arrive aussi, sans rien demander. Sur un bureau, un compositeur peut garder l'image d'une fenêtre cachée et envoyer moins d'Expose${N}: ce n'est pas mesuré ici. La fiche de fract-ol ne teste pas la fenêtre cachée, mais le sujet l'exige${N}: «${N}Window management must remain smooth (e.g., switching to another window, minimizing, etc.).${N}» Entre l'Expose 2 et l'Expose 3, le rectangle du plan n'a pas bougé. Ce que ton hook doit faire, refaire l'image ou seulement la renvoyer, tu peux maintenant le décider${N}: compte ce que coûte chacun.`,
      verif: { commande: EXPOSE, attendu: exacte(EXPOSE_SORTIE) },
    },

    { type: 'titre', id: 'mesurer', texte: 'Mesurer ton propre rendu' },
    {
      type: 'texte',
      texte: `Le sujet 5.0 autorise «${N}gettimeofday()${N}», à côté de la MiniLibX et de la libm. Comment lire un temps et faire la différence de deux lectures, sans oublier \`tv_sec\`, c'est la section «${N}Mesurer le temps avec gettimeofday${N}» de [Bonus${N}: ennemis et animation](/comprendre/so_long/bonus-ennemis-animation). Cette page ne donne aucun temps de rendu${N}: elle n'en calcule aucun, et le tien dépend de ta machine, de ton maximum et de ton code. Une fois que ton fract-ol dessine, mesure une image, puis la même avec un maximum doublé, puis dans une fenêtre deux fois plus large et deux fois plus haute. Les rapports que tu mesures ressemblent-ils à ceux du calcul plus haut${N}? Sinon, cherche ce qui coûte en dehors des itérations.`,
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Des pistes si ton rendu est lent, à l'état d'idées${N}: comparer a² + b² à 4 plutôt que le module à 2, sans \`sqrt\` ([Nombres complexes](/comprendre/fract-ol/nombres-complexes))${N}; régler le maximum plutôt que de le fixer très haut${N}; une fenêtre plus petite. Le Makefile doit compiler avec \`-Wall -Wextra -Werror\`${N}; le sujet n'interdit pas d'ajouter une option d'optimisation comme \`-O2\`, mais un correcteur peut te demander pourquoi${N}: sache le dire. Aucune de ces pistes ne remplace la première question${N}: combien de fois refais-tu l'image${N}?`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'moitie', texte: 'Une fenêtre carrée, à moitié dedans' },
    {
      type: 'texte',
      texte: `Sur papier d'abord${N}: une fenêtre de 800 × 800, un maximum de 100, et une vue où la moitié des points restent dedans. Combien d'itérations au moins pour cette image, sans compter celles des points qui s'échappent${N}? Vérifie ensuite avec une ligne d'arithmétique.`,
    },
    {
      type: 'prediction',
      id: 'moitie-dedans',
      terminal: 'bash',
      commande: MOITIE,
      placeholder: 'Le nombre minimum d\'itérations pour cette image',
      sortie: MOITIE_SORTIE,
      surligner: ['32000000'],
      explication: `640${N}000 pixels, dont 320${N}000 dedans, chacun au maximum de 100${N}: 32 millions, avant même de compter les points qui s'échappent après quelques tours. Une vue toute noire, un zoom au milieu de l'ensemble, atteint le pire cas, 64 millions${N}: c'est souvent la vue la plus lente de ton programme, et la moins intéressante.`,
      verif: { commande: MOITIE, attendu: exacte(MOITIE_SORTIE) },
    },

    { type: 'titre', id: 'ton-poste', texte: 'Sur ton poste' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Compte tes rendus', texte: `Dans ton fract-ol, affiche une ligne dans le terminal chaque fois que ton programme refait l'image. Tourne la molette de trois crans, bouge la souris sans cliquer, tape une touche qui ne fait rien, cache puis découvre la fenêtre. Combien de lignes, et chacune se justifie-t-elle${N}?` },
        { titre: 'Mesure', texte: `Avec \`gettimeofday\`, mesure une image dans la vue de départ, puis dans une vue toute noire. Double ensuite ton maximum. Note les trois temps, et compare-les aux rapports calculés sur cette page.` },
        { titre: `La molette qui s'emballe`, texte: `Tourne la molette vite, dix crans d'un coup. Ton programme les traite-t-il un par un, en refaisant dix images${N}? Qu'est-ce que l'écran montre pendant ce temps${N}?` },
        { titre: 'Valgrind', texte: `Lance ton programme sous valgrind, zoome dix fois, quitte par ESC. La ligne «${N}definitely lost${N}» reste-t-elle la même qu'après zéro zoom${N}?` },
      ],
    },
  ],
  verifie: [
    {
      question: `Une fenêtre de 800 × 600 redessinée avec \`mlx_pixel_put\`${N}: combien d'envois au serveur X par vue${N}?`,
      options: ['1', '600', '800', `480${N}000`],
      bonne: 3,
      explication: `Un par pixel, 800 × 600 = 480${N}000, à chaque vue. Une image remplie en mémoire puis envoyée en coûte un.`,
      revoir: 'pixel-put',
    },
    {
      question: `La fenêtre devient deux fois plus large et deux fois plus haute, même maximum. Le pire cas d'itérations par image est multiplié par${N}:`,
      options: ['2', '4', '8', 'Il ne change pas'],
      bonne: 1,
      explication: `Le pire cas est largeur × hauteur × maximum${N}: la surface est multipliée par 4.`,
      revoir: 'cout',
    },
    {
      question: `Ton programme crée une image neuve à chaque cran sans détruire l'ancienne. Que montre valgrind${N}?`,
      options: [`Rien, la MiniLibX rend tout seule les images`, `Quelques centaines d'octets perdus par image, alors que chacune garde près de 2 Mo en mémoire partagée`, `2 Mo perdus par image dans «${N}definitely lost${N}»`, `Une erreur de segmentation au deuxième cran`],
      bonne: 1,
      explication: `Valgrind voit la structure de l'image (88 octets directs par image), pas ses pixels, qui sont dans un segment partagé avec le serveur X, hors du tas.`,
      revoir: 'une-image',
    },
    {
      question: `La fenêtre a été cachée puis découverte, sans zoom entre-temps. Faut-il refaire tous les calculs${N}?`,
      options: [`Oui, le serveur a effacé l'image en mémoire`, `Non${N}: la vue n'a pas changé, l'image en mémoire est encore juste, la renvoyer suffit`, `Oui, sinon la fiche met «${N}Crash${N}»`, `Non, et il n'y a rien à faire${N}: le serveur X redessine seul`],
      bonne: 1,
      explication: `L'Expose dit que la fenêtre doit être redessinée, pas que la vue a changé. L'image est dans la mémoire de ton programme${N}: au banc, Xvfb ne garde pas le contenu de la fenêtre, mais ton image, si.`,
      revoir: 'quand',
    },
    {
      question: `\`gettimeofday\` est-elle autorisée dans fract-ol 5.0${N}?`,
      options: ['Oui', 'Non', 'Seulement dans le bonus', 'Seulement sous macOS'],
      bonne: 0,
      explication: `Elle est dans la liste des fonctions externes du sujet 5.0, à côté de la MiniLibX et de la libm.`,
      revoir: 'mesurer',
    },
  ],
  defi: `Ton correcteur te demande d'afficher dans le terminal la durée de chaque rendu, ou de diviser le maximum d'itérations par deux pendant que la molette tourne. Fais l'un des deux dans ton fract-ol, sans IA. Pour la durée${N}: où places-tu les deux lectures de l'heure, et pourquoi pas autour de tout \`mlx_loop\`${N}? Pour le maximum${N}: comment ton programme sait-il que la molette ne tourne plus, et qui refait alors l'image au maximum normal${N}?`,
  precedent: { slug: 'souris-et-molette', titre: 'La souris et la molette' },
  suivant: { slug: 'bonus', titre: 'Bonus' },
}
