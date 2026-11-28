// Page « MiniLibX : compiler et ouvrir » : matiere dans docs/ressources/so_long-carte.md, concept 6, §2.3 (serveur X, -I, -lXext, ordre, taille, relink),
// §5.A.2, §5.A.6, §5.B.5 et annexe A (fenetre.c, t3.sh, t4.sh, mk/Makefile.relink).
// Les sorties sont celles de l'image amd64 du banc so_long (gcc 11.4, MiniLibX Linux f07d00f dans /opt/minilibx-linux) ; chaque `verif` est rejouee
// par `bash --posix -c` (npm run docs:verifier). Les `verif` graphiques lancent Xvfb elles-memes (jamais xvfb-run en fin de commande, il bloque dans Docker),
// attendent que xdpyinfo reponde, mettent un timeout sur chaque programme et sur xdotool, et tuent Xvfb a la fin. Aucune sortie n'affiche un identifiant
// de fenetre ni la taille de l'ecran : xwininfo est lu par nom (-name), seules Width et Height de la fenetre sont gardees.
// « sans -lX11 » : Ubuntu lie avec --as-needed et refuse les dependances indirectes (« DSO missing from command line ») ; le symbole cite est le premier que ld
// rencontre (XPutBackEvent au banc), la verif ne le fige pas. La MiniLibX macOS n'a ete ni compilee ni lancee : tout ce qui la concerne est dit non verifie.
// Regle anti-corrigé (carte §5) : un seul programme, qui ouvre une fenetre, attend une ligne sur stdin puis ferme. Pas de carte, pas de tuile, pas de hook,
// pas de mlx_loop. Le Makefile du projet n'est pas ecrit : le relink est montre sur un hello d'une ligne, et le principe (dependre de libmlx.a, make -C) en prose.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const OUVRE_C = `cat > ouvre.c <<'EOF'
#include <mlx.h>
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

/* ./ouvre largeur hauteur : ouvre une fenetre, attend une ligne
   (ou la fin) sur l'entree standard, puis ferme tout. */
int	main(int ac, char **av)
{
	void	*mlx;
	void	*win;
	char	c;

	if (ac != 3)
		return (2);
	mlx = mlx_init();
	printf("mlx_init -> %s\\n", mlx ? "ok" : "NULL");
	if (!mlx)
		return (1);
	win = mlx_new_window(mlx, atoi(av[1]), atoi(av[2]), "essai");
	printf("mlx_new_window -> %s\\n", win ? "ok" : "NULL");
	if (win)
	{
		if (read(0, &c, 1) < 0)
			perror("read");
		mlx_destroy_window(mlx, win);
	}
	mlx_destroy_display(mlx);
	free(mlx);
	printf("tout est ferme\\n");
	return (0);
}
EOF`

const CC_MLX = 'cc -Wall -Wextra -Werror ouvre.c -I/opt/minilibx-linux -L/opt/minilibx-linux -lmlx -lXext -lX11 -o ouvre || exit 1'

const XVFB = `Xvfb :9 -screen 0 1280x1024x24 2>/dev/null & x=$!; export DISPLAY=:9
for k in 1 2 3 4 5 6 7 8 9 10; do xdpyinfo >/dev/null 2>&1 && break; sleep 0.5; done`

const SANS_SERVEUR = `cd "$(mktemp -d)" && ${OUVRE_C}
${CC_MLX}
env -u DISPLAY timeout 10 ./ouvre 320 200 < /dev/null; echo "exit $?"
DISPLAY=:5 timeout 10 ./ouvre 320 200 < /dev/null; echo "exit $?"`

const OUVRIR = `cd "$(mktemp -d)" && ${OUVRE_C}
${CC_MLX}
${XVFB}
echo "DISPLAY=$DISPLAY"
timeout 10 ./ouvre 320 200 < /dev/null; echo "exit $?"
kill $x`

const LIENS = `cd "$(mktemp -d)" && ${OUVRE_C}
cc -Wall -Wextra -Werror -c ouvre.c -I/opt/minilibx-linux || exit 1
echo "-- les -l avant ouvre.o"
cc -L/opt/minilibx-linux -lmlx -lXext -lX11 ouvre.o -o ouvre 2>&1 | grep -oE "reference to .[a-z_]+" | sort -u
echo "-- sans -lX11"
cc ouvre.o -L/opt/minilibx-linux -lmlx -lXext -o ouvre 2>&1 | grep -oE "undefined reference to symbol|DSO missing.*"
echo "-- dans l'ordre"
cc ouvre.o -L/opt/minilibx-linux -lmlx -lXext -lX11 -o ouvre && echo OK`

const MAKE_MLX = `cd "$(mktemp -d)" && cp -a /opt/minilibx-linux mlx
avant=$(stat -c %Y mlx/libmlx.a)
make -C mlx 2>&1 | grep -E "configure$|Nothing to be done"
if [ "$(stat -c %Y mlx/libmlx.a)" = "$avant" ]; then echo "libmlx.a : meme date"; else echo "libmlx.a : refaite"; fi`

const RELINK = `cd "$(mktemp -d)" && printf '#include <unistd.h>\\nint main(void) { return (write(1, "hello\\\\n", 6) != 6); }\\n' > hello.c
cat > Makefile <<'EOF'
NAME = hello

