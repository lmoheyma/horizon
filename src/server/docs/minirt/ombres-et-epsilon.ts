// Page « Ombres et epsilon » : matiere dans docs/ressources/minirt-carte.md, concept 9 (experiences 1 a 3, acne.c), §2.1 (fiche « Brightness 2/2 »), §5.A.13 et §5.B.1, 5.B.3, 5.B.10.
// Les sorties sont celles de l'image amd64 du banc so_long, partage (gcc 11.4, glibc 2.35, mawk 1.3.4) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Regle anti-corrige (carte §5) : UN point P = (0, 0, 0) et UN spot (0, 10, 0) pour le rayon d'ombre, UNE sphere au-dela du spot (experience 3), a, b, c calcules a la main ;
// chaque awk ne fait qu'un calcul, nombres en dur, sans variable, sans -v, sans boucle. acne.c : variante prudente de l'annexe (ruling §5.B.1), P en dur (un seul point, pas d'intersection),
// n'affiche que |P - C|² - r² et la plus grande racine du rayon d'ombre, N·L laisse en prose (0.337). Aucune fonction d'ombre, ni en C ni en pseudo-code, aucune suite
// « decaler, lancer, comparer » ; aucune valeur d'epsilon recommandee (0.001 cite comme celle de RTIOW pour sa scene, sans lien, ruling §5.B.3) ; le decalage du point
// (le long de la normale ou du rayon) et la racine a comparer restent des questions. Pas d'assemblage avec l'eclairage de la page precedente.
// acne.c : P ecrit en dur avec ses 17 chiffres (sortie de l'annexe), plus d'intersection dans le programme (fix round 1) ; double inchange (-7.11e-14, 1.07e-14),
// float remesure : 0 et 9.37e-09 (la carte, §5.A.13, donne -3.53e-08 pour le P calcule en float) : ecart avec la carte, a acter par l'auteur. Un seul point mesure.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const exacte = (sortie: string) => `(?<![\\s\\S])${sortie.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(?![\\s\\S])`

// P = (0, 0, 0) sur le sol, spot en (0, 10, 0) : la fleche de P vers le spot, puis sa norme.
const VERS_SPOT = `awk 'BEGIN { print 0 - 0, 10 - 0, 0 - 0 }'
awk 'BEGIN { print sqrt(0*0 + 10*10 + 0*0) }'`

const VERS_SPOT_SORTIE = `0 10 0
10`

// Sphere sp 0,20,0 2 (r = 1), rayon d'ombre O = P, D = (0, 1, 0) : a = 1, b = -40, c = 399 calcules a la main.
const AU_DELA = `awk 'BEGIN { print (-40)*(-40) - 4*1*399, (40 - sqrt(4)) / 2, (40 + sqrt(4)) / 2 }'`

// acne.c de la carte, reduit : P = point d'entree du rayon de l'origine vers (-0.16, 0.1, 1) dans sp 0,0,20 20, ecrit en dur (17 chiffres) ; le spot du sujet (-40, 50, 0).
const ACNE_SOURCE = `cd "$(mktemp -d)" && cat > acne.c <<'EOF'
#include <math.h>
#include <stdio.h>
#ifndef T
# define T double
#endif

int	main(void)
{
	T	p[3];
	T	reste;
	T	n;
	T	l[3];
	T	b;

	p[0] = -1.6298299141647705;
	p[1] = 1.0186436963529815;
	p[2] = 10.186436963529815;
	reste = p[0] * p[0] + p[1] * p[1] + (p[2] - 20) * (p[2] - 20) - 10 * 10;
	printf("|P - C|^2 - r^2 = %.3g\\n", reste);
	n = sqrt((-40 - p[0]) * (-40 - p[0]) + (50 - p[1]) * (50 - p[1])
			+ (0 - p[2]) * (0 - p[2]));
	l[0] = (-40 - p[0]) / n;
	l[1] = (50 - p[1]) / n;
	l[2] = (0 - p[2]) / n;
	b = 2 * (l[0] * p[0] + l[1] * p[1] + l[2] * (p[2] - 20));
	printf("plus grande racine = %.3g\\n", (-b + sqrt(b * b - 4 * reste)) / 2);
	return (0);
}
EOF`

