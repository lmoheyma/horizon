// Page « Vue d'ensemble » : matiere dans docs/ressources/so_long-carte.md, sections 1, 2 et concept 1 (sujet v5.0, fiche capturee le 2023-04-14).
// Les sorties sont celles de l'image amd64 du banc so_long (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Aucune `verif` graphique ici : la premiere fenetre MiniLibX arrive avec la page minilibx-compiler-et-ouvrir.
// Regle anti-corrigé (carte §5) : aucun programme ne lit, ne valide, ne parcourt ni ne dessine une carte ; la carte du sujet n'est observee que par od,
// les regles d'une carte sont citees depuis le sujet, et le parcours decrit des questions, pas une suite d'etapes a coder.
import type { DocsPage } from '../../../partage/docs.js'

const N = '\u00a0' // espace insecable avant : ; ? ! » et apres «

const OD_SUJET = `cd "$(mktemp -d)"
printf '1111111111111\\n10010000000C1\\n1000011111001\\n1P0011E000001\\n1111111111111\\n' > sujet.ber
wc -c sujet.ber
od -c sujet.ber`

const STDOUT_STDERR = `cd "$(mktemp -d)"
echo "Error sur stdout : $(printf 'Error\\nCarte invalide\\n' | grep Error | wc -l) ligne"
echo "Error sur stderr : $({ printf 'Error\\nCarte invalide\\n' >&2; } 2>/dev/null | grep Error | wc -l) ligne"`

const NM_U = `cd "$(mktemp -d)" && cat > t.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

int	essai(int n)
{
	if (n < 0)
	{
		perror("essai");
		exit(1);
	}
	printf("%d mouvements\\n", n);
	return (write(1, "\\n", 1));
}
EOF
cc -Wall -Wextra -Werror -c t.c && nm -u t.o`

