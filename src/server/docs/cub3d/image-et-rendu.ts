// Page « Image et rendu » : matiere dans docs/ressources/cub3d-carte.md, concept 9, §1.2 (« strongly recommended », gettimeofday), §2.1 (« consistent »,
// « smooth », « The memory used must not increase each time an action is made »), §2.3 (cout d'une image, ordre de grandeur non affiche), §5.A.4 et §5.B.1.
// Les sorties sont celles de l'image amd64 du banc partage avec so_long (gcc 11.4, glibc 2.35, MiniLibX f07d00f) ; chaque `verif` est rejouee par `bash --posix -c`.
// man gettimeofday est absente du banc (comme dans la page so_long) : elle n'est pas dans `mans` ; gettimeofday renvoie a so_long `bonus-ennemis-animation`.
// AUCUNE verif ne mesure une duree : le cout se compte en appels a write (syscw de /proc/self/io, comme vue.c de fract-ol), en segments partages
// (/proc/sysvipc/shm) et en multiplications (largeur x etapes). Bornes : xdpyinfo 10 x 0,3 s, programmes timeout 4 ; pire cas de chaque verif < 10 s.
// Regle anti-corrige (carte §5, relecture stricte) : aucun rendu. Ni boucle sur les colonnes ni sur les pixels : envoi.c remplit l'image d'un gris uni
// (memset) et ne l'envoie qu'une fois ; texture.c charge un xpm et ne lit aucun texel. Aucune fonction de dessin de colonne (plafond, mur, sol), aucun ordre
// des etapes d'une vue : le cout est compte par grandeur (rayons, lignes franchies, pixels), sans enchainement. Quand redessiner (touche, Expose, rien) :
// questions. mlx_pixel_put contre image, image neuve a chaque vue et Expose renvoient a fract-ol `image-et-rendu` ; l'image elle-meme a so_long `images-et-tuiles`.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const MLX = '-I/opt/minilibx-linux -L/opt/minilibx-linux -lmlx -lXext -lX11'

const XVFB = `Xvfb :9 -screen 0 1280x1024x24 2>/dev/null & x=$!; export DISPLAY=:9
for k in 1 2 3 4 5 6 7 8 9 10; do xdpyinfo >/dev/null 2>&1 && break; sleep 0.3; done`

// Une image grise (memset), envoyee UNE fois, pour deux tailles de fenetre : on compte les appels a write, pas le temps.
const ENVOI = `cd "$(mktemp -d)" && cat > envoi.c <<'EOF'
#include <mlx.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* Nombre d'appels a write du programme jusqu'ici (Linux : /proc/self/io) */
static unsigned long\tecritures(void)
{
\tFILE\t\t\t*f;
\tchar\t\t\tligne[64];
\tunsigned long\tn;

\tn = 0;
\tf = fopen("/proc/self/io", "r");
\twhile (f && fgets(ligne, sizeof(ligne), f))
\t\tif (!strncmp(ligne, "syscw: ", 7))
\t\t\tn = strtoul(ligne + 7, NULL, 10);
\tif (f)
\t\tfclose(f);
\treturn (n);
}

int\tmain(int ac, char **av)
{
\tvoid\t\t\t*mlx;
\tvoid\t\t\t*win;
\tvoid\t\t\t*img;
\tint\t\t\t\tv[3];
\tunsigned long\tavant;

\tmlx = mlx_init();
\tif (!mlx || ac != 3)
\t\treturn (1);
\twin = mlx_new_window(mlx, atoi(av[1]), atoi(av[2]), "envoi");
\timg = mlx_new_image(mlx, atoi(av[1]), atoi(av[2]));
\tmemset(mlx_get_data_addr(img, &v[0], &v[1], &v[2]), 0x40, v[1] * atoi(av[2]));
\tavant = ecritures();
\tmlx_put_image_to_window(mlx, win, img, 0, 0);
\tprintf("%s x %s : size_line %d, envoi -> ecritures : %lu\\n", av[1], av[2], v[1], ecritures() - avant);
\tmlx_destroy_image(mlx, img);
\tmlx_destroy_window(mlx, win);
\tmlx_destroy_display(mlx);
\tfree(mlx);
\treturn (0);
}
EOF
cc -Wall -Wextra -Werror envoi.c ${MLX} -o envoi || exit 1
${XVFB}
timeout 4 ./envoi 320 200
timeout 4 ./envoi 1280 720
kill $x`
const SORTIE_ENVOI = '320 x 200 : size_line 1280, envoi -> ecritures : 1\n1280 x 720 : size_line 5120, envoi -> ecritures : 1'