const ACNE_DOUBLE = `${ACNE_SOURCE}
cc -Wall -Wextra -Werror acne.c -o acne -lm && ./acne`

const ACNE_DOUBLE_SORTIE = `|P - C|^2 - r^2 = -7.11e-14
plus grande racine = 1.07e-14`

const ACNE_FLOAT = `${ACNE_SOURCE}
cc -Wall -Wextra -Werror -D T=float acne.c -o acne -lm && ./acne`

const ACNE_FLOAT_SORTIE = `|P - C|^2 - r^2 = 0
plus grande racine = 9.37e-09`

// Sphere sp 0,0.0005,0 0.0004 (r = 0.0002), meme rayon d'ombre : b = -0.001, c = 0.00000025 - 0.00000004 = 0.00000021.
const TOUT_PRES = `awk 'BEGIN { print (-0.001)*(-0.001) - 4*1*0.00000021, (0.001 - sqrt(0.00000016)) / 2, (0.001 + sqrt(0.00000016)) / 2 }'`

// Sous l'epsilon ou non : la racine de l'acne contre 1e-15 et 0.001, puis les deux t de la petite sphere contre 0.001.
const SOUS_EPSILON = `awk 'BEGIN { print (1.07e-14 < 1e-15), (1.07e-14 < 0.001), (0.0003 < 0.001), (0.0007 < 0.001) }'`

