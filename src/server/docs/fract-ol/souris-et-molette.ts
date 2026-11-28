// Page « La souris et la molette » : matiere dans docs/ressources/fract-ol-carte.md, concept 8, §2.3 (lignes molette, coordonnees, masque 0,
// mlx_mouse_get_pos, prototype, macOS), §5.A.2 a 5.A.4 et annexe A (souris.c, type.c, t1.sh).
// Les sorties sont celles de l'image amd64 du banc so_long, partage (gcc 11.4, MiniLibX Linux f07d00f, xdotool 3.20160805) ; chaque `verif` est rejouee
// par `bash --posix -c` (npm run docs:verifier). Les `verif` graphiques lancent Xvfb, mettent un timeout sur le programme et sur xdotool, et tuent Xvfb.
// Synchronisation (reprise de so_long evenements-et-boucle) : `pret` attend que xwininfo -events montre KeyRelease SANS Exposure, donc le masque
// recalcule par mlx_loop, avant d'envoyer quoi que ce soit. Puis UN seul xdotool trouve la fenetre par son nom (search --sync) et enchaine deplacements,
// clics et ESC sur la meme connexion, donc dans l'ordre : aucun sleep entre deux clics, aucun identifiant de fenetre dans la sortie.
// Bornes (relecture, Important 2) : xdpyinfo 3 s, pret 5 s, programme timeout 8, xdotool timeout 5, et le programme tue si pret ou joue echoue :
// pire cas mesure Xvfb absent sous les 20 s du verificateur. MASQUES lance deux programmes : timeout 6 chacun, pire cas ~ 3 + 2 x 6 + compilation < 17 s.
// Le prototype selon la version de la MiniLibX (archive de l'intra 7dc53a4 en `int (*)()`) est explique dans so_long evenements-et-boucle : renvoi.
// mlx_mouse_get_pos : signature lue dans le mlx.h du banc ; macOS lue dans la source par la carte, ni compilee ni lancee (dit dans la page).
// Regle anti-corrige (carte §5) : un seul programme jouet, qui AFFICHE le bouton et les coordonnees recus et sort sur ESC. Aucun gestionnaire de zoom,
// aucune borne modifiee a partir du bouton, aucune formule du zoom vers la souris (bonus) : la page pose seulement la question du point immobile.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const exacte = (sortie: string) => `(?<![\\s\\S])${sortie.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(?![\\s\\S])`

const SOURIS_C = `cat > souris.c <<'EOF'
#include <mlx.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* ./souris mouse | hook0 | hook4 | relache : affiche ce que recoit
   un hook de souris. ESC termine la boucle. Rien a voir avec fract-ol. */
typedef struct s_app
{
	void	*mlx;
	void	*win;
}	t_app;

static int	appui(int bouton, int x, int y, void *param)
{
	t_app	*a;
	int		px;
	int		py;

	a = param;
	printf("ButtonPress   : bouton %d, x %d, y %d\\n", bouton, x, y);
	if (bouton == 1)
	{
		mlx_mouse_get_pos(a->mlx, a->win, &px, &py);
		printf("mlx_mouse_get_pos : x %d, y %d\\n", px, py);
	}
	return (0);
}

static int	relache(int bouton, int x, int y, void *param)
{
	(void)param;
	printf("ButtonRelease : bouton %d, x %d, y %d\\n", bouton, x, y);
	return (0);
}

static int	touche(int keysym, void *param)
{
	if (keysym == 65307)
	{
		printf("ESC : mlx_loop_end\\n");
		mlx_loop_end(((t_app *)param)->mlx);
	}
	return (0);
}

int	main(int ac, char **av)
{
	t_app	a;

	setbuf(stdout, NULL);
	if (ac != 2)
		return (2);
	a.mlx = mlx_init();
	if (!a.mlx)
		return (1);
	a.win = mlx_new_window(a.mlx, 400, 300, "souris");
	if (!a.win)
		return (mlx_destroy_display(a.mlx), free(a.mlx), 1);
	if (strcmp(av[1], "mouse") == 0 || strcmp(av[1], "relache") == 0)
		mlx_mouse_hook(a.win, appui, &a);
	else if (strcmp(av[1], "hook0") == 0)
		mlx_hook(a.win, 4, 0, appui, &a);
	else if (strcmp(av[1], "hook4") == 0)
		mlx_hook(a.win, 4, 1L << 2, appui, &a);
	if (strcmp(av[1], "relache") == 0)
		mlx_hook(a.win, 5, 1L << 3, relache, &a);
	mlx_key_hook(a.win, touche, &a);
	mlx_loop(a.mlx);
	mlx_destroy_window(a.mlx, a.win);
	mlx_destroy_display(a.mlx);
	free(a.mlx);
	printf("mlx_loop a rendu la main\\n");
	return (0);
}
EOF`

