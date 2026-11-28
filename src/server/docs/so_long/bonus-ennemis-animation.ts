// Page « Bonus : ennemis et animation » : matiere dans docs/ressources/so_long-carte.md, concept 10, §1.1 (gettimeofday depuis la v4.0), §1.4 (bonus),
// §2.1 (fiche, capture du 2023-04-14 : Enemies, Sprite animation, Counter on screen), §5.A.8, §5.D.4 et annexe A (fenetre.c, pour le loop_hook).
// Les sorties sont celles de l'image amd64 du banc so_long (gcc 11.4, MiniLibX Linux f07d00f dans /opt/minilibx-linux) ; chaque `verif` est rejouee
// par `bash --posix -c` (npm run docs:verifier). Les `verif` graphiques lancent Xvfb elles-memes, attendent que xdpyinfo reponde, mettent un timeout sur
// chaque programme et tuent Xvfb a la fin. Rien ne depend d'une duree exacte : la duree de 10000 tours est verifiee par « au moins 1000 us », sans
// borne haute (machine chargee). Les pixels de `texte` dependent de la police par defaut du serveur : la verif exige seulement une moitie allumee et
// l'autre vide, sans nombre en dur. `pixels` ne tourne qu'apres la ligne « dessine », ecrite apres mlx_do_sync.
// Lu dans la source, pas mesure : la boucle ne s'endort plus avec un loop_hook (mlx_loop.c) ; la charge processeur (§5.A.8). Mesure ici : la ligne de
// base de mlx_string_put (§5.D.4). man gettimeofday absente du banc : on cite l'en-tete de la glibc.
// Regle anti-corrigé (carte §5, relecture finale I2) : tours.c compte les tours de son loop_hook, et main lit l'heure avant et apres mlx_loop ; le hook
// ne lit pas l'heure, ne compare rien a un seuil, ne pose aucune image. texte.c ecrit une chaine fixe a deux hauteurs. Ni changement d'image, ni
// effacement, ni conversion d'un nombre en chaine. Ni carte, ni joueur, ni ennemi, ni deplacement, ni collision, ni boucle de jeu, meme en prose :
// les ennemis sont des questions a trancher, sans code ni etapes.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const TOURS_C = `cat > tours.c <<'EOF'
#include <mlx.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/time.h>

/* ./tours : une fenetre vide et un loop_hook qui compte ses tours.
   Au 10000e, il sort de la boucle ; main mesure le temps ecoule. */
typedef struct s_app
{
	void	*mlx;
	long	tours;
}	t_app;

static int	tour(void *param)
{
	t_app	*a;

	a = param;
	if (++a->tours == 10000)
		mlx_loop_end(a->mlx);
	return (0);
}

int	main(void)
{
	t_app			a;
	void			*win;
	struct timeval	avant;
	struct timeval	apres;

	a.tours = 0;
	a.mlx = mlx_init();
	if (!a.mlx)
		return (1);
	win = mlx_new_window(a.mlx, 64, 64, "tours");
	if (!win)
		return (1);
	mlx_loop_hook(a.mlx, tour, &a);
	gettimeofday(&avant, NULL);
	mlx_loop(a.mlx);
	gettimeofday(&apres, NULL);
	printf("%ld tours en %ld us\\n", a.tours, (long)((apres.tv_sec
				- avant.tv_sec) * 1000000 + (apres.tv_usec - avant.tv_usec)));
	mlx_destroy_window(a.mlx, win);
	mlx_destroy_display(a.mlx);
	free(a.mlx);
	return (0);
}
EOF`

const TEXTE_C = `cat > texte.c <<'EOF'
#include <mlx.h>
#include <stdio.h>

/* ./texte : la meme chaine, en blanc, dans une fenetre noire de 160 x 40,
   a y = 25 puis a y = 0, puis attend qu'on le tue. */