all: $(NAME)

$(NAME): lib hello.o
	cc hello.o -o $(NAME)

lib:
	@echo "(ici, make -C de la bibliotheque)"

hello.o: hello.c
	cc -Wall -Wextra -Werror -c hello.c -o hello.o

.PHONY: all lib
EOF
echo "-- premier make"; make
echo "-- second make"; make`

const GRANDE = `cd "$(mktemp -d)" && ${OUVRE_C}
${CC_MLX}
${XVFB}
( timeout 10 xdotool search --sync --name '^essai$' >/dev/null; xwininfo -name essai | grep -E 'Width|Height' > taille; echo ) | timeout 15 ./ouvre 5000 4000
cat taille
kill $x`

const ZERO = `cd "$(mktemp -d)" && ${OUVRE_C}
${CC_MLX}
${XVFB}
timeout 10 ./ouvre 0 0 < /dev/null 2> erreur; echo "exit $?"
head -2 erreur
kill $x`

export const minilibxCompilerEtOuvrir: DocsPage = {
  projet: 'so_long',
  slug: 'minilibx-compiler-et-ouvrir',
  titre: `MiniLibX${N}: compiler et ouvrir`,
  intro: `Après cette page, tu sauras ce qu'est le serveur X et pourquoi \`mlx_init\` peut rendre \`NULL\`, comment ouvrir et fermer une fenêtre, quelles options donner à \`cc\` et dans quel ordre, comment compiler la MiniLibX sans que ton Makefile relink, et ce qui change sur macOS.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  mans: ['man ./man/man3/mlx.3', 'man ./man/man3/mlx_new_window.3'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet demande' },
    {
      type: 'texte',
      texte: `«${N}You must use MiniLibX, using either the version on the school machines or by installing it using its sources.${N}» Deux chemins, donc${N}: la MiniLibX installée sur les postes de l'école, ou ses sources, compilées par toi. La feuille de correction (capture de 2023) joint trois archives${N}: \`minilibx-linux.tgz\` pour Linux, \`minilibx_opengl.tgz\` et \`minilibx_mms_20200219_beta.tgz\` pour macOS. Cette page suit la version **Linux** du [dépôt 42Paris](https://github.com/42Paris/minilibx-linux), au commit \`f07d00f\`${N}; l'archive de l'école peut être plus ancienne, et sa date n'a pas été vérifiée.`,
    },
    {
      type: 'texte',
      texte: `Si tu rends les sources de la MiniLibX avec ton projet, ton Makefile la compile, comme il compile ta libft, et le chapitre III reste valable${N}: «${N}It must not relink.${N}» Les man pages sont dans le dépôt, pas dans le système${N}: depuis sa racine, \`man ./man/man3/mlx.3\`. Elles datent de 2002 et ne parlent ni de \`mlx_destroy_display\` ni de \`mlx_loop_end\`${N}: pour ces deux-là, lis \`mlx.h\`, qui est court.`,
    },

    { type: 'titre', id: 'serveur-x', texte: 'Un client et un serveur' },
    {
      type: 'texte',
      texte: `Ton programme ne dessine pas lui-même sur l'écran. La man page \`mlx.3\` le dit ainsi${N}: «${N}X-Window is a network-oriented graphical system for Unix.${N}» D'un côté, ton programme veut dessiner et recevoir le clavier et la souris${N}; de l'autre, «${N}the X-Server manages the screen, keyboard and mouse (It is often refered to as a "display").${N}» Et entre les deux${N}: «${N}A network connection must be established between these two entities to send drawing orders (from the software to the X-Server), and keyboard/mouse events (from the X-Server to the software).${N}»`,
    },
    {
      type: 'texte',
      texte: `\`mlx_init()\` ouvre cette connexion. Elle ne prend aucun argument${N}: le serveur à joindre est lu dans la variable d'environnement \`DISPLAY\`, qui vaut par exemple \`:0\` sur un poste avec un écran. Elle rend un \`void *\`, l'identifiant de la connexion, que tu passes à toutes les autres fonctions. Et la section RETURN VALUES${N}: «${N}If mlx_init() fails to set up the connection to the X server, it will return NULL, otherwise a non-null pointer is returned as a connection identifier.${N}»`,
    },
    {
      type: 'texte',
      texte: `Le programme jouet de cette page, \`ouvre.c\`, n'a rien d'un jeu${N}: il ouvre une fenêtre de la taille demandée, attend une ligne sur l'entrée standard, puis ferme tout. Il est d'abord lancé **sans** serveur X${N}: une fois sans \`DISPLAY\`, une fois avec un \`DISPLAY\` qui désigne un serveur qui n'existe pas.`,
    },
    {
      type: 'prediction',
      id: 'sans-serveur',
      terminal: 'bash',
      commande: SANS_SERVEUR,
      placeholder: 'Ce que rend mlx_init dans chaque cas, et le code de sortie',
      sortie: 'mlx_init -> NULL\nexit 1\nmlx_init -> NULL\nexit 1',
      surligner: ['NULL'],
      explication: `Dans les deux cas, pas de connexion, donc \`NULL\`, et le programme s'arrête parce qu'il **teste** ce retour. Sans ce test, l'appel suivant reçoit \`NULL\` et plante, loin de la vraie cause. Ça t'arrivera en SSH sans affichage, dans un conteneur, sous WSL sans serveur X${N}: dans ce cas, \`echo $DISPLAY\` est la première chose à regarder. Le sujet ne dit pas ce que ton so_long doit afficher alors${N}; un message clair et une sortie propre se défendent.`,
      verif: { commande: SANS_SERVEUR, attendu: '(?<![\\s\\S])mlx_init -> NULL\\nexit 1\\nmlx_init -> NULL\\nexit 1\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ouvrir', texte: 'Ouvrir une fenêtre, puis tout fermer' },
    {
      type: 'texte',
      texte: `\`mlx_new_window(mlx, largeur, hauteur, titre)\` crée une fenêtre et rend son identifiant, un autre \`void *\`, ou \`NULL\`. «${N}Note that the MiniLibX can handle an arbitrary number of separate windows.${N}» Pour fermer, dans l'ordre inverse${N}: \`mlx_destroy_window\` pour la fenêtre, \`mlx_destroy_display\` pour la connexion, puis \`free\` sur le pointeur rendu par \`mlx_init\`${N}: \`mlx_destroy_display\` ferme la connexion mais ne libère pas cette structure. La page [Fermer proprement](/comprendre/so_long/fermer-proprement) montre ce que valgrind voit quand l'une de ces étapes manque.`,
    },
    {
      type: 'texte',
      texte: `Au banc, il n'y a pas d'écran. La commande lance donc **Xvfb**, un serveur X virtuel qui dessine en mémoire, sur l'affichage \`:9\`, avec un écran de 1280 × 1024. Elle exporte \`DISPLAY=:9\`, attend que \`xdpyinfo\` arrive à s'y connecter (le serveur met un instant à démarrer), lance le programme, puis arrête Xvfb. Sur un poste de l'école, le serveur X tourne déjà et \`DISPLAY\` est déjà défini${N}: seule la ligne \`./ouvre\` te concerne. \`< /dev/null\` donne au programme une entrée vide, donc sa ligne attendue arrive tout de suite.`,
    },
    {
      type: 'prediction',
      id: 'ouvrir-fermer',
      terminal: 'bash',
      commande: OUVRIR,
      placeholder: 'Les lignes affichées et le code de sortie',
      sortie: 'DISPLAY=:9\nmlx_init -> ok\nmlx_new_window -> ok\ntout est ferme\nexit 0',
      surligner: ['mlx_new_window -> ok'],
      explication: `La connexion s'ouvre, la fenêtre aussi, puis tout se ferme et le programme rend 0. Il n'y a pas de \`mlx_loop\` ici${N}: la fenêtre existe le temps de lire une ligne. Lancé dans ton terminal sans \`< /dev/null\`, \`./ouvre 320 200\` laisse la fenêtre à l'écran jusqu'à ce que tu tapes Entrée. Mais rien n'y est dessiné, et elle ne répond ni au clavier ni à la croix${N}: c'est le rôle de la boucle d'événements, dans [Événements et boucle](/comprendre/so_long/evenements-et-boucle). Rien ne limite non plus la largeur et la hauteur demandées${N}: la partie Essaie le montre.`,
      verif: { commande: OUVRIR, attendu: '(?<![\\s\\S])DISPLAY=:9\\nmlx_init -> ok\\nmlx_new_window -> ok\\ntout est ferme\\nexit 0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'compiler', texte: `Compiler${N}: -I, -L, -l et leur ordre` },
    {
      type: 'texte',
      texte: `\`mlx.h\` n'est pas dans \`/usr/include\`${N}: sans \`-I\` vers le dossier de la MiniLibX, \`cc -c\` s'arrête sur «${N}fatal error: mlx.h: No such file or directory${N}». À l'édition de liens, la man page \`mlx.3\` donne la liste${N}: «${N}simply add the following arguments at linking time: -lmlx -lXext -lX11${N}», et «${N}You may also need to specify the path to these libraries, using the -L flag.${N}» \`-lmlx\` est la MiniLibX elle-même (\`libmlx.a\`), \`-lX11\` la bibliothèque qui parle au serveur X, et \`-lXext\` ses extensions${N}: la MiniLibX Linux s'en sert pour partager la mémoire de ses images avec le serveur. Sur le banc, avec cette version de la MiniLibX, une fenêtre s'ouvre sans \`-lz\` ni \`-lm\`, que citent certains tutoriels. Ce n'est pas une garantie pour une autre version ou un autre poste, et le Makefile du programme de test de la MiniLibX lie lui-même \`-lm\`${N}: si l'éditeur de liens se plaint, ce sont les premiers candidats.`,
    },
    {
      type: 'texte',
      texte: `L'**ordre** compte. L'éditeur de liens lit sa ligne de gauche à droite, et une bibliothèque ne sert qu'à fournir ce qui manque **déjà** à sa gauche. La page [Makefile et bibliothèque](/comprendre/libft/makefile-et-bibliotheque) le montre sur une bibliothèque factice${N}; ici, avec la MiniLibX, \`ouvre.o\` est lié trois fois.`,
    },
    {
      type: 'prediction',
      id: 'ordre-l',
      terminal: 'bash',
      commande: LIENS,
      placeholder: `Ce qui manque dans chacun des deux premiers cas`,
      sortie: "-- les -l avant ouvre.o\nreference to `mlx_destroy_display\nreference to `mlx_destroy_window\nreference to `mlx_init\nreference to `mlx_new_window\n-- sans -lX11\nundefined reference to symbol\nDSO missing from command line\n-- dans l'ordre\nOK",
      surligner: ['reference to `mlx_init', 'DSO missing from command line'],
      explication: `Les \`-l\` avant \`ouvre.o\`${N}: au moment où \`libmlx.a\` est lue, personne n'a encore demandé \`mlx_init\`, donc rien n'en est pris${N}; quand \`ouvre.o\` arrive, il est trop tard. Sans \`-lX11\`, le message est moins clair${N}: la MiniLibX appelle des fonctions de X11, l'éditeur de liens les trouve bien dans \`libX11.so.6\`, mais seulement parce que \`libXext\` en dépend, et il refuse de s'en servir tant qu'elle n'est pas nommée sur la ligne («${N}DSO missing from command line${N}», DSO pour bibliothèque partagée). La bonne ligne${N}: les \`.o\`, puis \`-lmlx\`, puis \`-lXext -lX11\`, avec \`-L\` vers le dossier de \`libmlx.a\`. La même règle vaut pour ta libft${N}: \`-lft\` après tes \`.o\`.`,
      verif: { commande: LIENS, attendu: "(?<![\\s\\S])-- les -l avant ouvre\\.o\\nreference to .mlx_destroy_display\\nreference to .mlx_destroy_window\\nreference to .mlx_init\\nreference to .mlx_new_window\\n-- sans -lX11\\nundefined reference to symbol\\nDSO missing from command line\\n-- dans l'ordre\\nOK\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'makefile', texte: 'La MiniLibX dans ton Makefile, sans relink' },
    {
      type: 'texte',
      texte: `La MiniLibX Linux a son propre Makefile, qui lance un script \`configure\`${N}: il cherche les en-têtes de X11, puis compile \`libmlx.a\` et un programme de test. Ton Makefile n'a pas à recompiler ses fichiers un par un${N}: il lance ce \`make\` dans son dossier, avec \`make -C\`, comme pour la libft. Mais que fait ce \`make\` quand \`libmlx.a\` est déjà à jour${N}? La commande copie la MiniLibX déjà compilée du banc (\`cp -a\` garde les dates), puis lance son \`make\`.`,
    },
    {
      type: 'prediction',
      id: 'make-mlx',
      terminal: 'bash',
      commande: MAKE_MLX,
      placeholder: 'configure repasse-t-il, et libmlx.a est-elle refaite',
      sortie: "./configure\nmake[1]: Nothing to be done for 'all'.\nmake[1]: Nothing to be done for 'all'.\nlibmlx.a : meme date",
      surligner: ['./configure', 'libmlx.a : meme date'],
      explication: `\`configure\` repasse **à chaque fois**${N}: la règle \`all\` de la MiniLibX dépend d'une cible qui n'est pas un fichier. Mais les deux \`make\` qu'il lance (la bibliothèque, puis le programme de test) n'ont rien à faire, et \`libmlx.a\` garde sa date. Ce qui compte pour le relink, c'est **ton** exécutable${N}: il ne doit être refait que si un de ses \`.o\`, ou \`libmlx.a\`, est plus récent que lui. Le bavardage de \`configure\` à chaque \`make\` n'est pas un relink${N}; tu peux le faire taire, mais sache l'expliquer.`,
      verif: { commande: MAKE_MLX, attendu: "(?<![\\s\\S])\\./configure\\nmake\\[1\\]: Nothing to be done for 'all'\\.\\nmake\\[1\\]: Nothing to be done for 'all'\\.\\nlibmlx\\.a : meme date\\s*(?![\\s\\S])" },
    },
    {
      type: 'texte',
      texte: `Le relink le plus courant vient d'ailleurs. Le Makefile suivant compile un \`hello\` d'une ligne, sans rapport avec so_long. Son exécutable dépend d'une règle \`lib\`, déclarée \`.PHONY\`, dont la recette tiendrait la place du \`make -C\` de la bibliothèque (ici, un simple \`echo\`). Il est lancé deux fois.`,
    },
    {
      type: 'prediction',
      id: 'relink-phony',
      terminal: 'bash',
      commande: RELINK,
      placeholder: 'Ce que le second make relance',
      sortie: '-- premier make\n(ici, make -C de la bibliotheque)\ncc -Wall -Wextra -Werror -c hello.c -o hello.o\ncc hello.o -o hello\n-- second make\n(ici, make -C de la bibliotheque)\ncc hello.o -o hello',
      surligner: ['cc hello.o -o hello'],
      explication: `Le second \`make\` ne recompile pas \`hello.o\`, mais il refait l'édition de liens${N}: c'est un relink. Une cible \`.PHONY\` est toujours à refaire, donc tout ce qui en dépend l'est aussi, même si la bibliothèque n'a pas bougé. Le principe à retenir${N}: ton exécutable dépend de **fichiers**, ses \`.o\` et \`libmlx.a\` (et \`libft.a\`), dont \`make\` peut comparer les dates${N}; c'est une règle dont la cible est le fichier \`libmlx.a\` qui lance \`make -C\`. Écrire ce Makefile fait partie du rendu${N}: la page ne le donne pas. Le test, lui, ne change pas${N}: \`make\`, puis \`make\` encore${N}; le second ne doit relancer ni \`cc\` ni \`ar\` pour ton projet.`,
      verif: { commande: RELINK, attendu: '(?<![\\s\\S])-- premier make\\n\\(ici, make -C de la bibliotheque\\)\\ncc -Wall -Wextra -Werror -c hello\\.c -o hello\\.o\\ncc hello\\.o -o hello\\n-- second make\\n\\(ici, make -C de la bibliotheque\\)\\ncc hello\\.o -o hello\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `La MiniLibX n'a pas de règle \`fclean\`${N}: \`make clean\` dans son dossier relance \`configure\` pour effacer ses objets. Ce que ton \`fclean\` doit faire de ses fichiers, et si tu rends ses sources ou utilises celle des postes, c'est à toi de le décider, puis de le défendre.`,
    },

    { type: 'titre', id: 'macos', texte: 'Linux et macOS' },
    {
      type: 'texte',
      texte: `Les deux archives macOS de la fiche ne sont pas la même bibliothèque que celle de Linux. Elles ne parlent pas à un serveur X mais aux frameworks d'Apple. D'après [42 Docs](https://harm-smits.github.io/42docs/libs/minilibx), on y lie avec \`-framework OpenGL -framework AppKit\` au lieu de \`-lXext -lX11\`, et la version \`mms\` est une bibliothèque dynamique, \`libmlx.dylib\`, qui doit se trouver à côté de l'exécutable.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `La MiniLibX macOS n'a **pas** été compilée ni lancée pour cette page${N}: ce paragraphe vient de 42 Docs, pas du banc. D'une version à l'autre, les codes des touches, le rôle du masque de \`mlx_hook\` et la présence de fonctions comme \`mlx_loop_end\`, \`mlx_destroy_display\` ou \`mlx_get_screen_size\` changent. Un so_long écrit sur un Mac se recompile et se reteste sur le poste où il sera corrigé, Makefile compris.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'trop-grande', texte: `Une fenêtre plus grande que l'écran` },
    {
      type: 'texte',
      texte: `L'écran de Xvfb fait 1280 × 1024. \`ouvre\` demande une fenêtre de 5000 × 4000. Pendant qu'il attend sa ligne, \`xdotool\` attend que la fenêtre \`essai\` existe, puis \`xwininfo\` lit sa taille et l'écrit dans un fichier${N}; l'\`echo\` final donne au programme la ligne qu'il attend.`,
    },
    {
      type: 'prediction',
      id: 'fenetre-5000',
      terminal: 'bash',
      commande: GRANDE,
      placeholder: 'mlx_new_window rend-elle NULL, et quelle taille lit xwininfo',
      sortie: 'mlx_init -> ok\nmlx_new_window -> ok\ntout est ferme\n  Width: 5000\n  Height: 4000',
      surligner: ['Width: 5000', 'Height: 4000'],
      explication: `La fenêtre s'ouvre, à la taille demandée, quatre fois plus large que l'écran. Rien, dans la MiniLibX, ne protège d'une carte trop grande${N}: elle déborde, et une partie devient injouable. \`mlx_get_screen_size\` existe dans la version Linux pour connaître la taille de l'écran. Que faire d'une carte trop grande, la refuser avec un message, la faire défiler, réduire les tuiles${N}: le sujet se tait, les trois se défendent. Sur un vrai bureau, le gestionnaire de fenêtres peut la recadrer${N}; ce n'est pas mesuré ici. La page [Images et tuiles](/comprendre/so_long/images-et-tuiles) y revient.`,
      verif: { commande: GRANDE, attendu: '(?<![\\s\\S])mlx_init -> ok\\nmlx_new_window -> ok\\ntout est ferme\\n\\s*Width: 5000\\n\\s*Height: 4000\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'taille-zero', texte: 'Une fenêtre de 0 pixel' },
    {
      type: 'texte',
      texte: `Une carte vide, ou mal lue, peut donner une largeur de 0. \`ouvre 0 0\` demande cette fenêtre. Les erreurs vont dans un fichier, dont on affiche les deux premières lignes.`,
    },
    {
      type: 'prediction',
      id: 'zero',
      terminal: 'bash',
      commande: ZERO,
      placeholder: `mlx_new_window rend-elle NULL${N}? Le programme affiche-t-il «${N}tout est ferme${N}»${N}?`,
      sortie: 'mlx_init -> ok\nexit 1\nX Error of failed request:  BadValue (integer parameter out of range for operation)\n  Major opcode of failed request:  1 (X_CreateWindow)',
      surligner: ['exit 1', 'BadValue'],
      explication: `Pas de \`NULL\`${N}: le serveur X refuse la fenêtre (\`BadValue\`), et le gestionnaire d'erreurs par défaut de Xlib **termine** le programme, avec le code 1, sans repasser par ton code. Ni «${N}mlx_new_window -> ...${N}», ni «${N}tout est ferme${N}»${N}: aucune libération n'a lieu, et aucun \`Error\\n\` n'est affiché. Tester le retour de \`mlx_new_window\` ne suffit donc pas${N}: une carte qui donnerait une fenêtre vide doit être refusée **avant** d'ouvrir quoi que ce soit.`,
      verif: { commande: ZERO, attendu: '(?<![\\s\\S])mlx_init -> ok\\nexit 1\\nX Error of failed request:\\s+BadValue[^\\n]*\\n\\s+Major opcode of failed request:\\s+1 \\(X_CreateWindow\\)\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ton-poste', texte: 'Sur ton poste' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Trouver sa MiniLibX', texte: `Sur un poste de l'école, cherche où sont \`mlx.h\` et \`libmlx.a\`${N}; sinon, clone le dépôt et lance \`make\` à sa racine. Note la version (date de l'archive ou commit)${N}: tu sauras dire en soutenance laquelle tu utilises.` },
        { titre: 'Regarder DISPLAY', texte: `\`echo $DISPLAY\` dans le terminal où tu lances ton programme. Vide${N}? \`mlx_init\` rendra \`NULL\`. Lance ensuite \`ouvre.c\` sans \`< /dev/null\`${N}: la fenêtre reste ouverte jusqu'à Entrée.` },
        { titre: 'Casser la ligne de compilation', texte: `Retire \`-I\`, puis \`-lXext\`, puis mets les \`-l\` avant ton \`.o\`. Lis chaque message en entier, et note celui qui te ferait perdre le plus de temps le jour où il arrive par surprise.` },
        { titre: 'Deux make de suite', texte: `Sur ton projet, \`make\`, puis \`make\` encore, puis \`touch\` sur un \`.c\` et \`make\`. Le second ne doit relancer aucune commande \`cc\` ni \`ar\` qui te concerne${N}; le troisième ne doit recompiler que ce fichier, puis lier.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Ton programme lancé en SSH, sans \`DISPLAY\`${N}: que rend \`mlx_init()\`${N}?`,
      options: [
        `Un pointeur valide${N}: la fenêtre s'ouvrira plus tard`,
        `\`NULL\`${N}: la connexion au serveur X échoue`,
        `Rien${N}: le programme est tué par une erreur X`,
      ],
      bonne: 1,
      explication: `«${N}If mlx_init() fails to set up the connection to the X server, it will return NULL${N}». Le serveur est désigné par \`DISPLAY\`${N}; sans elle, pas de connexion. Le programme doit tester ce retour.`,
      revoir: 'serveur-x',
    },
    {
      question: `Quelle ligne lie correctement \`main.o\` à la MiniLibX Linux${N}?`,
      options: [
        `\`cc -L mlx -lmlx -lXext -lX11 main.o -o so_long\``,
        `\`cc main.o -L mlx -lmlx -o so_long\``,
        `\`cc main.o -L mlx -lmlx -lXext -lX11 -o so_long\``,
      ],
      bonne: 2,
      explication: `Les bibliothèques viennent après les objets qui en ont besoin, et la MiniLibX a besoin de \`-lXext\` et de \`-lX11\`, après elle.`,
      revoir: 'compiler',
    },
    {
      question: `\`$(NAME)\` dépend d'une règle \`.PHONY\` qui lance \`make -C\` dans le dossier de la MiniLibX. Que fait un second \`make\`${N}?`,
      options: [
        `Rien${N}: \`libmlx.a\` est à jour`,
        `Il refait l'édition de liens de ton exécutable${N}: c'est un relink`,
        `Il recompile toute la MiniLibX`,
      ],
      bonne: 1,
      explication: `Une cible \`.PHONY\` est toujours à refaire, donc ton exécutable aussi. \`libmlx.a\` garde pourtant sa date${N}: c'est d'elle, un fichier, que ton exécutable doit dépendre.`,
      revoir: 'makefile',
    },
    {
      question: `\`mlx_new_window(mlx, 5000, 4000, "t")\` sur un écran de 1280 × 1024${N}?`,
      options: [
        `Une fenêtre de 5000 × 4000 s'ouvre`,
        `\`NULL\``,
        `Une fenêtre réduite à 1280 × 1024`,
      ],
      bonne: 0,
      explication: `Rien ne limite la taille d'une fenêtre. Une carte trop grande donne une fenêtre qui déborde${N}: c'est à ton programme de décider quoi en faire.`,
      revoir: 'ouvrir',
    },
  ],
  defi: `Ton correcteur te demande d'afficher le nombre de mouvements dans le titre de la fenêtre, ou de changer la taille de tes tuiles. Fais l'une des deux, sans IA. Pour le titre${N}: la MiniLibX a-t-elle une fonction pour le changer, ou faut-il recréer quelque chose${N}? Pour les tuiles${N}: après ta modification, combien de fichiers ton \`make\` recompile-t-il, et un second \`make\` reste-t-il muet${N}?`,
  precedent: { slug: 'chemin-valide', titre: `Chemin valide${N}: parcourir une grille` },
  suivant: { slug: 'images-et-tuiles', titre: 'Images et tuiles' },
}