const PREPARE = `cd "$(mktemp -d)" && ${SOURIS_C}
cc -Wall -Wextra -Werror souris.c -I/opt/minilibx-linux -L/opt/minilibx-linux -lmlx -lXext -lX11 -o souris || exit 1
Xvfb :9 -screen 0 1280x1024x24 2>/dev/null & x=$!; export DISPLAY=:9
for k in $(seq 10); do xdpyinfo >/dev/null 2>&1 && break; sleep 0.3; done
pret() { k=0; while [ $k -lt 20 ]; do
  e=$(xwininfo -events -name souris 2>/dev/null | awk '/Someone wants/{f=1;next} /Do not/{f=0} f{print "masque : " $1}')
  case $e in *KeyRelease*) case $e in *Exposure*) ;; *) echo "$e"; return 0 ;; esac ;; esac
  k=$((k+1)); sleep 0.25; done; return 1; }
joue() { timeout 5 xdotool search --sync --name '^souris$' \\
  mousemove --window %1 100 50 click 4 click 5 \\
  mousemove --window %1 300 250 click 4 click 1 click 6 click 7 \\
  windowfocus --sync %1 key Escape >/dev/null; }`

const MOUSE = `${PREPARE}
timeout 8 ./souris mouse & p=$!
pret && joue || kill $p
wait $p; echo "exit $?"
kill $x`

const MOUSE_SORTIE = `masque : KeyRelease
masque : ButtonPress
ButtonPress   : bouton 4, x 100, y 50
ButtonPress   : bouton 5, x 100, y 50
ButtonPress   : bouton 4, x 300, y 250
ButtonPress   : bouton 1, x 300, y 250
mlx_mouse_get_pos : x 300, y 250
ButtonPress   : bouton 6, x 300, y 250
ButtonPress   : bouton 7, x 300, y 250
ESC : mlx_loop_end
mlx_loop a rendu la main
exit 0`

const MASQUES = `${PREPARE}
for m in hook0 hook4; do
  echo "-- $m"
  timeout 6 ./souris $m & p=$!
  pret && joue || { kill $p; wait $p; break; }
  wait $p; echo "exit $?"
done
kill $x`

const MASQUES_SORTIE = `-- hook0
masque : KeyRelease
ESC : mlx_loop_end
mlx_loop a rendu la main
exit 0
-- hook4
masque : KeyRelease
masque : ButtonPress
ButtonPress   : bouton 4, x 100, y 50
ButtonPress   : bouton 5, x 100, y 50
ButtonPress   : bouton 4, x 300, y 250
ButtonPress   : bouton 1, x 300, y 250
mlx_mouse_get_pos : x 300, y 250
ButtonPress   : bouton 6, x 300, y 250
ButtonPress   : bouton 7, x 300, y 250
ESC : mlx_loop_end
mlx_loop a rendu la main
exit 0`

const RELACHE = `${PREPARE}
timeout 8 ./souris relache & p=$!
pret && joue || kill $p
wait $p; echo "exit $?"
kill $x`