int	main(void)
{
	void	*mlx;
	void	*win;

	setbuf(stdout, NULL);
	mlx = mlx_init();
	if (!mlx)
		return (1);
	win = mlx_new_window(mlx, 160, 40, "texte");
	if (!win)
		return (1);
	mlx_string_put(mlx, win, 10, 25, 0xFFFFFF, "texte");
	mlx_string_put(mlx, win, 90, 0, 0xFFFFFF, "texte");
	mlx_do_sync(mlx);
	printf("dessine\\n");
	mlx_loop(mlx);
	return (0);
}
EOF`

const PIXELS_C = `cat > pixels.c <<'EOF'
#include <X11/Xlib.h>
#include <X11/Xutil.h>
#include <stdio.h>
#include <stdlib.h>

/* ./pixels id x0 x1 [x0 x1]... : outil de mesure, pas la MiniLibX.
   Compte les pixels non noirs de la fenetre entre les colonnes x0 et x1. */
int	main(int ac, char **av)
{
	Display				*d;
	XWindowAttributes	at;
	XImage				*im;
	int					i;
	int					x;
	int					y;
	int					n;

	if (ac < 4 || !(d = XOpenDisplay(NULL)))
		return (1);
	XGetWindowAttributes(d, strtoul(av[1], NULL, 0), &at);
	im = XGetImage(d, strtoul(av[1], NULL, 0), 0, 0, at.width, at.height,
			AllPlanes, ZPixmap);
	if (!im)
		return (1);
	i = 2;
	while (i + 1 < ac)
	{
		n = 0;
		x = atoi(av[i]) - 1;
		while (++x < atoi(av[i + 1]))
		{
			y = -1;
			while (++y < at.height)
				n += (XGetPixel(im, x, y) & 0xFFFFFF) != 0;
		}
		printf("colonnes %s a %s : %d pixels\\n", av[i], av[i + 1], n);
		i += 2;
	}
	XDestroyImage(im);
	XCloseDisplay(d);
	return (0);
}
EOF`

const TEMPS_C = `cat > temps.c <<'EOF'
#include <stdio.h>
#include <sys/time.h>

/* Deux instants ecrits a la main, a 0,2 s l'un de l'autre, de part et
   d'autre d'un changement de seconde. Pas d'horloge, pas de fenetre. */
