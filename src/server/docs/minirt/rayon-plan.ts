// Page « Rayon-plan » : matiere dans docs/ressources/minirt-carte.md, concept 6 (experiences 1 a 3, t3.sh « rayon-plan »), §1.2 (scene minimale, camera dans le plan) et §5.B.1, 5.B.2.
// Les sorties sont celles de l'image amd64 du banc so_long, partage (gcc 11.4, glibc 2.35, mawk 1.3.4) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Regle anti-corrige (carte §5, ruling §5.B.2) : t = ((P0 - O)·n) / (D·n) est derive comme des maths, puis applique a UN rayon et UN plan (le mur z = 30 de la carte),
// dont on change un seul nombre a la fois, plus un rayon oblique vers un sol (t = 5) et la scene du sujet. Chaque produit scalaire se calcule a la main dans le texte ;
// chaque awk ne fait qu'un calcul, nombres en dur, sans variable, sans -v, sans boucle. Aucune fonction d'intersection, ni en C ni en pseudo-code, aucune suite
// « tester, diviser, rendre » : le seuil de « presque parallele » et le sort d'un t negatif restent des questions. Pas de normale au point touche (lumiere).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const exacte = (sortie: string) => `(?<![\\s\\S])${sortie.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(?![\\s\\S])`

// Mur : O = (0, 0, 0), D = (0, 0, 1), P0 = (0, 0, 30), n = (0, 0, -1) ; P0 - O = (0, 0, 30). Numerateur puis denominateur, chacun un produit scalaire ecrit terme a terme.
const MUR = `awk 'BEGIN { print (0*0 + 0*0 + 30*(-1)) / (0*0 + 0*0 + 1*(-1)) }'`

// Meme mur, normale retournee : n = (0, 0, 1).
const MUR_INVERSE = `awk 'BEGIN { print (0*0 + 0*0 + 30*1) / (0*0 + 0*0 + 1*1) }'`

// Sol : O = (0, 0, 0), D = (0, -0.6, 0.8), P0 = (0, -3, 0), n = (0, 1, 0).
const SOL = `awk 'BEGIN { print (0*0 + (-3)*1 + 0*0) / (0*0 + (-0.6)*1 + 0.8*0) }'`

// Le point O + 5 D = (0, -3, 4) : (P - P0)·n.
const CONTROLE_SOL = `awk 'BEGIN { print (0 - 0)*0 + (-3 - (-3))*1 + (4 - 0)*0 }'`

// Mur derriere : D = (0, 0, -1), n = (0, 0, -1).
const DERRIERE = `awk 'BEGIN { print (0*0 + 0*0 + 30*(-1)) / (0*0 + 0*0 + (-1)*(-1)) }'`

// Rayon parallele au mur : D = (1, 0, 0) ; D·n = 0.
const PARALLELE = `awk 'BEGIN { print (0*0 + 0*0 + 30*(-1)) / (1*0 + 0*0 + 0*(-1)) }'; echo "code $?"`

// Presque parallele : D = (1, 0, 0.000001).
const PRESQUE = `awk 'BEGIN { print (0*0 + 0*0 + 30*(-1)) / (1*0 + 0*0 + 0.000001*(-1)) }'`

// Scene du sujet : C -50,0,20 0,0,1 et pl 0,0,0 0,1.0,0 ; P0 - O = (50, 0, -20).
const SCENE = `awk 'BEGIN { print 50*0 + 0*1 + (-20)*0 }'`

// La direction de la camera du sujet, (0, 0, 1), contre ce plan : 0 / 0.
const SCENE_VISEE = `awk 'BEGIN { print (50*0 + 0*1 + (-20)*0) / (0*0 + 0*1 + 1*0) }'`