// Ce qui suit la taille : des multiplications, nombres en dur. 10 lignes franchies par rayon est une hypothese, pas une mesure.
const COMPTE = `awk 'BEGIN {
printf "320 x 200 : %d rayons, %d lignes franchies, %d pixels\\n", 320, 320 * 10, 320 * 200
printf "1280 x 720 : %d rayons, %d lignes franchies, %d pixels\\n", 1280, 1280 * 10, 1280 * 720
printf "1280 x 720, 60 images par seconde : %d pixels par seconde\\n", 1280 * 720 * 60 }'`
const SORTIE_COMPTE = '320 x 200 : 320 rayons, 3200 lignes franchies, 64000 pixels\n1280 x 720 : 1280 rayons, 12800 lignes franchies, 921600 pixels\n1280 x 720, 60 images par seconde : 55296000 pixels par seconde'

// UNE texture xpm, chargee une fois ou a chaque « vue » sans detruire l'ancienne : on compte les segments partages. Aucun texel lu.
const TEXTURE = `cd "$(mktemp -d)" && printf '/* XPM */\\nstatic char *quatre[] = {\\n"4 2 2 1",\\n"r c #FF0000",\\n"b c #0000FF",\\n"rrbb",\\n"rrbb"\\n};\\n' > quatre.xpm
cat > texture.c <<'EOF'
#include <mlx.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* Nombre de segments de memoire partagee que Linux tient (Linux seulement) */
static int\tsegments(void)
{
\tFILE\t*f;
\tchar\tligne[256];
\tint\t\tn;

\tn = -1;
\tf = fopen("/proc/sysvipc/shm", "r");
\twhile (f && fgets(ligne, sizeof(ligne), f))
\t\tn++;
\tif (f)
\t\tfclose(f);
\treturn (n);
}

int\tmain(int ac, char **av)
{
\tvoid\t*mlx;
\tvoid\t*tex;
\tint\t\tw;
\tint\t\th;
\tint\t\tk;

\tmlx = mlx_init();
\tif (!mlx || ac != 2)
\t\treturn (1);
\ttex = mlx_xpm_file_to_image(mlx, "quatre.xpm", &w, &h);
\tk = 0;
\twhile (tex && ++k <= 3)
\t{
\t\tif (!strcmp(av[1], "chaque") && k > 1)
\t\t\ttex = mlx_xpm_file_to_image(mlx, "quatre.xpm", &w, &h);
\t\tprintf("%s, vue %d : segments %d\\n", av[1], k, segments());
\t}
\tif (tex)
\t\tmlx_destroy_image(mlx, tex);
\tmlx_destroy_display(mlx);
\tfree(mlx);
\treturn (0);
}
EOF
cc -Wall -Wextra -Werror texture.c ${MLX} -o texture || exit 1
${XVFB}
timeout 4 ./texture une
timeout 4 ./texture chaque
kill $x`
const SORTIE_TEXTURE = 'une, vue 1 : segments 1\nune, vue 2 : segments 1\nune, vue 3 : segments 1\nchaque, vue 1 : segments 1\nchaque, vue 2 : segments 2\nchaque, vue 3 : segments 3'

const DEMI = `awk 'BEGIN { printf "640 x 480 : %d rayons, %d pixels ; 320 x 240 : %d rayons, %d pixels\\n", 640, 640 * 480, 320, 320 * 240 }'`

