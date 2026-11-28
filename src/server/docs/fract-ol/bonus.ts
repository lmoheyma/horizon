// Page « Bonus » : matiere dans docs/ressources/fract-ol-carte.md, concept 10, §1.4 (bonus du sujet), §2.1 (bloc Bonus de la fiche capturee le 2022-12-23) et §5.
// Les sorties sont celles de l'image amd64 du banc so_long, partage (mawk 1.3.4, x11proto de jammy) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Regle anti-corrige (carte §5, ruling du controleur, strict : c'est ici qu'on cherche la formule du zoom vers la souris) :
// - zoom vers la souris : la CONTRAINTE (le point sous la souris reste sous la souris), verifiee sur UN exemple chiffre (fenetre 800 x 600, [-2, 1] x [-1.2, 1.2],
//   souris en (200, 150), facteur 2). La page montre deux rectangles FAUX ; le bon rectangle de l'exemple n'apparait que dans la reponse d'un QCM.
//   Aucune formule des nouvelles bornes, ni en C ni en maths generales, ni en prose pas a pas ; chaque `awk` convertit UN pixel, tout en nombres litteraux.
// - fleches : translater le rectangle, de combien bouge un pixel selon le zoom, et la question de l'unite laissee ouverte. Aucun gestionnaire de touche.
// - palette : l'idee et des questions. Aucune fonction de palette, aucun decalage code.
// - autre fractale : Burning Ship et z^3 + c sur UN point, UN tour, a la main ; l'`awk` ne contient que des nombres. Aucune fonction d'iteration, aucune boucle.
// Pas de lien Wikipedia (Mandelbrot, Julia, Burning Ship).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const exacte = (sortie: string) => `(?<![\\s\\S])${sortie.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(?![\\s\\S])`

// Le pixel (200, 150) d'une fenetre 800 x 600, converti trois fois : dans le rectangle de depart, puis dans deux rectangles zoomes d'un facteur 2 qui ne
// respectent PAS la contrainte (autour du centre de l'image, autour du point vise). Tout en nombres, un pixel par ligne, aucune borne en variable.
const TROIS = `awk 'BEGIN { printf "%g %+gi\\n", -2 + 200 * 3 / 800, 1.2 - 150 * 2.4 / 600 }'
awk 'BEGIN { printf "%g %+gi\\n", -1.25 + 200 * 1.5 / 800, 0.6 - 150 * 1.2 / 600 }'
awk 'BEGIN { printf "%g %+gi\\n", -2 + 200 * 1.5 / 800, 1.2 - 150 * 1.2 / 600 }'`

const TROIS_SORTIE = `-1.25 +0.6i
-0.875 +0.3i
-1.625 +0.9i`

// Les keysyms des fleches, dans l'en-tete X11 du banc.
const FLECHES = `grep -E '^#define XK_(Left|Up|Right|Down) ' /usr/include/X11/keysymdef.h
printf '%d %d %d %d\\n' 0xff51 0xff52 0xff53 0xff54`

const FLECHES_SORTIE = `#define XK_Left                          0xff51  /* Move left, left arrow */
#define XK_Up                            0xff52  /* Move up, up arrow */
#define XK_Right                         0xff53  /* Move right, right arrow */
#define XK_Down                          0xff54  /* Move down, down arrow */
65361 65362 65363 65364`

// Un deplacement de 0.5 dans le plan, mesure en pixels selon la largeur du rectangle (3, 3 / 1024, 3 x 1024) sur 800 pixels.
const PAS = `awk 'BEGIN {
  printf "vue de depart : %g pixels\\n", 0.5 / (3 / 800)
  printf "dix zooms avant : %g largeurs de fenetre\\n", 0.5 / (3 / 1024)
  printf "dix zooms arriere : %g pixel\\n", 0.5 / (3 * 1024 / 800)
}'`

const PAS_SORTIE = `vue de depart : 133.333 pixels
dix zooms avant : 170.667 largeurs de fenetre
dix zooms arriere : 0.130208 pixel`

