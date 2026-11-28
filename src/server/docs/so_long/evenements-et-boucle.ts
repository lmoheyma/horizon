// Page « Événements et boucle » : matiere dans docs/ressources/so_long-carte.md, concept 8, §2.3 (mlx_key_hook au relachement, masque, keysyms, croix,
// mlx_loop_end, fenetre detruite sans mlx_loop_end, prototype de mlx_key_hook), §5.A.3, §5.A.5, §5.A.6, §5.B.8 et annexe A (touches.c, croix.c, boucle.c, t1.sh, t2.sh).
// Les sorties sont celles de l'image amd64 du banc so_long (gcc 11.4, MiniLibX Linux f07d00f, xdotool 3.20160805) ; chaque `verif` est rejouee par
// `bash --posix -c` (npm run docs:verifier). Les `verif` graphiques lancent Xvfb, mettent un timeout sur chaque programme et sur xdotool, et tuent Xvfb.
// Synchronisation : mlx_new_window demande tous les evenements (0xFFFFFF) et mlx_loop recalcule le masque a son debut ; `pret` attend que xwininfo -events
// montre KeyRelease SANS Exposure, donc le masque de mlx_loop, avant de taper (sinon un KeyPress tape trop tot serait servi meme avec le masque 0).
// La croix : xdotool 3.20160805 n'a ni windowquit ni windowclose ; croix.c envoie le ClientMessage WM_PROTOCOLS / WM_DELETE_WINDOW d'un gestionnaire de
// fenetres, puis XSync. L'identifiant de fenetre reste dans la commande, jamais dans la sortie ; les sorties du programme passent par un fichier quand
// deux processus ecrivent. Sans hook 17, un Escape envoye apres la croix prouve que la croix a ete traitee et ignoree (evenements servis dans l'ordre).
// Le cas « detruit » : 3 s apres ESC, la commande tue le programme encore vivant (exit 143, SIGTERM) ; le timeout 10 n'est qu'un filet, sous les 20 s du verificateur. La verif exige
// la ligne ESC avant, pour ne pas passer a vide. Le loop_hook qui debloque : lu dans
// mlx_loop.c et teste par la carte (t2.sh), pas rejoue ici. AZERTY deduit (§5.A.5), MiniLibX macOS non verifiee (§5.A.6).
// Regle anti-corrigé (carte §5) : un seul programme, qui affiche les touches recues et sort sur ESC ou la croix. Aucun joueur, aucune grille, aucune
// correspondance touche -> direction, aucun compteur : le compteur de mouvements est explique en idee, sans code.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const TOUCHES_C = `cat > touches.c <<'EOF'
#include <mlx.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* ./touches masque [sans17 | detruit] : affiche les touches recues.
   ESC et la croix terminent la boucle. Rien a voir avec so_long. */
typedef struct s_app
{
	void	*mlx;
	void	*win;
	int		detruit;
}	t_app;

static int	appui(int keysym, void *param)
{
	(void)param;
	printf("KeyPress   (mlx_hook 2)   : %d\\n", keysym);
	return (0);
}

static int	relache(int keysym, void *param)
{
	t_app	*a;

	a = param;
	printf("KeyRelease (mlx_key_hook) : %d\\n", keysym);
	if (keysym == 65307 && a->detruit && a->win)
	{
		mlx_destroy_window(a->mlx, a->win);
		a->win = NULL;
		printf("ESC : fenetre detruite, sans mlx_loop_end\\n");
	}
	else if (keysym == 65307)
	{
		printf("ESC : mlx_loop_end\\n");
		mlx_loop_end(a->mlx);
	}
	return (0);
}

static int	croix(void *param)
{
	printf("evenement 17 : mlx_loop_end\\n");
	mlx_loop_end(((t_app *)param)->mlx);
	return (0);
}