export const ombresEtEpsilon: DocsPage = {
  projet: 'minirt',
  slug: 'ombres-et-epsilon',
  titre: 'Ombres et epsilon',
  intro: `Après cette page, tu sauras ce qu'est un rayon d'ombre, pourquoi un objet touché au-delà de la lampe ne cache rien, et pourquoi une sphère peut se faire de l'ombre à elle-même${N}: tu l'auras mesuré, en \`double\` puis en \`float\`, sur un seul point. Tu sauras aussi ce que fait un epsilon trop petit ou trop grand. Elle ne te dit ni quel epsilon prendre, ni où le mettre, ni comment ton programme décide qu'un point est à l'ombre${N}: ces choix sont à toi.`,
  duree: '25 min avec les calculs à la main',
  prerequis: { slug: 'lumiere-et-couleurs', titre: 'Lumière et couleurs' },
  mans: [],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet et la fiche demandent' },
    {
      type: 'texte',
      texte: `Le sujet tient les ombres en deux mots, dans sa phrase sur la lumière${N}: «${N}Light management: spot brightness, hard shadows, ambient lighting (objects are never completely in the dark).${N}» Des ombres **dures**${N}: un point est à l'ombre ou ne l'est pas, sans pénombre, parce que le spot est un point. Et une ombre n'est jamais noire${N}: «${N}never completely in the dark${N}». Aucune méthode n'est écrite.`,
    },
    {
      type: 'texte',
      texte: `La fiche de correction, elle, fait construire une scène${N}: «${N}Place a vertical spot, a sphere and a plane${N}», pour voir l'ombre de la sphère sur le plan. Puis «${N}a complex scene together with several objects like on illustration V.6 page 10 of the subject. Shadows must be properly displayed without glitching.${N}» Dans le sujet 10.0, cette illustration est la Figure VII.6, «${N}This time with shadows.${N}» Retiens «${N}without glitching${N}»${N}: la seconde moitié de la page parle d'un défaut qui se voit à l'œil, des taches sombres sur des faces éclairées.`,
    },

    { type: 'titre', id: 'rayon-ombre', texte: `Le rayon d'ombre${N}: du point vers la lampe` },
    {
      type: 'texte',
      texte: `Un point est à l'ombre quand un objet se trouve **entre** lui et le spot. Pour le savoir, il faut un nouveau rayon, qui ne part plus de la caméra${N}: il part du point et va vers la lampe. C'est un rayon comme les autres, une origine et une direction, et les équations des pages [Rayon-sphère](/comprendre/minirt/rayon-sphere), [Rayon-plan](/comprendre/minirt/rayon-plan) et [Rayon-cylindre](/comprendre/minirt/rayon-cylindre) s'y appliquent telles quelles.`,
    },
    {
      type: 'texte',
      texte: `Le point de la page${N}: P = (0, 0, 0), sur le sol \`pl 0,0,0 0,1,0\`. Le spot est en (0, 10, 0), droit au-dessus. Le rayon d'ombre a pour origine P${N}; sa direction est la flèche de P vers le spot, «${N}de qui vers qui${N}», normalisée. Prédis la flèche, puis sa longueur.`,
    },
    {
      type: 'prediction',
      id: 'vers-spot',
      terminal: 'bash',
      commande: VERS_SPOT,
      placeholder: 'Le spot moins P, puis sa norme',
      sortie: VERS_SPOT_SORTIE,
      surligner: ['0 10 0', '10'],
      explication: `La flèche (0, 10, 0), de longueur **10**${N}: la direction normalisée est D = (0, 1, 0). Ce 10 compte deux fois. Il sert à normaliser, et il dit à quelle distance est la lampe. Avec D de longueur 1, le t d'un point du rayon se lit comme une distance depuis P (la [page Rayon-sphère](/comprendre/minirt/rayon-sphere) l'a montré avec D = (0, 0, 2))${N}: la lampe est à t = 10. Si tu ne normalises pas, à quel t est-elle${N}?`,
      verif: { commande: VERS_SPOT, attendu: exacte(VERS_SPOT_SORTIE) },
    },
    {
      type: 'texte',
      texte: `Ce rayon part d'un point **du sol**. Le sol est un plan${N}: son t pour ce rayon vaut ((0, 0, 0) - P)·n / (D·n) = 0 / 1 = **0**. Le rayon d'ombre touche donc, à t = 0, la surface même d'où il part. Ici le zéro est exact, parce que P a été choisi à la main${N}; garde ce t = 0 en tête, la section sur l'acné montre ce qu'il devient quand P sort d'un calcul.`,
    },

    { type: 'titre', id: 'au-dela', texte: 'Un objet au-delà de la lampe' },
    {
      type: 'texte',
      texte: `Ajoute une sphère \`sp 0,20,0 2\`${N}: centre (0, 20, 0), diamètre 2, donc r = 1. Elle est sur la droite de P vers le spot, mais **plus haut** que le spot. Le rayon d'ombre la touche-t-il${N}? À la main, comme sur la page Rayon-sphère, avec O = P et D = (0, 1, 0)${N}: V = O - C = (0, -20, 0)${N}; a = D·D = **1**${N}; b = 2 D·V = 2 × (1 × (-20)) = **-40**${N}; c = V·V - r² = 400 - 1 = **399**. Prédis Δ et les deux solutions.`,
    },
    {
      type: 'prediction',
      id: 'au-dela-t',
      terminal: 'bash',
      commande: AU_DELA,
      placeholder: 'Δ, puis les deux solutions',
      sortie: '4 19 21',
      surligner: ['19 21'],
      explication: `Δ = 1600 - 1596 = 4, et t = **19** ou **21**, les points (0, 19, 0) et (0, 21, 0)${N}: deux solutions positives, la sphère est touchée, devant P. Et pourtant elle ne cache rien${N}: la lampe est à t = **10**, et la sphère commence à 19, neuf unités plus loin. La lumière part du spot vers P, elle ne passe jamais par la sphère. Un objet sur la droite, mais derrière la lampe, ne fait pas d'ombre.`,
      verif: { commande: AU_DELA, attendu: exacte('4 19 21') },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Sur cet exemple, il a suffi de comparer 19 à 10. Mais un rayon d'ombre rend deux t par sphère, et chaque objet de la scène a les siens. Lesquels comptent${N}: le plus petit, le plus grand, tous${N}? Que fais-tu d'un t négatif, un objet **derrière** P${N}? Et d'un plan${N}: infini, il est presque toujours coupé quelque part, devant ou derrière la lampe. Enfin, à quoi compares-tu ces t, et avec quelle direction, normalisée ou non${N}? Écris tes réponses sur papier avant de coder${N}; les exemples de la section «${N}Sur papier${N}» servent à les éprouver.`,
    },

    { type: 'titre', id: 'acne', texte: `L'acné d'ombre, mesurée` },
    {
      type: 'texte',
      texte: `Dans un programme, P n'est pas choisi à la main${N}: il sort du calcul d'une intersection, en \`double\`. Est-il exactement sur la surface${N}? Le programme ci-dessous le mesure sur **un** point${N}: le point d'entrée, à t ≈ 10.186 (direction non normalisée), d'un rayon parti de l'origine vers (-0.16, 0.1, 1) dans la sphère du sujet \`sp 0,0,20 20\` (centre (0, 0, 20), r = 10). Ce point a été calculé en \`double\`, comme sur la page Rayon-sphère${N}; le programme l'écrit en dur avec ses 17 chiffres, qui redonnent ce \`double\` exactement. Il affiche **|P - C|² - r²**${N}: 0 si P est sur la surface, négatif s'il est dedans. Puis il prend le rayon d'ombre de P vers le spot du sujet, \`L -40.0,50.0,0.0\`, contre la même sphère, et affiche la plus grande de ses deux solutions. Prédis le signe de chacun des deux nombres.`,
    },
    {
      type: 'prediction',
      id: 'acne-double',
      terminal: 'bash',
      commande: ACNE_DOUBLE,
      placeholder: 'Le signe de |P - C|² - r², puis celui de la plus grande racine',
      sortie: ACNE_DOUBLE_SORTIE,
      surligner: ['-7.11e-14', '1.07e-14'],
      explication: `**-7.11e-14**${N}: P est **dedans**, d'une épaisseur infime, mais dedans. Et le rayon d'ombre ressort de la sphère à t = **1.07e-14**${N}: une solution positive, minuscule. La sphère se cache la lampe à elle-même. En ce point, pourtant, la face est tournée vers le spot${N}: le cosinus de la [page Lumière et couleurs](/comprendre/minirt/lumiere-et-couleurs) y vaut 0.337, positif. Point par point, au hasard des arrondis, des faces éclairées se couvrent de taches sombres${N}: c'est l'**acné d'ombre** (*shadow acne*), le «${N}glitching${N}» de la fiche.`,
      verif: { commande: ACNE_DOUBLE, attendu: exacte(ACNE_DOUBLE_SORTIE) },
    },
    {
      type: 'texte',
      texte: `Ce n'était pas un hasard du programme. Développe l'équation du rayon d'ombre comme sur la page Rayon-sphère${N}: son origine est P, donc son c vaut |P - C|² - r², **le reste** affiché à la première ligne. La page Rayon-sphère l'a montré${N}: le produit des deux solutions vaut c / a${N}; c négatif, il force une solution de chaque signe. Dès que P tombe sous la surface, le rayon d'ombre a une solution positive, et elle est minuscule.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Ces deux nombres valent pour **ce** point. Le même rayon, calculé avec les opérations dans un autre ordre, peut donner un autre reste, nul ou positif. Sur un autre rayon, P peut tomber juste au-dessus de la surface. Dans une image, des centaines de milliers de rayons tombent chacun d'un côté ou de l'autre${N}: d'où les taches, éparpillées.`,
    },

    { type: 'titre', id: 'float', texte: 'double contre float' },
    {
      type: 'texte',
      texte: `Le même programme, compilé avec \`-D T=float\`${N}: toutes les variables deviennent des \`float\`, 32 bits au lieu de 64. Les trois coordonnées de P sont arrondies au \`float\` le plus proche, et chaque calcul est rangé dans un \`float\` (\`sqrt\` calcule toujours en \`double\`). Prédis${N}: le reste sera-t-il plus grand, plus petit, de quel signe${N}?`,
    },
    {
      type: 'prediction',
      id: 'acne-float',
      terminal: 'bash',
      commande: ACNE_FLOAT,
      placeholder: 'Les deux mêmes nombres, en float',
      sortie: ACNE_FLOAT_SORTIE,
      surligner: ['0', '9.37e-09'],
      explication: `Le reste vaut **0**${N}: en \`float\`, P tombe sur la surface. Avec c = 0, une des deux solutions devrait valoir 0 exactement${N}; le calcul rend **9.37e-09**, positive. L'acné est là aussi, sur ce point, mais à t ≈ 1e-8, un million de fois plus loin qu'en \`double\` (1e-14). Un seul point a été mesuré${N}: ni le signe ni la valeur ne valent pour les autres, seul l'ordre de grandeur de l'erreur compte. fract-ol a mesuré ce que contient un \`double\` dans [Précision des double](/comprendre/fract-ol/precision-des-double)${N}: quel type choisis-tu pour tes calculs, et quelle taille d'erreur attends-tu alors${N}?`,
      verif: { commande: ACNE_FLOAT, attendu: exacte(ACNE_FLOAT_SORTIE) },
    },

    { type: 'titre', id: 'epsilon', texte: 'Choisir un epsilon' },
    {
      type: 'texte',
      texte: `Deux remèdes courants, en mots. Ignorer les t trop petits, plus petits qu'un nombre choisi, l'**epsilon**. Ou faire partir le rayon d'ombre un peu à l'écart de P, à une distance epsilon. *Ray Tracing in One Weekend*, dans sa section «${N}Fixing Shadow Acne${N}», prend le premier${N}: «${N}The simplest hack to address this is just to ignore hits that are very close to the calculated intersection point${N}», avec 0.001. C'est la valeur de **sa** scène, à son échelle. Le sujet n'en donne aucune.`,
    },
    {
      type: 'texte',
      texte: `Pour voir un epsilon trop grand, il faut un objet très proche du point. Remplace la sphère au-delà de la lampe par une toute petite, \`sp 0,0.0005,0 0.0004\`${N}: r = 0.0002, centrée à un demi-millième au-dessus de P, donc entre P et le spot. Même rayon d'ombre, O = P, D = (0, 1, 0)${N}: V = (0, -0.0005, 0)${N}; a = **1**${N}; b = **-0.001**${N}; c = 0.00000025 - 0.00000004 = **0.00000021**. Prédis Δ et les deux solutions.`,
    },
    {
      type: 'prediction',
      id: 'tout-pres',
      terminal: 'bash',
      commande: TOUT_PRES,
      placeholder: 'Δ, puis les deux solutions',
      sortie: '1.6e-07 0.0003 0.0007',
      surligner: ['0.0003 0.0007'],
      explication: `t = **0.0003** et **0.0007**, toutes deux bien avant la lampe, à t = 10${N}: cette petite sphère est réellement entre P et le spot, et P est réellement à son ombre. Une vraie ombre, qui ne tient qu'à des t de l'ordre du dix-millième.`,
      verif: { commande: TOUT_PRES, attendu: exacte('1.6e-07 0.0003 0.0007') },
    },
    {
      type: 'texte',
      texte: `Mets maintenant les nombres de la page face à deux epsilons, 1e-15 et 0.001. Pour chacun, la réponse est 1 si le t est **sous** l'epsilon, 0 sinon${N}: la racine de l'acné, 1.07e-14, contre 1e-15${N}; la même contre 0.001${N}; puis les deux t de la petite sphère contre 0.001. Prédis les quatre réponses, et ce qu'elles disent de chaque epsilon.`,
    },
    {
      type: 'prediction',
      id: 'sous-epsilon',
      terminal: 'bash',
      commande: SOUS_EPSILON,
      placeholder: 'Quatre comparaisons, 1 ou 0',
      sortie: '0 1 1 1',
      surligner: ['0 1 1 1'],
      explication: `1e-15 est **trop petit**${N}: la racine de l'acné le dépasse, elle ne tombe pas sous l'epsilon, et la sphère continue de s'ombrer elle-même. 0.001 fait tomber cette racine dessous, mais aussi les **deux** t de la petite sphère${N}: si ces t étaient ignorés, son ombre, une vraie, disparaîtrait. Un epsilon trop petit laisse l'acné, un epsilon trop grand efface des ombres d'objets proches. Le même 0.001, dans une scène où tout serait mille fois plus grand, ne gênerait plus celle-ci${N}: c'est l'échelle des nombres de la scène qui décide.`,
      verif: { commande: SOUS_EPSILON, attendu: exacte('0 1 1 1') },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Ton epsilon, c'est toi qui le choisis et le défends. Quelle valeur, et d'après quoi${N}: la taille des erreurs mesurées ici, 1e-14 en \`double\` et 1e-8 en \`float\`, ou celle des objets de tes scènes${N}? Si les coordonnées de ta scène sont mille fois plus grandes, l'erreur sur P garde-t-elle la même taille${N}? Lequel des deux remèdes prends-tu${N}: ignorer les petits t, ou décaler le départ du rayon d'ombre${N}? Si tu décales, le long de quoi${N}: la normale de la surface, ou le rayon d'ombre lui-même, et dans quel sens pour un point vu de l'intérieur d'une sphère${N}? Le même epsilon sert-il pour le rayon de la caméra${N}? Écris ton choix dans ton README, avec une scène qui le justifie.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'sur-papier', texte: 'Sur papier, puis vérifié' },
    {
      type: 'texte',
      texte: `Pour chaque cas, dessine la scène vue de côté, calcule les t du rayon d'ombre à la main, dis si P est à l'ombre, puis vérifie l'arithmétique en changeant les nombres d'une des lignes \`awk\` de la page${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Une sphère entre les deux', texte: `P = (0, 0, 0), le spot en (0, 10, 0), une sphère \`sp 0,5,0 2\`. Que valent b, c et les deux t${N}? Comment se placent-ils par rapport à la lampe${N}?` },
        { titre: 'Un plafond', texte: `Même P, même spot, un plan \`pl 0,30,0 0,-1,0\`. Que vaut t${N}? Et pour un plan \`pl 0,5,0 0,1,0\`${N}? Lequel des deux cache la lampe${N}?` },
        { titre: 'Derrière le point', texte: `Même P, même spot, une sphère \`sp 0,-5,0 2\`, sous le sol. Les deux t sont-ils négatifs${N}? Qu'en fait ta règle${N}?` },
        { titre: 'Le spot sur le point', texte: `Le spot posé en (0, 0, 0), sur P. Que devient la flèche vers lui, et sa normalisation (la [page Vecteurs](/comprendre/minirt/vecteurs-en-c) a montré le vecteur nul)${N}? Ce cas peut-il arriver dans une scène valide${N}?` },
        { titre: 'Le spot vertical de la fiche', texte: `Écris une scène avec un spot en (0, 20, 0), une sphère \`sp 0,10,0 4\` et le sol \`pl 0,0,0 0,1,0\`. Le point (1, 0, 0) du sol est-il à l'ombre${N}? Et (5, 0, 0)${N}? Dessine sur papier l'ombre attendue avant de lancer ton miniRT.` },
        { titre: 'Ton code', texte: `Quand ton calcul existe, fais-lui afficher, pour le point d'\`acne.c\` seulement, le reste |P - C|² - r² et les deux solutions du rayon d'ombre, une seule fois, et compare aux sorties de cette page.` },
      ],
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Pour la fiche, prépare deux scènes${N}: celle du spot vertical, et une scène chargée, comme la Figure VII.6. Dans la seconde, cherche l'acné à l'œil${N}: des points sombres sur une face tournée vers le spot. Puis multiplie ton epsilon par 1000, et regarde ce qui disparaît en premier${N}: l'acné, ou les ombres des objets posés l'un contre l'autre${N}?`,
    },
  ],
  verifie: [
    {
      question: `Le rayon d'ombre de P coupe une sphère à t = 19 et t = 21${N}; la lampe est à t = 10. P est-il à l'ombre de cette sphère${N}?`,
      options: [
        `Oui, le rayon d'ombre la touche`,
        `Non, elle est au-delà de la lampe`,
        `On ne peut pas savoir sans la normale`,
      ],
      bonne: 1,
      explication: `La sphère est sur la droite, mais derrière la lampe${N}: la lumière part du spot vers P sans jamais la traverser. Toucher un objet ne suffit pas${N}; il faut qu'il soit entre le point et la lampe.`,
      revoir: 'au-dela',
    },
    {
      question: `Pourquoi un point peut-il se faire de l'ombre à lui-même${N}?`,
      options: [
        `Parce que la lampe est trop proche`,
        `Parce que son calcul le place un peu sous la surface, et que le rayon d'ombre en ressort à un t minuscule`,
        `Parce que la normale est mal orientée`,
      ],
      bonne: 1,
      explication: `Mesuré${N}: |P - C|² - r² = -7.11e-14, P est dedans, et le rayon d'ombre ressort à t = 1.07e-14. Les arrondis du \`double\`, pas la scène.`,
      revoir: 'acne',
    },
    {
      question: `Pour un rayon d'ombre parti de P vers une sphère, que vaut le c de l'équation a t² + b t + c = 0${N}?`,
      options: [
        `|P - C|² - r², le reste mesuré`,
        `La distance de P à la lampe`,
        `Toujours 0, puisque P est sur la surface`,
      ],
      bonne: 0,
      explication: `c = V·V - r² avec V = P - C. Pour un P calculé, il vaut rarement 0 exactement${N}: négatif, il force une solution positive, celle de l'acné.`,
      revoir: 'acne',
    },
    {
      question: `En \`float\`, sur le point d'\`acne.c\`, qu'a-t-on mesuré${N}?`,
      options: [
        `Pas d'acné, le \`float\` arrondit P sur la surface`,
        `Une acné aussi, avec une erreur de l'ordre de 1e-8 au lieu de 1e-14`,
        `Exactement les mêmes nombres qu'en \`double\``,
      ],
      bonne: 1,
      explication: `Reste 0, mais plus grande racine 9.37e-09, positive${N}: la sphère se touche encore elle-même, à t ≈ 1e-8 au lieu de 1e-14. Un seul point ne dit rien des autres${N}; l'ordre de grandeur de l'erreur, lui, a grandi d'un facteur un million.`,
      revoir: 'float',
    },
    {
      question: `Tu ignores les t plus petits qu'un epsilon de 0.001, dans une scène où une petite sphère passe à t = 0.0003 et 0.0007 du point, avant la lampe. Que risque-t-on${N}?`,
      options: [
        `Rien, 0.001 est la valeur de Ray Tracing in One Weekend`,
        `De garder l'acné`,
        `D'effacer l'ombre de la petite sphère, une vraie ombre`,
      ],
      bonne: 2,
      explication: `Les deux t tombent sous 0.001${N}: ignorés, la petite sphère ne cache plus rien. 0.001 est la valeur d'une autre scène, à une autre échelle${N}; trop grand ici.`,
      revoir: 'epsilon',
    },
  ],
  defi: `Ton correcteur te demande de multiplier ton epsilon par 1000, ou de teinter de bleu foncé les zones d'ombre. Fais l'une des deux dans ton miniRT, sans IA, et chronomètre-toi${N}: dans la scène du spot vertical de la fiche, qu'attends-tu de voir changer avant de lancer, et le vois-tu${N}?`,
  precedent: { slug: 'lumiere-et-couleurs', titre: 'Lumière et couleurs' },
  suivant: { slug: 'bonus', titre: 'Bonus' },
}