export const rayonPlan: DocsPage = {
  projet: 'minirt',
  slug: 'rayon-plan',
  titre: 'Rayon-plan',
  intro: `Après cette page, tu sauras écrire un plan avec un produit scalaire, retrouver toi-même pourquoi une seule division donne le point où un rayon le touche, et lire ce que cette division devient quand le rayon est parallèle au plan, quand le plan est derrière la caméra, ou quand la caméra est dedans, comme dans la scène du sujet. Tout se calcule à la main sur un rayon et un plan à la fois. Elle ne te dit pas à partir de quand un rayon compte pour parallèle, ni quoi faire d'un t négatif${N}: ces choix sont à toi.`,
  duree: '20 min avec les calculs à la main',
  prerequis: { slug: 'rayon-sphere', titre: 'Rayon-sphère' },
  mans: [],
  comprendre: [
    { type: 'titre', id: 'plan', texte: `Un plan${N}: un point et une normale` },
    {
      type: 'texte',
      texte: `Le sujet décrit la ligne \`pl\` par «${N}x, y, z coordinates of a point in the plane${N}», puis «${N}3D normalized normal vector, in the range [-1,1] for each x, y, z axis${N}». Un point P0 et un vecteur n, la **normale**, perpendiculaire au plan. Pas de taille, pas de bord${N}: un plan de miniRT est infini dans toutes ses directions.`,
    },
    {
      type: 'texte',
      texte: `Comment dire qu'un point P est sur ce plan${N}? La flèche P - P0 va d'un point du plan à un autre${N}: elle reste couchée dans le plan, donc perpendiculaire à n. Avec la [page Vecteurs](/comprendre/minirt/vecteurs-en-c), deux vecteurs perpendiculaires ont un produit scalaire nul. Le plan s'écrit donc **(P - P0)·n = 0**. Un point hors du plan donne un produit non nul, positif d'un côté, négatif de l'autre${N}: le signe dit de quel côté de n il se trouve.`,
    },

    { type: 'titre', id: 'developper', texte: `Une division, à la main` },
    {
      type: 'texte',
      texte: `Le rayon, ce sont toujours les points O + t·D ([La caméra](/comprendre/minirt/camera-et-rayons)). Un point du rayon est sur le plan quand il vérifie l'équation du plan${N}: remplace P par O + t·D, (O + t·D - P0)·n = 0. L'inconnue est encore t, un seul nombre. Prends une feuille et isole-le avant de lire la suite.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Séparer ce qui contient t', texte: `O + t·D - P0 = (O - P0) + t·D. Le produit scalaire se distribue sur une somme${N}: (O - P0)·n + (t·D)·n = 0.` },
        { titre: 'Sortir t', texte: `Un nombre sort d'un produit scalaire${N}: (t·D)·n = t (D·n). L'équation devient (O - P0)·n + t (D·n) = 0, du **premier** degré en t, là où la sphère donnait du second.` },
        { titre: 'Isoler t', texte: `t (D·n) = -(O - P0)·n = (P0 - O)·n. Si D·n n'est pas nul, **t = ((P0 - O)·n) / (D·n)**${N}: deux produits scalaires et une division. Garde en tête ce «${N}si${N}», toute la fin de la page en parle.` },
      ],
    },
    {
      type: 'texte',
      texte: `Rien de propre à miniRT${N}: [Wikipedia](https://en.wikipedia.org/wiki/Line%E2%80%93plane_intersection) donne la même formule (avec d'autres lettres), à comparer à ta feuille. Lis aussi les deux nombres séparément. Le numérateur (P0 - O)·n mesure de quel côté du plan est l'origine, et à quelle distance le long de n${N}; le dénominateur D·n, à quel point le rayon va vers le plan ou s'en éloigne.`,
    },

    { type: 'titre', id: 'exemple', texte: 'Un rayon, un mur, des nombres' },
    {
      type: 'texte',
      texte: `Le rayon part de O = (0, 0, 0) dans la direction D = (0, 0, 1). Le plan passe par P0 = (0, 0, 30), de normale n = (0, 0, -1)${N}: un mur à z = 30, face à la caméra, sa normale tournée vers elle. Calcule à la main${N}: P0 - O = (0, 0, 30)${N}; (P0 - O)·n = 0 × 0 + 0 × 0 + 30 × (-1) = **-30**${N}; D·n = 0 × 0 + 0 × 0 + 1 × (-1) = **-1**. Prédis t avant de lancer.`,
    },
    {
      type: 'prediction',
      id: 'mur',
      terminal: 'bash',
      commande: MUR,
      placeholder: 't = ((P0 - O)·n) / (D·n)',
      sortie: '30',
      surligner: ['30'],
      explication: `t = -30 / -1 = **30**, le point O + 30·D = (0, 0, 30), sur le mur. La ligne écrit les deux produits scalaires terme à terme, dans l'ordre x, y, z${N}: c'est la même opération que sur ta feuille, rien de plus. Le contrôle se fait de tête${N}: (0, 0, 30) - P0 = (0, 0, 0), et son produit scalaire avec n est nul.`,
      verif: { commande: MUR, attendu: exacte('30') },
    },

    { type: 'titre', id: 'normale', texte: 'La normale dans un sens ou dans l\'autre' },
    {
      type: 'texte',
      texte: `Le même mur peut s'écrire avec n = (0, 0, 1)${N}: même plan, normale tournée vers l'autre côté, à l'opposé de la caméra. Rien dans le sujet n'impose le sens${N}; le fichier \`.rt\` donne celui qu'il veut. Recalcule les deux produits scalaires à la main et prédis t${N}: change-t-il${N}?`,
    },
    {
      type: 'prediction',
      id: 'mur-inverse',
      terminal: 'bash',
      commande: MUR_INVERSE,
      placeholder: 't avec n = (0, 0, 1)',
      sortie: '30',
      surligner: ['30'],
      explication: `Toujours **30**${N}: (P0 - O)·n vaut 30, D·n vaut 1, et le quotient ne bouge pas. Retourner n change le signe du numérateur **et** du dénominateur, qui s'annulent dans la division. t ne voit pas le sens de la normale. Le signe de D·n, lui, le voit${N}: négatif, le rayon arrive sur la face où pointe n${N}; positif, sur l'autre. Est-ce que ça comptera quand la lumière entrera en jeu${N}? Garde la question pour la page [Lumière et couleurs](/comprendre/minirt/lumiere-et-couleurs).`,
      verif: { commande: MUR_INVERSE, attendu: exacte('30') },
    },

    { type: 'titre', id: 'sol', texte: 'Un rayon qui descend vers un sol' },
    {
      type: 'texte',
      texte: `Un exemple moins droit. Le plan \`pl 0,-3,0 0,1,0\` est un sol à y = -3, normale vers le haut${N}: P0 = (0, -3, 0), n = (0, 1, 0). Le rayon part de O = (0, 0, 0) vers D = (0, -0.6, 0.8), de longueur 1 (0.36 + 0.64), tourné vers le bas. À la main${N}: (P0 - O)·n = 0 × 0 + (-3) × 1 + 0 × 0 = **-3**${N}; D·n = 0 × 0 + (-0.6) × 1 + 0.8 × 0 = **-0.6**. Prédis t, puis le point touché.`,
    },
    {
      type: 'prediction',
      id: 'sol-t',
      terminal: 'bash',
      commande: SOL,
      placeholder: 't pour le rayon (0, -0.6, 0.8) et le sol y = -3',
      sortie: '5',
      surligner: ['5'],
      explication: `t = -3 / -0.6 = **5**, et O + 5·D = (0, -3, 4)${N}: 3 plus bas, 4 plus loin, à une distance 5 de la caméra parce que D est de longueur 1. Seule la composante y de D compte ici${N}: n = (0, 1, 0) ne «${N}voit${N}» que les y. Un sol plus bas, un rayon plus rasant, et t grandit${N}; c'est ce qui fait fuir un sol vers l'horizon.`,
      verif: { commande: SOL, attendu: exacte('5') },
    },
    {
      type: 'texte',
      texte: `Comme pour la sphère, vérifie que le calcul dit vrai${N}: le point (0, -3, 4) est-il sur le plan${N}? Calcule (P - P0)·n à la main, puis lance.`,
    },
    {
      type: 'prediction',
      id: 'controle-sol',
      terminal: 'bash',
      commande: CONTROLE_SOL,
      placeholder: '(P - P0)·n pour P = (0, -3, 4)',
      sortie: '0',
      surligner: ['0'],
      explication: `**0**${N}: P - P0 = (0, 0, 4), couché dans le plan, perpendiculaire à n. Ce contrôle, refais-le sur chaque exemple${N}; une erreur de signe dans le numérateur donne t = -5 et le point (0, 3, -4), dont le produit vaut 6.`,
      verif: { commande: CONTROLE_SOL, attendu: exacte('0') },
    },

    { type: 'titre', id: 'derriere', texte: `Un t négatif${N}: le plan derrière` },
    {
      type: 'texte',
      texte: `Retour au mur de z = 30, n = (0, 0, -1), mais la caméra se retourne${N}: D = (0, 0, -1). Le numérateur ne dépend pas de D, il reste **-30**${N}; D·n = 0 × 0 + 0 × 0 + (-1) × (-1) = **1**. Prédis le signe de t avant sa valeur.`,
    },
    {
      type: 'prediction',
      id: 'derriere-t',
      terminal: 'bash',
      commande: DERRIERE,
      placeholder: 't avec D = (0, 0, -1)',
      sortie: '-30',
      surligner: ['-30'],
      explication: `t = **-30**, le point O - 30·D = (0, 0, 30)${N}: le même mur, mais **derrière** l'origine. Un plan infini et une droite non parallèle se coupent toujours${N}; le rayon, lui, ne contient que les t > 0. La division ne refuse rien, elle rend un nombre de signe négatif.`,
      verif: { commande: DERRIERE, attendu: exacte('-30') },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Un t négatif est un résultat valide de la division, pas une erreur. Que doit-il devenir dans ton programme${N}? Et un t positif mais minuscule, 0.0000001${N}: devant la caméra, ou sur elle${N}? La [page Rayon-sphère](/comprendre/minirt/rayon-sphere) posait la même question pour ses deux solutions${N}; ta réponse doit valoir pour les deux objets, et tu dois pouvoir la défendre.`,
    },

    { type: 'titre', id: 'parallele', texte: `D·n = 0${N}: le rayon parallèle` },
    {
      type: 'texte',
      texte: `Le «${N}si D·n n'est pas nul${N}» de la dérivation. Le mur ne bouge pas (numérateur **-30**), mais le rayon part de côté${N}: D = (1, 0, 0). D·n = 1 × 0 + 0 × 0 + 0 × (-1) = **0**${N}: le rayon file parallèle au mur, sans jamais le toucher. Que rend une division par zéro en \`double\`${N}? Prédis la sortie et le code de sortie.`,
    },
    {
      type: 'prediction',
      id: 'parallele-t',
      terminal: 'bash',
      commande: PARALLELE,
      placeholder: '-30 / 0, puis le code de sortie',
      sortie: '-inf\ncode 0',
      surligner: ['-inf', 'code 0'],
      explication: `\`-inf\`, et aucune erreur${N}: une division par zéro sur des nombres à virgule ne plante pas, elle rend l'infini, du signe du numérateur. Avec gcc, sur une machine qui suit la norme IEEE 754, un \`double\` divisé par \`0.0\` fait de même${N}; la norme du C, seule, ne le garantit pas. Un \`-inf\` se compare, contrairement à \`nan\`${N}: il est plus petit que tout nombre, et un \`+inf\` plus grand. Selon les comparaisons qui suivent dans ton programme, un rayon parallèle peut donc passer pour un point touché très loin, ou très loin derrière. Rien ne t'avertit${N}: que doit regarder ton programme avant de diviser, et que fait-il alors${N}?`,
      verif: { commande: PARALLELE, attendu: exacte('-inf\ncode 0') },
    },
    {
      type: 'texte',
      texte: `En \`double\`, un D·n calculé vaut rarement zéro pile, comme le Δ = 0 de la sphère. Change un seul nombre${N}: D = (1, 0, 0.000001), un rayon qui descend vers le mur d'un millionième. D·n = **-0.000001**. Prédis t.`,
    },
    {
      type: 'prediction',
      id: 'presque',
      terminal: 'bash',
      commande: PRESQUE,
      placeholder: 't pour D·n = -0.000001',
      sortie: '30000000',
      surligner: ['30000000'],
      explication: `**30 millions**${N}: mathématiquement juste, le rayon touche bien le mur, au point (30000000, 0, 30). Ni erreur, ni infini${N}: un nombre énorme mais fini. À partir de quelle petitesse de D·n traites-tu le rayon comme parallèle${N}? Un seuil trop grand efface des plans vus de biais, un seuil trop petit laisse passer des t qui ne veulent plus rien dire. Le sujet ne donne aucune valeur${N}; elle dépend de l'échelle de tes scènes. Choisis-la, et écris pourquoi dans ton README.`,
      verif: { commande: PRESQUE, attendu: exacte('30000000') },
    },

    { type: 'titre', id: 'dans-le-plan', texte: `La caméra dans le plan${N}: la scène du sujet` },
    {
      type: 'texte',
      texte: `La scène minimale du sujet contient \`C -50,0,20 0,0,1 70\` et \`pl 0,0,0 0,1.0,0 255,0,225\`. O = (-50, 0, 20), P0 = (0, 0, 0), n = (0, 1, 0)${N}: P0 - O = (50, 0, -20). Calcule le numérateur (P0 - O)·n à la main avant de lancer${N}: que dit-il de la place de la caméra${N}?`,
    },
    {
      type: 'prediction',
      id: 'scene',
      terminal: 'bash',
      commande: SCENE,
      placeholder: '(P0 - O)·n pour la caméra et le plan du sujet',
      sortie: '0',
      surligner: ['0'],
      explication: `**0**${N}: la caméra est **dans** le plan. Le plan est y = 0, et la caméra est à y = 0 (la lumière \`L -40,0,30\` aussi). La [Vue d'ensemble](/comprendre/minirt/vue-ensemble) l'avait annoncé. Pour tout rayon non parallèle, t = 0 / (D·n) = **0**${N}: le point touché est l'origine du rayon, la caméra elle-même.`,
      verif: { commande: SCENE, attendu: exacte('0') },
    },
    {
      type: 'texte',
      texte: `Et la direction de la caméra du sujet, (0, 0, 1)${N}? D·n = 0 × 0 + 0 × 1 + 1 × 0 = 0${N}: elle regarde **le long** du plan. Numérateur nul, dénominateur nul. Prédis ce que rend 0 / 0.`,
    },
    {
      type: 'prediction',
      id: 'scene-visee',
      terminal: 'bash',
      commande: SCENE_VISEE,
      placeholder: '0 / 0',
      sortie: 'nan',
      surligner: ['nan'],
      explication: `\`nan\` (selon la machine, \`-nan\`)${N}: ni l'infini, ni zéro, «${N}pas un nombre${N}». La [page Vecteurs](/comprendre/minirt/vecteurs-en-c) l'a montré pour \`<\`, \`>\` et \`==\`${N}: \`nan\` répond faux à toute comparaison (\`<=\` et \`>=\` compris), seul \`!=\` répond vrai${N}: \`t > 0\` et \`t <= 0\` sont faux tous les deux. Une droite couchée dans le plan a une infinité de points communs avec lui${N}; la formule n'en choisit aucun.`,
      verif: { commande: SCENE_VISEE, attendu: '(?<![\\s\\S])-?nan\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Une caméra posée sur un plan infini, que doit-elle voir${N}? Le plan couvre-t-il la moitié de l'image, toute l'image, ou rien, réduit à une ligne vue par la tranche${N}? Le sujet ne le dit pas, et sa propre scène tombe dans ce cas${N}: une raison de plus pour écrire tes scènes de test toi-même, la caméra hors des plans. Si tu tranches, que ce soit par un choix écrit et défendable.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'sur-papier', texte: 'Sur papier, puis vérifié' },
    {
      type: 'texte',
      texte: `Pour chaque cas, calcule les deux produits scalaires à la main, prédis le signe de t, puis vérifie l'arithmétique en changeant les nombres d'une des lignes \`awk\` de la page, et contrôle chaque point trouvé par (P - P0)·n${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Le plan de l\'exemple du sujet', texte: `\`pl 0.0,0.0,-10.0 0.0,1.0,0.0\`, une caméra en (0, 5, 0) et le rayon D = (0, -0.6, 0.8). Que vaut t, et le point touché${N}? Où est ce plan par rapport à celui de la scène minimale${N}?` },
        { titre: 'Une normale qui ne fait pas 1', texte: `Le sol \`pl 0,-3,0 0,1,0\` réécrit avec n = (0, 2, 0), et le même rayon (0, -0.6, 0.8). t change-t-il${N}? Pourquoi, en regardant le numérateur et le dénominateur${N}?` },
        { titre: 'Une direction qui ne fait pas 1', texte: `Le mur de z = 30, n = (0, 0, -1), et D = (0, 0, 2). Que vaut t, quel point donne-t-il, et t se lit-il encore comme une distance${N}? Compare à la dernière section de la page [Rayon-sphère](/comprendre/minirt/rayon-sphere).` },
        { titre: 'Un plan et une sphère sur un rayon', texte: `O = (0, 0, 0), D = (0, 0, 1), un mur à z = 40 de normale (0, 0, -1) et la sphère \`sp 0,0,20 20\`. Trois valeurs de t${N}: laquelle appartient à quoi, et quelle surface la caméra voit-elle${N}?` },
        { titre: 'Ton code', texte: `Quand ton calcul existe, fais-lui afficher le numérateur, D·n et t pour le mur, le sol, le rayon parallèle et la scène du sujet, une seule fois chacun, et compare aux sorties de cette page.` },
      ],
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `La page [Rayon-cylindre](/comprendre/minirt/rayon-cylindre) retrouvera des plans${N}: les deux bouts d'un cylindre fermé sont des disques, des morceaux de plan bornés. Le t de cette page en est le point de départ${N}; ce qui borne le disque est une autre question.`,
    },
  ],
  verifie: [
    {
      question: `D·n = 0 et (P0 - O)·n = -30. Que fait le rayon${N}?`,
      options: [
        `Il est parallèle au plan et ne le touche pas`,
        `Il touche le plan à t = 0`,
        `Il touche le plan derrière la caméra`,
      ],
      bonne: 0,
      explication: `D·n = 0${N}: le rayon ne s'approche ni ne s'éloigne du plan. L'origine n'étant pas dans le plan (numérateur non nul), il ne le rencontre jamais. La division rend \`-inf\`, sans erreur.`,
      revoir: 'parallele',
    },
    {
      question: `On retourne la normale d'un plan, n devient -n. Que devient t${N}?`,
      options: [
        `Il change de signe`,
        `Il ne change pas`,
        `Il devient infini`,
      ],
      bonne: 1,
      explication: `Le numérateur et le dénominateur changent de signe tous les deux${N}: le quotient reste le même (30 avec les deux normales du mur).`,
      revoir: 'normale',
    },
    {
      question: `Le calcul donne t = -5. Où est le plan${N}?`,
      options: [
        `Devant la caméra, à 5`,
        `Derrière la caméra`,
        `Nulle part, le calcul est faux`,
      ],
      bonne: 1,
      explication: `t < 0 désigne un point de la droite derrière l'origine, pas sur le rayon. Le calcul est juste${N}; ce que ton programme en fait est ton choix.`,
      revoir: 'derriere',
    },
    {
      question: `Dans la scène minimale du sujet, où est la caméra par rapport au plan \`pl 0,0,0 0,1.0,0\`${N}?`,
      options: [
        `Au-dessus`,
        `En dessous`,
        `Dans le plan`,
      ],
      bonne: 2,
      explication: `(P0 - O)·n = (50, 0, -20)·(0, 1, 0) = 0${N}: la caméra (-50, 0, 20) est sur le plan y = 0. Tout rayon non parallèle le touche à t = 0, et la direction de visée (0, 0, 1) donne 0 / 0.`,
      revoir: 'dans-le-plan',
    },
    {
      question: `D·n = -0.000001 pour un mur où (P0 - O)·n = -30. Que rend la division${N}?`,
      options: [
        `0, le rayon est parallèle`,
        `30000000, un point très lointain`,
        `\`-inf\``,
      ],
      bonne: 1,
      explication: `Un D·n petit mais non nul donne un t énorme et fini. Où placer la limite entre «${N}presque parallèle${N}» et «${N}parallèle${N}» n'est écrit nulle part dans le sujet${N}: c'est un choix à défendre.`,
      revoir: 'parallele',
    },
  ],
  defi: `Ton correcteur te demande de refuser, avec «${N}Error${N}» et un message explicite, toute scène dont la caméra est dans un plan. Fais-le dans ton miniRT, sans IA, et chronomètre-toi${N}: la scène minimale du sujet doit être refusée${N}; une caméra en (0, 0.0000001, 0) au-dessus du plan y = 0, l'est-elle aussi${N}?`,
  precedent: { slug: 'rayon-sphere', titre: 'Rayon-sphère' },
  suivant: { slug: 'rayon-cylindre', titre: 'Rayon-cylindre' },
}
