// Page « Bonus » : matiere dans docs/ressources/minirt-carte.md, concept 10 (experiences 1 et 2), §1.4 (bonus du sujet v10.0), §2.1 (fiche « Many bonuses? ») et §5.B.1.
// Les sorties sont celles de l'image amd64 du banc so_long, partage (gcc 11.4, glibc 2.35, mawk 1.3.4) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Regle anti-corrige (carte §5) : pour chaque bonus, l'idee et UN point calcule a la main, chaque awk ne fait qu'un calcul, nombres en dur, sans variable, sans -v, sans boucle.
// Aucune fonction (ni speculaire, ni damier, ni intersection du cone) ; le reflechi R = 2 (N·L) N - L est une identite publique (R10) montree sur un seul point.
// Le speculaire, les parts des spots et le plafond ne sont jamais assembles avec l'eclairage obligatoire : la combinaison reste une question, comme sur la page Lumiere et couleurs.
// Plusieurs spots : 357 (deux parts de spot seules) plutot que le 408 de la carte (ambiante + deux spots), qui supposerait une combinaison additive avec l'ambiante.
// Damier : un seul point du sol, int() contre la case ; la regle (quelle grandeur change de parite) reste une question. Cone : l'idee et un point, l'equation implicite
// et sa substitution sont a ecrire par l'etudiant (experience 2), sans a, b, c. Bump map : une normale perturbee sur un point, la texture renvoyee a so_long.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const exacte = (sortie: string) => `(?<![\\s\\S])${sortie.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(?![\\s\\S])`

// Point P = (0, 0, 10) de sp 0,0,20 20, N = (0, 0, -1), L = (0, 0.6, -0.8), N·L = 0.8 (page Lumiere et couleurs) : R = 2 (N·L) N - L, composante par composante.
const REFLECHI = `awk 'BEGIN { print 2*0.8*0 - 0, 2*0.8*0 - 0.6, 2*0.8*(-1) - (-0.8) }'`

// R·V pour une camera en (0, -6, 2), V = (0, -0.6, -0.8), puis pour une camera en (6, 0, 2), V = (0.6, 0, -0.8).
const R_SCAL_V = `awk 'BEGIN { print 0*0 + (-0.6)*(-0.6) + (-0.8)*(-0.8), 0*0.6 + (-0.6)*0 + (-0.8)*(-0.8) }'`

// Les deux R·V eleves a la puissance 10, puis 0.64 a la puissance 100.
const PUISSANCE = `awk 'BEGIN { print 1^10, 0.64^10, 0.64^100 }'`

// Le point (2.5, 0, -1.3) du sol : int() de x et de z.
const CASE = `awk 'BEGIN { print int(2.5), int(-1.3) }'`

// Deux spots a 0.7, N·L = 1 pour les deux, un canal blanc : la part d'un spot, puis celles des deux.
const DEUX_SPOTS = `awk 'BEGIN { print 0.7 * 1 * 255, 0.7 * 1 * 255 + 0.7 * 1 * 255 }'`

// Spot 255,51,0 a 0.7, N·L = 0.8, sur un objet 100,200,255 : ratio x N·L x (canal du spot / 255) x canal de l'objet.
const SPOT_COLORE = `awk 'BEGIN { print 0.7 * 0.8 * 255 / 255 * 100, 0.7 * 0.8 * 51 / 255 * 200, 0.7 * 0.8 * 0 / 255 * 255 }'`

// Le point (3, 5, 4) : distance a l'axe y, puis son rapport a la hauteur 5.
const CONE = `awk 'BEGIN { print sqrt(3*3 + 4*4), sqrt(3*3 + 4*4) / 5 }'`

// Normale perturbee (0, 0.2, -1) : sa norme, puis N'·L une fois normalisee, avec L = (0, 0.6, -0.8).
const BOSSE = `awk 'BEGIN { print sqrt(0*0 + 0.2*0.2 + (-1)*(-1)), (0*0 + 0.2*0.6 + (-1)*(-0.8)) / sqrt(1.04) }'`