const RELACHE_SORTIE = `masque : KeyRelease
masque : ButtonPress
masque : ButtonRelease
ButtonPress   : bouton 4, x 100, y 50
ButtonRelease : bouton 4, x 100, y 50
ButtonPress   : bouton 5, x 100, y 50
ButtonRelease : bouton 5, x 100, y 50
ButtonPress   : bouton 4, x 300, y 250
ButtonRelease : bouton 4, x 300, y 250
ButtonPress   : bouton 1, x 300, y 250
mlx_mouse_get_pos : x 300, y 250
ButtonRelease : bouton 1, x 300, y 250
ButtonPress   : bouton 6, x 300, y 250
ButtonRelease : bouton 6, x 300, y 250
ButtonPress   : bouton 7, x 300, y 250
ButtonRelease : bouton 7, x 300, y 250
ESC : mlx_loop_end
mlx_loop a rendu la main
exit 0`

const GET_POS = `grep -nE 'mlx_mouse_(hook|get_pos)' /opt/minilibx-linux/mlx.h`

const GET_POS_SORTIE = `84:int	mlx_mouse_hook (void *win_ptr, int (*funct_ptr)(int button,int x,int y,void *param), void *param);
132:int	mlx_mouse_get_pos(void *mlx_ptr, void *win_ptr, int *x, int *y);`

const TYPE = `cd "$(mktemp -d)" && cat > type.c <<'EOF'
#include <mlx.h>

/* Un hook de souris qui prend directement un pointeur de structure. */
typedef struct s_app
{
	void	*mlx;
}	t_app;

static int	molette(int bouton, int x, int y, t_app *a)
{
	(void)bouton;
	(void)x;
	(void)y;
	(void)a;
	return (0);
}

int	brancher(void *win, t_app *a)
{
	return (mlx_mouse_hook(win, molette, a));
}
EOF
cc -Wall -Wextra -Werror -c type.c -I/opt/minilibx-linux 2>&1 | grep -oE "(error|note): [^[]*" | sed 's/ *$//'`

const TYPE_SORTIE = `error: passing argument 2 of 'mlx_mouse_hook' from incompatible pointer type
note: expected 'int (*)(int,  int,  int,  void *)' but argument is of type 'int (*)(int,  int,  int,  t_app *)' {aka 'int (*)(int,  int,  int,  struct s_app *)'}`

