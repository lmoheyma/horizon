// Page « Textures des murs » : matiere dans docs/ressources/cub3d-carte.md, concept 7, §1.2 (« facing », sujet muet), §2.1 (bloc « Walls » de la fiche),
// §2.3 (texture absente, largeur impaire, None), §5.B.1 et §5.B.4 (deux lectures de « facing », aucune bonne reponse), annexe A (rayon.awk, texel.c).
// Les sorties sont celles de l'image amd64 du banc partage avec so_long (gcc 11.4, glibc 2.35, mawk 1.3.4) ; chaque `verif` est rejouee par `bash --posix -c`.
// Regle anti-corrigé (carte §5, relecture stricte) : tout est chiffre sur UN rayon, celui des pages precedentes (depart (1,5 ; 2,5), direction (1 ; -0,5),
// mur en (4,5 ; 1) par la ligne horizontale y = 1, distance perpendiculaire 3, colonne de 160 px). Chaque awk ne fait que des calculs litteraux, en une ligne, un par section (relecture finale) :
// ni variable, ni fonction, ni enchainement face -> position -> colonne -> pas -> pixels. Chaque grandeur est expliquee dans sa section, separement.
// Restent des questions : la face pour les trois autres cas (famille, signe), le retournement de la colonne selon la face (miroir), la ligne de texture
// d'un pixel de la colonne, le pas vertical et la boucle, le mur plus proche que 1. « Facing » : deux lectures, aucune tranchee (ruling) ; la coherence seule.
// La lecture d'un texel renvoie a so_long `images-et-tuiles` (adresse d'un pixel, mlx_xpm_file_to_image) : aucun code MiniLibX ici.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

// Un rayon en dur, nombres des pages precedentes : la position sur le mur et la colonne d'une texture de 64 (section « Où sur le mur »).
const UN_RAYON = `awk 'BEGIN { printf "partie fractionnaire %g ; colonne %d sur 64\\n", 4.5 - 4, 0.5 * 64 }'`
const SORTIE_UN_RAYON = 'partie fractionnaire 0.5 ; colonne 32 sur 64'

// Le rapport 160 / 64, seul, dans sa section « Combien de pixels par ligne ».
const ECHELLE = `awk 'BEGIN { printf "%g pixels par ligne de texture\\n", 160 / 64 }'`
const SORTIE_ECHELLE = '2.5 pixels par ligne de texture'

// Deux conversions isolees, sans rayon : %d tronque comme (int) en C.
const TRONQUE = `awk 'BEGIN { printf "%g -> %d ; %g -> %d\\n", 0.999 * 64, 0.999 * 64, 0.5 * 13, 0.5 * 13 }'`
const SORTIE_TRONQUE = '63.936 -> 63 ; 6.5 -> 6'

// Sortie exacte, du debut a la fin : la sortie affichee et la regex ne peuvent pas diverger.
const exacte = (s: string) => '(?<![\\s\\S])' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\n/g, '\\n') + '\\s*(?![\\s\\S])'

