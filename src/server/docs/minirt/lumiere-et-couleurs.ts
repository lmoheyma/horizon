// Page « Lumière et couleurs » : matiere dans docs/ressources/minirt-carte.md, concept 8 (experiences 1 a 3, t1.sh et t4.sh), §2.3 (plan vu de dos, couleur au-dela de 255, ombre noire) et §5.B.1, 5.B.2.
// Les sorties sont celles de l'image amd64 du banc so_long, partage (gcc 11.4, glibc 2.35, mawk 1.3.4) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Regle anti-corrige (carte §5, ruling §5.B.2) : UN point d'une sphere (0, 0, 10 sur sp 0,0,20 20) et UNE lampe, puis UN point d'un mur, chacun calcule a la main.
// Chaque awk ne fait qu'un calcul, nombres en dur, sans variable, sans -v, sans boucle. Aucune fonction d'eclairage, ni en C ni en pseudo-code, aucune formule assemblee
// de la couleur d'un pixel : ambiante, N·L, ratio, produit canal par canal et plafond sont montres chacun a part ; leur combinaison, leur ordre et le sort d'un N·L
// negatif restent des questions. La normale de la sphere et du plan est nommee sur l'exemple, celle du cylindre reste une question. Rien sur les ombres (page suivante).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const exacte = (sortie: string) => `(?<![\\s\\S])${sortie.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(?![\\s\\S])`

// Sphere C = (0, 0, 20), r = 10, point P = (0, 0, 10) : (P - C) / r, puis la meme division par le diametre 20.
const NORMALE = `awk 'BEGIN { print (0 - 0) / 10, (0 - 0) / 10, (10 - 20) / 10 }'
awk 'BEGIN { print (0 - 0) / 20, (0 - 0) / 20, (10 - 20) / 20 }'`

const NORMALE_SORTIE = `0 0 -1
0 0 -0.5`

// Lampe en (0, 30, -30) : la fleche de P vers la lampe, puis sa norme.
const VERS_LAMPE = `awk 'BEGIN { print 0 - 0, 30 - 0, -30 - 10 }'
awk 'BEGIN { print sqrt(0*0 + 30*30 + (-40)*(-40)) }'`

const VERS_LAMPE_SORTIE = `0 30 -40
50`

// N = (0, 0, -1), L = (0, 0.6, -0.8).
const LAMBERT = `awk 'BEGIN { print 0*0 + 0*0.6 + (-1)*(-0.8) }'`

// La fleche (0, 30, -40) prise sans la normaliser.
const NON_NORMEE = `awk 'BEGIN { print 0*0 + 0*30 + (-1)*(-40) }'`

// Mur z = 30 ecrit avec n = (0, 0, 1), point (0, 0, 30), lampe en (0, 30, -10) : L = (0, 0.6, -0.8).
const MUR_RETOURNE = `awk 'BEGIN { print 0*0 + 0*0.6 + 1*(-0.8) }'`

// Meme mur, n = (0, 0, -1), lampe en (0, 30, 70), derriere : L = (0, 0.6, 0.8).
const LAMPE_DERRIERE = `awk 'BEGIN { print 0*0 + 0*0.6 + (-1)*0.8 }'`

// Ratio du spot de la scene du sujet (0.7) et N·L = 0.8.
const RATIO = `awk 'BEGIN { print 0.7 * 0.8 }'`

// A 0.2 255,255,255 sur la sphere 255,0,0 : ratio x (canal de A / 255) x canal de l'objet, trois canaux.
const AMBIANTE = `awk 'BEGIN { print 0.2 * 255 / 255 * 255, 0.2 * 255 / 255 * 0, 0.2 * 255 / 255 * 0 }'`

// A 0.5 255,51,0 sur un objet 100,200,255.
const AMBIANTE_COLOREE = `awk 'BEGIN { print 0.5 * 255 / 255 * 100, 0.5 * 51 / 255 * 200, 0.5 * 0 / 255 * 255 }'`