int	main(void)
{
	struct timeval	a;
	struct timeval	b;

	a.tv_sec = 5;
	a.tv_usec = 900000;
	b.tv_sec = 6;
	b.tv_usec = 100000;
	printf("tv_usec seul : %ld us\\n", (long)(b.tv_usec - a.tv_usec));
	printf("tv_sec et tv_usec : %ld us\\n",
		(long)((b.tv_sec - a.tv_sec) * 1000000 + (b.tv_usec - a.tv_usec)));
	return (0);
}
EOF`

const MLX = '-I/opt/minilibx-linux -L/opt/minilibx-linux -lmlx -lXext -lX11'

const XVFB = `Xvfb :9 -screen 0 1280x1024x24 2>/dev/null & x=$!; export DISPLAY=:9
for k in 1 2 3 4 5 6 7 8 9 10; do xdpyinfo >/dev/null 2>&1 && break; sleep 0.5; done`

const TOURS = `cd "$(mktemp -d)" && ${TOURS_C}
cc -Wall -Wextra -Werror tours.c ${MLX} -o tours || exit 1
${XVFB}
timeout 10 ./tours; echo "exit $?"
kill $x`

const TEXTE = `cd "$(mktemp -d)" && ${TEXTE_C}
${PIXELS_C}
cc -Wall -Wextra -Werror texte.c ${MLX} -o texte || exit 1
cc -Wall -Wextra -Werror pixels.c -lX11 -o pixels || exit 1
${XVFB}
timeout 10 ./texte > sortie & p=$!
for k in $(seq 20); do grep -q dessine sortie && break; sleep 0.25; done
grep -q dessine sortie && timeout 10 ./pixels "$(xdotool search --name '^texte$')" 0 80 80 160
kill $p $x`

const TEMPS = `cd "$(mktemp -d)" && ${TEMPS_C}
cc -Wall -Wextra -Werror temps.c -o temps && ./temps`

export const bonusEnnemisAnimation: DocsPage = {
  projet: 'so_long',
  slug: 'bonus-ennemis-animation',
  titre: `Bonus${N}: ennemis et animation`,
  intro: `Après cette page, tu sauras ce que la fiche note dans le bonus, comment faire agir ton programme sans touche avec \`mlx_loop_hook\`, pourquoi on cadence une animation avec \`gettimeofday\` plutôt qu'en comptant des tours, ce que \`mlx_string_put\` dessine vraiment, et quelles questions trancher avant d'écrire un ennemi.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'evenements-et-boucle', titre: 'Événements et boucle' },
  mans: ['man ./man/man3/mlx_loop.3', 'man ./man/man3/mlx_pixel_put.3', 'man 2 gettimeofday'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet et la fiche demandent' },
    {
      type: 'texte',
      texte: `Le chapitre VII tient en trois lignes${N}: «${N}Make the player lose when they touch an enemy patrol.${N}», «${N}Add some sprite animation.${N}» et «${N}Display the movement count directly on screen instead of writing it in the shell.${N}» Pour y arriver, «${N}You are allowed to use other functions to complete the bonus part, provided their use is justified during your evaluation. Be smart!${N}» Puis l'encadré${N}: «${N}The bonus part will only be assessed if the mandatory part is PERFECT.${N}» La feuille de correction (capture de 2023) le dit autrement${N}: le bonus ne s'évalue «${N}if, and only if, the mandatory part has been entirely and perfectly done, and the error management handles unexpected or bad usage${N}». Une croix qui ne ferme pas proprement, une fuite, et le bonus ne compte pas.`,
    },
    {
      type: 'texte',
      texte: `La fiche note ensuite trois blocs. «${N}Enemies${N}»${N}: oui ou non. «${N}Sprite animation${N}»${N}: de 0 à 5, avec cette consigne au correcteur, «${N}The evaluated student has to explain what it is and how they did it.${N}» «${N}Counter on screen${N}»${N}: de 0 à 5, «${N}The counter of movements is rendered on the screen using texture or mlx_string_put().${N}» Cette page montre les outils sur deux programmes qui ne sont pas so_long${N}: une fenêtre vide dont le hook de boucle compte ses tours, et du texte dans une fenêtre. Les ennemis et l'animation de ton jeu, c'est ton projet.`,
    },

    { type: 'titre', id: 'loop-hook', texte: `Agir sans touche${N}: mlx_loop_hook` },
    {
      type: 'texte',
      texte: `Dans la partie obligatoire, ton programme peut dormir entre deux touches${N}: «${N}The game does not have to be in real time.${N}» Une animation, elle, change sans que personne ne tape. La MiniLibX a un hook pour ça, \`mlx_loop_hook(mlx, f, param)\`. La man page \`mlx_loop.3\`${N}: «${N}the given function will be called when no event occurs.${N}» Il s'enregistre sur la connexion \`mlx\`, pas sur une fenêtre, et \`f\` ne reçoit que ton \`param\` (\`loop_hook(void *param)\`, dans \`mlx.h\`). Que veut dire «${N}quand il n'y a pas d'événement${N}»${N}? La source (\`mlx_loop.c\`) répond${N}: avec un \`loop_hook\`, la boucle ne s'endort plus. À chaque tour, elle sert les événements en attente s'il y en a, se synchronise avec le serveur X (\`XSync\`), appelle \`f\`, et recommence. \`tours.c\` ouvre une fenêtre vide de 64 × 64 et branche un \`loop_hook\` qui ne fait que compter ses appels${N}; au 10${N}000e, il sort par \`mlx_loop_end\`. \`main\` lit l'heure avant et après \`mlx_loop\` avec \`gettimeofday\` (section suivante) et affiche le temps passé. Aucune touche, aucun hook d'événement.`,
    },
    {
      type: 'prediction',
      id: 'tours',
      terminal: 'bash',
      commande: TOURS,
      placeholder: 'Combien de temps pour 10 000 appels, sans aucun événement',
      sortie: '10000 tours en 475052 us\nexit 0',
      surligner: ['475052 us'],
      explication: `Dix mille appels en moins d'une demi-seconde, alors que rien ne s'est passé${N}: environ 21${N}000 par seconde ici, mais ce nombre n'a rien de fixe. Il dépend de la machine, de sa charge et du serveur X (chaque tour attend la réponse de \`XSync\`)${N}; relance la commande, il change. Deux conséquences. Un compte de tours ne mesure pas le temps${N}: une animation réglée sur «${N}toutes les 2000 tours${N}» irait trois fois plus vite sur une machine trois fois plus rapide. Et la boucle ne s'arrête jamais${N}: d'après la source, un programme qui a un \`loop_hook\` occupe le processeur même quand rien ne change (pas mesuré ici). Ton hook doit être court, et ne rien faire quand il n'a rien à faire. Note enfin que \`mlx_loop_hook\` prend \`int (*)()\`, comme \`mlx_hook\`${N}: le compilateur ne vérifie pas les arguments de ta fonction.`,
      verif: { commande: TOURS, attendu: '(?<![\\s\\S])10000 tours en [1-9][0-9]{3,} us\\nexit 0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'temps', texte: 'Mesurer le temps avec gettimeofday' },
    {
      type: 'texte',
      texte: `\`gettimeofday()\` est dans les fonctions autorisées du sujet depuis la version 4.0, à côté de la MiniLibX. \`gettimeofday(&tv, NULL)\` remplit une \`struct timeval\` (\`<sys/time.h>\`) de deux champs${N}: \`tv_sec\`, des secondes, et \`tv_usec\`, des microsecondes, de 0 à 999${N}999. L'en-tête de la glibc la présente ainsi${N}: «${N}A time value that is accurate to the nearest microsecond but also has a range of years.${N}» Une lecture seule ne dit rien d'utile${N}: c'est la **différence** entre deux lectures qui donne le temps écoulé, en comptant les deux champs (Essaie montre ce que coûte l'oubli de \`tv_sec\`). Le second argument, un fuseau horaire, ne sert plus${N}: on passe \`NULL\`. C'est ce que fait \`main\` dans \`tours.c\`${N}: une lecture avant \`mlx_loop\`, une après, et la différence des deux.`,
    },

    { type: 'titre', id: 'animation', texte: 'Une animation de sprite' },
    {
      type: 'texte',
      texte: `Un sprite animé, c'est une suite d'images montrées l'une après l'autre, des images comme celles de [Images et tuiles](/comprendre/so_long/images-et-tuiles). Le sujet ne dit ni ce qui doit être animé, ni à quelle vitesse${N}: un décor qui scintille, une sortie qui clignote, un personnage qui respire, c'est ton choix. La fiche veut que tu saches «${N}explain what it is and how they did it${N}»${N}: prépare la réponse avant la soutenance. Quelle fonction est appelée sans touche, et à peu près combien de fois par seconde${N}? Comment ton programme sait-il qu'il est temps de changer d'image${N}? Que fait-il le reste du temps${N}? Que devient l'animation sur une machine deux fois plus lente${N}?`,
    },

    { type: 'titre', id: 'texte', texte: 'Le compteur dans la fenêtre' },
    {
      type: 'texte',
      texte: `La fiche accepte deux façons d'afficher le compteur${N}: «${N}using texture or mlx_string_put()${N}». Avec des textures, ce sont tes propres images. \`mlx_string_put(mlx, win, x, y, couleur, chaine)\` écrit du texte avec une police du serveur X. La man page \`mlx_pixel_put.3\` n'en dit pas plus que${N}: «${N}Instead of a simple pixel, the specified string will be displayed at (x, y).${N}» \`texte.c\` écrit la même chaîne fixe, \`"texte"\`, en blanc, dans une fenêtre noire de 160 × 40${N}: une fois à \`y = 25\` dans la moitié gauche, une fois à \`y = 0\` dans la moitié droite. Pour lire la fenêtre, \`pixels.c\`, un outil de mesure du banc écrit avec Xlib, compte les pixels allumés dans chaque moitié de 80 colonnes. Ses fonctions Xlib ne font pas partie des fonctions autorisées de so_long${N}: il sert à observer, pas à recopier.`,
    },
    {
      type: 'prediction',
      id: 'string-put',
      terminal: 'bash',
      commande: TEXTE,
      placeholder: `Les deux moitiés${N}: combien de pixels allumés dans chacune`,
      sortie: 'colonnes 0 a 80 : 68 pixels\ncolonnes 80 a 160 : 0 pixels',
      surligner: ['colonnes 80 a 160 : 0 pixels'],
      explication: `À \`y = 25\`, la chaîne allume 68 pixels avec la police par défaut du banc (la tienne peut différer). La moitié droite est vide${N}: \`y\` n'est pas le haut du texte mais sa **ligne de base**, celle où les lettres sont posées (la source appelle \`XDrawString\`)${N}; à \`y = 0\`, tout est au-dessus de la fenêtre. Pour un compteur, une question reste à toi${N}: que devient l'ancien nombre quand tu écris le nouveau au même endroit${N}? La partie Essaie te le fait regarder. Et le shell${N}? Le sujet dit «${N}instead of writing it in the shell${N}», et le bloc obligatoire «${N}Counter${N}» de la fiche, après «${N}There's a small counter displayed on the shell${N}», ajoute${N}: «${N}The counter can be displayed directly on the game screen (see Bonus part).${N}»`,
      verif: { commande: TEXTE, attendu: '(?<![\\s\\S])colonnes 0 a 80 : [1-9][0-9]* pixels\\ncolonnes 80 a 160 : 0 pixels\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ennemis', texte: `Les ennemis${N}: des décisions avant le code` },
    {
      type: 'texte',
      texte: `«${N}Make the player lose when they touch an enemy patrol.${N}» Une phrase, et presque tout reste à décider. Le sujet ne donne aucune lettre aux ennemis${N}: la carte obligatoire n'a que cinq caractères, \`0\`, \`1\`, \`C\`, \`E\` et \`P\`. Si tu en ajoutes une, une carte du bonus devient invalide pour ton programme obligatoire${N}: une raison de plus pour les fichiers \`_bonus\` et la règle \`bonus\` ([Vue d'ensemble](/comprendre/so_long/vue-ensemble)). Tu peux aussi placer les ennemis sans lettre. Ensuite, «${N}patrol${N}» suggère qu'ils bougent${N}: au fil du temps, avec le \`loop_hook\`, ou à chaque mouvement du joueur, et le jeu reste tour par tour${N}? La vérification du chemin doit-elle les éviter${N}? Le sujet se tait. Que veut dire «${N}touch${N}»${N}: la même case, ou une case voisine${N}? Et «${N}lose${N}» ajoute une façon de finir, qui doit tout libérer comme ESC, la croix et la victoire ([Fermer proprement](/comprendre/so_long/fermer-proprement)). Écris tes réponses dans ton README, et sache les défendre${N}: le bloc «${N}Enemies${N}» de la fiche est un oui ou un non.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'ecart', texte: 'Un écart mal calculé' },
    {
      type: 'texte',
      texte: `Une erreur classique${N}: ne soustraire que les microsecondes. \`temps.c\` prend deux instants écrits à la main, à 0,2 s l'un de l'autre, de part et d'autre d'un changement de seconde, et calcule l'écart des deux façons. Pas d'horloge, pas de fenêtre${N}: le résultat ne dépend de rien.`,
    },
    {
      type: 'prediction',
      id: 'ecart-us',
      terminal: 'bash',
      commande: TEMPS,
      placeholder: 'Les deux écarts, en microsecondes',
      sortie: 'tv_usec seul : -800000 us\ntv_sec et tv_usec : 200000 us',
      surligner: ['-800000'],
      explication: `\`tv_usec\` repart de 0 à chaque seconde${N}: soustrait seul, l'écart devient négatif une fois par seconde, et une animation réglée dessus se fige ou saute. La bonne formule convertit tout en microsecondes, secondes comprises. Gare au débordement${N}: \`tv_sec\` dépasse aujourd'hui le milliard, et multiplié par un million dans un \`int\`, il déborde. Ici, \`tv_sec\` est un \`long\` (Linux 64 bits), et seule la **différence** des secondes est multipliée.`,
      verif: { commande: TEMPS, attendu: '(?<![\\s\\S])tv_usec seul : -800000 us\\ntv_sec et tv_usec : 200000 us\\s*(?![\\s\\S])' },
    },
    { type: 'titre', id: 'sur-papier', texte: 'Sur papier, puis sur ton poste' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Une cadence', texte: `Une animation de 4 images, à 4 images par seconde${N}: combien de microsecondes entre deux changements${N}? Combien de tours de boucle, au rythme mesuré plus haut${N}? Et sur une machine trois fois plus rapide${N}?` },
        { titre: 'Ton rythme à toi', texte: `Lance \`./tours\` sur ton poste, puis une seconde fois avec un programme lourd ouvert à côté. Compare les deux nombres à celui de la page.` },
        { titre: 'Le compteur qui grandit', texte: `Avec \`mlx_string_put\`, écris 9 puis 10 au même endroit. Que vois-tu${N}? Qu'est-ce que ton compteur doit faire de l'ancien nombre${N}?` },
        { titre: 'Tes ennemis, par écrit', texte: `Réponds aux questions de la section sur les ennemis avant d'écrire une ligne, et garde tes réponses pour ton README.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Quelle fonction de la MiniLibX appelle ta fonction sans qu'aucun événement n'arrive${N}?`,
      options: ['`mlx_key_hook`', '`mlx_loop_hook`', '`mlx_expose_hook`'],
      bonne: 1,
      explication: `«${N}the given function will be called when no event occurs.${N}» Avec un \`loop_hook\`, la boucle ne s'endort plus${N}: des milliers d'appels par seconde au banc.`,
      revoir: 'loop-hook',
    },
    {
      question: `Pourquoi cadencer une animation avec \`gettimeofday\` plutôt qu'en comptant les tours de boucle${N}?`,
      options: [`Le nombre de tours par seconde dépend de la machine et de sa charge`, `\`gettimeofday\` est plus rapide qu'un compteur`, `Le sujet interdit les compteurs`],
      bonne: 0,
      explication: `Au banc, 10${N}000 tours prennent environ une demi-seconde, et ce temps change d'un lancement à l'autre${N}; une autre machine donnerait d'autres nombres.`,
      revoir: 'loop-hook',
    },
    {
      question: `\`mlx_string_put(mlx, win, 10, 0, 0xFFFFFF, "texte")\`${N}: que voit-on${N}?`,
      options: [`Le texte collé en haut de la fenêtre`, `Rien${N}: \`y\` est la ligne de base, le texte est au-dessus de la fenêtre`, `Le texte en noir`],
      bonne: 1,
      explication: `\`y\` désigne la ligne où les lettres sont posées, pas leur haut. Au banc, la même chaîne allume des pixels à \`y = 25\`, et aucun à \`y = 0\`.`,
      revoir: 'texte',
    },
    {
      question: `Le bonus est-il évalué si la croix ne ferme pas proprement${N}?`,
      options: [`Oui, il est noté à part`, `Non${N}: seulement si la partie obligatoire est parfaite`, `Seulement les ennemis`],
      bonne: 1,
      explication: `«${N}The bonus part will only be assessed if the mandatory part is PERFECT.${N}» La fiche ajoute la gestion des erreurs.`,
      revoir: 'sujet',
    },
    {
      question: `Le sujet définit-il une lettre pour les ennemis dans la carte${N}?`,
      options: [`Oui, \`X\``, `Oui, \`M\``, `Non${N}: c'est à toi de choisir, et de le défendre`],
      bonne: 2,
      explication: `La carte obligatoire n'a que cinq caractères. Une lettre de plus, ou des ennemis placés sans lettre${N}: les deux se défendent.`,
      revoir: 'ennemis',
    },
  ],
  defi: `Ton correcteur te demande de faire clignoter la sortie quand tous les collectibles sont ramassés, ou d'accélérer ton animation à chaque collectible, sans IA. Pour le clignotement${N}: où ton programme sait-il que tout est ramassé, et ton hook de boucle peut-il le lire${N}? Pour l'accélération${N}: quel nombre change, et où vit-il${N}?`,
  precedent: { slug: 'fermer-proprement', titre: 'Fermer proprement' },
  suivant: null,
}