// Un tour, un point : z = -1 + i et c = -1 + i. Les carres et le cube sont deja developpes a la main dans la page (a, b et -2i ecrits en nombres).
const UN_TOUR = `awk 'BEGIN {
  printf "z^2 + c      : %g %+gi\\n", (-1) * (-1) - 1 * 1 + (-1), 2 * (-1) * 1 + 1
  printf "Burning Ship : %g %+gi\\n", 1 * 1 - 1 * 1 + (-1), 2 * 1 * 1 + 1
  printf "z^3 + c      : %g %+gi\\n", 0 * (-1) - (-2) * 1 + (-1), 0 * 1 + (-2) * (-1) + 1
}'`

const UN_TOUR_SORTIE = `z^2 + c      : -1 -1i
Burning Ship : -1 +3i
z^3 + c      : 1 +3i`

export const bonus: DocsPage = {
  projet: 'fract-ol',
  slug: 'bonus',
  titre: 'Bonus',
  intro: `Après cette page, tu sauras dire ce qu'exige un zoom qui suit la souris et le vérifier à la main sur un exemple, pourquoi des flèches qui déplacent d'une quantité fixe deviennent inutilisables après quelques crans, ce que change une palette qui bouge, et ce qui compte comme une troisième fractale. Les formules, c'est toi qui les trouves${N}: la page te donne de quoi vérifier les tiennes.`,
  duree: '25 min avec les calculs à la main',
  prerequis: { slug: 'du-pixel-au-plan', titre: 'Du pixel au plan complexe' },
  mans: ['man 2 gettimeofday'],
  comprendre: [
    { type: 'titre', id: 'regles', texte: 'Avant de commencer' },
    {
      type: 'texte',
      texte: `Le bonus (chapitre VIII) tient en quatre lignes${N}: «${N}One more different fractal (more than a hundred different types of fractals are referenced online).${N}», «${N}The zoom follows the actual mouse position.${N}», «${N}In addition to zooming, allow moving the view using the arrow keys.${N}» et «${N}Make the color range shift.${N}» Le sujet prévient juste avant${N}: «${N}Don't spend too much time on this assignment!${N}»`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Le bonus n'est évalué que si la partie obligatoire est «${N}PERFECT${N}». Une croix qui ne ferme pas, une fuite à ESC, un argument faux qui ouvre quand même une fenêtre${N}: les quatre lignes ne comptent plus ([Vue d'ensemble](/comprendre/fract-ol/vue-ensemble)). Les règles communes (chapitre IV) demandent aussi des fichiers \`_bonus.{c/h}\` («${N}unless the subject specifies otherwise${N}») et une règle \`bonus\` dans le Makefile.`,
    },

    { type: 'titre', id: 'zoom-souris', texte: `Zoomer vers la souris${N}: la contrainte` },
    {
      type: 'texte',
      texte: `Dans [Du pixel au plan complexe](/comprendre/fract-ol/du-pixel-au-plan), le zoom gardait le **centre** du rectangle${N}: c'est assez pour la partie obligatoire. La feuille de correction (capture de 2022) note au bonus un zoom qui «${N}works where the mouse is and not only at the center of the image${N}». Ce que ça veut dire tient en une phrase, et c'est la seule chose à retenir de cette section${N}:`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Le point du plan qui est sous la souris avant le cran doit être encore sous la souris après.** Tout le reste de l'image s'approche ou s'éloigne de lui${N}; lui ne bouge pas à l'écran.`,
    },
    {
      type: 'texte',
      texte: `Une contrainte n'est pas une formule${N}: c'est un test. Tu peux t'en servir pour vérifier n'importe quel rectangle, le tien compris. Voici l'exemple de toute la section, la fenêtre jouet de la page Du pixel au plan complexe.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Avant le cran', texte: `Fenêtre 800 × 600, rectangle [-2, 1] × [-1.2, 1.2] (3 de large, 2.4 de haut). La souris est sur le pixel **(200, 150)**, et le hook de la molette reçoit justement \`x = 200\` et \`y = 150\` ([La souris et la molette](/comprendre/fract-ol/souris-et-molette)).` },
        { titre: 'Le point sous la souris', texte: `En largeur${N}: 200 × 3 / 800 = 0.75 à partir de -2, soit **-1.25**. En hauteur${N}: 150 × 2.4 / 600 = 0.6, **vers le bas** à partir de 1.2, soit **0.6**. Sous la souris${N}: -1.25 + 0.6i.` },
        { titre: 'Le cran', texte: `Zoom avant d'un facteur 2${N}: le nouveau rectangle fait 1.5 de large et 1.2 de haut. Reste à choisir **où** le poser.` },
        { titre: 'Le test', texte: `Dans le nouveau rectangle, le pixel (200, 150) doit redonner **-1.25 + 0.6i**. S'il donne autre chose, le point a glissé sous la souris${N}: le zoom ne suit pas la souris.` },
      ],
    },
    {
      type: 'texte',
      texte: `Deux idées viennent vite, et les deux sont fausses. La première garde le centre de l'image${N}: [-1.25, 0.25] × [-0.6, 0.6], le zoom de la partie obligatoire. La seconde **centre** le nouveau rectangle sur le point visé${N}: 0.75 de part et d'autre de -1.25, 0.6 de part et d'autre de 0.6, soit [-2, -0.5] × [0, 1.2]. La commande convertit le pixel (200, 150) trois fois${N}: avant le cran, puis dans chacun des deux rectangles, tout en nombres. Prédis les deux dernières lignes${N}: laquelle redonne -1.25 + 0.6i${N}?`,
    },
    {
      type: 'prediction',
      id: 'deux-faux',
      terminal: 'bash',
      commande: TROIS,
      placeholder: 'Le point sous (200, 150) avant, puis dans le rectangle centré sur l\'image, puis dans celui centré sur le point',
      sortie: TROIS_SORTIE,
      surligner: ['-0.875 +0.3i', '-1.625 +0.9i'],
      explication: `**Aucune.** Avec le rectangle centré sur l'image, -1.25 + 0.6i est devenu son coin haut gauche${N}: il a filé au pixel (0, 0), et sous la souris on trouve -0.875 + 0.3i. Avec le rectangle centré sur le point, -1.25 + 0.6i est au **milieu** du rectangle, donc au milieu de la fenêtre, en (400, 300)${N}: le point a sauté sous les yeux du correcteur, et sous la souris on trouve -1.625 + 0.9i. C'est une erreur fréquente du bonus${N}: «${N}zoomer vers la souris${N}» n'est pas «${N}centrer sur la souris${N}». Le bon rectangle existe, il a la même taille (1.5 sur 1.2), et il est unique${N}: à toi de le trouver, plus bas dans «${N}Essaie${N}».`,
      verif: { commande: TROIS, attendu: exacte(TROIS_SORTIE) },
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Deux contrôles à faire sur ton programme, sans rien calculer. La souris pile au milieu de la fenêtre${N}: ton zoom doit donner le même rectangle que le zoom vers le centre. Un cran avant puis un cran arrière, souris immobile${N}: tu dois retrouver le rectangle de départ, aux arrondis près ([Précision des double](/comprendre/fract-ol/precision-des-double)). Et pour tout le reste, affiche dans le terminal le point sous la souris avant et après chaque cran${N}: les deux doivent être égaux.`,
    },

    { type: 'titre', id: 'fleches', texte: `Les flèches${N}: translater le rectangle` },
    {
      type: 'texte',
      texte: `Déplacer la vue, c'est **translater** le rectangle${N}: sa largeur et sa hauteur ne changent pas, les deux bornes d'un même axe bougent de la même quantité. Les flèches arrivent dans ton hook de clavier comme ESC, avec leur keysym. Prédis les quatre valeurs, en décimal${N}: ESC valait 65307.`,
    },
    {
      type: 'prediction',
      id: 'keysyms',
      terminal: 'bash',
      commande: FLECHES,
      placeholder: 'Les keysyms de gauche, haut, droite, bas',
      sortie: FLECHES_SORTIE,
      surligner: ['0xff51', '65361 65362 65363 65364'],
      explication: `Quatre valeurs qui se suivent, dans l'ordre gauche, haut, droite, bas${N}: 65361 à 65364. Le hook reçoit le nombre, pas le nom. Appui ou relâchement, et ce que fait une touche maintenue, c'est pour [Événements et boucle](/comprendre/so_long/evenements-et-boucle) de so_long. Une question de sens reste pour toi${N}: flèche gauche, l'image doit-elle glisser vers la gauche, ou est-ce la «${N}caméra${N}» qui part à gauche${N}? Et pour la flèche haut, n'oublie pas que la partie imaginaire monte quand le \`y\` de l'écran descend.`,
      verif: { commande: FLECHES, attendu: exacte(FLECHES_SORTIE) },
    },
    {
      type: 'texte',
      texte: `La fiche demande plus qu'un déplacement${N}: «${N}It should also work with the zoom: if an arrow is pressed, the view should move if the user didn't zoom in or out, but also if they did.${N}» Prends une flèche qui translate le rectangle de 0.5 dans le plan, quel que soit le zoom. Dans la vue de départ (3 de large sur 800 pixels), de combien de pixels bouge l'image${N}? Après dix zooms avant d'un facteur 2 (largeur 3 / 1024), de combien de **fenêtres**${N}? Après dix zooms arrière (3 × 1024), de combien de pixels${N}?`,
    },
    {
      type: 'prediction',
      id: 'pas-fleche',
      terminal: 'bash',
      commande: PAS,
      placeholder: 'Le déplacement de 0.5, en pixels puis en largeurs de fenêtre, selon le zoom',
      sortie: PAS_SORTIE,
      surligner: ['170.667 largeurs de fenetre', '0.130208 pixel'],
      explication: `133 pixels au départ, un pas raisonnable. Après dix crans avant, **170 fenêtres**${N}: un appui t'envoie dans une région que tu n'as jamais vue, souvent toute noire ou toute d'une couleur. Après dix crans arrière, **0.13 pixel**${N}: l'image bouge de moins d'un pixel, même après cinq appuis. C'est exactement le cas que la fiche teste. La question est pour toi, et tu devras défendre ta réponse${N}: un appui doit-il déplacer d'une distance fixe **dans le plan**, ou d'un nombre fixe **de pixels**${N}?`,
      verif: { commande: PAS, attendu: exacte(PAS_SORTIE) },
    },

    { type: 'titre', id: 'couleurs', texte: 'Une palette qui bouge' },
    {
      type: 'texte',
      texte: `«${N}Make the color range shift.${N}» Le sujet n'en dit pas plus, et la fiche reste aussi vague${N}: «${N}Either you say Ouhaaa because it's very beautiful. Either you say Ouhaaa because it's insanely psychedelic. Either you say Ouhaaa because the colors change.${N}» Une idée répandue${N}: faire **glisser** les couleurs le long des rangs, d'un cran à chaque appui sur une touche, ou au fil du temps. Les bandes de [Des itérations aux couleurs](/comprendre/fract-ol/iterations-et-couleurs) semblent alors couler vers l'ensemble, ou s'en éloigner.`,
    },
    {
      type: 'texte',
      texte: `Ce qui change, c'est la correspondance entre un rang et une couleur${N}; le rang de chaque point, lui, ne change pas, puisque ni le rectangle ni le maximum n'ont bougé. D'où la question qui décide de tout le reste${N}: ton programme garde-t-il quelque part le rang de chaque pixel${N}? Dans la fenêtre carrée 800 × 800 de l'Essaie d'[Image et rendu](/comprendre/fract-ol/image-et-rendu), s'il le garde, un décalage coûte 640${N}000 couleurs à réécrire${N}; s'il ne le garde pas, il refait jusqu'à 64 millions d'itérations avec un maximum de 100 pour retrouver des rangs qu'il connaissait déjà. Combien de mémoire coûte ce qu'il faudrait garder, et quand faut-il le recalculer${N}?`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Un décalage au fil du temps demande d'être appelé sans événement${N}: \`mlx_loop_hook\`, et une lecture de l'heure avec \`gettimeofday\` (autorisée par le sujet) pour ne pas aller à la vitesse du processeur. Les deux sont expliqués dans [Bonus${N}: ennemis et animation](/comprendre/so_long/bonus-ennemis-animation) de so_long. Deux questions avant d'écrire une ligne${N}: les points **dedans** doivent-ils changer de couleur eux aussi${N}? Et que devient ton décalage si le correcteur double le maximum d'itérations${N}?`,
    },

    { type: 'titre', id: 'autre-fractale', texte: 'Une troisième fractale' },
    {
      type: 'texte',
      texte: `Le sujet compte «${N}more than a hundred different types of fractals${N}», la fiche veut une fractale «${N}actually a fractal different than the two mandatory ones${N}». Une Julia d'un autre \`c\` n'en est **pas** une${N}: c'est la même règle, avec un autre paramètre. Les choix fréquents changent la règle elle-même${N}: une autre puissance, z³ + c au lieu de z² + c${N}; le **Burning Ship**, qui remplace avant chaque carré les deux parties de z par leurs valeurs absolues (a + bi devient |a| + |b|i)${N}; ou une famille plus éloignée, comme la fractale de Newton. La différence se voit sur un seul point, un seul tour.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Le point', texte: `c = -1 + i, et comme pour Mandelbrot z₀ = 0, donc z₁ = c = -1 + i pour les trois règles. C'est le tour suivant, de z₁ à z₂, qui les sépare.` },
        { titre: 'z² + c', texte: `Tu as déjà calculé (-1 + i)² dans [Itérer et s'échapper](/comprendre/fract-ol/iteration-et-echappement)${N}: a = -1, b = 1, a² - b² = 0 et 2ab = -2, donc -2i. Plus c${N}: z₂ = **-1 - i**.` },
        { titre: 'Burning Ship', texte: `D'abord les valeurs absolues${N}: -1 + i devient 1 + i. Puis le carré${N}: a = 1, b = 1, a² - b² = 0 et 2ab = 2, donc 2i. Plus c${N}: z₂ = **-1 + 3i**.` },
        { titre: 'z³ + c', texte: `z³ = z² × z, sans nouvelle formule ([Nombres complexes](/comprendre/fract-ol/nombres-complexes))${N}: (-2i) × (-1 + i) = 2i - 2i² = 2 + 2i. Plus c${N}: z₂ = **1 + 3i**.` },
      ],
    },
    {
      type: 'prediction',
      id: 'un-tour',
      terminal: 'bash',
      commande: UN_TOUR,
      placeholder: 'z₂ pour c = -1 + i, avec z² + c, Burning Ship et z³ + c',
      sortie: UN_TOUR_SORTIE,
      surligner: ['-1 +3i', '1 +3i'],
      explication: `Trois règles, trois points différents dès le deuxième tour. La commande ne fait que recopier tes calculs, nombre par nombre${N}: le Burning Ship y a déjà ses valeurs absolues (1 et 1), le cube y est le produit de -2i par -1 + i. |-1 + 3i| = √10 ≈ 3.16 et |1 + 3i| aussi${N}: avec le Burning Ship et avec z³ + c, ce point dépasse 2 dès z₂. Avec z² + c, |-1 - i| = √2 ne dépasse pas 2${N}; le tour d'après donne (-1 - i)² + c = 2i - 1 + i = -1 + 3i, qui sort à z₃. Même point, autre rang, autre couleur${N}: c'est en millions de points comme celui-là que les images diffèrent.`,
      verif: { commande: UN_TOUR, attendu: exacte(UN_TOUR_SORTIE) },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Avant de comparer ton image à une image de référence, deux questions. Le seuil 2 de [Itérer et s'échapper](/comprendre/fract-ol/iteration-et-echappement) tient-il encore pour ta nouvelle règle${N}? Reprends la minoration avec ta règle${N}: que vaut le module de (|a| + |b|i)², et celui de z³${N}? Et avant de croire ton \`y\` faux devant une image du Burning Ship, regarde comment ta source oriente l'axe imaginaire. Enfin, la fiche admet des paramètres en plus «${N}for example for the bonus part${N}»${N}: le nom de ta troisième fractale sur la ligne de commande, et ton message d'aide, doivent suivre ([Arguments et message d'aide](/comprendre/fract-ol/arguments-et-aide)).`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'loupe', texte: 'La loupe, sur papier' },
    {
      type: 'texte',
      texte: `Reprends l'exemple de la section «${N}Zoomer vers la souris${N}»${N}: fenêtre 800 × 600, rectangle [-2, 1] × [-1.2, 1.2], souris en (200, 150), zoom avant d'un facteur 2. Cherche le rectangle de 1.5 sur 1.2 dans lequel le pixel (200, 150) redonne -1.25 + 0.6i. Une question pour démarrer${N}: à quelle fraction de la largeur de la fenêtre est le pixel 200, et à quelle fraction de la hauteur est la ligne 150${N}? Où doit donc se trouver -1.25 + 0.6i dans le nouveau rectangle${N}?`,
    },
    {
      type: 'texte',
      texte: `Pour vérifier ton rectangle, convertis le pixel (200, 150) dedans, à la main comme dans la section, puis avec une ligne d'\`awk\` que tu écris toi-même. Une seule sortie est juste${N}: \`-1.25 +0.6i\`. Puis vérifie un second pixel, le coin (0, 0)${N}: tombe-t-il bien sur le coin haut gauche de ton rectangle${N}? Le bon rectangle est dans la réponse d'une question de «${N}Vérifie${N}», à ne lire qu'après.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Une autre souris', texte: `Même fenêtre, même rectangle de départ, souris en (600, 450), zoom avant d'un facteur 2. Quel point est sous la souris, et quel rectangle le garde${N}? Compare avec l'exemple${N}: qu'est-ce qui a changé de côté${N}?` },
        { titre: 'Un zoom arrière', texte: `Souris en (200, 150), zoom **arrière** d'un facteur 2${N}: le nouveau rectangle fait 6 sur 4.8. Où le poser${N}? Puis enchaîne avec ton zoom avant de tout à l'heure, souris immobile${N}: retrouves-tu [-2, 1] × [-1.2, 1.2]${N}?` },
        { titre: 'La souris au bord', texte: `Souris en (0, 0)${N}: quel point du rectangle ne bouge pas${N}? Et avec la souris en (799, 599)${N}?` },
      ],
    },

    { type: 'titre', id: 'sur-papier', texte: 'Trois questions sur papier' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Des flèches, après le zoom', texte: `Ta flèche déplace de 0.5 dans le plan. Combien de zooms avant d'un facteur 2, depuis une largeur de 3, avant qu'un seul appui fasse sortir de la fenêtre tout ce qu'elle montrait${N}? Et si ta flèche déplaçait d'un dixième de la largeur du rectangle, combien de pixels bougerait l'image, au départ puis après dix zooms${N}?` },
        { titre: 'Burning Ship ou Mandelbrot', texte: `Même calcul d'un tour, mais pour c = -1 - i (donc z₁ = -1 - i)${N}: que donnent z² + c et le Burning Ship${N}? Pour quels z les deux règles donnent-elles le même tour, et pourquoi les deux images se ressemblent-elles alors dans une partie du plan${N}?` },
        { titre: `Le prix d'un décalage`, texte: `Fenêtre 800 × 800, maximum 100, la moitié des points dedans. Ta palette glisse d'un cran par seconde. Combien d'itérations par seconde si ton programme recalcule tout, et combien s'il a gardé le rang de chaque pixel${N}?` },
      ],
    },
  ],
  verifie: [
    {
      question: `Zoom vers la souris${N}: quel point ne doit pas bouger à l'écran${N}?`,
      options: [`Le centre de l'image`, `Le point du plan qui est sous la souris`, `Le coin haut gauche de la fenêtre`, `Le point 0 + 0i`],
      bonne: 1,
      explication: `C'est toute la contrainte du bonus${N}: le point sous le curseur avant le cran est encore sous le curseur après. Le centre de l'image ne reste fixe que si la souris est au milieu.`,
      revoir: 'zoom-souris',
    },
    {
      question: `Fenêtre 800 × 600, rectangle [-2, 1] × [-1.2, 1.2], souris en (200, 150), zoom avant d'un facteur 2. Quel rectangle suit la souris${N}?`,
      options: ['[-1.25, 0.25] × [-0.6, 0.6]', '[-2, -0.5] × [0, 1.2]', '[-1.625, -0.125] × [-0.9, 0.3]', '[-1.625, -0.125] × [-0.3, 0.9]'],
      bonne: 3,
      explication: `Dans [-1.625, -0.125] × [-0.3, 0.9], le pixel (200, 150) redonne -1.625 + 200 × 1.5 / 800 = -1.25 et 0.9 - 150 × 1.2 / 600 = 0.6${N}: le point n'a pas bougé. Le premier garde le centre de l'image, le deuxième centre le rectangle sur le point (qui saute au milieu de la fenêtre), le troisième oublie que \`y\` descend.`,
      revoir: 'zoom-souris',
    },
    {
      question: `Une flèche déplace de 0.5 dans le plan. Après dix zooms avant d'un facteur 2 depuis une largeur de 3, que voit-on à chaque appui${N}?`,
      options: [`Un déplacement de 133 pixels, comme au départ`, `Un saut d'environ 170 largeurs de fenêtre`, `Rien, le déplacement est trop petit`, `La même chose qu'avant le zoom, en plus net`],
      bonne: 1,
      explication: `La largeur est passée à 3 / 1024${N}: 0.5 / (3 / 1024) ≈ 170.7. Un déplacement fixe dans le plan devient énorme après un zoom avant, et invisible après un zoom arrière.`,
      revoir: 'fleches',
    },
    {
      question: `Une Julia avec un autre \`c\` compte-t-elle comme troisième fractale${N}?`,
      options: ['Oui, l\'image est différente', `Non${N}: c'est la même règle, avec un autre paramètre`, 'Oui, si `c` a une partie imaginaire', 'Seulement si le correcteur ne la connaît pas'],
      bonne: 1,
      explication: `La fiche veut une fractale «${N}actually a fractal different than the two mandatory ones${N}». Changer \`c\`, c'est ce que la partie obligatoire demande déjà. Il faut changer la règle${N}: une autre puissance, le Burning Ship, Newton…`,
      revoir: 'autre-fractale',
    },
    {
      question: `Ta palette glisse d'un cran. Faut-il refaire les itérations de chaque pixel${N}?`,
      options: [`Oui, toujours`, `Non, si ton programme a gardé le rang de chaque pixel${N}: seules les couleurs changent`, `Non, le serveur X décale les couleurs seul`, `Oui, parce que le maximum change`],
      bonne: 1,
      explication: `Le rectangle et le maximum n'ont pas bougé, donc les rangs non plus. Les garder coûte de la mémoire, les recalculer coûte jusqu'à 64 millions d'itérations par image en 800 × 800, avec un maximum de 100.`,
      revoir: 'couleurs',
    },
    {
      question: `La croix ne ferme pas ta fenêtre, mais tes quatre bonus marchent. Le bonus est-il évalué${N}?`,
      options: ['Oui, il est noté à part', `Non${N}: la partie obligatoire doit être parfaite`, 'Oui, mais à moitié', 'Seulement le zoom vers la souris'],
      bonne: 1,
      explication: `Le bonus n'est évalué que si l'obligatoire est «${N}PERFECT${N}», et le sujet exige que la croix ferme la fenêtre proprement.`,
      revoir: 'regles',
    },
  ],
  defi: `Ton correcteur te demande que la touche \`+\` zoome vers le centre et la molette vers la souris, ou d'ajouter une touche qui passe de z² + c à z³ + c. Fais l'une des deux dans ton fract-ol, sans IA. Pour le zoom${N}: ton code a-t-il un seul endroit qui zoome, à qui on donne le point fixe, ou deux${N}? Vérifie devant lui, sur le pixel (200, 150), que le point sous la souris n'a pas bougé. Pour la puissance${N}: combien de lignes as-tu touchées, et le seuil 2 tient-il encore${N}?`,
  precedent: { slug: 'image-et-rendu', titre: 'Image et rendu' },
  suivant: null,
}