export const vueDEnsemble: DocsPage = {
  projet: 'so_long',
  slug: 'vue-ensemble',
  titre: "Vue d'ensemble",
  intro: `Après cette page, tu sauras ce que le sujet 5.0 de so_long te demande, ce qui change par rapport à get_next_line, ce que le sujet ne dit pas, ce que vérifie la feuille de correction, ce que valent les testers publics et leurs conventions, et dans quel ordre lire les concepts.`,
  duree: '10 min avec les tests',
  prerequis: null,
  mans: ['man ./man/man3/mlx.3'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet 5.0 demande' },
    {
      type: 'texte',
      texte: `Cette fois, tu rends **un programme**, \`so_long\`, qui prend en argument «${N}A map in format *.ber${N}» et ouvre une fenêtre. Le sujet le présente en une phrase${N}: «${N}You must create a basic 2D game in which a dolphin escapes Earth after eating some fish. Instead of a dolphin, fish, and the Earth, you can use any character, any collectible and any place you want.${N}» Le thème est libre${N}; les règles du jeu, de la fenêtre et de la carte ne le sont pas.`,
    },
    {
      type: 'texte',
      texte: `Le jeu (V.1)${N}: «${N}The player's goal is to collect all collectibles on the map and then escape by choosing the shortest possible route.${N}» Le personnage se déplace avec «${N}W, A, S, and D${N}», dans quatre directions, «${N}The player should not be able to move into walls.${N}» Un encadré permet aussi ZQSD ou les flèches. «${N}At every move, the current number of movements must be displayed in the shell.${N}» La vue est en 2D, de dessus ou de profil, et «${N}The game does not have to be in real time.${N}»`,
    },
    {
      type: 'texte',
      texte: `La fenêtre (V.2)${N}: «${N}Window management must remain smooth (switching to another window, minimizing, etc.).${N}» Deux façons de quitter sont exigées, «${N}in a clean way${N}»${N}: la touche ESC, et le clic sur la croix du cadre de la fenêtre. Enfin${N}: «${N}The use of the images of the MiniLibX is mandatory.${N}»`,
    },
    {
      type: 'texte',
      texte: `Ce qui change par rapport aux projets précédents${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Une bibliothèque graphique imposée', texte: `«${N}You must use MiniLibX, using either the version on the school machines or by installing it using its sources.${N}» Tu ne l'écris pas, tu l'appelles${N}: «${N}All functions of the MiniLibX${N}» sont autorisées. Les pages suivent la MiniLibX **Linux** du [dépôt 42Paris](https://github.com/42Paris/minilibx-linux)${N}; celle de macOS n'a pas été essayée. Ses man pages sont dans le dépôt, dossier \`man/man3\`${N}: \`man ./man/man3/mlx.3\` se lance depuis sa racine, pas comme une page du système.` },
        { titre: 'La libft revient', texte: `«${N}Libft authorized: Yes${N}», l'inverse de get_next_line. Le chapitre III précise comment${N}: ses sources et son Makefile dans un dossier \`libft\`, compilés par ton Makefile avant le projet. Ta get_next_line peut servir aussi${N}: elle n'appelle que \`read\`, \`malloc\` et \`free\`.` },
        { titre: 'Une liste de fonctions plus longue', texte: `\`open, close, read, write, malloc, free, perror, strerror, exit\`, toute la bibliothèque mathématique (\`-lm\`), toutes les fonctions de la MiniLibX, \`gettimeofday()\`, et «${N}ft_printf and any equivalent YOU coded${N}». Le \`printf\` de la libc n'y est **pas**${N}: c'est ton ft_printf qui affiche.` },
        { titre: 'On rend aussi des données', texte: `«${N}Files to Submit: Makefile, *.h, *.c, maps, textures${N}». Tes cartes et tes images font partie du rendu, et le Makefile a les règles \`NAME\`, \`all\`, \`clean\`, \`fclean\`, \`re\`, sans relink${N}: «${N}It must not relink.${N}»` },
      ],
    },

    { type: 'titre', id: 'carte', texte: 'Les cartes, telles que le sujet les décrit' },
    {
      type: 'texte',
      texte: `Le chapitre V.3 décrit le fichier \`.ber\`${N}: «${N}The map can be composed of only these 5 characters: 0 for an empty space, 1 for a wall, C for a collectible, E for a map exit, P for the player's starting position.${N}» Puis${N}: «${N}To be valid, a map must contain 1 exit, 1 starting position and at least 1 collectible.${N}», «${N}The map must be rectangular.${N}», «${N}The map must be enclosed/surrounded by walls.${N}», «${N}You must verify if there is a valid path in the map.${N}» et «${N}You must be able to parse any kind of map, as long as it respects the above rules.${N}» Ces phrases sont reprises une par une, avec des cartes jouet, dans [Les règles d'une carte valide](/comprendre/so_long/valider-une-carte).`,
    },
    {
      type: 'texte',
      texte: `Quand une carte ne va pas${N}: «${N}If any misconfiguration is encountered in the file, the program must exit cleanly, and return "Error\\n" followed by an explicit error message of your choice.${N}» Le sujet donne aussi une carte d'exemple, cinq lignes de treize caractères. Ici, on la recopie dans un fichier avec la commande \`printf\` du shell, sans rien y ajouter, puis on regarde ses octets avec \`od -c\`${N}: rien ne la lit comme une carte.`,
    },
    {
      type: 'prediction',
      id: 'od-sujet',
      terminal: 'bash',
      commande: OD_SUJET,
      placeholder: `Combien d'octets, et ce qu'il y a après chaque ligne`,
      sortie: '70 sujet.ber\n0000000   1   1   1   1   1   1   1   1   1   1   1   1   1  \\n   1   0\n0000020   0   1   0   0   0   0   0   0   0   C   1  \\n   1   0   0   0\n0000040   0   1   1   1   1   1   0   0   1  \\n   1   P   0   0   1   1\n0000060   E   0   0   0   0   0   1  \\n   1   1   1   1   1   1   1   1\n0000100   1   1   1   1   1  \\n\n0000106',
      surligner: ['70 sujet.ber', '\\n'],
      explication: `70 octets, soit 5 × (13 + 1)${N}: chaque ligne finit par un \`\\n\`, qui n'est pas un des cinq caractères de la carte. \`od\` numérote les octets en octal (\`0000106\` vaut 70). Ce fichier-là est sage${N}; un fichier écrit sous Windows, sans \`\\n\` final ou avec une ligne vide en plus ne l'est pas, et le sujet ne dit rien de ces cas. La page [Lire le fichier .ber](/comprendre/so_long/lire-le-fichier-ber) les montre un par un.`,
      verif: { commande: OD_SUJET, attendu: '(?<![\\s\\S])70 sujet\\.ber\\n0000000(\\s+1){13}\\s+\\\\n\\s+1\\s+0\\n[\\s\\S]*\\n0000100(\\s+1){5}\\s+\\\\n\\n0000106\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'non-dit', texte: 'Ce que le sujet ne dit pas' },
    {
      type: 'texte',
      texte: `«${N}valid path${N}» n'est pas défini. Un chemin du départ vers la sortie${N}? Vers **chaque** collectible aussi${N}? Le but du joueur, tout ramasser «${N}and then escape${N}», suggère que tous les \`C\` et le \`E\` doivent être atteignables depuis le \`P\`. Mais une question reste ouverte${N}: la case \`E\` se traverse-t-elle avant d'avoir tout ramassé${N}? Le sujet ne tranche pas. La page [Chemin valide](/comprendre/so_long/chemin-valide) pose la question${N}; la réponse, et sa cohérence avec ce que fait ton jeu quand le joueur marche sur la sortie trop tôt, sont à toi.`,
    },
    {
      type: 'texte',
      texte: `«${N}shortest possible route${N}» décrit le but du **joueur**. Rien ne demande à ton programme de calculer un plus court chemin, ni de compter des points${N}: il vérifie qu'un chemin **existe**.`,
    },
    {
      type: 'texte',
      texte: `«${N}return "Error\\n"${N}» ne dit pas **où**${N}: ni stdout ni stderr. \`perror\`, autorisé, écrit sur stderr, l'usage pour une erreur (\`strerror\` ne fait que rendre le texte du message)${N}; les testers lus plus bas ne regardent que stdout. Le sujet se tait aussi sur${N}: ce qu'est l'extension (\`carte.ber.txt\`, un fichier nommé \`.ber\`)${N}; les fins de ligne \`\\r\\n\`, la ligne vide en fin de fichier, l'absence de \`\\n\` final${N}; une carte plus grande que l'écran${N}; zéro ou deux arguments${N}; le code de retour en cas d'erreur («${N}exit cleanly${N}» seulement)${N}; les touches autres que celles du jeu et ESC.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Sur chacun de ces points, tu choisis, puis tu défends ton choix en soutenance. Un choix se défend mieux quand il est cohérent${N}: si ta vérification refuse de passer par la sortie, ton jeu doit le dire aussi. Le sujet ne déclare **aucun** comportement indéfini${N}: une carte invalide, quelle qu'elle soit, donne \`Error\\n\` et une sortie propre, jamais un crash.`,
    },

    { type: 'titre', id: 'bonus-readme', texte: 'Le bonus, le README et la soutenance' },
    {
      type: 'texte',
      texte: `Le bonus (chapitre VII) a trois lignes${N}: «${N}Make the player lose when they touch an enemy patrol.${N}», «${N}Add some sprite animation.${N}» et «${N}Display the movement count directly on screen instead of writing it in the shell.${N}» D'autres fonctions sont permises «${N}provided their use is justified during your evaluation${N}». Le chapitre III demande une règle \`bonus\` et des fichiers \`_bonus.{c/h}\`${N}; le chapitre VII dit seulement «${N}You can add files/folders based on bonuses as needed.${N}» La lecture prudente${N}: garder les deux. La page [Bonus${N}: ennemis et animation](/comprendre/so_long/bonus-ennemis-animation) y revient.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `«${N}The bonus part will only be assessed if the mandatory part is PERFECT.${N}» Une croix qui ne ferme pas, une fuite, une carte invalide qui ouvre une fenêtre${N}: le bonus n'est pas évalué. Le sujet ajoute lui-même «${N}Don't spend too much time on this assignment!${N}»`,
    },
    {
      type: 'texte',
      texte: `Le README suit le chapitre VI, comme pour get_next_line (première ligne en italique, sections Description, Instructions et Resources, usage de l'IA), mais sans ajout propre au projet. Le chapitre IX prévoit, si la feuille de correction le mentionne, une modification de ton code pendant la soutenance, «${N}feasible within a few minutes${N}», par exemple «${N}modify a display, or adjust a data structure to store new information${N}». Les règles communes (Norm, bonus compris${N}; \`cc\` avec \`-Wall -Wextra -Werror\`${N}; «${N}Memory leaks will not be tolerated.${N}») restent celles de la [Vue d'ensemble de libft](/comprendre/libft/vue-ensemble).`,
    },

    { type: 'titre', id: 'parcours', texte: 'Par où commencer' },
    {
      type: 'texte',
      texte: `Voici un **ordre de lecture** proposé, pas le plan de ton programme${N}: l'ordre de tes fonctions et de tes appels, c'est toi qui le décides. Les quatre premiers concepts se passent de fenêtre et se testent dans un terminal${N}; la MiniLibX vient ensuite. Chaque page répond à des questions.`,
    },
    { type: 'texte', texte: `[Lire le fichier .ber](/comprendre/so_long/lire-le-fichier-ber)${N}: ce qu'il y a vraiment dans un fichier texte, dernière ligne sans \`\\n\`, ligne vide, fins de ligne Windows, fichier vide, et ce que compte \`wc -l\`.` },
    { type: 'texte', texte: `[Une carte en mémoire](/comprendre/so_long/grille-en-memoire)${N}: un tableau de chaînes, l'ordre \`[y][x]\`, et pourquoi on n'écrit pas dans un littéral.` },
    { type: 'texte', texte: `[Les règles d'une carte valide](/comprendre/so_long/valider-une-carte)${N}: les phrases du sujet, illustrées par des cartes jouet valides et invalides, \`Error\\n\` et le choix de la sortie.` },
    { type: 'texte', texte: `[Chemin valide${N}: parcourir une grille](/comprendre/so_long/chemin-valide)${N}: ce que peut vouloir dire «${N}valid path${N}», et l'idée d'un parcours, suivie à la main sur une grille jouet.` },
    { type: 'texte', texte: `[MiniLibX${N}: compiler et ouvrir](/comprendre/so_long/minilibx-compiler-et-ouvrir)${N}: le serveur X et \`DISPLAY\`, \`-lmlx -lXext -lX11\` et leur ordre, un Makefile qui ne relink pas.` },
    { type: 'texte', texte: `[Images et tuiles](/comprendre/so_long/images-et-tuiles)${N}: \`mlx_new_image\`, les xpm, \`size_line\`, et pourquoi la fiche refuse le dessin pixel par pixel.` },
    { type: 'texte', texte: `[Événements et boucle](/comprendre/so_long/evenements-et-boucle)${N}: \`mlx_loop\`, les hooks, appui ou relâchement, les valeurs des touches sous Linux et macOS, la croix.` },
    { type: 'texte', texte: `[Fermer proprement](/comprendre/so_long/fermer-proprement)${N}: ce que valgrind voit d'un programme MiniLibX, et ce qu'il reste à libérer quand une erreur arrive à mi-chemin.` },
    { type: 'texte', texte: `[Bonus${N}: ennemis et animation](/comprendre/so_long/bonus-ennemis-animation)${N}: le temps qui passe sans touche, \`gettimeofday\`, le compteur à l'écran, et ce que la fiche note.` },

    { type: 'titre', id: 'fiche', texte: 'La feuille de correction' },
    {
      type: 'texte',
      texte: `La seule copie publique, [une capture de l'intra en anglais](https://github.com/wormav/42_eval/tree/main/Cursus/So_long) (\`img/all.jpg\`), date du **14 avril 2023**${N}: elle précède la 5.0 et ne parle ni du README ni de la modification en soutenance. Celle de l'intra peut différer. La transcription \`index.html\` du même dépôt n'est pas fidèle à la capture${N}: cite la capture. En pièces jointes, elle donne le sujet et trois archives de la MiniLibX (\`minilibx-linux.tgz\`, \`minilibx_opengl.tgz\`, \`minilibx_mms_20200219_beta.tgz\`)${N}: celles de l'école, pas forcément la version du dépôt GitHub.`,
    },
    {
      type: 'texte',
      texte: `L'obligatoire y tient en blocs Yes/No. \`make\` sans relink, et un exécutable nommé \`so_long\`. Des cartes variées, «${N}Test different sizes.${N}», «${N}Test different line sizes.${N}», et un fichier mal configuré, «${N}an unknown character, duplicates, an invalid file path, and so forth${N}». Une fenêtre fidèle à la carte, qui reste ouverte, et dont le contenu survit quand on la cache, la minimise et la rouvre. La croix, ESC (une autre touche, Q par exemple, peut être acceptée), les déplacements, les murs, la sortie «${N}but only after picking every collectible${N}», le compteur dans le shell. Et, en lisant ton code, «${N}check whether the student uses the images from the MLX to draw the image instead of putting pixels one by one.${N}»`,
    },
    {
      type: 'texte',
      texte: `Deux remarques. La fiche ne cite pas de carte sans chemin valide dans ses exemples, mais le sujet l'exige${N}: un correcteur qui a lu le sujet la testera. Et le bloc des événements est éliminatoire en entier${N}: un seul de ses trois tests raté, croix, ESC ou touches, et la section vaut 0.`,
    },

    { type: 'titre', id: 'testers', texte: 'Les testers et leurs conventions' },
    {
      type: 'texte',
      texte: `[so_long_tester d'augustobecker](https://github.com/augustobecker/so_long_tester), le plus étoilé (dernier commit en août 2023), lance 13 scripts${N}: pas d'argument, plusieurs arguments, extension, ligne vide, carte non rectangulaire, caractère inconnu, mur manquant, \`C\`, \`E\` ou \`P\` manquant, \`P\` ou \`E\` en double. Chaque test passe si \`./so_long carte | grep "Error" | wc -l\` compte au moins une ligne. Piège${N}: ses 37 cartes invalides sont **toutes** en fins de ligne Windows (\`\\r\\n\`). Un programme qui refuse le \`\\r\` comme caractère inconnu les «${N}réussit${N}» toutes, quelle que soit sa vraie vérification. Il ne teste pas le chemin${N}; il fournit cinq cartes valides, mais aucun de ses scripts ne vérifie qu'une carte valide est acceptée.`,
    },
    {
      type: 'texte',
      texte: `[So_long-Tester de gemartin99](https://github.com/gemartin99/So_long-Tester) (dernier commit en novembre 2024) a 55 cas d'erreur, dont 16 cartes sans chemin valide, et 16 cartes valides. Pour une erreur, il redirige stdout dans un fichier et exige que la **première ligne soit exactement** \`Error\`, suivie d'un message. Pour une carte valide, il vérifie seulement que le programme vit encore après 0,35 s. Ses fuites passent par \`leaks\`, un outil de macOS${N}: sous Linux, il ne les vérifie pas. Les messages qu'il affiche comme «${N}attendus${N}» sont indicatifs, il ne les compare pas.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Deux **conventions de testers**, que le sujet n'écrit pas. Les deux testers lisent \`Error\` sur stdout. Et une carte de gemartin99, \`1PEC0000C0000C1\` entre deux lignes de murs, est attendue invalide${N}: le seul chemin vers les \`C\` passe par le \`E\`, donc ce tester traite la sortie comme un mur pendant la vérification. Un KO sur l'une d'elles n'est pas un 0 automatique${N}: relis le sujet, décide, et sache défendre ton choix.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'stdout-stderr', texte: 'Ce que voit un tester' },
    {
      type: 'texte',
      texte: `Les deux testers lisent la sortie de ton programme à travers un pipe. Un pipe ne transporte que stdout${N}: ce qui part sur stderr s'affiche à l'écran, mais \`grep\` ne le reçoit pas. Ici, la commande \`printf\` du shell joue le rôle d'un programme qui écrit \`Error\` puis un message, d'abord sur stdout, puis sur stderr. \`2>/dev/null\` cache seulement ce que tu verrais à l'écran.`,
    },
    {
      type: 'prediction',
      id: 'pipe-error',
      terminal: 'bash',
      commande: STDOUT_STDERR,
      placeholder: 'Combien de lignes Error le pipe compte dans chaque cas',
      sortie: 'Error sur stdout : 1 ligne\nError sur stderr : 0 ligne',
      surligner: ['0 ligne'],
      explication: `Sur stderr, le message existe, mais le pipe ne le voit pas${N}: augustobecker compterait 0 ligne et marquerait le test KO, gemartin99 trouverait un fichier vide. Ce n'est pas une raison suffisante pour choisir stdout${N}: le sujet ne dit rien, et stderr est l'usage pour une erreur. C'est une raison de **savoir** pourquoi un tester échoue, et d'avoir une réponse prête si ton correcteur le lance.`,
      verif: { commande: STDOUT_STDERR, attendu: '(?<![\\s\\S])Error sur stdout : 1 ligne\\nError sur stderr : 0 ligne\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'interdites', texte: 'Repérer une fonction interdite' },
    {
      type: 'texte',
      texte: `La feuille de correction a un flag «${N}Forbidden function${N}». \`nm -u\` liste les symboles qu'un fichier objet appelle sans les contenir. Ce fichier n'a pas de \`main\`${N}: il se compile avec \`-c\`, sans être exécuté.`,
    },
    {
      type: 'prediction',
      id: 'nm-u',
      terminal: 'bash',
      commande: NM_U,
      placeholder: 'Les symboles que nm -u affiche, et lequel est interdit',
      sortie: '                 U exit\n                 U perror\n                 U printf\n                 U write',
      surligner: ['U printf'],
      explication: `\`exit\`, \`perror\` et \`write\` sont dans la liste du sujet${N}; \`printf\` ne l'est pas. «${N}ft_printf and any equivalent YOU coded${N}» veut dire **ton** ft_printf, compilé avec ton projet${N}: dans ton exécutable, il apparaît comme une fonction définie, pas comme un \`U\` venu de la libc. Lance \`nm -u\` sur chacun de tes \`.o\`${N}: chaque \`U\` doit être une fonction autorisée, une fonction de ta libft ou de ton projet, ou une fonction \`mlx_\`, hors les symboles que le compilateur ajoute lui-même (\`__stack_chk_fail\`, ou \`puts\` à la place d'un \`printf\` sans format). Cherche surtout \`printf\`, \`fopen\`, \`getline\`, \`strlen\` et leurs semblables. Les fonctions de X11 appelées directement (\`XStoreName\`…) ne sont pas dans la liste. Sur macOS, chaque nom commence par \`_\`.`,
      verif: { commande: NM_U, attendu: '(?<![\\s\\S])\\s*U exit\\n\\s*U perror\\n\\s*U printf\\n\\s*U write\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'mes-cartes', texte: 'Écrire ses cartes de test avant de coder' },
    {
      type: 'texte',
      texte: `Tu rends tes cartes, et le correcteur apporte les siennes. Avant d'écrire la première ligne de C, prépare un dossier de cartes${N}: celle du sujet, une carte valide à toi, une par phrase du chapitre V.3 qu'elle contredit, une sans \`\\n\` final, une en \`\\r\\n\`, une très grande, un fichier vide, un fichier sans droits. Écris-les avec la commande \`printf\` comme plus haut${N}: tu sais alors exactement quels octets elles contiennent. Pour chacune, note **avant** de lancer ton programme ce qu'il doit faire, et ce que dit le sujet${N}; là où il se tait, note ton choix.`,
    },
  ],
  verifie: [
    {
      question: `Peux-tu utiliser ta libft dans so_long${N}?`,
      options: [
        `Non${N}: comme pour get_next_line, tout se réécrit`,
        `Oui${N}: «${N}Libft authorized: Yes${N}», compilée par son propre Makefile`,
        `Seulement \`ft_printf\`${N}: c'est la seule fonction à toi que le sujet cite`,
      ],
      bonne: 1,
      explication: `Le tableau de rendu dit «${N}Libft authorized: Yes${N}», et le chapitre III veut ses sources et son Makefile dans un dossier \`libft\`, compilés par ton Makefile avant le projet. \`ft_printf\` est cité en plus, dans les fonctions externes.`,
      revoir: 'sujet',
    },
    {
      question: `Peux-tu dessiner chaque case de la carte avec \`mlx_pixel_put\`, pixel par pixel${N}?`,
      options: [
        `Oui${N}: c'est une fonction de la MiniLibX, donc autorisée`,
        `Oui${N}: si la fenêtre reste fluide`,
        `Non${N}: les images de la MiniLibX sont obligatoires`,
      ],
      bonne: 2,
      explication: `«${N}The use of the images of the MiniLibX is mandatory.${N}» La fiche le contrôle en lisant ton code${N}: «${N}check whether the student uses the images from the MLX to draw the image instead of putting pixels one by one.${N}»`,
      revoir: 'fiche',
    },
    {
      question: `Ton programme doit-il calculer le plus court chemin vers la sortie${N}?`,
      options: [
        `Non${N}: il vérifie qu'un chemin existe, le plus court est le but du joueur`,
        `Oui${N}: «${N}shortest possible route${N}» est dans le sujet`,
        `Oui${N}: pour refuser une carte où le chemin est trop long`,
      ],
      bonne: 0,
      explication: `«${N}The player's goal is to collect all collectibles on the map and then escape by choosing the shortest possible route.${N}» La phrase décrit le but du joueur. Ce que le programme doit faire est écrit ailleurs${N}: «${N}You must verify if there is a valid path in the map.${N}»`,
      revoir: 'non-dit',
    },
  ],
  defi: `Ton correcteur te demande d'ajouter la touche Q pour quitter, ou de n'afficher le compteur de mouvements qu'une fois sur deux. Fais l'une des deux dans ton so_long, sans IA, et chronomètre-toi${N}: combien d'endroits de ton code as-tu touchés, et ESC comme la croix ferment-ils toujours proprement, sans fuite${N}?`,
  precedent: null,
  suivant: { slug: 'lire-le-fichier-ber', titre: 'Lire le fichier .ber' },
}