int	main(int ac, char **av)
{
	t_app	a;

	setbuf(stdout, NULL);
	if (ac < 2)
		return (2);
	a.detruit = (ac > 2 && strcmp(av[2], "detruit") == 0);
	a.mlx = mlx_init();
	if (!a.mlx)
		return (1);
	a.win = mlx_new_window(a.mlx, 200, 100, "touches");
	if (!a.win)
		return (mlx_destroy_display(a.mlx), free(a.mlx), 1);
	mlx_key_hook(a.win, relache, &a);
	mlx_hook(a.win, 2, atoi(av[1]), appui, &a);
	if (ac < 3 || strcmp(av[2], "sans17") != 0)
		mlx_hook(a.win, 17, 0, croix, &a);
	mlx_loop(a.mlx);
	printf("mlx_loop a rendu la main\\n");
	if (a.win)
		mlx_destroy_window(a.mlx, a.win);
	mlx_destroy_display(a.mlx);
	free(a.mlx);
	return (0);
}
EOF`

const CROIX_C = `cat > croix.c <<'EOF'
#include <X11/Xlib.h>
#include <stdlib.h>
#include <string.h>

/* ./croix id : envoie a la fenetre ce qu'envoie un gestionnaire de
   fenetres quand on clique sur la croix (WM_DELETE_WINDOW). */
int	main(int ac, char **av)
{
	Display	*d;
	XEvent	ev;

	if (ac != 2 || !(d = XOpenDisplay(NULL)))
		return (1);
	memset(&ev, 0, sizeof(ev));
	ev.xclient.type = ClientMessage;
	ev.xclient.window = strtoul(av[1], NULL, 0);
	ev.xclient.message_type = XInternAtom(d, "WM_PROTOCOLS", False);
	ev.xclient.format = 32;
	ev.xclient.data.l[0] = XInternAtom(d, "WM_DELETE_WINDOW", False);
	ev.xclient.data.l[1] = CurrentTime;
	XSendEvent(d, ev.xclient.window, False, NoEventMask, &ev);
	XSync(d, False);
	XCloseDisplay(d);
	return (0);
}
EOF`

const CC = 'cc -Wall -Wextra -Werror touches.c -I/opt/minilibx-linux -L/opt/minilibx-linux -lmlx -lXext -lX11 -o touches || exit 1'

const XVFB = `Xvfb :9 -screen 0 1280x1024x24 2>/dev/null & x=$!; export DISPLAY=:9
for k in 1 2 3 4 5 6 7 8 9 10; do xdpyinfo >/dev/null 2>&1 && break; sleep 0.5; done
pret() { k=0; while [ $k -lt 60 ]; do
  e=$(xwininfo -events -name touches 2>/dev/null | awk '/Someone wants/{f=1;next} /Do not/{f=0} f{print "masque : " $1}')
  case $e in *KeyRelease*) case $e in *Exposure*) ;; *) echo "$e"; return 0 ;; esac ;; esac
  k=$((k+1)); sleep 0.25; done; return 1; }
tape() { timeout 10 xdotool search --name '^touches$' windowfocus --sync key --delay 50 "$@" >/dev/null; }`

const MASQUE_0 = `cd "$(mktemp -d)" && ${TOUCHES_C}
${CC}
${XVFB}
timeout 10 ./touches 0 & p=$!
pret && tape w a s d Left Up Right Down Escape
wait $p; echo "exit $?"
kill $x`

const MASQUE_1 = `cd "$(mktemp -d)" && ${TOUCHES_C}
${CC}
${XVFB}
timeout 10 ./touches 1 & p=$!
pret && tape w shift+w Escape
wait $p; echo "exit $?"
kill $x`

const KEYSYMS = `for k in w a s d Escape Left Up Right Down Shift_L; do
  v=$(grep -E "^#define XK_$k " /usr/include/X11/keysymdef.h | awk '{print $3}')
  printf '%-8s %s  %d\\n' "$k" "$v" "$v"
done`

const CROIX = `cd "$(mktemp -d)" && ${TOUCHES_C}
${CROIX_C}
${CC}
cc croix.c -o croix -lX11 || exit 1
${XVFB}
for o in avec17 sans17; do
  echo "-- $o"
  timeout 10 ./touches 1 $o > sortie & p=$!
  pret >/dev/null && timeout 10 ./croix "$(xdotool search --name '^touches$')" && echo "croix envoyee"
  if [ $o = sans17 ]; then tape Escape; fi
  wait $p; echo "exit $?"; cat sortie