const ENTIER = `awk 'BEGIN { print 0.5 * 255, int(0.5 * 255), int(0.5 * 255 + 0.5) }'`

// Un canal a 300 range sans plafond, ses 24 bits bas, un vert a 300 ; puis 255.
const PLAFOND = `printf '0x%06X 0x%06X 0x%06X\\n' $(( (300 << 16) | (0 << 8) | 0 )) $(( ((300 << 16) | (0 << 8) | 0) & 0xFFFFFF )) $(( (0 << 16) | (300 << 8) | 0 ))
printf '0x%06X\\n' $(( (255 << 16) | (0 << 8) | 0 ))`

const PLAFOND_SORTIE = `0x12C0000 0x2C0000 0x012C00
0xFF0000`

export const lumiereEtCouleurs: DocsPage = {
  projet: 'minirt',
  slug: 'lumiere-et-couleurs',
  titre: 'Lumière et couleurs',
  intro: `Après cette page, tu sauras ce qu'est la normale d'une surface en un point, pourquoi un produit scalaire entre elle et la direction de la lampe mesure la lumière diffuse, ce que dit un résultat négatif, ce que font le ratio du spot et la lumière ambiante, comment deux couleurs se multiplient canal par canal, et ce que devient un canal qui dépasse 255. Tout se calcule à la main sur un point et une lampe à la fois. Elle ne te dit pas comment assembler ces morceaux en une couleur, dans quel ordre, ni quoi faire d'une valeur négative${N}: ces choix sont à toi.`,
  duree: '25 min avec les calculs à la main',
  prerequis: { slug: 'rayon-cylindre', titre: 'Rayon-cylindre' },
  mans: [],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet demande' },
    {
      type: 'texte',
      texte: `Une phrase du sujet, mot pour mot${N}: «${N}Light management: spot brightness, hard shadows, ambient lighting (objects are never completely in the dark). You must implement ambient and diffuse lighting.${N}» Deux lumières, donc. L'**ambiante**, ligne \`A\`${N}: «${N}ambient lighting ratio in the range [0.0,1.0]${N}», puis «${N}R, G, B colors in the range [0-255]${N}»${N}; une lumière qui vient de partout, la même en tout point. La **diffuse**, celle du spot, ligne \`L\`${N}: «${N}the light brightness ratio in the range [0.0,1.0]${N}», puis «${N}(unused in mandatory part) R, G, B colors in the range [0-255]${N}»${N}; elle vient d'un point, et chaque morceau de surface en reçoit plus ou moins selon la façon dont il est tourné vers elle.`,
    },
    {
      type: 'texte',
      texte: `La couleur du spot ne sert donc pas dans la partie obligatoire${N}: elle sert au bonus «${N}Colored and multi-spot lights${N}» (la page [Bonus](/comprendre/minirt/bonus) y revient). Ce que le sujet ne dit pas${N}: aucune formule, ni pour la diffuse, ni pour l'ambiante, ni pour la façon de les combiner. Le modèle de la lumière diffuse le plus courant porte un nom, **Lambert**, et c'est le sujet des trois sections suivantes.`,
    },

    { type: 'titre', id: 'normale', texte: `La normale${N}: une flèche perpendiculaire à la surface` },
    {
      type: 'texte',
      texte: `Pour dire comment une surface est tournée, il faut une flèche perpendiculaire à elle, la **normale** N, de longueur 1. Pour un plan, le fichier \`.rt\` la donne, la même en tout point (la [page Rayon-plan](/comprendre/minirt/rayon-plan)). Pour une sphère, elle change d'un point à l'autre${N}: en un point P de la surface, la flèche du centre C vers P est perpendiculaire à la surface, et sa longueur vaut r. La normale est donc **(P - C) / r**, tournée vers l'extérieur de la sphère.`,
    },
    {
      type: 'texte',
      texte: `Le point de la page${N}: P = (0, 0, 10), sur la sphère du sujet \`sp 0,0,20 20\`, centre (0, 0, 20), diamètre 20, donc r = 10 (|P - C| = 10, P est bien sur la surface). À la main${N}: P - C = (0, 0, -10), divisé par 10. Prédis N, puis ce qu'elle devient si le diamètre est pris pour le rayon.`,
    },
    {
      type: 'prediction',
      id: 'normale-sphere',
      terminal: 'bash',
      commande: NORMALE,
      placeholder: '(P - C) / r, puis la même division par 20',
      sortie: NORMALE_SORTIE,
      surligner: ['0 0 -1', '0 0 -0.5'],
      explication: `N = **(0, 0, -1)**, tournée vers les z négatifs, vers une caméra qui serait en (0, 0, 0). Divisée par 20, la flèche garde son sens mais ne mesure plus que **0.5**${N}: le piège du diamètre de la [page Rayon-sphère](/comprendre/minirt/rayon-sphere) revient ici, et il ne fait rien planter. La suite de la page montre ce qu'une normale trop courte fait à la lumière.`,
      verif: { commande: NORMALE, attendu: exacte(NORMALE_SORTIE) },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Et le cylindre${N}? La [page Rayon-cylindre](/comprendre/minirt/rayon-cylindre) t'a demandé de dessiner sa normale, en un point du tube et en un point d'un disque. Sur un disque, c'est un plan${N}: quelle est sa normale, et dans quel sens pour chacun des deux disques${N}? Sur le tube, elle est perpendiculaire à l'axe${N}: comment l'obtiens-tu${N}? Écris-la sur papier pour \`cy 0,0,0 0,1,0 2 4\` et le point (0, 0, -1), puis pour un axe quelconque${N}; vérifie que ta flèche est de longueur 1 et perpendiculaire à l'axe.`,
    },

    { type: 'titre', id: 'lambert', texte: `Lambert${N}: un produit scalaire` },
    {
      type: 'texte',
      texte: `La lampe est en (0, 30, -30). La lumière qui arrive en P dépend de l'angle entre la normale et la **direction vers la lampe**, la flèche de P vers la lampe, normalisée. [Wikipedia](https://en.wikipedia.org/wiki/Lambertian_reflectance) l'écrit${N}: «${N}The reflection is calculated by taking the dot product of the surface's unit normal vector, N, and a normalized light-direction vector, L${N}». Pour deux vecteurs de longueur 1, la [page Vecteurs](/comprendre/minirt/vecteurs-en-c) l'a montré, le produit scalaire **est** le cosinus de leur angle. Calcule d'abord la flèche de P vers la lampe, «${N}de qui vers qui${N}», puis sa norme.`,
    },
    {
      type: 'prediction',
      id: 'vers-lampe',
      terminal: 'bash',
      commande: VERS_LAMPE,
      placeholder: 'La lampe moins P, puis sa norme',
      sortie: VERS_LAMPE_SORTIE,
      surligner: ['0 30 -40', '50'],
      explication: `(0, 30, -40), de longueur **50** (900 + 1600 = 2500). Normalisée${N}: L = (0, 30 / 50, -40 / 50) = **(0, 0.6, -0.8)**. Le sens compte${N}: P moins la lampe donnerait la flèche de la lampe vers le point, et tous les signes de la suite s'inverseraient.`,
      verif: { commande: VERS_LAMPE, attendu: exacte(VERS_LAMPE_SORTIE) },
    },
    {
      type: 'texte',
      texte: `N = (0, 0, -1), L = (0, 0.6, -0.8). À la main${N}: N·L = 0 × 0 + 0 × 0.6 + (-1) × (-0.8). Prédis-le, et dis ce qu'il veut dire.`,
    },
    {
      type: 'prediction',
      id: 'n-dot-l',
      terminal: 'bash',
      commande: LAMBERT,
      placeholder: 'N·L pour N = (0, 0, -1) et L = (0, 0.6, -0.8)',
      sortie: '0.8',
      surligner: ['0.8'],
      explication: `N·L = **0.8**, le cosinus d'un angle d'environ 37° entre la normale et la lampe. Une lampe droit dans l'axe de la normale donnerait 1, le maximum${N}; une lampe rasante, à 90°, donnerait 0. Ce nombre est la part de la lumière du spot que reçoit ce morceau de surface. La distance de la lampe n'y figure pas${N}: une lampe en (0, 300, -390), dans la même direction, donne le même L et le même 0.8. Le sujet ne parle pas de distance${N}; si ta lampe faiblit avec elle, c'est un choix de plus, à écrire.`,
      verif: { commande: LAMBERT, attendu: exacte('0.8') },
    },
    {
      type: 'texte',
      texte: `Wikipedia insiste sur «${N}unit${N}» et «${N}normalized${N}». Oublie la normalisation de la flèche vers la lampe, et prends (0, 30, -40) telle quelle${N}: prédis N·L.`,
    },
    {
      type: 'prediction',
      id: 'non-normee',
      terminal: 'bash',
      commande: NON_NORMEE,
      placeholder: 'N·L avec la flèche (0, 30, -40) non normalisée',
      sortie: '40',
      surligner: ['40'],
      explication: `**40** au lieu de 0.8${N}: cinquante fois trop, la longueur de la flèche. Un cosinus ne dépasse jamais 1${N}; un N·L plus grand que 1 trahit une flèche non normalisée. La normale trop courte de l'exemple du diamètre ferait l'inverse${N}: (0, 0, -0.5)·L = 0.4, une sphère deux fois trop sombre. Dans les deux cas, rien ne plante${N}: l'image est juste fausse.`,
      verif: { commande: NON_NORMEE, attendu: exacte('40') },
    },

    { type: 'titre', id: 'negatif', texte: 'Un N·L négatif' },
    {
      type: 'texte',
      texte: `Reprends le mur de la [page Rayon-plan](/comprendre/minirt/rayon-plan), à z = 30, et le point (0, 0, 30). Ce mur peut s'écrire avec n = (0, 0, -1) ou n = (0, 0, 1)${N}: la page l'a montré, t ne voit pas la différence, et elle a gardé une question pour celle-ci. La lampe est en (0, 30, -10), du même côté que la caméra en (0, 0, 0)${N}: la flèche vers elle est (0, 30, -40), donc L = (0, 0.6, -0.8), comme pour la sphère. Avec n = (0, 0, -1), N·L vaut **0.8**. Prédis-le avec n = (0, 0, 1).`,
    },
    {
      type: 'prediction',
      id: 'mur-retourne',
      terminal: 'bash',
      commande: MUR_RETOURNE,
      placeholder: 'N·L avec n = (0, 0, 1)',
      sortie: '-0.8',
      surligner: ['-0.8'],
      explication: `**-0.8**${N}: même mur, même point, même lampe, et le signe s'inverse. Le cosinus dit que la normale et la lampe se tournent le dos, alors que la caméra et la lampe sont du même côté du mur, et que la face vue est éclairée. Rien ne change dans la scène${N}: seul le sens écrit dans le fichier \`.rt\`, que le sujet n'impose pas. Pour t, le sens de n ne comptait pas${N}; pour la lumière, si.`,
      verif: { commande: MUR_RETOURNE, attendu: exacte('-0.8') },
    },
    {
      type: 'texte',
      texte: `Autre cas. Le mur garde n = (0, 0, -1), tournée vers la caméra, mais la lampe passe **derrière** lui, en (0, 30, 70). La flèche vers elle est (0, 30, 40), donc L = (0, 0.6, 0.8). Prédis N·L.`,
    },
    {
      type: 'prediction',
      id: 'lampe-derriere',
      terminal: 'bash',
      commande: LAMPE_DERRIERE,
      placeholder: 'N·L avec la lampe derrière le mur',
      sortie: '-0.8',
      surligner: ['-0.8'],
      explication: `**-0.8** encore. Cette fois, la face vue par la caméra tourne vraiment le dos à la lampe${N}: la lumière éclaire l'autre côté du mur. Le même nombre pour deux situations opposées${N}: une face éclairée dont la normale est écrite à l'envers, et une face qui ne reçoit rien.`,
      verif: { commande: LAMPE_DERRIERE, attendu: exacte('-0.8') },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Un cosinus négatif n'est pas une lumière négative${N}: une surface peut recevoir peu de lumière, ou aucune, jamais «${N}moins qu'aucune${N}». Que fait ton programme d'un N·L négatif${N}? Et comment distingue-t-il les deux cas ci-dessus, le mur écrit à l'envers et la lampe vraiment derrière${N}? Quelle normale choisis-tu pour un plan, celle du fichier ou une autre, et d'après quoi${N}? Et pour la face intérieure d'une sphère, vue par une caméra placée dedans (la [page Rayon-sphère](/comprendre/minirt/rayon-sphere) t'a laissé cette question)${N}? Tranche, écris tes choix dans ton README, et prépare de quoi les défendre${N}: la fiche fait regarder une sphère éclairée de côté, et le bord entre le clair et le sombre se juge à l'œil.`,
    },

    { type: 'titre', id: 'ratio', texte: 'Le ratio du spot' },
    {
      type: 'texte',
      texte: `La ligne \`L\` de la scène minimale du sujet est \`L -40,0,30 0.7 255,255,255\`${N}: un ratio de **0.7**, la luminosité du spot, entre 0 (éteint) et 1. N·L dit quelle part de la lumière du spot atteint le morceau de surface${N}; le ratio, quelle lumière le spot envoie. Pour le point de la sphère, avec ce spot à la place de la lampe de l'exemple et le même N·L, prédis 0.7 × 0.8.`,
    },
    {
      type: 'prediction',
      id: 'ratio-spot',
      terminal: 'bash',
      commande: RATIO,
      placeholder: '0.7 × 0.8',
      sortie: '0.56',
      surligner: ['0.56'],
      explication: `**0.56**${N}: un peu plus de la moitié de ce que donnerait un spot à 1, placé droit dans l'axe de la normale. C'est un nombre, pas encore une couleur. Que devient-il pour une sphère rouge (255, 0, 0)${N}? Et pour une sphère (10, 0, 255)${N}? Que deviendrait-il si tu divisais le ratio par deux${N}? Calcule-le, mais garde la question de la combinaison avec l'ambiante pour la fin de la page.`,
      verif: { commande: RATIO, attendu: exacte('0.56') },
    },

    { type: 'titre', id: 'ambiante', texte: 'La lumière ambiante' },
    {
      type: 'texte',
      texte: `«${N}objects are never completely in the dark${N}»${N}: l'ambiante ne dépend ni de la normale, ni de la lampe. Elle est la même sur toute la surface, sur la face tournée vers le spot comme sur l'autre. La scène minimale écrit \`A 0.2 255,255,255\`${N}: un ratio de 0.2, une lumière blanche. Sur la sphère rouge \`255,0,0\`, chaque canal se calcule à part${N}: le ratio, fois le canal de la lumière ramené à 1 (255 devient 1, 0 reste 0), fois le canal de l'objet. Rouge${N}: 0.2 × 1 × 255. Vert et bleu${N}: 0.2 × 1 × 0. Prédis les trois canaux.`,
    },
    {
      type: 'prediction',
      id: 'ambiante-rouge',
      terminal: 'bash',
      commande: AMBIANTE,
      placeholder: 'Les trois canaux de la part ambiante',
      sortie: '51 0 0',
      surligner: ['51 0 0'],
      explication: `**(51, 0, 0)**, un rouge sombre${N}: le cinquième de 255. C'est la couleur que garde la sphère là où le spot ne compte pas${N}: pas noire, comme le sujet l'exige. Un objet noir \`0,0,0\` resterait noir sous n'importe quelle lumière${N}: 0 fois quoi que ce soit vaut 0. Ce produit canal par canal n'est pas écrit dans le sujet${N}; c'est la lecture habituelle des couleurs de lumière, et la tienne est à écrire.`,
      verif: { commande: AMBIANTE, attendu: exacte('51 0 0') },
    },

    { type: 'titre', id: 'canal', texte: 'Canal par canal' },
    {
      type: 'texte',
      texte: `Avec une lumière blanche, le produit ne se voit pas${N}: chaque canal de la lumière vaut 1. Prends une ambiante colorée, \`A 0.5 255,51,0\`, un orange, sur un objet bleu clair \`100,200,255\`. Ramène chaque canal de la lumière à 1${N}: 255 / 255 = 1, 51 / 255 = 0.2, 0 / 255 = 0. À la main${N}: rouge 0.5 × 1 × 100${N}; vert 0.5 × 0.2 × 200${N}; bleu 0.5 × 0 × 255. Prédis les trois canaux.`,
    },
    {
      type: 'prediction',
      id: 'ambiante-coloree',
      terminal: 'bash',
      commande: AMBIANTE_COLOREE,
      placeholder: 'Les trois canaux sous une ambiante orange',
      sortie: '50 20 0',
      surligner: ['50 20 0'],
      explication: `**(50, 20, 0)**${N}: le bleu de l'objet a disparu, parce que la lumière n'en contient pas. Un objet ne renvoie que les couleurs qu'il reçoit${N}: c'est pourquoi les trois canaux se calculent séparément, sans jamais se mélanger. Le même calcul, fait sur le \`int\` \`0xRRGGBB\` entier au lieu de ses trois canaux, mélangerait tout${N}: la page FdF [Couleurs et dégradés](/comprendre/fdf/couleurs-et-degrades) montre comment séparer les canaux, et fract-ol [Itérations et couleurs](/comprendre/fract-ol/iterations-et-couleurs) comment les recomposer avec \`<<\` et \`|\`.`,
      verif: { commande: AMBIANTE_COLOREE, attendu: exacte('50 20 0') },
    },
    {
      type: 'texte',
      texte: `Un canal de la MiniLibX est un entier de 0 à 255. Or 0.5 × 255 vaut 127.5${N}: lequel des deux entiers voisins écris-tu${N}? Prédis la valeur, sa troncature par \`int\`, puis l'arrondi obtenu en ajoutant 0.5 avant de tronquer.`,
    },
    {
      type: 'prediction',
      id: 'entier',
      terminal: 'bash',
      commande: ENTIER,
      placeholder: '0.5 × 255, tronqué, puis arrondi',
      sortie: '127.5 127 128',
      surligner: ['127 128'],
      explication: `**127** ou **128**${N}: un écart d'un sur 255, invisible à l'œil. Les deux se défendent, à condition de faire le même choix pour les trois canaux${N}; FdF posait déjà la question pour ses dégradés. Ajouter 0.5 puis tronquer n'arrondit correctement que les nombres positifs${N}: un canal peut-il être négatif dans ton programme, après la section sur N·L${N}?`,
      verif: { commande: ENTIER, attendu: exacte('127.5 127 128') },
    },

    { type: 'titre', id: 'plafond', texte: 'Plafonner à 255' },
    {
      type: 'texte',
      texte: `Le sujet autorise un ratio de 1.0 pour \`A\` et pour \`L\`. Sur un point blanc face au spot, selon la façon dont ton programme combine l'ambiante et le spot, un canal peut dépasser 255${N}: calcule-le sur papier avec ta combinaison. Suppose un canal rouge calculé à **300**, rangé tel quel dans un \`int\` \`0xRRGGBB\` par \`(r << 16) | (g << 8) | b\`. Prédis les trois nombres de la première ligne${N}: la couleur obtenue, ses 24 bits bas (ceux que la fenêtre affiche), puis un vert à 300${N}; puis la seconde ligne, le rouge ramené à 255.`,
    },
    {
      type: 'prediction',
      id: 'plafond-255',
      terminal: 'bash',
      commande: PLAFOND,
      placeholder: 'Un canal à 300 sans plafond, ses 24 bits bas, un vert à 300, puis 255',
      sortie: PLAFOND_SORTIE,
      surligner: ['0x2C0000', '0x012C00', '0xFF0000'],
      explication: `300 vaut 0x12C, neuf bits${N}: il ne tient pas dans un octet. Le rouge visible devient **0x2C**, soit 44${N}: le point le plus éclairé de la scène s'affiche sombre. Le vert à 300 déborde dans l'octet du rouge${N}: **0x012C00**, un vert faible teinté de rouge, une couleur qui n'a rien à voir. Ramené à 255, le rouge donne **0xFF0000**, le rouge le plus vif. Rien ne plante, aucun avertissement${N}: une tache sombre ou d'une teinte étrange au milieu d'une zone claire, c'est souvent ça.`,
      verif: { commande: PLAFOND, attendu: exacte(PLAFOND_SORTIE) },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Tu as maintenant chaque morceau à part${N}: une part ambiante par canal, un N·L, un ratio, des produits canal par canal, un plafond, un arrondi. Le sujet n'en assemble aucun, et cette page non plus. Comment combines-tu la part ambiante et la part du spot${N}? Le N·L négatif, à quel endroit le traites-tu${N}? Plafonnes-tu chaque part, ou le résultat, et avant ou après l'arrondi${N}? Le modèle de [Phong](https://en.wikipedia.org/wiki/Phong_reflection_model), qui sert au bonus, décrit une façon d'écrire cette combinaison${N}: lis-le, puis écris la tienne sur papier, et vérifie-la sur les exemples de cette page avant de la coder.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'sur-papier', texte: 'Sur papier, puis vérifié' },
    {
      type: 'texte',
      texte: `Pour chaque cas, calcule la normale et la direction vers la lampe à la main, prédis le signe de N·L, puis vérifie l'arithmétique en changeant les nombres d'une des lignes \`awk\` de la page, et contrôle que chaque flèche normalisée est de longueur 1${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Le côté de la sphère', texte: `Le point (10, 0, 20) de \`sp 0,0,20 20\`, la lampe en (40, 0, 60). Que valent N, L et N·L${N}? Et pour le point (-10, 0, 20), avec la même lampe${N}?` },
        { titre: 'La lampe dans l\'axe', texte: `Le point (0, 0, 10) de la même sphère, la lampe en (0, 0, -20). N·L vaut-il le maximum${N}? La lampe en (0, 0, -1000) change-t-elle quelque chose${N}?` },
        { titre: 'Le sol de la scène du sujet', texte: `\`pl 0,0,0 0,1.0,0\`, le point (0, 0, 20), et le spot du sujet \`L -40,0,30\`. Calcule N·L${N}: que dit-il, et pourquoi, en regardant le y de la lampe${N}?` },
        { titre: 'Une ambiante seule', texte: `\`A 0.4 0,255,0\` sur la sphère \`255,0,0\`${N}: quelle part ambiante, canal par canal${N}? Que verrait-on d'une sphère rouge éclairée par une ambiante verte${N}?` },
        { titre: 'Un point du cylindre', texte: `Le point (0, 1, -1) de \`cy 0,0,0 0,1,0 2 4\`, et la lampe en (0, 1, -5). Quelle normale as-tu écrite pour le tube, et que vaut N·L${N}? Et le point (0, 2, 0.5), sur le disque du haut, avec la lampe en (0, 10, 0.5)${N}?` },
        { titre: 'Ton code', texte: `Quand ton calcul existe, fais-lui afficher N, L et N·L pour le point de la sphère et pour les deux cas du mur, une seule fois chacun, et compare aux sorties de cette page.` },
      ],
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `La fiche de correction vérifie aussi que la lumière suit les objets déplacés${N}: «${N}the halo of light should be computed after translation not before${N}». Une sphère translatée dans la scène, la lampe immobile${N}: sur ton papier, le point le plus clair de la sphère bouge-t-il${N}? Où se trouve-t-il, en regardant N·L${N}?`,
    },
  ],
  verifie: [
    {
      question: `N et L sont de longueur 1 et N·L = 1. Où est la lampe${N}?`,
      options: [
        `Dans l'axe de la normale, face à la surface`,
        `Au ras de la surface`,
        `Derrière la surface`,
      ],
      bonne: 0,
      explication: `Pour deux vecteurs de longueur 1, N·L est le cosinus de leur angle${N}: 1 pour un angle nul, le maximum. Au ras de la surface, 90°, il vaudrait 0${N}; derrière, il serait négatif.`,
      revoir: 'lambert',
    },
    {
      question: `Un calcul donne N·L = 40. Que s'est-il passé${N}?`,
      options: [
        `La lampe est très proche`,
        `Une des deux flèches n'est pas normalisée`,
        `Rien, N·L peut valoir n'importe quel nombre positif`,
      ],
      bonne: 1,
      explication: `Un cosinus ne dépasse jamais 1. Avec la flèche (0, 30, -40) non normalisée, N·L vaut 40, cinquante fois 0.8. La distance de la lampe, elle, ne figure pas dans N·L.`,
      revoir: 'lambert',
    },
    {
      question: `Le même mur écrit avec n = (0, 0, -1) ou n = (0, 0, 1), la même lampe. Que change le sens de n${N}?`,
      options: [
        `Ni t ni N·L`,
        `t, mais pas N·L`,
        `Le signe de N·L, mais pas t`,
      ],
      bonne: 2,
      explication: `t ne voit pas le sens de la normale (page Rayon-plan)${N}; N·L passe de 0.8 à -0.8. Quelle normale garder pour la lumière est ton choix.`,
      revoir: 'negatif',
    },
    {
      question: `\`A 0.2 255,255,255\` sur une sphère \`255,0,0\`${N}: quelle est la part ambiante${N}?`,
      options: [
        `(51, 51, 51)`,
        `(51, 0, 0)`,
        `(255, 0, 0)`,
      ],
      bonne: 1,
      explication: `Canal par canal${N}: 0.2 × 1 × 255 = 51 pour le rouge, 0.2 × 1 × 0 = 0 pour le vert et le bleu. L'objet ne renvoie pas une couleur qu'il n'a pas.`,
      revoir: 'ambiante',
    },
    {
      question: `Un canal rouge calculé à 300 est rangé sans plafond par \`(r << 16) | (g << 8) | b\`. Que voit-on${N}?`,
      options: [
        `Le rouge le plus vif, 255`,
        `Un rouge sombre, 44, et un bit hors des 24 bits de la couleur`,
        `Le programme s'arrête sur un dépassement`,
      ],
      bonne: 1,
      explication: `300 = 0x12C${N}: l'octet du rouge garde 0x2C, soit 44, et le bit en trop sort des 24 bits. Rien ne plante. Un vert à 300 déborderait, lui, dans le rouge.`,
      revoir: 'plafond',
    },
  ],
  defi: `Ton correcteur te demande une touche qui coupe la lumière du spot et ne garde que l'ambiante, ou de diviser par deux le ratio du spot. Fais l'une des deux dans ton miniRT, sans IA, et chronomètre-toi${N}: dans une scène à toi où le point (0, 0, 10) de \`sp 0,0,20 20\` est visible, avec \`L 0,30,-30\` et ton ratio, quelle couleur attends-tu avant de lancer, et la vois-tu${N}?`,
  precedent: { slug: 'rayon-cylindre', titre: 'Rayon-cylindre' },
  suivant: { slug: 'ombres-et-epsilon', titre: 'Ombres et epsilon' },
}