export const bonus: DocsPage = {
  projet: 'minirt',
  slug: 'bonus',
  titre: 'Bonus',
  intro: `Après cette page, tu sauras ce que le sujet appelle ses cinq bonus et à quelles conditions ils comptent, puis, pour chacun, l'idée et un point calculé à la main${N}: le reflet spéculaire de Phong, le damier, les spots colorés et multiples, le cône, le bump map. Elle ne te donne ni leur code, ni la façon de les combiner avec l'éclairage de la partie obligatoire, ni le format de scène qui les décrit${N}: ces choix sont à toi, et le sujet te demande de les justifier.`,
  duree: '30 min avec les calculs à la main',
  prerequis: { slug: 'ombres-et-epsilon', titre: 'Ombres et epsilon' },
  mans: [],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet et la fiche demandent' },
    {
      type: 'texte',
      texte: `Le chapitre VI tient en cinq lignes${N}: «${N}Add specular reflection to achieve a full Phong reflection model.${N}», «${N}Color disruption: checkerboard pattern.${N}», «${N}Colored and multi-spot lights.${N}», «${N}One other second-degree object: cone, hyperboloid, paraboloid..${N}» et «${N}Handle bump map textures.${N}» Les fichiers suivent la règle commune${N}: «${N}Bonuses must be placed in _bonus.{c/h} files${N}», et le Makefile a une règle \`bonus\`.`,
    },
    {
      type: 'texte',
      texte: `Deux encadrés. Le premier${N}: «${N}Bonuses will be evaluated only if your mandatory part is perfect. By perfect we naturally mean that it needs to be complete, that it cannot fail, even in cases of nasty mistakes like wrong uses, etc.${N}» Une scène piégée qui fait planter la partie obligatoire, et aucun bonus ne compte. Le second${N}: «${N}You are allowed to use other functions and add features to your scene description to complete the bonus part, as long as their use is justified during your evaluation. You are also allowed to modify the expected scene file format to fit your needs. Be smart!${N}» Le format du fichier \`.rt\` bonus est donc le tien${N}: un champ de plus sur une ligne, un nouvel identifiant, à condition de savoir dire pourquoi.`,
    },
    {
      type: 'texte',
      texte: `La seule copie publique de la fiche de correction (une transcription sans date, la [Vue d'ensemble](/comprendre/minirt/vue-ensemble) en parle) note${N}: «${N}Many bonuses? One point per bonus.${N}» Et l'introduction du chapitre prévient${N}: «${N}If you want to do bigger bonuses, we strongly advise you to recode a new ray tracer later in your developer life after this little one is finished and fully functional.${N}» Cinq bonus, cinq idées${N}; pour chacune, cette page calcule un point, et laisse le reste à ta feuille.`,
    },

    { type: 'titre', id: 'speculaire', texte: `Le spéculaire${N}: le reflet de Phong` },
    {
      type: 'texte',
      texte: `La diffuse de la [page Lumière et couleurs](/comprendre/minirt/lumiere-et-couleurs) ne dépend pas de la caméra${N}: un point est aussi clair d'où qu'on le regarde. Un reflet, si${N}: la tache brillante d'une bille bouge quand tu bouges la tête. Le [modèle de Phong](https://en.wikipedia.org/wiki/Phong_reflection_model) l'ajoute avec un troisième terme, le **spéculaire**. L'idée${N}: la lumière qui arrive de L repart dans la direction **réfléchie** R, symétrique de L par rapport à la normale${N}; plus la direction V vers la caméra est proche de R, plus le reflet est fort. Wikipedia écrit R = 2 (L·N) N - L, pour N et L de longueur 1.`,
    },
    {
      type: 'texte',
      texte: `Le point de la page Lumière et couleurs${N}: P = (0, 0, 10) sur \`sp 0,0,20 20\`, N = (0, 0, -1), L = (0, 0.6, -0.8), N·L = **0.8**. À la main${N}: 2 × 0.8 × N = (0, 0, -1.6), puis on retire L. Prédis R.`,
    },
    {
      type: 'prediction',
      id: 'reflechi',
      terminal: 'bash',
      commande: REFLECHI,
      placeholder: '2 (N·L) N - L, composante par composante',
      sortie: '0 -0.6 -0.8',
      surligner: ['0 -0.6 -0.8'],
      explication: `R = **(0, -0.6, -0.8)**${N}: L avait un y de +0.6, R a -0.6${N}; la composante z, -0.8, est la même (L·N = R·N = 0.8). C'est le miroir de L autour de N, et il est de longueur 1 (0.36 + 0.64). Dessine-le sur ta vue de côté${N}: L monte vers la lampe, R descend de l'autre côté de la normale.`,
      verif: { commande: REFLECHI, attendu: exacte('0 -0.6 -0.8') },
    },
    {
      type: 'texte',
      texte: `Deux caméras. La première en (0, -6, 2)${N}: la flèche de P vers elle vaut (0, -6, -8), de longueur 10, donc V = (0, -0.6, -0.8). La seconde en (6, 0, 2)${N}: (6, 0, -8), de longueur 10 aussi, donc V = (0.6, 0, -0.8). Prédis R·V pour chacune.`,
    },
    {
      type: 'prediction',
      id: 'r-scal-v',
      terminal: 'bash',
      commande: R_SCAL_V,
      placeholder: 'R·V pour la première caméra, puis pour la seconde',
      sortie: '1 0.64',
      surligner: ['1 0.64'],
      explication: `**1** pour la première${N}: V est exactement R, la caméra est dans la direction du miroir, au cœur du reflet. **0.64** pour la seconde${N}: un angle d'environ 50°. La diffuse, elle, vaut 0.8 pour les deux caméras${N}: N·L ne connaît pas V.`,
      verif: { commande: R_SCAL_V, attendu: exacte('1 0.64') },
    },
    {
      type: 'texte',
      texte: `Avec 0.64, le reflet serait large et flou${N}: un cosinus décroît lentement. Phong élève R·V à une puissance, la **brillance** (*shininess*)${N}: plus elle est grande, plus la tache est petite et nette. Prédis 1 et 0.64 à la puissance 10, puis 0.64 à la puissance 100.`,
    },
    {
      type: 'prediction',
      id: 'brillance',
      terminal: 'bash',
      commande: PUISSANCE,
      placeholder: '1^10, 0.64^10, 0.64^100',
      sortie: '1 0.0115292 4.14952e-20',
      surligner: ['0.0115292', '4.14952e-20'],
      explication: `1 reste **1**${N}: au cœur du reflet, la puissance ne change rien. 0.64 tombe à **0.0115**, presque rien, puis à **4e-20** avec 100${N}: hors de l'axe du miroir, le reflet disparaît d'autant plus vite que la brillance est grande. Le sujet ne donne aucune brillance${N}: c'est un nombre que tu ajoutes à ton format, par objet ou pour toute la scène, à justifier.`,
      verif: { commande: PUISSANCE, attendu: exacte('1 0.0115292 4.14952e-20') },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Questions pour ta feuille, avant de coder. Que fais-tu d'un R·V négatif, comme d'un N·L négatif${N}? Un reflet sur une face tournée dos à la lampe a-t-il un sens, et sur un point à l'ombre${N}? De quelle couleur est le reflet${N}: celle de l'objet, celle du spot, du blanc${N}? Quelle part de la lumière lui donnes-tu (Wikipedia appelle ce coefficient k_s)${N}? Et comment ce terme rejoint-il l'ambiante et la diffuse, avant ou après le plafond${N}? La page Lumière et couleurs t'a laissé la combinaison${N}; elle a maintenant un terme de plus.`,
    },

    { type: 'titre', id: 'damier', texte: `Le damier${N}: une couleur qui dépend de la position` },
    {
      type: 'texte',
      texte: `«${N}Color disruption${N}»${N}: la couleur d'un objet n'est plus une constante de la ligne \`.rt\`, elle dépend du **point** touché. Pour un damier, l'espace est découpé en cases, et deux cases voisines n'ont pas la même couleur. Sur le sol \`pl 0,0,0 0,1,0\`, un point a deux coordonnées utiles, x et z${N}; avec des cases de côté 1, le point (2.5, 0, -1.3) est dans la case des x de 2 à 3, et des z de -2 à -1. La troncature, \`int\` en awk comme une conversion en \`int\` en C, devrait le dire. Prédis-la pour 2.5, puis pour -1.3.`,
    },
    {
      type: 'prediction',
      id: 'case',
      terminal: 'bash',
      commande: CASE,
      placeholder: 'int(2.5), puis int(-1.3)',
      sortie: '2 -1',
      surligner: ['2 -1'],
      explication: `**2**, le bord gauche de la case de x. Mais **-1** pour -1.3, alors que la case va de -2 à -1${N}: \`int\` coupe vers zéro, pas vers le bas. -0.5 et 0.5 donneraient tous deux 0${N}: de part et d'autre de l'axe, deux rangées de cases porteraient le même numéro, et le damier aurait une bande deux fois plus large au milieu. Rien ne plante${N}; ça se voit seulement si ta scène montre l'origine. Quelle fonction de la libm arrondit vers le bas${N}?`,
      verif: { commande: CASE, attendu: exacte('2 -1') },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Ce point est dans une case${N}; il reste à décider sa couleur. D'une case à sa voisine, en x ou en z, qu'est-ce qui change${N}? Quelle grandeur, calculée à partir des numéros de case, change de parité à chaque pas${N}? Teste ta réponse sur papier avec les quatre cases autour de l'origine. Puis${N}: comment changes-tu la taille des cases${N}? Pour un mur de normale (0, 0, 1), quelles coordonnées prends-tu, et pour un plan de normale quelconque${N}? Sur une sphère, x, y et z ne font pas un damier régulier${N}: il faut d'abord deux coordonnées **sur la surface**, comme la longitude et la latitude d'un globe. Comment les obtiens-tu à partir de P - C${N}? Et dans ton format, comment une ligne dit-elle «${N}cet objet est en damier${N}», avec quelles deux couleurs${N}?`,
    },

    { type: 'titre', id: 'spots', texte: 'Plusieurs spots, et des spots colorés' },
    {
      type: 'texte',
      texte: `Le format obligatoire l'interdit${N}: «${N}Elements defined by a capital letter can only be declared once in the scene.${N}» Deux lignes \`L\` sont une erreur dans la partie obligatoire${N}; dans la partie bonus, le sujet t'autorise à modifier le format («${N}You are also allowed to modify the expected scene file format to fit your needs.${N}»), et c'est ce que demande «${N}multi-spot${N}». Chaque spot éclaire à sa façon${N}: son propre L, son propre N·L, son propre ratio, et son propre rayon d'ombre. Un point peut être à l'ombre d'un spot et éclairé par l'autre.`,
    },
    {
      type: 'texte',
      texte: `Deux spots à 0.7, chacun dans l'axe de la normale (N·L = 1), sur un objet blanc. Canal par canal, comme à la page Lumière et couleurs${N}: la part d'un spot vaut 0.7 × 1 × 255. Prédis-la, puis ce que donnent les parts des deux spots mises ensemble, sans compter l'ambiante.`,
    },
    {
      type: 'prediction',
      id: 'deux-spots',
      terminal: 'bash',
      commande: DEUX_SPOTS,
      placeholder: "La part d'un spot, puis celles des deux",
      sortie: '178.5 357',
      surligner: ['357'],
      explication: `**178.5** pour un spot, **357** pour deux${N}: au-dessus de 255 sans même compter l'ambiante, quelle que soit la façon dont tu la combines. Avec un seul spot, un ratio de 1 et une ambiante, le dépassement était un cas limite${N}; avec deux spots, il devient courant. La [page Lumière et couleurs](/comprendre/minirt/lumiere-et-couleurs) a montré ce que devient un canal à 300 rangé sans plafond${N}: une tache sombre au cœur de la zone la plus éclairée.`,
      verif: { commande: DEUX_SPOTS, attendu: exacte('178.5 357') },
    },
    {
      type: 'texte',
      texte: `«${N}Colored${N}»${N}: le champ que la ligne \`L\` déclare «${N}(unused in mandatory part)${N}» sert enfin. Un spot orange \`255,51,0\` à 0.7, N·L = 0.8, sur un objet bleu clair \`100,200,255\`. Comme pour l'ambiante colorée, chaque canal du spot est ramené à 1 (1, 0.2, 0)${N}: rouge 0.7 × 0.8 × 1 × 100${N}; vert 0.7 × 0.8 × 0.2 × 200${N}; bleu 0.7 × 0.8 × 0 × 255. Prédis la part de ce spot.`,
    },
    {
      type: 'prediction',
      id: 'spot-colore',
      terminal: 'bash',
      commande: SPOT_COLORE,
      placeholder: 'Les trois canaux de la part du spot orange',
      sortie: '56 22.4 0',
      surligner: ['56 22.4 0'],
      explication: `**(56, 22.4, 0)**${N}: le bleu de l'objet ne reçoit rien de ce spot, qui n'en contient pas. Le même calcul qu'avec l'ambiante, avec N·L en plus. 22.4 n'est pas un entier${N}: la question de l'arrondi revient, pour chaque spot ou une seule fois à la fin${N}?`,
      verif: { commande: SPOT_COLORE, attendu: exacte('56 22.4 0') },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Comment ton format distingue-t-il une scène obligatoire, avec un seul \`L\`, d'une scène bonus${N}? Ton programme obligatoire refuse-t-il toujours deux \`L\`${N}? Combien de spots acceptes-tu, et où les ranges-tu${N}? Pour chaque point, combien de rayons d'ombre lances-tu, et un spot caché change-t-il la part des autres${N}? Comment les parts se combinent, avec l'ambiante et le spéculaire, et où vient le plafond${N}: c'est la combinaison de la page Lumière et couleurs, avec un spot de plus.`,
    },

    { type: 'titre', id: 'cone', texte: `Le cône${N}: un autre second degré` },
    {
      type: 'texte',
      texte: `«${N}One other second-degree object${N}»${N}: un objet dont l'équation, une fois le rayon O + t·D remplacé dedans, reste du second degré en t, comme la [sphère](/comprendre/minirt/rayon-sphere) et le [cylindre](/comprendre/minirt/rayon-cylindre). Le sujet en cite trois${N}: cône, hyperboloïde, paraboloïde. L'idée du cône${N}: un cylindre dont le rayon varie avec la hauteur. Prends un cône d'axe y, de sommet l'origine, dont la surface fait 45° avec l'axe (le demi-angle)${N}: à la hauteur y, son rayon vaut y, et un point est dessus quand sa distance à l'axe égale sa hauteur. Le point (3, 5, 4)${N}: prédis sa distance à l'axe y (sans le y, comme pour le cylindre), puis son rapport à la hauteur 5.`,
    },
    {
      type: 'prediction',
      id: 'point-cone',
      terminal: 'bash',
      commande: CONE,
      placeholder: "La distance à l'axe, puis son rapport à la hauteur",
      sortie: '5 1',
      surligner: ['5 1'],
      explication: `Distance **5**, rapport **1**${N}: à la hauteur 5, le cône a un rayon de 5, et le point est sur sa surface. Pour un autre angle, ce rapport change${N}: pour un demi-angle de 30°, quel rapport faut-il, et quelle fonction de la libm le donne (en radians, comme à la [page La caméra](/comprendre/minirt/camera-et-rayons))${N}?`,
      verif: { commande: CONE, attendu: exacte('5 1') },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `À toi, sur papier. Écris l'équation de ce cône sans racine carrée, comme la sphère s'est écrite avec |P - C|². Le point (3, -5, 4) la vérifie-t-il${N}? Les carrés effacent les signes (page Vecteurs)${N}: que décrit vraiment ton équation, une nappe ou deux${N}? Remplace ensuite P par O + t·D et regroupe les termes en t², t et 1${N}: tu dois retrouver une équation du second degré, sans la résoudre ici. Puis, comme pour le cylindre${N}: une hauteur, un disque au bout ou non, un rayon parallèle à la surface (a = 0${N}?), un axe quelconque, et la normale en un point de la surface penchée. Le sujet ne décrit aucune ligne de cône${N}: identifiant, sommet ou base, angle ou rayon et hauteur, c'est ton format.`,
    },

    { type: 'titre', id: 'bump-map', texte: `Le bump map${N}: une normale perturbée` },
    {
      type: 'texte',
      texte: `«${N}Handle bump map textures.${N}» Un bump map ne déplace **aucun** point de la surface${N}: les t, les intersections, la silhouette de l'objet restent les mêmes. Il change seulement la **normale** utilisée pour la lumière, point par point, d'après une image${N}: la surface reste lisse, mais la lumière la dessine bosselée. Le point de la sphère, P = (0, 0, 10), garde sa place${N}; sa normale N = (0, 0, -1) est penchée en N' = (0, 0.2, -1), comme si une petite bosse la tournait vers le haut. Prédis la norme de N', puis N'·L une fois N' ramenée à la longueur 1, avec le même L = (0, 0.6, -0.8).`,
    },
    {
      type: 'prediction',
      id: 'normale-penchee',
      terminal: 'bash',
      commande: BOSSE,
      placeholder: "La norme de N', puis N'·L normalisé",
      sortie: '1.0198 0.902134',
      surligner: ['0.902134'],
      explication: `N' mesure **1.0198**${N}: il faut la normaliser, sinon la page Lumière et couleurs l'a montré, N·L ment. Normalisée, elle donne N'·L = **0.902**, contre 0.8 sans la bosse${N}: ce point devient plus clair, sans avoir bougé. Penchée vers le bas, (0, -0.2, -1), la normale le rendrait plus sombre${N}; d'un point à l'autre, des penchants différents dessinent un relief qui n'existe pas dans la géométrie.`,
      verif: { commande: BOSSE, attendu: exacte('1.0198 0.902134') },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `L'image se charge comme les tuiles de so_long, par \`mlx_xpm_file_to_image\`${N}: [Images et tuiles](/comprendre/so_long/images-et-tuiles) montre comment, et comment lire un pixel d'une image. Restent tes questions${N}: quel pixel de l'image correspond au point P${N}? C'est le même problème que le damier sur une sphère, des coordonnées sur la surface. Comment un niveau de gris, ou la différence entre deux pixels voisins, devient-il une normale penchée, et dans quelle direction${N}? Une bosse peinte doit-elle projeter une ombre, et ton rayon d'ombre le sait-il${N}?`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'sur-papier', texte: 'Sur papier, puis vérifié' },
    {
      type: 'texte',
      texte: `Pour chaque cas, calcule à la main, puis vérifie l'arithmétique en changeant les nombres d'une des lignes \`awk\` de la page${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Où est le reflet', texte: `Pour le point (0, 0, 10) et la lampe en (0, 30, -30), où faut-il placer la caméra, sur la droite qui part de P, pour voir R·V = 1${N}? La caméra en (0, 0, 0) voit-elle un reflet, et de quelle force avec une brillance de 10${N}?` },
        { titre: 'Un R·V négatif', texte: `Le même point (0, 0, 10), la même lampe, et une caméra en (0, 24, 3). Calcule V, puis V·N${N}: la caméra voit-elle ce point${N}? Puis R·V, avec le R de la page. Que décides-tu de son signe${N}?` },
        { titre: 'Quatre cases', texte: `Les points (0.5, 0, 0.5), (-0.5, 0, 0.5), (0.5, 0, -0.5), (-0.5, 0, -0.5) du sol. Quelle case pour chacun, et quelle couleur avec ta règle${N}? Et le point (2, 0, 0), exactement sur un bord${N}?` },
        { titre: 'Un spot de chaque couleur', texte: `Un spot rouge \`255,0,0\` et un spot bleu \`0,0,255\`, chacun à 0.5 et N·L = 1, sur un objet blanc${N}: quelle couleur obtiens-tu${N}? Et sur un objet vert \`0,255,0\`${N}?` },
        { titre: 'Le cône et un rayon', texte: `Le cône d'axe y, sommet à l'origine, 45°. Le rayon O = (0, 5, -10), D = (0, 0, 1)${N}: écris ton équation en t, puis trouve à la main les points touchés. Vérifie que chacun est à une distance de l'axe égale à sa hauteur.` },
        { titre: 'Ton code', texte: `Quand ton calcul existe, fais-lui afficher, pour le point (0, 0, 10) seulement, R et R·V pour la caméra (0, -6, 2), puis N'·L pour la normale penchée, une seule fois, et compare aux sorties de cette page.` },
      ],
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Pour la soutenance, prépare une scène par bonus, chacune dans ton format, et une ligne de README qui dit ce que tu as ajouté au format et pourquoi. Avant le bonus, repasse les scènes piégées de la page [Lire une scène .rt](/comprendre/minirt/lire-une-scene-rt) sur ta partie obligatoire${N}: «${N}perfect${N}» est la condition de tout le reste.`,
    },
  ],
  verifie: [
    {
      question: `Ta partie obligatoire plante sur une scène piégée de la fiche. Tes bonus sont-ils notés${N}?`,
      options: [
        `Oui, ils sont notés à part`,
        `Non, ils ne comptent que si l'obligatoire est parfaite`,
        `Seulement à moitié`,
      ],
      bonne: 1,
      explication: `«${N}Bonuses will be evaluated only if your mandatory part is perfect${N}», et le sujet précise${N}: «${N}it cannot fail, even in cases of nasty mistakes like wrong uses${N}».`,
      revoir: 'sujet',
    },
    {
      question: `Peux-tu ajouter un champ «${N}brillance${N}» à la ligne \`sp\` pour le bonus${N}?`,
      options: [
        `Oui, si tu justifies ce choix en soutenance`,
        `Non, le format du sujet est strict`,
        `Seulement dans un second fichier`,
      ],
      bonne: 0,
      explication: `«${N}You are also allowed to modify the expected scene file format to fit your needs. Be smart!${N}», et les ajouts doivent être «${N}justified during your evaluation${N}».`,
      revoir: 'sujet',
    },
    {
      question: `Un bump map change-t-il la forme de l'objet${N}?`,
      options: [
        `Oui, il déplace les points de la surface`,
        `Oui, mais seulement la silhouette`,
        `Non, il ne change que la normale utilisée pour la lumière`,
      ],
      bonne: 2,
      explication: `Les intersections et la silhouette restent les mêmes${N}; la normale penchée change N·L (0.902 au lieu de 0.8 sur le point de la page), donc la lumière.`,
      revoir: 'bump-map',
    },
    {
      question: `Pourquoi le plafond à 255 devient-il indispensable avec plusieurs spots${N}?`,
      options: [
        `Parce que les parts des spots se cumulent au-delà de 255`,
        `Parce que la couleur d'un spot peut dépasser 255 dans le fichier`,
        `Parce que N·L dépasse 1 avec deux spots`,
      ],
      bonne: 0,
      explication: `Deux spots à 0.7 dans l'axe de la normale donnent déjà 357 sur un canal blanc, sans l'ambiante. N·L, lui, reste un cosinus par spot.`,
      revoir: 'spots',
    },
    {
      question: `R·V vaut 0.64 et la brillance est 100. Que vaut le spéculaire avant tout coefficient${N}?`,
      options: [
        `0.64`,
        `Presque rien, environ 4e-20`,
        `64`,
      ],
      bonne: 1,
      explication: `0.64^100 = 4.15e-20${N}: hors de l'axe du miroir, une grande brillance éteint le reflet. Seul R·V = 1 garde 1 quelle que soit la puissance.`,
      revoir: 'speculaire',
    },
  ],
  defi: `Ton correcteur te demande une touche qui active ou coupe le spéculaire, ou de changer la taille des cases du damier. Fais l'une des deux dans ton miniRT, sans IA, et chronomètre-toi${N}: sur la scène du point (0, 0, 10) avec la caméra en (0, -6, 2), qu'attends-tu de voir changer avant de lancer, et le vois-tu${N}?`,
  precedent: { slug: 'ombres-et-epsilon', titre: 'Ombres et epsilon' },
  suivant: null,
}