export const sourisEtMolette: DocsPage = {
  projet: 'fract-ol',
  slug: 'souris-et-molette',
  titre: 'La souris et la molette',
  intro: `Après cette page, tu sauras ce que ta fonction reçoit quand la molette tourne (un numéro de bouton et une position dans la fenêtre), pourquoi un \`mlx_hook\` avec le masque 0 ne reçoit rien sous Linux, pourquoi un cran donne deux événements, et ce que vaut \`mlx_mouse_get_pos\` selon le système. Ce que ton programme fait d'un cran reste ton travail.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'du-pixel-au-plan', titre: 'Du pixel au plan complexe' },
  mans: ['man ./man/man3/mlx_loop.3'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet demande' },
    {
      type: 'texte',
      texte: `Le chapitre VI.1, mot pour mot${N}: «${N}The mouse wheel allows zooming in and out almost infinitely (within the computer's limits).${N}» C'est tout ce que le sujet dit de la souris dans la partie obligatoire. La fiche de correction (pas le sujet) ajoute${N}: «${N}There is a visual change when using the mouse wheel (even if wrong, this part is about checking the event management only).${N}» Le correcteur vérifie d'abord que l'événement arrive et qu'il change quelque chose à l'écran.`,
    },
    {
      type: 'texte',
      texte: `La boucle d'événements, les hooks, le \`param\` et \`xdotool\` sont expliqués dans so_long, sur le clavier${N}: [Événements et boucle](/comprendre/so_long/evenements-et-boucle). Cette page ne les reprend pas${N}; elle regarde ce qui change avec la souris, sur un programme jouet, \`souris.c\`, qui **affiche** ce que reçoit son hook de souris, et rien d'autre. ESC le fait sortir de la boucle.`,
    },

    { type: 'titre', id: 'boutons', texte: 'La molette, ce sont des boutons' },
    {
      type: 'texte',
      texte: `\`mlx_mouse_hook(win, f, param)\` branche \`f\` sur la souris. La man page \`mlx_loop.3\` donne la forme de \`f\`, «${N}mouse_hook(int button,int x,int y,void *param);${N}», et ce que veulent dire les arguments${N}: «${N}(x, y) are the coordinates of the mouse click in the window, and button tells you which mouse button was pressed.${N}» Elle parle de clic et de bouton, jamais de molette. Au banc, \`xdotool\` joue la souris${N}: il place le pointeur en (100, 50) dans la fenêtre, tourne la molette d'un cran vers le haut (\`click 4\`), d'un cran vers le bas (\`click 5\`), déplace le pointeur en (300, 250), un cran vers le haut, un clic gauche (\`click 1\`), puis la molette horizontale (\`click 6\`, \`click 7\`), et enfin ESC. Au clic gauche, le hook appelle aussi \`mlx_mouse_get_pos\`. Prédis chaque ligne.`,
    },
    {
      type: 'prediction',
      id: 'mouse-hook',
      terminal: 'bash',
      commande: MOUSE,
      placeholder: 'Le bouton et la position reçus pour chaque cran et pour le clic',
      sortie: MOUSE_SORTIE,
      surligner: ['bouton 4, x 100, y 50', 'bouton 5, x 100, y 50'],
      explication: `Sous X11, la molette n'est pas un axe${N}: chaque cran est un **clic** complet d'un bouton. Vers le haut, le bouton **4**${N}; vers le bas, le **5**${N}; à l'horizontale, **6** et **7**. Le clic gauche est le 1 (le milieu 2, le droit 3). Ta fonction est appelée **une fois par cran**, avec la position du pointeur à ce moment-là${N}: un cran n'a ni vitesse ni amplitude, c'est à toi de décider de combien il zoome. Les deux lignes \`masque :\` sont ce que la fenêtre demande au serveur une fois la boucle lancée${N}: les relâchements de touche (\`mlx_key_hook\`, pour ESC) et les appuis de bouton (\`mlx_mouse_hook\`).`,
      verif: { commande: MOUSE, attendu: exacte(MOUSE_SORTIE) },
    },

    { type: 'titre', id: 'coordonnees', texte: 'Une position dans la fenêtre' },
    {
      type: 'texte',
      texte: `\`x\` et \`y\` sont des entiers comptés dans la **fenêtre**, origine en haut à gauche, \`y\` vers le bas${N}: le repère des pixels de [Du pixel au plan complexe](/comprendre/fract-ol/du-pixel-au-plan). Un cran reçu avec \`y = 0\` a eu lieu sur la ligne du **haut** de la fenêtre. Pour savoir quel nombre complexe est sous le pointeur, c'est le même changement de repère que pour un pixel, avec le même \`y\` à retourner.`,
    },
    {
      type: 'texte',
      texte: `Ce que fait ton hook d'un cran tient en une idée${N}: changer le rectangle du plan que montre la fenêtre (la section «${N}Zoomer, c'est changer le rectangle${N}» de [Du pixel au plan complexe](/comprendre/fract-ol/du-pixel-au-plan)), puis faire recalculer l'image ([Image et rendu](/comprendre/fract-ol/image-et-rendu)). Le sujet ne dit pas autour de quel point zoomer. Un zoom qui suit la souris est dans le **bonus**, mot pour mot «${N}The zoom follows the actual mouse position.${N}»${N}: pour la partie obligatoire, un point fixe comme le centre de l'image suffit. Si tu vises le bonus, pose-toi la question avant d'écrire une ligne${N}: quand la molette tourne, quel point de l'image doit rester immobile${N}? La suite est dans [Bonus](/comprendre/fract-ol/bonus).`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Le **sens** n'est fixé nulle part${N}: ni le sujet ni X11 ne disent que le bouton 4 zoome en avant. Au banc, \`click 4\` est un cran vers le haut. Un bureau réglé en «${N}défilement naturel${N}» peut inverser 4 et 5 (à vérifier sur un poste 42${N}: ce n'est pas mesuré ici). Choisis, et sache dire ton choix en soutenance${N}: la fiche accepte un changement «${N}even if wrong${N}» pour cette case.`,
    },

    { type: 'titre', id: 'masque', texte: 'mlx_hook et le masque 0' },
    {
      type: 'texte',
      texte: `\`mlx_mouse_hook\` est un raccourci. La forme générale est \`mlx_hook(win, 4, masque, f, param)\`${N}: l'événement 4 est \`ButtonPress\`, et le masque qui le demande au serveur est \`ButtonPressMask\`, \`1L << 2\` dans \`X.h\`. Pourquoi le masque compte sous Linux, et pourquoi [42 Docs](https://harm-smits.github.io/42docs/libs/minilibx/events.html) conseille de le laisser à 0 (écrit pour macOS), c'est la section «${N}mlx_hook, son numéro et son masque${N}» de [Événements et boucle](/comprendre/so_long/evenements-et-boucle), sur les touches. Le programme jouet passe en mode \`hook0\` (\`mlx_hook(win, 4, 0, …)\`), puis en mode \`hook4\` (\`mlx_hook(win, 4, 1L << 2, …)\`). Mêmes envois que plus haut${N}: que reçoit le hook avec le masque 0, puis avec \`1L << 2\`${N}?`,
    },
    {
      type: 'prediction',
      id: 'masque-0',
      terminal: 'bash',
      commande: MASQUES,
      placeholder: 'Ce que reçoit le hook avec le masque 0, puis avec 1L << 2',
      sortie: MASQUES_SORTIE,
      surligner: ['-- hook0', 'masque : ButtonPress'],
      explication: `Avec le masque 0, **aucune** ligne \`ButtonPress\`${N}: trois crans verticaux, deux horizontaux et un clic perdus, et la fenêtre ne demande que les relâchements de touche (ESC passe, lui, par \`mlx_key_hook\`). Avec \`1L << 2\`, la sortie est celle de \`mlx_mouse_hook\`, ligne pour ligne${N}: \`mlx_mouse_hook(win, f, param)\` et \`mlx_hook(win, 4, 1L << 2, f, param)\` font la même chose. Une molette «${N}muette${N}» sous Linux, alors que le hook est bien branché, c'est d'abord ce masque qu'il faut regarder.`,
      verif: { commande: MASQUES, attendu: exacte(MASQUES_SORTIE) },
    },

    { type: 'titre', id: 'relachement', texte: 'Un cran, deux événements' },
    {
      type: 'texte',
      texte: `Un cran est un clic${N}: un appui **et** un relâchement. Le relâchement est l'événement 5, \`ButtonRelease\`, masque \`ButtonReleaseMask\` (\`1L << 3\`). En mode \`relache\`, le programme jouet garde \`mlx_mouse_hook\` et ajoute un second hook, \`mlx_hook(win, 5, 1L << 3, relache, &a)\`. Mêmes envois${N}: combien de lignes par cran${N}?`,
    },
    {
      type: 'prediction',
      id: 'appui-relache',
      terminal: 'bash',
      commande: RELACHE,
      placeholder: 'Les lignes reçues pour un cran, avec un hook sur l\'appui et un sur le relâchement',
      sortie: RELACHE_SORTIE,
      surligner: ['ButtonRelease : bouton 4, x 100, y 50'],
      explication: `Chaque cran donne \`ButtonPress\` **puis** \`ButtonRelease\` du même bouton, à la même position. Si les deux hooks font la même chose d'un cran, ton image change deux fois par cran${N}; si ton hook ne regarde pas le numéro du bouton, un clic gauche, ou un cran horizontal, fait comme la molette. Les deux se voient vite en soutenance. Branche un seul événement, et décide ce que fait chaque bouton, y compris ceux que tu ignores.`,
      verif: { commande: RELACHE, attendu: exacte(RELACHE_SORTIE) },
    },

    { type: 'titre', id: 'get-pos', texte: 'mlx_mouse_get_pos, selon le système' },
    {
      type: 'texte',
      texte: `Au clic gauche, le programme jouet demande la position du pointeur avec \`mlx_mouse_get_pos\`, et retrouve (300, 250), ce que le hook avait déjà reçu. Cette fonction n'a pas de man page${N}: sa signature est dans \`mlx.h\`. La commande la cherche dans celui du banc (MiniLibX Linux, dépôt GitHub), à côté de celle de \`mlx_mouse_hook\`. Combien d'arguments${N}?`,
    },
    {
      type: 'prediction',
      id: 'get-pos-signature',
      terminal: 'bash',
      commande: GET_POS,
      placeholder: 'Les arguments de mlx_mouse_get_pos sous Linux',
      sortie: GET_POS_SORTIE,
      surligner: ['mlx_mouse_get_pos(void *mlx_ptr, void *win_ptr, int *x, int *y)'],
      explication: `Quatre${N}: la connexion \`mlx\`, la fenêtre, et deux adresses d'\`int\` où la fonction écrit la position, dans le même repère que le hook. Dans les sources des MiniLibX macOS (\`minilibx_opengl\` et \`minilibx_mms\`), elle n'a **pas** l'argument \`mlx\`${N}: \`mlx_mouse_get_pos(win, &x, &y)\` (lu dans la source, ni compilé ni lancé ici). Un appel recopié d'un projet écrit sur Mac ne compile donc pas sous Linux. Dans le hook de la molette, tu n'en as pas besoin${N}: \`x\` et \`y\` sont déjà là. Elle sert ailleurs, dans un hook de touche par exemple, qui ne reçoit pas de position.`,
      verif: { commande: GET_POS, attendu: exacte(GET_POS_SORTIE) },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `macOS n'est pas vérifié sur cette page. D'après leurs sources, les deux MiniLibX macOS rendent aussi les boutons 4 à 7 pour la molette. \`minilibx_opengl\` retourne \`y\` pour qu'il compte depuis le haut${N}; \`minilibx_mms\` semble passer la position de Cocoa telle quelle, dont l'origine est en **bas** à gauche${N}: le \`y\` reçu y compterait depuis le bas (déduit de la source, non lancé). Si tu développes sur Mac, vérifie au cluster ce que reçoit ton hook en haut de la fenêtre.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'prototype', texte: 'Un hook qui prend ta structure' },
    {
      type: 'texte',
      texte: `Puisque \`param\` est l'adresse de ta structure, pourquoi ne pas écrire \`molette(int bouton, int x, int y, t_app *a)\`${N}? \`type.c\` le fait, et compile avec les flags de l'école contre le \`mlx.h\` du banc. Prédis le message.`,
    },
    {
      type: 'prediction',
      id: 'prototype-mouse-hook',
      terminal: 'bash',
      commande: TYPE,
      placeholder: 'Le compilateur accepte-t-il ce hook, et sinon quel type attend-il',
      sortie: TYPE_SORTIE,
      surligner: ["expected 'int (*)(int,  int,  int,  void *)'"],
      explication: `Refusé${N}: le \`mlx.h\` du banc attend exactement \`int (*)(int, int, int, void *)\`, et \`-Werror\` fait de l'avertissement une erreur. Ce n'est vrai que de cette version${N}: l'archive \`minilibx-linux.tgz\` de l'intra, plus ancienne, déclare les hooks en \`int (*)()\`, et le même fichier y compile sans un mot. C'est le même écart que pour \`mlx_key_hook\`, expliqué dans la section «${N}Un hook qui prend ta structure${N}» de [Événements et boucle](/comprendre/so_long/evenements-et-boucle). Écrire \`void *param\` et convertir dans la fonction marche avec les deux versions.`,
      verif: { commande: TYPE, attendu: exacte(TYPE_SORTIE) },
    },

    { type: 'titre', id: 'ton-poste', texte: 'Sur ton poste' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Le sens de ta molette', texte: `Lance \`./souris mouse\` au cluster et tourne la molette **vers toi**. Bouton 4 ou 5${N}? Compare avec un camarade dont le bureau est réglé autrement, puis décide quel bouton zoome en avant dans ton fract-ol.` },
        { titre: 'Le pavé tactile', texte: `Sur un portable, fais défiler à deux doigts au-dessus de la fenêtre, verticalement puis horizontalement. Combien de lignes pour un geste, et quels boutons${N}? Ce n'est pas mesuré ici${N}: ton programme ne doit pas supposer un cran par geste.` },
        { titre: 'Les bords', texte: `Tourne la molette avec le pointeur dans chaque coin de la fenêtre. Note les \`x\` et \`y\` reçus${N}: le plus grand \`x\` vaut-il la largeur, ou la largeur moins 1${N}?` },
        { titre: 'Le masque à zéro', texte: `Dans ton propre code, remplace \`mlx_mouse_hook\` par \`mlx_hook\` avec le masque 0, constate que la molette ne fait plus rien, puis remets \`1L << 2\` et explique la différence à voix haute, comme en soutenance.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Sous Linux, quel bouton reçoit le hook de souris pour un cran de molette vers le haut${N}?`,
      options: ['1', '3', '4', '5'],
      bonne: 2,
      explication: `La molette est faite de boutons${N}: 4 vers le haut, 5 vers le bas, 6 et 7 à l'horizontale. 1 est le clic gauche, 3 le clic droit.`,
      revoir: 'boutons',
    },
    {
      question: `\`mlx_hook(win, 4, 0, f, param)\`${N}: quand \`f\` est-elle appelée sous Linux${N}?`,
      options: [`À chaque cran de molette`, `Jamais${N}: avec le masque 0, la fenêtre ne demande pas les appuis de bouton`, `Au relâchement du bouton`, `Seulement au clic gauche`],
      bonne: 1,
      explication: `Le masque dit au serveur ce que la fenêtre veut recevoir. Il faut \`1L << 2\` (\`ButtonPressMask\`), ou \`mlx_mouse_hook\`, qui le met pour toi.`,
      revoir: 'masque',
    },
    {
      question: `Le hook de souris reçoit \`y = 0\`. Où est le pointeur${N}?`,
      options: [`Sur la ligne du haut de la fenêtre`, `Sur la ligne du bas de la fenêtre`, `Sur l'axe réel du plan`, `Hors de la fenêtre`],
      bonne: 0,
      explication: `Le repère de la fenêtre a son origine en haut à gauche, \`y\` vers le bas, comme les pixels. L'axe imaginaire monte${N}: il faut retourner \`y\` pour passer au plan.`,
      revoir: 'coordonnees',
    },
    {
      question: `Un hook sur \`ButtonPress\` et un autre sur \`ButtonRelease\`${N}: combien d'appels pour un cran de molette${N}?`,
      options: ['Un', 'Deux', 'Aucun', 'Ça dépend de la vitesse du cran'],
      bonne: 1,
      explication: `Un cran est un clic complet${N}: un appui puis un relâchement du même bouton, à la même position.`,
      revoir: 'relachement',
    },
    {
      question: `Sous Linux (MiniLibX du dépôt GitHub), quelle est la signature de \`mlx_mouse_get_pos\`${N}?`,
      options: ['mlx_mouse_get_pos(win, &x, &y)', 'mlx_mouse_get_pos(mlx, win, &x, &y)', 'mlx_mouse_get_pos(mlx, &x, &y)', 'Elle n\'existe pas sous Linux'],
      bonne: 1,
      explication: `Quatre arguments, d'après le \`mlx.h\` du banc. La forme à trois arguments, sans \`mlx\`, est celle des MiniLibX macOS, d'après leurs sources (non vérifié ici).`,
      revoir: 'get-pos',
    },
  ],
  defi: `Ton correcteur te demande d'inverser le sens du zoom, ou de faire que le clic droit remette la vue de départ. Fais l'une des deux dans ton fract-ol, sans IA. Pour le sens${N}: combien de lignes as-tu touchées, et pourquoi pas une seule${N}? Pour le clic droit${N}: quel numéro de bouton reçoit ton hook, et où gardes-tu ce qu'est «${N}la vue de départ${N}»${N}?`,
  precedent: { slug: 'precision-des-double', titre: 'Précision des double' },
  suivant: { slug: 'image-et-rendu', titre: 'Image et rendu' },
}
