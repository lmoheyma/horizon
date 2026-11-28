// Page « Rayon-sphère » : matiere dans docs/ressources/minirt-carte.md, concept 5 (exemples A a E de t3.sh), §1.2 (interieur des objets) et §5.B.1, 5.B.2, 5.B.6.
// Les sorties sont celles de l'image amd64 du banc so_long, partage (gcc 11.4, glibc 2.35, mawk 1.3.4) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Regle anti-corrige (carte §5, ruling §5.B.2) : le developpement de |O + tD - C|² = r² est montre comme des maths, puis applique a UN rayon et UNE sphere
// (sp 0,0,20 20), dont on change un seul nombre a la fois (exemples B a E). a, b et c se calculent a la main dans le texte ; chaque awk ne fait que
// l'arithmetique de Δ et des racines, nombres en dur, sans variable, sans -v, sans boucle. Aucune fonction d'intersection, ni en C ni en pseudo-code,
// aucune suite « calculer, tester, rendre » : le choix de la racine a garder et l'objet le plus proche restent des questions. Pas de normale (lumiere).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const exacte = (sortie: string) => `(?<![\\s\\S])${sortie.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(?![\\s\\S])`

// Exemple A : O = (0, 0, 0), D = (0, 0, 1), C = (0, 0, 20), r = 10 ; a = 1, b = -40, c = 300 calcules a la main.
const DELTA_A = `awk 'BEGIN { print (-40)*(-40) - 4*1*300 }'
awk 'BEGIN { print (40 - sqrt(400)) / 2, (40 + sqrt(400)) / 2 }'`

const DELTA_A_SORTIE = `400
10 30`

// Les deux points O + 10 D et O + 30 D, puis leur distance au centre.
const CONTROLE_A = `awk 'BEGIN { print sqrt(0*0 + 0*0 + (10 - 20)*(10 - 20)), sqrt(0*0 + 0*0 + (30 - 20)*(30 - 20)) }'`

// Exemple B : D = (0.6, 0, 0.8) ; b = -32, c = 300.
const DELTA_B = `awk 'BEGIN { print (-32)*(-32) - 4*1*300 }'`

// Exemple D : O = (10, 0, 0) ; b = -40, c = 400.
const DELTA_D = `awk 'BEGIN { print (-40)*(-40) - 4*1*400, 40 / 2 }'`

const RACINE_NEGATIVE = `awk 'BEGIN { print sqrt(-176) }'; echo "code $?"`

// Exemple C : O = (0, 0, 20), au centre ; b = 0, c = -100.
const DEDANS = `awk 'BEGIN { print 0*0 - 4*1*(-100), (0 - sqrt(400)) / 2, (0 + sqrt(400)) / 2 }'`

// Exemple E : le diametre 20 pris pour le rayon ; b = -40, c = 400 - 400 = 0.
const DIAMETRE = `awk 'BEGIN { print (-40)*(-40) - 4*1*0, (40 - sqrt(1600)) / 2, (40 + sqrt(1600)) / 2 }'`

// D = (0, 0, 2) : a = 4, b = -80, c = 300 ; puis le meme calcul avec a = 1 par erreur.
const NON_NORMEE = `awk 'BEGIN { print (-80)*(-80) - 4*4*300, (80 - sqrt(1600)) / 8, (80 + sqrt(1600)) / 8 }'
awk 'BEGIN { printf "%.2f %.2f\\n", (80 - sqrt(6400 - 4*1*300)) / 2, (80 + sqrt(6400 - 4*1*300)) / 2 }'`

const NON_NORMEE_SORTIE = `1600 5 15
3.94 76.06`