export const texturesDesMurs: DocsPage = {
  projet: 'cub3d',
  slug: 'textures-des-murs',
  titre: 'Textures des murs',
  intro: `Après cette page, tu sauras dire quelle **face** d'un mur un rayon touche, pourquoi «${N}facing${N}» se lit de deux façons que ni le sujet ni la fiche ne tranchent, **où** sur le mur tombe le point touché et quelle **colonne** de la texture il désigne, et combien de pixels d'écran couvre une ligne de texture sur la colonne de mur trouvée à la page précédente. Tout est chiffré sur **un** rayon. Retourner la texture sur certaines faces, choisir la ligne de texture de chaque pixel et dessiner la colonne, c'est à toi.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'distance-et-fisheye', titre: 'Distance et fisheye' },
  mans: ['man 3 floor', 'man ./man/man3/mlx_new_image.3'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet dit des textures' },
    {
      type: 'texte',
      texte: `Une phrase${N}: «${N}Display different wall textures (the choice is yours) that vary depending on which side the wall is facing (North, South, East, West).${N}» Le \`.cub\` donne les quatre chemins, \`NO\`, \`SO\`, \`WE\` et \`EA\`. La fiche de correction (capture de 2023), bloc «${N}Walls${N}»${N}: «${N}The wall's texture vary depending on which compass point the wall is facing (north, south, east, west). Check that the textures on the walls and perspective are visible and correct.${N}» Elle fait aussi changer le chemin d'une texture pour voir le rendu changer, et «${N}check that if you set a non-existent path it raises an error${N}».`,
    },
    {
      type: 'texte',
      texte: `Trois grandeurs, chacune dans sa section${N}: la **texture** (elle dépend de la face touchée), la **colonne** de cette texture, et l'**échelle** de la texture sur la hauteur du mur. La page les chiffre sur le rayon des deux pages précédentes${N}: départ \`(1,5${N}; 2,5)\`, direction \`(1${N}; −0,5)\`, mur touché en \`(4,5${N}; 1)\` par la ligne horizontale \`y = 1\`, dans la case \`(4, 0)\`, distance perpendiculaire 3, colonne de 160 pixels sur un écran de 480.`,
    },

    { type: 'titre', id: 'face', texte: 'Quelle face' },
    {
      type: 'texte',
      texte: `Une case de mur a quatre faces. Une ligne **horizontale** de la grille (\`y\` entier) porte les faces nord et sud des cases qu'elle sépare${N}; une ligne **verticale** (\`x\` entier), leurs faces est et ouest. La famille de la dernière ligne franchie, que tu as notée dans [Lancer un rayon](/comprendre/cub3d/lancer-un-rayon), dit donc «${N}nord ou sud${N}» ou «${N}est ou ouest${N}». Le **sens** du rayon tranche entre les deux.`,
    },
    {
      type: 'texte',
      texte: `Sur l'exemple, la ligne est horizontale et \`ry = −0,5\` est négatif${N}: avec \`y\` qui grandit vers le bas, comme dans [Joueur, direction et plan caméra](/comprendre/cub3d/joueur-direction-et-plan), le rayon monte vers le **nord**. Il entre dans la case \`(4, 0)\` par le bas${N}: il touche la face de cette case **tournée vers le sud**, celle qu'on voit quand on regarde vers le nord. À toi les trois autres cas${N}: ligne horizontale avec \`ry\` positif, ligne verticale avec \`rx\` positif, puis négatif. Et un rayon dont \`ry\` vaut 0 peut-il finir sur une ligne horizontale${N}?`,
    },

    { type: 'titre', id: 'facing', texte: `Deux lectures de «${N}facing${N}»` },
    {
      type: 'texte',
      texte: `«${N}which side the wall is facing${N}». Le rayon de l'exemple touche une face tournée vers le sud, vue par un joueur qui regarde vers le nord. Quelle texture y poser${N}?`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Lecture A', texte: `La texture du nord va sur ce qu'on voit en regardant vers le nord${N}: ici, \`NO\`. Le mur qu'on a devant soi en marchant vers le nord porte la texture du nord.` },
        { titre: 'Lecture B', texte: `La texture du nord va sur la face orientée vers le nord${N}: cette face-ci est orientée vers le sud, donc la texture \`SO\`. La texture suit la direction vers laquelle la face regarde, comme une façade «${N}exposée au sud${N}».` },
      ],
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `**Ni le sujet ni la fiche ne tranchent.** Les deux lectures donnent quatre textures différentes selon la face${N}: les deux respectent la phrase. Ce qui ne la respecte pas, c'est un mélange, par exemple la lecture A pour nord et sud et la lecture B pour est et ouest. Choisis une lecture, applique-la aux quatre faces, et sache dire laquelle en soutenance, sur un dessin.`,
    },

    { type: 'titre', id: 'position', texte: 'Où sur le mur' },
    {
      type: 'texte',
      texte: `Le point touché est sur une face d'une case de côté 1. Le long d'une face **horizontale**, seul \`x\` varie${N}; le long d'une face **verticale**, seul \`y\`. La position du point sur la face, entre 0 et 1, est la **partie fractionnaire** de cette coordonnée${N}: ce qui reste après avoir retiré la partie entière. Pour \`(4,5${N}; 1)\` sur la face horizontale, \`x = 4,5\` et la case commence à \`x = 4\`${N}: \`4,5 − 4 = 0,5\`, le milieu de la face.`,
    },
    {
      type: 'texte',
      texte: `Une texture est une image${N}: des colonnes de pixels, de 0 à sa largeur moins 1. Pour une texture de 64 de large, la position 0,5 tombe sur la colonne \`0,5 × 64 = 32\`. 64 est un exemple${N}: «${N}the choice is yours${N}», et rien n'oblige tes textures à être carrées ni à faire 64 pixels. L'\`awk\` ci-dessous refait ces deux calculs pour **ce** rayon, avec les nombres écrits en dur${N}: il ne connaît ni la grille, ni la texture, ni la colonne d'écran.`,
    },
    {
      type: 'prediction',
      id: 'un-rayon',
      terminal: 'bash',
      commande: UN_RAYON,
      placeholder: 'La position sur la face, et la colonne sur 64',
      sortie: SORTIE_UN_RAYON,
      surligner: ['partie fractionnaire 0.5', 'colonne 32 sur 64'],
      explication: `Le point est au milieu de la face (0,5), donc au milieu de la texture, colonne 32. Pour un point sur une face **verticale**, laquelle des deux coordonnées garderais-tu${N}? Et pour \`x = 4,25\`, la colonne est-elle la même pour un rayon qui va vers le nord et pour un rayon qui va vers le sud${N}? «${N}Essaie${N}» y revient.`,
      verif: { commande: UN_RAYON, attendu: exacte(SORTIE_UN_RAYON) },
    },
    {
      type: 'texte',
      texte: `La colonne doit être un entier, et la position est un \`double\`. Que donne la conversion quand la position est tout près de 1, ou quand la largeur est impaire${N}?`,
    },
    {
      type: 'prediction',
      id: 'tronque',
      terminal: 'bash',
      commande: TRONQUE,
      placeholder: '0,999 × 64 et 0,5 × 13 ramenés à un entier',
      sortie: SORTIE_TRONQUE,
      surligner: ['-> 63', '-> 6'],
      explication: `Le \`%d\` d'\`awk\` **tronque**, comme \`(int)\` en C pour un nombre positif${N}: 63,936 donne 63, la dernière colonne d'une texture de 64, et 6,5 donne 6 pour une texture de 13. Une partie fractionnaire est toujours strictement inférieure à 1${N}: la colonne 64, qui n'existe pas, est-elle atteignable${N}? Et si ton calcul de la position passe par une soustraction en \`double\` qui peut donner \`1,0\` ou un petit négatif, que lis-tu alors dans l'image${N}?`,
      verif: { commande: TRONQUE, attendu: exacte(SORTIE_TRONQUE) },
    },

    { type: 'titre', id: 'miroir', texte: 'Une texture à l\'envers' },
    {
      type: 'texte',
      texte: `Mets une lettre dans ta texture, un «${N}R${N}» par exemple. Sur un mur vu de face, le bord gauche de la lettre doit être à gauche de l'écran. Or, quand tu balaies l'écran de gauche à droite, le \`x\` des points touchés sur une face horizontale **croît** pour certaines faces et **décroît** pour d'autres${N}: cela dépend du côté d'où on la regarde. Avec la même règle «${N}colonne = position × largeur${N}» partout, certaines faces montrent leur «${N}R${N}» retourné.`,
    },
    {
      type: 'texte',
      texte: `Lesquelles${N}? La page ne le dit pas${N}: «${N}Essaie${N}» te le fait trouver sur deux joueurs, l'un tourné vers le nord, l'autre vers le sud. Le résultat dépend aussi de ton repère et du côté de ton plan caméra (un plan du mauvais côté retourne **toute** l'image, voir [Joueur, direction et plan caméra](/comprendre/cub3d/joueur-direction-et-plan)). La fiche demande des textures «${N}correct${N}»${N}: une texture asymétrique est le seul moyen de le vérifier.`,
    },

    { type: 'titre', id: 'texel', texte: 'Lire un pixel de la texture' },
    {
      type: 'texte',
      texte: `Charger un \`.xpm\` avec \`mlx_xpm_file_to_image\`, tester le \`NULL\`, puis trouver le pixel \`(x, y)\` d'une image avec \`size_line\` et \`bits_per_pixel\`${N}: tout cela est dans [Images et tuiles](/comprendre/so_long/images-et-tuiles). Une texture de cub3D est une image comme une autre${N}: la colonne trouvée plus haut est son \`x\`, la ligne que tu choisiras pour un pixel de l'écran est son \`y\`. Au banc, une texture de 13 pixels de large a un \`size_line\` de 52, soit \`13 × 4\`${N}: pas de remplissage ici, mais la MiniLibX ne le promet pas. Écris \`size_line\`, jamais \`largeur × 4\`. Un pixel \`None\` d'un xpm se lit \`0xFF000000\`.`,
    },
    {
      type: 'texte',
      texte: `Charge les quatre textures **une fois**, au lancement, et détruis-les à la fin. La fiche fait regarder la mémoire avec \`top\` pendant que le correcteur joue («${N}The memory used must not increase each time an action is made.${N}»)${N}: une texture rechargée à chaque image se voit. Et un chemin inexistant doit donner \`Error\` **au lancement**, pas au premier mur affiché.`,
    },

    { type: 'titre', id: 'echelle', texte: 'Combien de pixels par ligne' },
    {
      type: 'texte',
      texte: `Le mur de l'exemple occupe une colonne de 160 pixels d'écran (\`480 / 3\`, page précédente). La texture a, mettons, 64 lignes. Les 64 lignes de la texture doivent couvrir les 160 pixels${N}: combien de pixels d'écran par ligne de texture${N}?`,
    },
    {
      type: 'prediction',
      id: 'echelle-awk',
      terminal: 'bash',
      commande: ECHELLE,
      placeholder: 'Le nombre de pixels d\'écran par ligne de texture, 160 pour 64',
      sortie: SORTIE_ECHELLE,
      surligner: ['2.5 pixels'],
      explication: `\`160 / 64 = 2,5\`${N}: chaque ligne de la texture couvre en moyenne deux pixels et demi d'écran${N}; un mur plus loin, de 32 pixels, n'en montrerait qu'une sur deux.`,
      verif: { commande: ECHELLE, attendu: exacte(SORTIE_ECHELLE) },
    },
    {
      type: 'texte',
      texte: `Le reste est à toi. Pour le pixel numéro \`k\` de la colonne de mur, en partant du haut du mur, quelle ligne de la texture prends-tu${N}? Et le pixel \`k + 1\`, prend-il toujours une ligne différente de celle du pixel \`k\`${N}? Un pixel d'écran tombe le plus souvent **entre** deux lignes de texture${N}: prends-tu la ligne du dessus, la plus proche, ou un mélange des deux${N}? Ce choix se voit-il sur une texture de 64 pixels affichée sur 160${N}?`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `**Le mur plus proche que 1.** À la distance 0,5, sur un écran de 480, le mur mesure 960 pixels, dont la moitié hors de l'écran. Le premier pixel **visible** de la colonne correspond-il à la ligne 0 de la texture${N}? Si ton programme commence la texture au premier pixel visible, regarde ce qui se passe quand tu avances vers un mur${N}: le motif reste-t-il en place, ou glisse-t-il${N}? C'est un défaut que le correcteur voit tout de suite.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Cette page a chiffré, sur un rayon, la face, la position sur le mur, une colonne de texture et un rapport de hauteurs, chaque grandeur à part. Elle ne dit pas quelles faces retourner, quelle ligne de texture prend chaque pixel, ni comment dessiner la colonne. Ces choix, et la lecture de «${N}facing${N}», sont les tiens${N}: c'est eux qu'on te demandera d'expliquer.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'nord-et-sud', texte: 'Nord et sud, sur papier' },
    {
      type: 'texte',
      texte: `Grille de 5 colonnes et 4 lignes, murs sur le bord${N}: \`11111\` / \`10001\` / \`10001\` / \`11111\`. Pour chaque joueur, calcule à la main le point où le rayon de chaque bord de l'écran touche le mur, puis réponds aux questions.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Tourné vers le nord', texte: `Joueur en \`(2,5${N}; 2,5)\`. Le rayon du bord gauche est \`(−0,66${N}; −1)\`, celui du bord droit \`(0,66${N}; −1)\`. Où touchent-ils la ligne \`y = 1\`${N}? De gauche à droite de l'écran, \`x\` croît-il ou décroît-il${N}?` },
        { titre: 'Tourné vers le sud', texte: `Joueur en \`(2,5${N}; 1,5)\`. Avec la direction \`(0${N}; 1)\`, de quel côté est le plan caméra${N}? Déduis-en le rayon du bord gauche et celui du bord droit, et où ils touchent la ligne \`y = 3\`. Même question pour \`x\`.` },
        { titre: 'La lettre', texte: `Une texture «${N}ABCD${N}» (A dans les colonnes de gauche) sur les deux faces, avec «${N}colonne = position × largeur${N}». Sur laquelle lis-tu «${N}DCBA${N}»${N}? Refais le raisonnement pour un joueur tourné vers l'est et un vers l'ouest. Combien de faces sur quatre faut-il retourner, et retourner comment${N}?` },
      ],
    },

    { type: 'titre', id: 'deux-points', texte: 'Deux points, deux colonnes' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Un quart de face', texte: `Texture de 64 de large, point touché en \`(4,25${N}; 1)\` sur une face horizontale, vue par un joueur qui regarde vers le nord. Quelle face, quelle texture selon ta lecture, quelle colonne${N}? Et si le point \`(4,25${N}; 1)\` était touché par un rayon qui va vers le sud${N}?` },
        { titre: 'Une face verticale', texte: `Le rayon \`(1${N}; 0,33)\` de la colonne aux trois quarts, dans [Distance et fisheye](/comprendre/cub3d/distance-et-fisheye), touche la ligne \`x = 5\` en \`(5${N}; 3,655)\`, à la distance perpendiculaire 3,5. Quelle face, quelle coordonnée garder, quelle colonne d'une texture de 64${N}? Combien de pixels d'écran par ligne de texture, sur un écran de 480${N}?` },
        { titre: 'Une texture qui n\'est pas carrée', texte: `Mêmes questions avec une texture de 100 × 50. Quelle dimension sert pour la colonne, laquelle pour l'échelle verticale${N}?` },
      ],
    },

    { type: 'titre', id: 'trois-distances', texte: 'Trois distances, une texture' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'De près', texte: `Écran de 480, texture de 64 lignes, mur à la distance perpendiculaire 1. Hauteur de la colonne${N}? Combien de pixels d'écran par ligne de texture${N}?` },
        { titre: 'De loin', texte: `Même texture, mur à la distance 6, puis 12. Combien de pixels d'écran par ligne de texture${N}? Quand ce nombre passe sous 1, certaines lignes de la texture ne s'affichent plus${N}: lesquelles, avec la règle que tu as choisie pour la ligne de chaque pixel${N}?` },
        { titre: 'Contrôle', texte: `Pour chaque distance, la colonne entière montre-t-elle bien les 64 lignes de la texture, de la première à la dernière, ni plus ni moins${N}? Vérifie-le sur la première et la dernière ligne de la colonne.` },
      ],
    },

    { type: 'titre', id: 'dans-ton-cub3d', texte: 'Dans ton cub3D' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Quatre textures lisibles', texte: `Fais quatre xpm avec une lettre ou une flèche et un fond de couleur différent (un par face), et une petite carte avec une salle. Tourne-toi vers chaque point cardinal${N}: chaque face a-t-elle sa texture, selon la lecture que tu as choisie${N}? Aucune lettre n'est-elle à l'envers${N}?` },
        { titre: 'Le test de la fiche', texte: `Change le chemin d'une texture dans le \`.cub\`${N}: le rendu change-t-il${N}? Mets un chemin qui n'existe pas${N}: \`Error\` au lancement${N}? Puis joue une minute en regardant \`top\` dans un autre terminal${N}: la mémoire reste-t-elle stable${N}?` },
        { titre: 'Contre le mur', texte: `Avance jusqu'à coller un mur, face à lui. La texture reste-t-elle en place, ou glisse-t-elle vers le haut ou le bas quand tu avances${N}?` },
      ],
    },
  ],
  verifie: [
    {
      question: `Un rayon qui va vers le nord (\`ry < 0\`, \`y\` vers le bas) franchit en dernier une ligne horizontale. Quelle face du mur touche-t-il${N}?`,
      options: ['Sa face tournée vers le nord', 'Sa face tournée vers le sud', 'Sa face tournée vers l\'est', `Ça dépend de la lecture de «${N}facing${N}»`],
      bonne: 1,
      explication: `Il entre dans la case par le bas${N}: la face touchée est tournée vers le sud, vers le joueur. La lecture de «${N}facing${N}» change la **texture** qu'on y pose, pas la face touchée.`,
      revoir: 'face',
    },
    {
      question: `Point touché \`(4,5${N}; 1)\` sur une face horizontale, texture de 64 de large${N}: quelle colonne, sans retournement${N}?`,
      options: ['0', '4', '32', '63'],
      bonne: 2,
      explication: `Le long d'une face horizontale, seul \`x\` varie${N}: partie fractionnaire \`4,5 − 4 = 0,5\`, et \`0,5 × 64 = 32\`.`,
      revoir: 'position',
    },
    {
      question: `Point touché \`(5${N}; 2,75)\` sur une face verticale, texture de 64${N}: quelle colonne, sans retournement${N}?`,
      options: ['0', '48', '64', '320'],
      bonne: 1,
      explication: `Le long d'une face verticale, seul \`y\` varie${N}: partie fractionnaire 0,75, et \`0,75 × 64 = 48\`. Le \`x\` vaut 5 pile${N}: sa partie fractionnaire, 0, ne dit rien de la position sur la face.`,
      revoir: 'position',
    },
    {
      question: `Colonne de mur de 160 pixels d'écran, texture de 64 lignes${N}: combien de pixels d'écran couvre une ligne de texture, en moyenne${N}?`,
      options: ['1', '2,5', '64', '96'],
      bonne: 1,
      explication: `\`160 / 64 = 2,5\`. Une ligne de texture par pixel d'écran ne vaudrait que pour un mur de 64 pixels de haut.`,
      revoir: 'echelle',
    },
    {
      question: `Quelle lecture de «${N}which side the wall is facing${N}» le sujet impose-t-il${N}?`,
      options: [
        `La texture \`NO\` sur ce qu'on voit en regardant vers le nord`,
        `La texture \`NO\` sur la face orientée vers le nord`,
        `Aucune${N}: ni le sujet ni la fiche ne tranchent, il faut être cohérent sur les quatre faces`,
      ],
      bonne: 2,
      explication: `Les deux lectures respectent la phrase. Un mélange des deux, non. Ce qui compte en soutenance, c'est de dire laquelle tu as choisie et de le montrer.`,
      revoir: 'facing',
    },
    {
      question: `Position sur la face 0,999, texture de 64 de large${N}: quelle colonne, après conversion en entier${N}?`,
      options: ['63', '64', '63,936', '0'],
      bonne: 0,
      explication: `\`0,999 × 64 = 63,936\`, que la conversion tronque en 63, la dernière colonne. La colonne 64 n'existe pas${N}: une position égale à 1 la donnerait.`,
      revoir: 'position',
    },
    {
      question: `Pourquoi charger les quatre textures une seule fois, au lancement${N}?`,
      options: [
        `La fiche regarde la mémoire avec \`top\`${N}: une texture rechargée à chaque image la fait grimper, et un chemin inexistant doit donner \`Error\` dès le départ`,
        `\`mlx_xpm_file_to_image\` ne peut être appelée qu'une fois par programme`,
        `Le sujet l'écrit mot pour mot`,
      ],
      bonne: 0,
      explication: `«${N}The memory used must not increase each time an action is made.${N}» Et «${N}check that if you set a non-existent path it raises an error${N}»${N}: au lancement, pas au premier mur affiché. Le sujet, lui, ne dit rien du moment du chargement.`,
      revoir: 'texel',
    },
  ],
  defi: `Ton correcteur te demande d'échanger les textures est et ouest sans toucher au \`.cub\`, puis d'afficher les murs nord d'un seul ton plus sombre, et de dire à chaque fois quelle face tu as changée selon ta lecture de «${N}facing${N}». Fais-le dans ton cub3D, sans IA, et chronomètre-toi${N}: combien de lignes as-tu modifiées, et à quel endroit de ton code${N}?`,
  precedent: { slug: 'distance-et-fisheye', titre: 'Distance et fisheye' },
  suivant: { slug: 'deplacement-et-rotation', titre: 'Déplacement et rotation' },
}