// Sortie exacte, du debut a la fin : la sortie affichee et la regex ne peuvent pas diverger.
const exacte = (s: string) => '(?<![\\s\\S])' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\n/g, '\\n') + '\\s*(?![\\s\\S])'

export const imageEtRendu: DocsPage = {
  projet: 'cub3d',
  slug: 'image-et-rendu',
  titre: 'Image et rendu',
  intro: `Après cette page, tu sauras ce que coûte l'**envoi** d'une image selon sa taille, ce qui grandit vraiment avec la fenêtre (le nombre de rayons et de pixels, compté, jamais chronométré), pourquoi une texture rechargée à chaque vue se voit dans la mémoire, et quelles questions te poser pour décider **quand** ton programme refait sa vue. Aucune scène n'est dessinée ici${N}: les programmes jouets envoient une image grise ou chargent une texture, rien de plus.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'deplacement-et-rotation', titre: 'Déplacement et rotation' },
  mans: ['man ./man/man3/mlx_new_image.3', 'man ./man/man3/mlx_loop.3'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que demandent le sujet et la fiche' },
    {
      type: 'texte',
      texte: `Le sujet${N}: «${N}The program displays the image in a window${N}», et «${N}The use of images of the minilibX library is strongly recommended.${N}» Recommandé, pas imposé, comme le dit la [Vue d'ensemble](/comprendre/cub3d/vue-ensemble). La fenêtre${N}: «${N}The management of your window must remain smooth: changing to another window, minimizing, etc.${N}» Et \`gettimeofday\` est dans la liste des fonctions autorisées.`,
    },
    {
      type: 'texte',
      texte: `La fiche de correction (capture de 2023) est plus exigeante. Cacher, minimiser, réafficher la fenêtre${N}: «${N}the content of the window must remain consistent${N}». Après les quatre tests de déplacement${N}: «${N}was the display smooth? By smooth we mean is the game "playable" or is it slow.${N}» Et dans «${N}Error management${N}»${N}: «${N}The memory used must not increase each time an action is made.${N}» Trois exigences, donc${N}: une vue assez rapide, une fenêtre qui se redessine, une mémoire stable.`,
    },

    { type: 'titre', id: 'deja-vu', texte: 'Ce qui est déjà expliqué ailleurs' },
    {
      type: 'texte',
      texte: `Créer une image, trouver le pixel \`(x, y)\` avec \`size_line\` et \`bits_per_pixel\`, ranger une couleur, l'envoyer avec \`mlx_put_image_to_window\`${N}: [Images et tuiles](/comprendre/so_long/images-et-tuiles). Ne pas écrire hors de l'image quand une colonne dépasse l'écran${N}: [Pixels dans une image](/comprendre/fdf/pixels-dans-une-image). Les hooks, \`mlx_loop_hook\`, ESC et la croix${N}: [Événements et boucle](/comprendre/so_long/evenements-et-boucle).`,
    },
    {
      type: 'texte',
      texte: `Et surtout [Image et rendu](/comprendre/fract-ol/image-et-rendu) de fract-ol, qui a déjà compté trois choses au banc${N}: une fenêtre de 800 × 600 en \`mlx_pixel_put\` coûte 480${N}000 envois au serveur X par vue, contre **un** pour une image${N}; une image neuve à chaque vue, jamais détruite, garde près de 2 Mo de mémoire partagée de plus par vue, alors que valgrind ne voit que quelques dizaines d'octets${N}; et une fenêtre retirée puis remise reçoit un Expose à chaque retour. Cette page ne refait pas ces mesures${N}: elle regarde ce qui change avec cub3D.`,
    },

    { type: 'titre', id: 'envoi', texte: 'L\'envoi ne suit pas la taille' },
    {
      type: 'texte',
      texte: `Le sujet ne fixe pas la taille de la fenêtre${N}: 320 × 200 comme Wolfenstein 3D, ou 1280 × 720. Une image de 1280 × 720 contient plus de quatorze fois plus de pixels qu'une de 320 × 200. Son envoi coûte-t-il quatorze fois plus d'appels à \`write\`${N}? \`envoi.c\` crée **une** image de la taille de la fenêtre, la remplit d'un gris uni avec \`memset\` (aucun pixel n'est visé), puis compte les appels à \`write\` faits par \`mlx_put_image_to_window\`, avec la ligne \`syscw\` de \`/proc/self/io\`, comme \`vue.c\` de fract-ol.`,
    },
    {
      type: 'prediction',
      id: 'envoi-taille',
      terminal: 'bash',
      commande: ENVOI,
      placeholder: 'Le size_line et le nombre d\'appels à write pour chaque taille',
      sortie: SORTIE_ENVOI,
      surligner: ['ecritures : 1'],
      explication: `**Un** appel dans les deux cas. Le \`size_line\` suit la largeur (\`320 × 4 = 1${N}280\`, \`1${N}280 × 4 = 5${N}120\` octets par ligne), mais les pixels ne passent pas par \`write\`${N}: l'image vit dans un segment de mémoire partagée avec le serveur X, qui les lit lui-même ([Image et rendu](/comprendre/fract-ol/image-et-rendu) de fract-ol en mesure la taille). Ce 1 vaut pour un envoi isolé, dans un programme jouet qui n'entre pas dans \`mlx_loop\`${N}: la MiniLibX vide alors son tampon à chaque appel${N}; dans \`mlx_loop\`, elle regroupe les requêtes. On compare deux tailles, on ne mesure pas ton rendu${N}: le coût de l'envoi ne suit pas la taille. Sans mémoire partagée (\`ssh -X\`), ce serait une autre histoire, lue dans la source mais pas mesurée. Avec \`mlx_pixel_put\`, combien d'envois coûterait une vue de 1${N}280 × 720${N}?`,
      verif: { commande: ENVOI, attendu: exacte(SORTIE_ENVOI) },
    },

    { type: 'titre', id: 'compter', texte: 'Ce qui grandit avec la fenêtre' },
    {
      type: 'texte',
      texte: `Si l'envoi ne coûte presque rien, ce qui coûte est ce que ton programme calcule avant. Deux grandeurs suivent la taille de la fenêtre. Le nombre de **rayons**${N}: un par colonne, donc la largeur ([Joueur, direction et plan caméra](/comprendre/cub3d/joueur-direction-et-plan) le disait déjà${N}: 640 colonnes, 640 rayons). Le parcours d'un rayon dans la grille ([Lancer un rayon](/comprendre/cub3d/lancer-un-rayon)) coûte un nombre de lignes franchies qui dépend de la carte et du regard. Et le nombre de **pixels** de l'image, largeur × hauteur, que ton programme écrit chacun au moins une fois.`,
    },
    {
      type: 'texte',
      texte: `On compte, on ne chronomètre pas${N}: une durée dépend de la machine, de la charge, des options de compilation. Prends une hypothèse${N}: 10 lignes franchies par rayon en moyenne. Prédis les trois nombres pour 320 × 200 et pour 1${N}280 × 720, puis le nombre de pixels par seconde à 60 images par seconde.`,
    },
    {
      type: 'prediction',
      id: 'compte',
      terminal: 'bash',
      commande: COMPTE,
      placeholder: 'Rayons, lignes franchies et pixels pour chaque taille, puis à 60 images par seconde',
      sortie: SORTIE_COMPTE,
      surligner: ['12800 lignes franchies', '921600 pixels', '55296000'],
      explication: `Des multiplications, nombres écrits en dur${N}: l'\`awk\` ne connaît ni carte ni rayon. Passer de 320 × 200 à 1${N}280 × 720 multiplie les rayons et les lignes franchies par **4** (la largeur), mais les pixels par **14,4** (la surface)${N}: dans une grande fenêtre, c'est le travail par pixel qui domine, pas le parcours de la grille. 921${N}600 pixels, c'est aussi le nombre d'appels à \`mlx_pixel_put\` qu'il faudrait par vue. À 60 images par seconde, il reste 1 / 60 de seconde, **16,7 ms**, pour chaque vue${N}: 55 millions de pixels par seconde. Qu'est-ce qui, dans ton programme, est fait une fois par pixel${N}? Une fois par rayon${N}? Une fois par vue${N}?`,
      verif: { commande: COMPTE, attendu: exacte(SORTIE_COMPTE) },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Les nombres de cette page sont des **comptes**, pas des temps. Ton temps, tu le mesureras sur ton programme, avec \`gettimeofday\` (plus bas). Une page qui afficherait «${N}1,5 ms par image${N}» te donnerait le temps d'une autre machine, émulée, chargée par d'autres programmes.`,
    },

    { type: 'titre', id: 'memoire', texte: 'Une mémoire stable' },
    {
      type: 'texte',
      texte: `«${N}The memory used must not increase each time an action is made${N}»${N}: le correcteur tient une touche en regardant \`top\`. Une image neuve à chaque vue, fract-ol l'a montré. Cub3D ajoute les **textures**${N}: quatre xpm, à charger au lancement selon [Textures des murs](/comprendre/cub3d/textures-des-murs). Que se passe-t-il si ton programme les recharge à chaque vue${N}? \`texture.c\` charge **un** xpm de 4 × 2, une fois, puis fait trois «${N}vues${N}» vides${N}; en mode \`chaque\`, il le recharge à chaque vue sans détruire le précédent. Il compte les segments de mémoire partagée de \`/proc/sysvipc/shm\`. Il ne lit aucun pixel de la texture.`,
    },
    {
      type: 'prediction',
      id: 'texture-rechargee',
      terminal: 'bash',
      commande: TEXTURE,
      placeholder: 'Le nombre de segments après chaque vue, dans les deux modes',
      sortie: SORTIE_TEXTURE,
      surligner: ['chaque, vue 3 : segments 3'],
      explication: `Une texture xpm est une image comme une autre${N}: \`mlx_xpm_file_to_image\` lui donne son propre segment partagé. Chargée une fois, un segment, quelle que soit la durée de la partie. Rechargée à chaque vue, un segment de plus **par vue**${N}: à 60 vues par seconde et quatre textures, combien de segments au bout d'une minute${N}? Ici le xpm fait 4 × 2${N}; avec des textures de 64 × 64, chacune pèse \`(64 + 32) × 64 × 4\` octets d'après la règle que fract-ol a lue dans la source. Et si ton programme la détruit à chaque vue avant de la recharger, la mémoire reste stable, mais que fait-il, à chaque vue, qui ne sert à rien${N}?`,
      verif: { commande: TEXTURE, attendu: exacte(SORTIE_TEXTURE) },
    },

    { type: 'titre', id: 'quand', texte: 'Quand refaire la vue' },
    {
      type: 'texte',
      texte: `Refaire une vue, c'est tout le travail compté plus haut. **Combien de fois** ton programme le fait-il${N}? Avant d'écrire, prends chaque situation, et demande-toi si la vue a changé.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Une touche tenue', texte: `\`W\` est enfoncé. Dans [Déplacement et rotation](/comprendre/cub3d/deplacement-et-rotation), tu as choisi entre un pas par \`KeyPress\` et un état «${N}touche enfoncée${N}». Dans chaque cas, qui refait la vue, et combien de fois par seconde${N}? La fiche veut que «${N}Each key press must render a visible result on the window${N}»${N}: ton choix le garantit-il dès le premier appui${N}?` },
        { titre: 'Une touche sans effet', texte: `Le correcteur tape \`e\`, ou roule son bras sur le clavier comme le demande la fiche. Ton hook est appelé. La position ou les vecteurs du joueur ont-ils changé${N}?` },
        { titre: 'Rien', texte: `Aucune touche, aucun événement. Un \`mlx_loop_hook\` est appelé des milliers de fois par seconde ([Bonus${N}: ennemis et animation](/comprendre/so_long/bonus-ennemis-animation) de so_long le compte). S'il refait la vue à chaque tour, que fait le processeur quand le joueur est immobile${N}? C'est un choix possible${N}: sais-tu le défendre${N}?` },
        { titre: 'La fenêtre découverte', texte: `Une autre fenêtre est passée devant, ou la tienne a été minimisée${N}: le serveur X envoie un Expose. Le joueur a-t-il bougé${N}? Faut-il relancer tous les rayons, ou l'image que tu as déjà en mémoire suffit-elle${N}? Combien coûte chacune des deux réponses, en appels et en calcul${N}?` },
      ],
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Le banc n'a pas de gestionnaire de fenêtres${N}: il ne sait ni minimiser ni faire passer une fenêtre devant une autre. L'expérience d'Expose de fract-ol retire la fenêtre et la remet avec \`xdotool\`. Le test de la fiche, cacher puis réafficher, se fait sur ton poste${N}: une fenêtre noire ou à moitié effacée au retour, c'est «${N}consistent${N}» raté.`,
    },

    { type: 'titre', id: 'mesurer', texte: 'Mesurer ton rendu' },
    {
      type: 'texte',
      texte: `Quand ton cub3D dessine, mesure **une** vue${N}: une lecture de \`gettimeofday\` avant, une après, et la différence, sans oublier \`tv_sec\`. Comment lire l'heure et soustraire deux lectures, c'est la section «${N}Mesurer le temps avec gettimeofday${N}» de [Bonus${N}: ennemis et animation](/comprendre/so_long/bonus-ennemis-animation). Compare à 16,7 ms. Puis double la largeur de la fenêtre${N}: le temps double-t-il, comme les rayons, ou fait-il plus, comme les pixels${N}? S'il fait beaucoup plus, cherche ce qui est fait une fois par pixel et qui pourrait l'être une fois par vue.`,
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Le sujet impose \`-Wall -Wextra -Werror\` et n'interdit pas d'autres options${N}: \`-O2\` est permis, mais sache dire en soutenance ce qu'il change. Une fenêtre plus petite rend aussi la vue moins chère${N}; le sujet n'en fixe pas la taille. Aucune de ces pistes ne remplace la question de la section précédente${N}: combien de vues fais-tu par seconde, et lesquelles servent${N}?`,
    },
    {
      type: 'texte',
      texte: `Reste la sortie${N}: les quatre textures, l'image, la fenêtre, l'affichage, puis \`free\` de la connexion, sur **tous** les chemins (ESC, croix, texture introuvable après deux chargées sur quatre). Tout est dans [Fermer proprement](/comprendre/so_long/fermer-proprement).`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'demi', texte: 'La moitié de la résolution' },
    {
      type: 'texte',
      texte: `Un défi de soutenance classique${N}: rendre la vue en 320 × 240 dans une fenêtre de 640 × 480. Prédis avant de lancer${N}: combien de rayons et de pixels de moins${N}?`,
    },
    { type: 'commande', terminal: 'bash', commande: DEMI },
    {
      type: 'texte',
      texte: `Deux fois moins de rayons, quatre fois moins de pixels calculés. Mais la fenêtre a toujours 640 × 480 pixels${N}: que faut-il faire de chaque pixel calculé pour la remplir${N}? Et l'image, quelle taille a-t-elle${N}?`,
    },

    { type: 'titre', id: 'ton-poste', texte: 'Sur ton poste' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Compte tes vues', texte: `Affiche une ligne dans le terminal chaque fois que ton programme refait la vue. Tiens \`W\` deux secondes, tape une touche qui ne fait rien, ne touche à rien pendant cinq secondes, cache puis découvre la fenêtre. Combien de lignes, et chacune se justifie-t-elle${N}?` },
        { titre: 'top', texte: `Lance \`top\` dans un autre terminal, tiens une flèche trente secondes, puis \`W\`. La mémoire de ton cub3D reste-t-elle stable, comme le demande la fiche${N}?` },
        { titre: 'Mesure', texte: `Mesure une vue avec \`gettimeofday\` dans ta fenêtre habituelle, puis dans une fenêtre deux fois plus large, puis deux fois plus large et deux fois plus haute. Les rapports ressemblent-ils à ceux du compte (2, puis 4)${N}?` },
        { titre: 'Valgrind', texte: `Lance ton programme sous valgrind, joue une minute, quitte par ESC, puis par la croix. «${N}definitely lost${N}» est-il le même qu'après zéro seconde de jeu${N}?` },
      ],
    },
  ],
  verifie: [
    {
      question: `Une image de 1${N}280 × 720 envoyée avec \`mlx_put_image_to_window\`${N}: combien d'appels à \`write\`, au banc${N}?`,
      options: ['1', '720', `921${N}600`, '14 fois plus que pour 320 × 200'],
      bonne: 0,
      explication: `Un seul, comme pour 320 × 200${N}: les pixels sont dans un segment de mémoire partagée que le serveur X lit lui-même. L'envoi ne suit pas la taille. Ce 1 est celui d'un envoi isolé, hors de \`mlx_loop\`${N}; dans la boucle, la MiniLibX regroupe les requêtes.`,
      revoir: 'envoi',
    },
    {
      question: `La fenêtre passe de 320 × 200 à 1${N}280 × 720. Le nombre de rayons est multiplié par${N}:`,
      options: ['4', '3,6', '14,4', 'Il ne change pas'],
      bonne: 0,
      explication: `Un rayon par colonne${N}: la largeur passe de 320 à 1${N}280. Les pixels, eux, sont multipliés par 14,4.`,
      revoir: 'compter',
    },
    {
      question: `Combien de millisecondes par vue pour 60 images par seconde${N}?`,
      options: ['1,5', '6', '16,7', '60'],
      bonne: 2,
      explication: `1${N}000 / 60 ≈ 16,7 ms. C'est le budget de tout le calcul d'une vue, envoi compris.`,
      revoir: 'compter',
    },
    {
      question: `Ton programme recharge les quatre textures à chaque vue, sans les détruire. Que voit le correcteur${N}?`,
      options: [
        `Rien${N}: la MiniLibX réutilise la même image`,
        `La mémoire qui monte dans \`top\`, un segment de mémoire partagée de plus par texture et par vue`,
        `Une erreur au deuxième chargement`,
      ],
      bonne: 1,
      explication: `\`texture.c\` passe de 1 à 3 segments en trois vues. La fiche${N}: «${N}The memory used must not increase each time an action is made.${N}» Charge les textures une fois, au lancement.`,
      revoir: 'memoire',
    },
    {
      question: `La fenêtre est cachée puis découverte, le joueur n'a pas bougé. Faut-il relancer tous les rayons${N}?`,
      options: [
        `Oui, l'image en mémoire a été effacée par le serveur`,
        `Non${N}: la vue n'a pas changé, renvoyer l'image déjà calculée suffit`,
        `Non, et il n'y a rien à faire${N}: le serveur X redessine seul`,
      ],
      bonne: 1,
      explication: `L'Expose dit que la fenêtre doit être redessinée, pas que la vue a changé. L'image est dans la mémoire de ton programme${N}; le serveur, lui, ne garde pas forcément le contenu de la fenêtre.`,
      revoir: 'quand',
    },
    {
      question: `Peut-on utiliser \`gettimeofday\` dans cub3D 12.0${N}?`,
      options: ['Oui', 'Non', 'Seulement dans le bonus'],
      bonne: 0,
      explication: `Elle est dans la liste des fonctions autorisées du sujet, avec \`printf\`, la libm et la MiniLibX.`,
      revoir: 'sujet',
    },
  ],
  defi: `Ton correcteur te demande d'afficher dans le terminal, une fois par seconde, le nombre de vues calculées pendant cette seconde, ou de rendre la vue à la moitié de la résolution dans la même fenêtre. Fais l'un des deux dans ton cub3D, sans IA, et chronomètre-toi${N}: où places-tu le compteur, et que montre-t-il quand le joueur ne bouge pas${N}? Pour la demi-résolution, combien d'endroits de ton code connaissent la taille de la fenêtre${N}?`,
  precedent: { slug: 'deplacement-et-rotation', titre: 'Déplacement et rotation' },
  suivant: { slug: 'bonus', titre: 'Bonus' },
}