done
kill $x`

const DETRUIT = `cd "$(mktemp -d)" && ${TOUCHES_C}
${CC}
${XVFB}
timeout 10 ./touches 0 detruit > sortie & p=$!
pret >/dev/null && tape Escape
sleep 3; kill $p 2>/dev/null
wait $p; e=$?; cat sortie; echo "exit $e"
kill $x`

const PROTOTYPE = `cd "$(mktemp -d)" && ${TOUCHES_C}
sed 's/(int keysym, void \\*param)/(int keysym, t_app *param)/' touches.c > type.c
grep -n 't_app \\*param)' type.c
cc -Wall -Wextra -Werror -c type.c -I/opt/minilibx-linux 2>&1 | grep -oE "error: [^[]*"`

export const evenementsEtBoucle: DocsPage = {
  projet: 'so_long',
  slug: 'evenements-et-boucle',
  titre: 'Événements et boucle',
  intro: `Après cette page, tu sauras ce que fait \`mlx_loop\`, comment brancher une fonction sur une touche ou sur la croix, pourquoi \`mlx_key_hook\` répond au relâchement et ce que change le masque de \`mlx_hook\`, quelle valeur reçoit ta fonction pour chaque touche, et comment sortir de la boucle.`,
  duree: '25 min avec les tests',
  prerequis: { slug: 'images-et-tuiles', titre: 'Images et tuiles' },
  mans: ['man ./man/man3/mlx_loop.3'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet demande' },
    {
      type: 'texte',
      texte: `Le chapitre V.1${N}: «${N}The W, A, S, and D keys must be used to move the main character.${N}», avec un encadré${N}: «${N}If you prefer, you can use ZQSD or the arrow keys on your keyboard to move your main character.${N}» Puis «${N}At every move, the current number of movements must be displayed in the shell.${N}» et «${N}The game does not have to be in real time.${N}» Le chapitre V.2 ajoute deux sorties${N}: «${N}Pressing ESC must close the window and quit the program in a clean way.${N}» et «${N}Clicking on the cross on the window's frame must close the window and quit the program in a clean way.${N}» Tout ça arrive **après** l'ouverture de la fenêtre, et passe par le même mécanisme${N}: la boucle d'événements de la MiniLibX. Cette page la montre sur un programme qui affiche les touches qu'il reçoit et rien d'autre. Ce que fait ton jeu d'une touche, c'est ton projet.`,
    },

    { type: 'titre', id: 'boucle', texte: 'La boucle attend, puis appelle' },
    {
      type: 'texte',
      texte: `Le serveur X envoie à ton programme des **événements**${N}: une touche appuyée, une touche relâchée, une partie de fenêtre à redessiner, un message du gestionnaire de fenêtres. La man page \`mlx_loop.3\`${N}: «${N}To receive events, you must use mlx_loop (). This function never returns. It is an infinite loop that waits for an event, and then calls a user-defined function associated with this event.${N}» Tu n'écris pas cette boucle${N}: tu donnes à la MiniLibX, **avant** \`mlx_loop\`, les fonctions à appeler pour chaque événement. On les appelle des hooks. Pendant que la boucle attend, ton programme ne fait rien${N}: le jeu n'avance que quand un événement arrive, ce qui suffit, puisqu'il «${N}does not have to be in real time${N}».`,
    },
    {
      type: 'texte',
      texte: `Chaque fonction d'enregistrement prend un dernier argument, \`param\`. «${N}This address is never used nor modified by the MiniLibX.${N}» Elle est rendue telle quelle à ta fonction, à chaque appel${N}: c'est par là que ton hook retrouve ce dont il a besoin, sans variable globale. Le prototype attendu est dans \`mlx.h\`${N}: \`key_hook(int keycode, void *param)\`. Le premier argument dit quelle touche${N}; le second est ton \`param\`.`,
    },

    { type: 'titre', id: 'relachement', texte: 'mlx_key_hook répond au relâchement' },
    {
      type: 'texte',
      texte: `\`touches.c\` branche deux hooks sur les touches${N}: \`relache\` avec \`mlx_key_hook\`, et \`appui\` avec \`mlx_hook\` (section suivante), dont le masque est le premier argument du programme. Chacun affiche le nombre reçu${N}; ESC fait sortir de la boucle. Au banc, personne ne tape${N}: \`xdotool\` envoie les touches à la fenêtre, comme un clavier. La fonction \`pret\` attend que la fenêtre ait son masque définitif (elle l'affiche), puis \`tape\` envoie la liste. Premier essai, masque 0${N}: \`w a s d\`, les quatre flèches, puis ESC.`,
    },
    {
      type: 'prediction',
      id: 'masque-0',
      terminal: 'bash',
      commande: MASQUE_0,
      placeholder: 'Quels hooks répondent, et avec quels nombres',
      sortie: 'masque : KeyRelease\nKeyRelease (mlx_key_hook) : 119\nKeyRelease (mlx_key_hook) : 97\nKeyRelease (mlx_key_hook) : 115\nKeyRelease (mlx_key_hook) : 100\nKeyRelease (mlx_key_hook) : 65361\nKeyRelease (mlx_key_hook) : 65362\nKeyRelease (mlx_key_hook) : 65363\nKeyRelease (mlx_key_hook) : 65364\nKeyRelease (mlx_key_hook) : 65307\nESC : mlx_loop_end\nmlx_loop a rendu la main\nexit 0',
      surligner: ['masque : KeyRelease', 'KeyRelease (mlx_key_hook) : 65307'],
      explication: `Neuf touches, neuf lignes \`KeyRelease\`, et **aucune** ligne \`KeyPress\`. La man page dit que \`mlx_key_hook\` répond quand «${N}A key is pressed${N}», mais la source Linux (\`mlx_key_hook.c\`) range ta fonction sous l'événement \`KeyRelease\` (numéro 3), avec le masque \`KeyReleaseMask\`. Ta fonction est donc appelée quand la touche **remonte**. Pour un jeu tour par tour, c'est sans conséquence${N}; sache-le quand tu verras une touche répondre «${N}en retard${N}». Et le hook \`appui\`, pourtant enregistré, n'a rien reçu${N}: c'est le masque 0.`,
      verif: { commande: MASQUE_0, attendu: '(?<![\\s\\S])masque : KeyRelease\\nKeyRelease \\(mlx_key_hook\\) : 119\\nKeyRelease \\(mlx_key_hook\\) : 97\\nKeyRelease \\(mlx_key_hook\\) : 115\\nKeyRelease \\(mlx_key_hook\\) : 100\\nKeyRelease \\(mlx_key_hook\\) : 65361\\nKeyRelease \\(mlx_key_hook\\) : 65362\\nKeyRelease \\(mlx_key_hook\\) : 65363\\nKeyRelease \\(mlx_key_hook\\) : 65364\\nKeyRelease \\(mlx_key_hook\\) : 65307\\nESC : mlx_loop_end\\nmlx_loop a rendu la main\\nexit 0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'masque', texte: 'mlx_hook, son numéro et son masque' },
    {
      type: 'texte',
      texte: `\`mlx_hook(win, evenement, masque, f, param)\` est la forme générale${N}: «${N}The event and mask values will be taken from the X11 include file "X.h".${N}» Le **numéro** dit quel événement appelle \`f\`${N}: 2 pour \`KeyPress\`, 3 pour \`KeyRelease\`, 17 pour \`DestroyNotify\`. Le **masque** dit au serveur X ce que la fenêtre veut recevoir${N}: \`KeyPressMask\`, qui vaut \`1L << 0\`, pour les appuis. Sans lui, le serveur n'envoie pas les appuis, et le numéro 2 ne sert à rien. Dans la MiniLibX Linux, \`mlx_new_window\` demande d'abord tous les événements, puis \`mlx_loop\`, **à son début**, remplace cette demande par l'union des masques de tes hooks (\`mlx_int_set_win_event_mask.c\`)${N}: c'est la ligne \`masque :\` que lit \`pret\`, avec \`xwininfo -events\`. Deuxième essai, masque \`1\`${N}: \`w\`, Maj+W, puis ESC.`,
    },
    {
      type: 'prediction',
      id: 'masque-1',
      terminal: 'bash',
      commande: MASQUE_1,
      placeholder: 'Le masque de la fenêtre, et ce que reçoit chaque hook pour Maj+W',
      sortie: 'masque : KeyPress\nmasque : KeyRelease\nKeyPress   (mlx_hook 2)   : 119\nKeyRelease (mlx_key_hook) : 119\nKeyPress   (mlx_hook 2)   : 65505\nKeyPress   (mlx_hook 2)   : 119\nKeyRelease (mlx_key_hook) : 65505\nKeyRelease (mlx_key_hook) : 119\nKeyPress   (mlx_hook 2)   : 65307\nKeyRelease (mlx_key_hook) : 65307\nESC : mlx_loop_end\nmlx_loop a rendu la main\nexit 0',
      surligner: ['masque : KeyPress', 'KeyPress   (mlx_hook 2)   : 65505'],
      explication: `Avec le masque, la fenêtre demande les deux, et chaque touche donne un appui puis un relâchement. Maj est une touche comme une autre (65505, \`XK_Shift_L\`), et Maj+W donne **119**, comme \`w\`${N}: la MiniLibX lit la valeur de la touche sans tenir compte de Maj, donc toujours la minuscule. Si ton programme veut savoir que Maj est enfoncée, c'est à lui de s'en souvenir entre deux événements. [42 Docs](https://harm-smits.github.io/42docs/libs/minilibx) conseille de laisser le masque à 0, parce que la version macOS l'ignore (d'après eux, non vérifié ici)${N}; recopié sous Linux, ton hook d'appui ne reçoit rien. Le masque n'est lu qu'une fois, au début de \`mlx_loop\`${N}: d'après la source, un hook branché ensuite, depuis un autre hook, n'ajoute rien à ce que demande la fenêtre.`,
      verif: { commande: MASQUE_1, attendu: '(?<![\\s\\S])masque : KeyPress\\nmasque : KeyRelease\\nKeyPress   \\(mlx_hook 2\\)   : 119\\nKeyRelease \\(mlx_key_hook\\) : 119\\nKeyPress   \\(mlx_hook 2\\)   : 65505\\nKeyPress   \\(mlx_hook 2\\)   : 119\\nKeyRelease \\(mlx_key_hook\\) : 65505\\nKeyRelease \\(mlx_key_hook\\) : 119\\nKeyPress   \\(mlx_hook 2\\)   : 65307\\nKeyRelease \\(mlx_key_hook\\) : 65307\\nESC : mlx_loop_end\\nmlx_loop a rendu la main\\nexit 0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'keysyms', texte: 'Ce que vaut une touche' },
    {
      type: 'texte',
      texte: `119 pour \`w\`, 65307 pour ESC${N}: d'où viennent ces nombres${N}? La man page renvoie à un fichier${N}: «${N}keycode tells you which key is pressed (look for the X11 include file "keysymdef.h")${N}». Sous Linux, ce sont des **keysyms** X11, déclarés en hexadécimal dans \`/usr/include/X11/keysymdef.h\` ([doc des événements Xlib](https://tronche.com/gui/x/xlib/events/)). La commande les y cherche et les convertit en décimal, sans fenêtre.`,
    },
    {
      type: 'prediction',
      id: 'keysymdef',
      terminal: 'bash',
      commande: KEYSYMS,
      placeholder: 'La valeur décimale de XK_Escape et de XK_Left',
      sortie: 'w        0x0077  119\na        0x0061  97\ns        0x0073  115\nd        0x0064  100\nEscape   0xff1b  65307\nLeft     0xff51  65361\nUp       0xff52  65362\nRight    0xff53  65363\nDown     0xff54  65364\nShift_L  0xffe1  65505',
      surligner: ['65307'],
      explication: `Ce sont exactement les nombres reçus par les hooks. Écris-les avec leur nom plutôt qu'en chiffres${N}: \`XK_Escape\` se lit, \`65307\` non (\`#include <X11/keysym.h>\` les déclare). Un keysym suit la **disposition** du clavier, pas la position de la touche${N}: sur un AZERTY, la touche marquée Z donne \`XK_z\`, 122 (déduit des sources, pas mesuré${N}: le banc tape en QWERTY). Sur macOS, la MiniLibX transmet d'autres nombres, des codes de position Apple${N}: d'après le SDK, 13 pour W et 53 pour ESC (non vérifié ici). Des \`#define\` de touches recopiés d'un projet macOS sont faux sous Linux.`,
      verif: { commande: KEYSYMS, attendu: '(?<![\\s\\S])w\\s+0x0077\\s+119\\na\\s+0x0061\\s+97\\ns\\s+0x0073\\s+115\\nd\\s+0x0064\\s+100\\nEscape\\s+0xff1b\\s+65307\\nLeft\\s+0xff51\\s+65361\\nUp\\s+0xff52\\s+65362\\nRight\\s+0xff53\\s+65363\\nDown\\s+0xff54\\s+65364\\nShift_L\\s+0xffe1\\s+65505\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'croix', texte: `La croix${N}: l'événement 17` },
    {
      type: 'texte',
      texte: `Cliquer sur la croix ne détruit pas la fenêtre. Le gestionnaire de fenêtres envoie au programme un message, \`WM_DELETE_WINDOW\`, qui veut dire «${N}on te demande de fermer${N}»${N}; au programme d'y répondre. La MiniLibX Linux déclare ce message à la création de la fenêtre, et \`mlx_loop\` le détourne vers le hook enregistré sous le numéro 17 (\`DestroyNotify\`), **sans** regarder le masque${N}: d'où \`mlx_hook(win, 17, 0, f, param)\`, avec \`f(void *param)\`. Xvfb n'a pas de gestionnaire de fenêtres, donc pas de croix${N}: \`croix.c\`, un petit client X, envoie le même message. Deux essais${N}: avec le hook 17, puis sans (option \`sans17\`), suivi d'un ESC.`,
    },
    {
      type: 'prediction',
      id: 'croix-17',
      terminal: 'bash',
      commande: CROIX,
      placeholder: 'Avec et sans hook 17, que fait la croix',
      sortie: '-- avec17\ncroix envoyee\nexit 0\nevenement 17 : mlx_loop_end\nmlx_loop a rendu la main\n-- sans17\ncroix envoyee\nexit 0\nKeyPress   (mlx_hook 2)   : 65307\nKeyRelease (mlx_key_hook) : 65307\nESC : mlx_loop_end\nmlx_loop a rendu la main',
      surligner: ['evenement 17 : mlx_loop_end', 'KeyPress   (mlx_hook 2)   : 65307'],
      explication: `Avec le hook, la croix appelle \`croix\`, qui fait sortir de la boucle. Sans hook, la croix a bien été reçue (le ESC envoyé après elle est servi, et les événements arrivent dans l'ordre), mais **rien** ne se passe${N}: le programme continue. Sans le ESC, il tournerait jusqu'au \`timeout\`. Sur un bureau, certains gestionnaires proposent alors de «${N}forcer à quitter${N}» un programme qui ne répond pas${N}; ce n'est pas mesuré ici, et ce ne serait de toute façon pas «${N}in a clean way${N}». Note aussi que le hook 17 ne reçoit pas de keysym${N}: un seul argument, ton \`param\`.`,
      verif: { commande: CROIX, attendu: '(?<![\\s\\S])-- avec17\\ncroix envoyee\\nexit 0\\nevenement 17 : mlx_loop_end\\nmlx_loop a rendu la main\\n-- sans17\\ncroix envoyee\\nexit 0\\nKeyPress   \\(mlx_hook 2\\)   : 65307\\nKeyRelease \\(mlx_key_hook\\) : 65307\\nESC : mlx_loop_end\\nmlx_loop a rendu la main\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'sortir', texte: 'Sortir de la boucle' },
    {
      type: 'texte',
      texte: `«${N}This function never returns.${N}» La man page date de 2002. La version Linux a depuis \`mlx_loop_end(mlx)\`, déclarée dans \`mlx.h\` sans man page${N}: appelée depuis un hook, elle lève un drapeau, et \`mlx_loop\` rend la main dès que le hook est fini. Ton \`main\` reprend après \`mlx_loop\`. D'après \`mlx_loop.c\`, la boucle s'arrête aussi quand il n'y a plus aucune fenêtre. Alors, détruire la fenêtre dans le hook de ESC suffit-il${N}? Option \`detruit\`${N}: le hook détruit la fenêtre et n'appelle pas \`mlx_loop_end\`. Trois secondes après ESC, on regarde s'il tourne encore.`,
    },
    {
      type: 'prediction',
      id: 'detruit',
      terminal: 'bash',
      commande: DETRUIT,
      placeholder: 'mlx_loop rend-elle la main, et le code de sortie',
      sortie: 'KeyRelease (mlx_key_hook) : 65307\nESC : fenetre detruite, sans mlx_loop_end\nexit 143',
      surligner: ['exit 143'],
      explication: `La fenêtre est détruite, mais \`mlx_loop\` ne rend jamais la main${N}: le programme est toujours là trois secondes après, et c'est la commande qui le tue (code 143, SIGTERM), sans qu'il ait rien libéré. La boucle attend le prochain événement avant de recompter les fenêtres, et une fenêtre détruite n'en reçoit plus. Sur ton poste, ça donne une fenêtre qui disparaît et un terminal qui ne rend pas la main. D'après la même source, un \`mlx_loop_hook\`, même vide, fait tourner la boucle sans attendre et la débloque${N}: une béquille, pas une raison d'en mettre un. Ce qu'il faut rendre en sortant, et ce que valgrind voit d'un \`exit\`, sont dans [Fermer proprement](/comprendre/so_long/fermer-proprement).`,
      verif: { commande: DETRUIT, attendu: '(?<![\\s\\S])KeyRelease \\(mlx_key_hook\\) : 65307\\nESC : fenetre detruite, sans mlx_loop_end\\nexit 143\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'compteur', texte: 'Le compteur de mouvements' },
    {
      type: 'texte',
      texte: `«${N}At every move, the current number of movements must be displayed in the shell.${N}» Le mot important est *move*${N}: le sujet compte des mouvements, pas des touches. Avant d'écrire une ligne, réponds à deux questions. **Quand** compter${N}: à la réception de la touche, ou une fois que le joueur a vraiment changé de case${N}? **Qu'est-ce qui compte**${N}: une touche dirigée vers un mur, alors que «${N}The player should not be able to move into walls.${N}»${N}? Une touche qui n'est ni un déplacement ni ESC${N}? Le sujet ne détaille pas${N}; relis V.1, décide, et sache défendre ta réponse en soutenance. Et choisis une fois pour toutes entre appui et relâchement${N}: un joueur qui garde une touche enfoncée ne doit pas te surprendre (sur ton poste, regarde ce que \`touches\` affiche quand tu maintiens \`w\`${N}; ce n'est pas mesuré ici).`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'prototype', texte: 'Un hook qui prend ta structure' },
    {
      type: 'texte',
      texte: `Puisque \`param\` est l'adresse de ta structure, pourquoi ne pas écrire \`relache(int keysym, t_app *param)\`${N}? 42 Docs le fait dans son exemple. La commande change les deux hooks de \`touches.c\` ainsi, puis compile avec les flags de l'école.`,
    },
    {
      type: 'prediction',
      id: 'prototype-key-hook',
      terminal: 'bash',
      commande: PROTOTYPE,
      placeholder: 'Combien d\'erreurs, et sur quel appel',
      sortie: "15:static int\tappui(int keysym, t_app *param)\n22:static int\trelache(int keysym, t_app *param)\nerror: passing argument 2 of 'mlx_key_hook' from incompatible pointer type ",
      surligner: ["'mlx_key_hook'"],
      explication: `Une seule erreur, sur \`mlx_key_hook\`${N}: dans le \`mlx.h\` du banc (dépôt GitHub de la MiniLibX Linux), il attend exactement \`int (*)(int, void *)\`, et \`-Werror\` fait de l'avertissement une erreur. Attention${N}: l'archive \`minilibx-linux.tgz\` distribuée par l'intra (plus ancienne) déclare encore les hooks en \`int (*)()\`, et la même fonction y compile sans un mot. Le compilateur ne te protège alors plus${N}: c'est une raison de plus de garder la bonne forme. \`mlx_hook\` ne dit rien pour \`appui\`${N}: il prend \`int (*)()\`, un pointeur de fonction sans liste d'arguments, et accepte n'importe quoi, même une fonction aux mauvais arguments (le compilateur ne vérifie plus rien${N}: à toi d'être juste). Garde \`void *param\` dans le prototype, et convertis dans la fonction, comme \`relache\`.`,
      verif: { commande: PROTOTYPE, attendu: "(?<![\\s\\S])15:static int\\tappui\\(int keysym, t_app \\*param\\)\\n22:static int\\trelache\\(int keysym, t_app \\*param\\)\\nerror: passing argument 2 of .mlx_key_hook. from incompatible pointer type\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'ton-poste', texte: 'Sur ton poste' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Tes touches à toi', texte: `Lance \`./touches 1\` sur ton poste et tape \`w a s d\`, Z, Q, les flèches, Maj, Verr. Maj. Note chaque nombre. Si ton clavier est en AZERTY, compare avec la page${N}: ce sont ces nombres que ton programme recevra, pas ceux d'un tutoriel.` },
        { titre: 'Une touche maintenue', texte: `Garde \`w\` enfoncé deux secondes. Combien de lignes, de quel hook${N}? Décide ce que ton jeu doit en faire avant que ton correcteur ne le découvre.` },
        { titre: 'La vraie croix', texte: `Clique sur la croix avec \`./touches 1\`, puis avec \`./touches 1 sans17\`. Que fait ton bureau quand le programme ne répond pas${N}? Le terminal rend-il la main${N}?` },
        { titre: 'Le masque à zéro', texte: `Remplace le masque \`1L << 0\` de ton propre hook d'appui par 0, et vérifie que plus rien n'arrive. Puis remets-le, et explique la différence à voix haute, comme en soutenance.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Sous Linux, quand la fonction donnée à \`mlx_key_hook\` est-elle appelée${N}?`,
      options: [`À l'appui de la touche`, `Au relâchement de la touche`, `À l'appui et au relâchement`],
      bonne: 1,
      explication: `\`mlx_key_hook\` enregistre l'événement 3, \`KeyRelease\`. Pour l'appui${N}: \`mlx_hook(win, 2, 1L << 0, f, param)\`.`,
      revoir: 'relachement',
    },
    {
      question: `\`mlx_hook(win, 2, 0, f, param)\`${N}: quand \`f\` est-elle appelée${N}?`,
      options: [`À chaque appui`, `Jamais, une fois la boucle lancée${N}: avec le masque 0, la fenêtre ne demande pas les appuis`, `Au relâchement`],
      bonne: 1,
      explication: `\`mlx_loop\` calcule ce que la fenêtre demande au serveur à partir des masques des hooks. Masque 0, pas d'appui envoyé.`,
      revoir: 'masque',
    },
    {
      question: `Quelle valeur reçoit le hook pour ESC sous Linux${N}?`,
      options: ['53', '27', '65307'],
      bonne: 2,
      explication: `65307, \`XK_Escape\` (0xff1b) dans \`keysymdef.h\`. 53 est le code macOS, 27 le caractère ASCII.`,
      revoir: 'keysyms',
    },
    {
      question: `Sans hook sur l'événement 17, que fait un clic sur la croix${N}?`,
      options: [`Il ferme la fenêtre et quitte`, `Rien dans le programme${N}: le message est reçu et ignoré`, `Il appelle le hook de ESC`],
      bonne: 1,
      explication: `La croix envoie \`WM_DELETE_WINDOW\`. La MiniLibX ne le transmet qu'au hook 17${N}; sans lui, le programme continue.`,
      revoir: 'croix',
    },
  ],
  defi: `Ton correcteur te demande de quitter aussi avec Q, ou d'afficher «${N}mur${N}!${N}» quand le joueur tente d'entrer dans un mur, sans compter de mouvement. Fais l'une des deux, sans IA. Pour Q${N}: quel nombre reçoit ton hook, et sur un AZERTY${N}? Pour le mur${N}: à quel endroit de ton code sais-tu qu'un mouvement n'aura pas lieu, et ton compteur l'ignore-t-il déjà${N}?`,
  precedent: { slug: 'images-et-tuiles', titre: 'Images et tuiles' },
  suivant: { slug: 'fermer-proprement', titre: 'Fermer proprement' },
}