export const rayonSphere: DocsPage = {
  projet: 'minirt',
  slug: 'rayon-sphere',
  titre: 'Rayon-sphère',
  intro: `Après cette page, tu sauras pourquoi un rayon et une sphère se rencontrent par une équation du second degré, tu l'auras développée toi-même, et tu sauras lire ce que disent son discriminant et ses deux solutions${N}: un rayon qui passe à côté, qui frôle, qui traverse, ou qui part de l'intérieur. Tout se calcule à la main sur un seul rayon et une seule sphère, celle de la scène du sujet. Cette page ne te dit pas quelle solution garder, ni quel objet montrer quand le rayon en touche plusieurs${N}: ces choix sont à toi.`,
  duree: '25 min avec les calculs à la main',
  prerequis: { slug: 'camera-et-rayons', titre: `La caméra${N}: du pixel au rayon` },
  mans: ['man 3 sqrt'],
  comprendre: [
    { type: 'titre', id: 'sphere', texte: `Une sphère${N}: tous les points à la même distance` },
    {
      type: 'texte',
      texte: `Une sphère de centre C et de rayon r, ce sont les points P dont la distance à C vaut r. Avec la [page Vecteurs](/comprendre/minirt/vecteurs-en-c), une distance est la norme d'une différence, et la norme au carré est un produit scalaire sans racine${N}: |P - C|² = (P - C)·(P - C). La sphère s'écrit donc **|P - C|² = r²**. Garder les carrés évite une racine, et une racine en moins, c'est un calcul plus court et plus juste.`,
    },
    {
      type: 'texte',
      texte: `Le fichier \`.rt\` ne te donne pas r. Le sujet décrit la ligne \`sp\` par «${N}x, y, z coordinates of the sphere center${N}», puis «${N}the sphere diameter${N}»${N}: un **diamètre**, deux fois le rayon. La scène minimale du sujet écrit \`sp 0,0,20 20 255,0,0\`${N}: centre (0, 0, 20), diamètre 20, donc **r = 10**. C'est la sphère de toute la page.`,
    },

    { type: 'titre', id: 'developper', texte: `Développer l'équation, à la main` },
    {
      type: 'texte',
      texte: `La [page précédente](/comprendre/minirt/camera-et-rayons) a défini un rayon${N}: les points O + t·D, pour une origine O et une direction D. Un point du rayon est sur la sphère quand il vérifie l'équation de la sphère. Remplace P par O + t·D${N}: |O + t·D - C|² = r². L'inconnue est t, un seul nombre${N}: à quelle distance le long du rayon la sphère est-elle touchée${N}? Prends une feuille et développe avant de lire la suite.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Regrouper', texte: `O et C sont connus${N}: nomme V = O - C, la flèche du centre vers l'origine. L'équation devient |V + t·D|² = r².` },
        { titre: 'Écrire le carré comme un produit scalaire', texte: `|V + t·D|² = (V + t·D)·(V + t·D). Le produit scalaire se développe comme un produit de deux sommes${N}: V·V + V·(t·D) + (t·D)·V + (t·D)·(t·D).` },
        { titre: 'Sortir les t', texte: `Un nombre sort d'un produit scalaire, et l'ordre des deux vecteurs ne compte pas${N}: les deux termes du milieu valent chacun t (D·V), et le dernier t² (D·D). Soit V·V + 2t (D·V) + t² (D·D) = r².` },
        { titre: 'Ranger selon les puissances de t', texte: `(D·D) t² + 2 (D·V) t + (V·V - r²) = 0. C'est une équation du second degré en t, de la forme **a t² + b t + c = 0**, avec a = D·D, b = 2 D·V et c = V·V - r²${N}: trois nombres, chacun un produit scalaire.` },
      ],
    },
    {
      type: 'texte',
      texte: `Rien de propre à miniRT ici${N}: c'est la géométrie d'une droite et d'une sphère, et [Wikipedia](https://en.wikipedia.org/wiki/Line%E2%80%93sphere_intersection) en donne la même forme (avec d'autres lettres), à comparer à ta feuille. *Ray Tracing in One Weekend* la retrouve aussi, dans sa section «${N}Ray-Sphere Intersection${N}». Une équation a t² + b t + c = 0 a pour **discriminant** Δ = b² - 4ac, et, quand Δ n'est pas négatif, pour solutions t = (-b - √Δ) / (2a) et t = (-b + √Δ) / (2a)${N}: la formule du lycée, rien de plus.`,
    },

    { type: 'titre', id: 'exemple', texte: 'Un rayon, une sphère, des nombres' },
    {
      type: 'texte',
      texte: `Le rayon part de O = (0, 0, 0) dans la direction D = (0, 0, 1)${N}; la sphère est celle du sujet, C = (0, 0, 20), r = 10. Le rayon file droit vers son centre. Calcule à la main${N}: V = O - C = (0, 0, -20)${N}; a = D·D = 0 + 0 + 1 = **1**${N}; b = 2 D·V = 2 × (1 × (-20)) = **-40**${N}; c = V·V - r² = 400 - 100 = **300**. Puis Δ et les deux solutions${N}: prédis-les avant de lancer.`,
    },
    {
      type: 'prediction',
      id: 'delta-a',
      terminal: 'bash',
      commande: DELTA_A,
      placeholder: 'Δ = b² - 4ac, puis les deux solutions',
      sortie: DELTA_A_SORTIE,
      surligner: ['400', '10 30'],
      explication: `Δ = 1600 - 1200 = 400, √400 = 20, et t = (40 - 20) / 2 = **10** ou (40 + 20) / 2 = **30**. Les lignes ne font que l'arithmétique${N}: a, b et c, c'est toi qui les as calculés. Le même résultat sort sans formule, en développant directement sur les nombres${N}: O + t·D - C = (0, 0, t - 20), donc (t - 20)² = 100, soit t² - 40t + 300 = 0. Fais-le une fois de cette façon, c'est le meilleur contrôle de ton développement général.`,
      verif: { commande: DELTA_A, attendu: exacte(DELTA_A_SORTIE) },
    },
    {
      type: 'texte',
      texte: `Deux nombres, mais deux points de quoi${N}? t = 10 donne O + 10·D = (0, 0, 10), t = 30 donne (0, 0, 30). Avant de croire un calcul, vérifie qu'il dit vrai${N}: ces deux points sont-ils à la distance 10 du centre (0, 0, 20)${N}?`,
    },
    {
      type: 'prediction',
      id: 'controle-a',
      terminal: 'bash',
      commande: CONTROLE_A,
      placeholder: 'La distance de (0, 0, 10), puis de (0, 0, 30), au centre',
      sortie: '10 10',
      surligner: ['10 10'],
      explication: `Les deux sont sur la sphère${N}: le rayon y **entre** à t = 10, sur la face tournée vers lui, et en **ressort** à t = 30, sur la face opposée. Une sphère n'est pas une boule pleine pour l'équation${N}: c'est une surface, et une droite qui la traverse la coupe deux fois. Ce contrôle, refais-le sur chaque exemple calculé à la main${N}; une erreur de signe dans b se voit tout de suite.`,
      verif: { commande: CONTROLE_A, attendu: exacte('10 10') },
    },

    { type: 'titre', id: 'discriminant', texte: 'Le discriminant, trois cas' },
    {
      type: 'texte',
      texte: `Change un seul nombre${N}: la direction devient D = (0.6, 0, 0.8), de longueur 1 (0.36 + 0.64), tournée un peu vers +x. O et la sphère ne bougent pas, donc V = (0, 0, -20) et c = **300** non plus. a = 0.36 + 0 + 0.64 = **1**${N}; b = 2 × (0.6 × 0 + 0 × 0 + 0.8 × (-20)) = **-32**. Prédis le **signe** de Δ avant sa valeur.`,
    },
    {
      type: 'prediction',
      id: 'delta-b',
      terminal: 'bash',
      commande: DELTA_B,
      placeholder: 'Δ pour la direction (0.6, 0, 0.8)',
      sortie: '-176',
      surligner: ['-176'],
      explication: `Δ = 1024 - 1200 = **-176**${N}: négatif, l'équation n'a aucune solution réelle, et le rayon **passe à côté**. La géométrie le confirme${N}: le point du rayon le plus proche du centre est (9.6, 0, 12.8), à √(9.6² + 7.2²) = √144 = 12 du centre, plus que le rayon de 10. Un Δ négatif n'est pas une erreur de calcul${N}: c'est souvent le cas le plus fréquent, car dans beaucoup de scènes, la plupart des rayons ne touchent pas une sphère donnée.`,
      verif: { commande: DELTA_B, attendu: exacte('-176') },
    },
    {
      type: 'texte',
      texte: `Autre changement d'un seul nombre${N}: la direction redevient (0, 0, 1), mais l'origine glisse en O = (10, 0, 0), à 10 du centre de côté. V = (10, 0, -20)${N}; a = **1**${N}; b = 2 × (1 × (-20)) = **-40**${N}; c = 100 + 0 + 400 - 100 = **400**. Prédis Δ, puis la solution.`,
    },
    {
      type: 'prediction',
      id: 'delta-d',
      terminal: 'bash',
      commande: DELTA_D,
      placeholder: 'Δ pour l\'origine (10, 0, 0), puis -b / (2a)',
      sortie: '0 20',
      surligner: ['0 20'],
      explication: `Δ = 1600 - 1600 = **0**${N}: les deux solutions se confondent en t = -b / (2a) = **20**, le point (10, 0, 20). Le rayon **frôle** la sphère, tangent à son bord. Ce cas existe en mathématiques, presque jamais en \`double\`${N}: une origine à 10.000001 ou à 9.999999 donne un Δ un peu négatif ou un peu positif. La [page Vecteurs](/comprendre/minirt/vecteurs-en-c) l'a montré, un zéro calculé ne vaut que rarement zéro exactement.`,
      verif: { commande: DELTA_D, attendu: exacte('0 20') },
    },
    {
      type: 'texte',
      texte: `Trois cas, donc${N}: Δ < 0, aucun point${N}; Δ = 0, un point${N}; Δ > 0, deux. Que se passe-t-il si un programme prend la racine de Δ sans regarder son signe${N}? La man page de [sqrt(3)](https://manpages.ubuntu.com/manpages/jammy/man3/sqrt.3.html) répond${N}: «${N}If x is less than -0, a domain error occurs, and a NaN is returned.${N}» Prédis ce que rend \`sqrt(-176)\`, et le code de sortie.`,
    },
    {
      type: 'prediction',
      id: 'racine-negative',
      terminal: 'bash',
      commande: RACINE_NEGATIVE,
      placeholder: 'sqrt(-176), puis le code de sortie',
      sortie: 'nan\ncode 0',
      surligner: ['nan', 'code 0'],
      explication: `\`nan\`, et aucune erreur${N}: la «${N}domain error${N}» ne s'affiche nulle part, rien ne s'arrête (selon la machine, \`nan\` peut s'écrire \`-nan\`). Tu connais la suite depuis [Vecteurs](/comprendre/minirt/vecteurs-en-c)${N}: \`nan\` se propage et ne se compare à rien, toute comparaison qui le touche répond faux.`,
      verif: { commande: RACINE_NEGATIVE, attendu: '(?<![\\s\\S])-?nan\\ncode 0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'dedans', texte: `Une solution négative${N}: la caméra dans la sphère` },
    {
      type: 'texte',
      texte: `Place maintenant l'origine **au centre**${N}: O = (0, 0, 20), D = (0, 0, 1). V = (0, 0, 0)${N}; a = **1**${N}; b = **0**${N}; c = 0 - 100 = **-100**. Le sujet en parle${N}: «${N}If applicable, all possible intersections and the insides of the objects must be handled correctly.${N}» Prédis Δ et les deux solutions.`,
    },
    {
      type: 'prediction',
      id: 'dedans-c',
      terminal: 'bash',
      commande: DEDANS,
      placeholder: 'Δ, puis les deux solutions',
      sortie: '400 -10 10',
      surligner: ['-10'],
      explication: `t = **-10** et t = **10**. Le rayon, ce sont les points O + t·D pour t > 0${N}: t = -10 désigne le point (0, 0, 10), **derrière** l'origine, sur la droite mais pas sur le rayon${N}; t = 10, le point (0, 0, 30), devant. Le signe de c le laissait prévoir${N}: c = |V|² - r² est négatif exactement quand l'origine est à moins de r du centre. Et le produit des deux solutions vaut c / a (ici -100)${N}: négatif, il force une solution de chaque signe.`,
      verif: { commande: DEDANS, attendu: exacte('400 -10 10') },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `L'équation rend deux nombres, pas une réponse. Quel t correspond à ce que la caméra voit${N}? Quand les deux sont positifs, lequel est le point visible, et pourquoi${N}? Quand l'un est négatif${N}? Quand **les deux** sont négatifs, où est la sphère${N}? Et ce qu'on voit depuis l'intérieur, la face intérieure éclairée ou non${N}: le sujet dit seulement «${N}handled correctly${N}». Tranche, écris ton choix dans ton README, et prépare de quoi le défendre.`,
    },

    { type: 'titre', id: 'diametre', texte: 'Le diamètre pris pour le rayon' },
    {
      type: 'texte',
      texte: `Retour au premier rayon, O = (0, 0, 0) vers (0, 0, 1), mais avec le \`20\` de la ligne \`sp\` pris pour le rayon${N}: r = 20 au lieu de 10. a et b ne changent pas (**1** et **-40**)${N}; c = 400 - 400 = **0**. Prédis Δ et les solutions${N}: que veut dire un c nul${N}?`,
    },
    {
      type: 'prediction',
      id: 'diametre-e',
      terminal: 'bash',
      commande: DIAMETRE,
      placeholder: 'Δ, puis les deux solutions, avec r = 20',
      sortie: '1600 0 40',
      surligner: ['0 40'],
      explication: `t = **0** et t = **40**${N}: une sphère deux fois trop grande, dont la surface passe exactement par l'origine. Dans une scène, l'erreur ne plante rien${N}: chaque sphère est simplement dessinée deux fois trop grande, et seule une comparaison avec la figure attendue la trahit. La scène minimale du sujet ne la montre pas${N}: vu de sa caméra, le bord de sa sphère est à 78,46° de la visée avec r = 10, à 66,42° avec r = 20, toujours au-delà des 35° du demi-champ (la [Vue d'ensemble](/comprendre/minirt/vue-ensemble) calcule le premier angle)${N}; la sphère reste hors de l'image dans les deux cas. La fiche fait placer «${N}a sphere at the coordinates {0, 0, 0}${N}»${N}: compare ce que tu vois au diamètre écrit dans ta scène.`,
      verif: { commande: DIAMETRE, attendu: exacte('1600 0 40') },
    },

    { type: 'titre', id: 'normee', texte: 'Une direction qui ne fait pas 1' },
    {
      type: 'texte',
      texte: `Dans les cinq exemples, D·D valait 1, et a aussi. La [page précédente](/comprendre/minirt/camera-et-rayons) a laissé une question ouverte${N}: la direction d'un pixel finit par 1 sans être de longueur 1. Reprends le premier rayon avec D = (0, 0, 2), même sens, deux fois plus long. a = D·D = **4**${N}; b = 2 × (2 × (-20)) = **-80**${N}; c ne dépend pas de D, il reste **300**. Prédis les deux solutions, puis ce qu'elles deviennent si a est remplacé par 1.`,
    },
    {
      type: 'prediction',
      id: 'non-normee',
      terminal: 'bash',
      commande: NON_NORMEE,
      placeholder: 'Δ et les deux solutions avec a = 4, puis les solutions avec a = 1',
      sortie: NON_NORMEE_SORTIE,
      surligner: ['5 15', '3.94 76.06'],
      explication: `Avec a = 4${N}: t = **5** et **15**, et O + 5·(0, 0, 2) = (0, 0, 10), O + 15·(0, 0, 2) = (0, 0, 30)${N}: les mêmes points qu'avec t = 10 et 30. Les points ne changent pas, t change d'échelle${N}: il ne se lit comme une distance que si D est de longueur 1. Avec a = 1 par erreur${N}: 3.94 et 76.06, les points (0, 0, 7.89) et (0, 0, 152.11), qui ne sont pas sur la sphère. a = 1 n'est un raccourci que pour une direction normalisée${N}; à toi de savoir lesquelles le sont dans ton programme.`,
      verif: { commande: NON_NORMEE, attendu: exacte(NON_NORMEE_SORTIE) },
    },
  ],
  essaie: [
    { type: 'titre', id: 'sur-papier', texte: 'Sur papier, puis vérifié' },
    {
      type: 'texte',
      texte: `Pour chaque cas, calcule V, a, b et c à la main, prédis le signe de Δ, puis vérifie l'arithmétique en changeant les nombres d'une des lignes \`awk\` de la page, et contrôle chaque point trouvé par sa distance au centre${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'La caméra du sujet', texte: `O = (-50, 0, 20), D = (0, 0, 1), la sphère \`sp 0,0,20 20\`. Que dit Δ${N}? Compare à ce que la [Vue d'ensemble](/comprendre/minirt/vue-ensemble) a calculé de cette scène.` },
        { titre: 'Une sphère derrière', texte: `O = (0, 0, 0), D = (0, 0, -1), même sphère. Δ est-il négatif${N}? Que valent les deux solutions, et que disent leurs signes${N}?` },
        { titre: 'Une direction qui finit par 1', texte: `O = (0, 0, 0), D = (0.000875, -0.000875, 1), et une sphère \`sp 0,0,20 20\`. a vaut-il 1${N}? À combien près${N}?` },
        { titre: 'Deux sphères sur un rayon', texte: `O = (0, 0, 0), D = (0, 0, 1), une sphère \`sp 0,0,20 20\` et une autre \`sp 0,0,50 10\`. Quatre solutions${N}: lesquelles appartiennent à quoi, et laquelle de ces surfaces la caméra voit-elle${N}?` },
        { titre: 'Ton code', texte: `Quand ton calcul existe, fais-lui afficher a, b, c et Δ pour les exemples A à E de cette page, une seule fois chacun, et compare aux sorties ci-dessus.` },
      ],
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Le dernier cas pose une question que l'équation ne règle pas${N}: une scène a plusieurs objets, et un rayon peut en traverser plusieurs. Lequel apparaît sur le pixel, et comment ton programme le sait-il${N}? Les pages suivantes ajoutent le plan et le cylindre, chacun avec son propre t${N}; la façon de les comparer est à toi.`,
    },
  ],
  verifie: [
    {
      question: `Un calcul donne Δ = -176. Combien de points le rayon a-t-il en commun avec la sphère${N}?`,
      options: [
        `Aucun`,
        `Un seul`,
        `Deux, derrière la caméra`,
      ],
      bonne: 0,
      explication: `Un discriminant négatif${N}: pas de solution réelle, le rayon passe à côté (ici à 12 du centre, pour un rayon de 10). Des points derrière la caméra donneraient des t négatifs, pas un Δ négatif.`,
      revoir: 'discriminant',
    },
    {
      question: `Les deux solutions valent t = -10 et t = 10. Où est l'origine du rayon${N}?`,
      options: [
        `Devant la sphère`,
        `Dans la sphère`,
        `Derrière la sphère`,
      ],
      bonne: 1,
      explication: `Une solution de chaque signe${N}: la surface est touchée derrière et devant l'origine. Leur produit, c / a, est négatif, donc c = |O - C|² - r² aussi${N}: l'origine est à moins de r du centre.`,
      revoir: 'dedans',
    },
    {
      question: `La scène contient \`sp 0,0,20 20 255,0,0\`. Quel r mets-tu dans c = V·V - r²${N}?`,
      options: [
        `20`,
        `10`,
        `400`,
      ],
      bonne: 1,
      explication: `Le sujet écrit «${N}the sphere diameter${N}»${N}: 20 est le diamètre, r = 10, et r² = 100. Avec r = 20, la sphère est deux fois trop grande (exemple E).`,
      revoir: 'diametre',
    },
    {
      question: `D = (0, 0, 2) n'est pas normalisée. Peut-on prendre a = 1${N}?`,
      options: [
        `Oui, a vaut toujours 1`,
        `Non${N}: a = D·D = 4`,
        `Oui, si b est divisé par 2`,
      ],
      bonne: 1,
      explication: `a = D·D ne vaut 1 que si D est de longueur 1. Avec a = 1 par erreur, les solutions deviennent 3.94 et 76.06, deux points qui ne sont pas sur la sphère.`,
      revoir: 'normee',
    },
    {
      question: `Dans a t² + b t + c = 0, lequel des trois nombres ne dépend pas de la direction D${N}?`,
      options: [
        `a`,
        `b`,
        `c`,
      ],
      bonne: 2,
      explication: `c = (O - C)·(O - C) - r²${N}: seulement l'origine, le centre et le rayon. C'est pourquoi c gardait 300 quand la direction passait à (0.6, 0, 0.8) ou à (0, 0, 2).`,
      revoir: 'developper',
    },
  ],
  defi: `Ton correcteur te demande que les sphères vues de l'intérieur soient dessinées en noir. Fais-le dans ton miniRT, sans IA, et chronomètre-toi${N}: dans une scène qui ne contient que \`sp 0,0,20 20\`, une caméra placée en son centre doit donner une image entièrement noire${N}; une caméra posée sur sa surface, est-elle dedans ou dehors${N}?`,
  precedent: { slug: 'camera-et-rayons', titre: `La caméra${N}: du pixel au rayon` },
  suivant: { slug: 'rayon-plan', titre: 'Rayon-plan' },
}
