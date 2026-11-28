// Page « Petites piles : 2, 3 et 5 nombres » : matiere dans docs/ressources/push_swap-carte.md, concept 5, §2.1 (fiche), §5.A.5, §5.B.8 et §5.C.
// Les sorties sont celles de l'image amd64 du banc (mawk, coreutils de jammy) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Feuille de correction (copie wormav) citee au mot pres ; le sujet v10.1 ne fixe aucun seuil pour 3 ou 5 nombres.
// Anti-corrige (carte 5.C, page la plus exposee) : aucune table « ordre -> suite », aucune enumeration de suites, aucune suite qui trie un cas
// complet de 3 ou 5 nombres, pas meme le « Right test » de la fiche (nomme sans ses operations dans mesurer-et-verifier et bonus-checker). Les traces sont des
// fragments ecrits a la main qui finissent sur une pile non triee. tirage.awk tire des ORDRES de lettres (des entrees), jamais des suites.
// La borne « 2 au plus pour 3 nombres » (5.B.8) est une question ouverte de l'onglet Essaie, sans reponse ni argument de comptage.
import type { DocsPage } from '../../../partage/docs.js'
import { SIM, exacte, exacteMotif } from './sim.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const ORDRES = `cd "$(mktemp -d)" && cat > tirage.awk <<'EOF'
# tire T fois un ordre au hasard des lettres de L : une lettre restante au hasard, puis une autre...
BEGIN { srand(); for (t = 0; t < T; t++) { s = L; o = ""; while (s != "") { i = int(rand() * length(s)) + 1; o = o substr(s, i, 1); s = substr(s, 1, i - 1) substr(s, i + 1) } print o } }
EOF
awk 'BEGIN { print 3*2*1, 5*4*3*2*1 }'
awk -f tirage.awk -v L=abc -v T=100 | sort | uniq -c
awk -f tirage.awk -v L=abcde -v T=60 | sort -u | wc -l
awk -f tirage.awk -v L=abcde -v T=3000 | sort -u | wc -l`

const FORME = `cd "$(mktemp -d)" && ${SIM}
printf 'rra\\n' | awk -f sim.awk -v PILE="2 1 0"
printf 'rra\\n' | awk -f sim.awk -v PILE="30 10 -5"
printf 'rra\\n' | awk -f sim.awk -v PILE="100 7 3"`

const DE_COTE = `cd "$(mktemp -d)" && ${SIM}
printf 'pb\\npb\\nra\\npa\\npa\\n' | awk -f sim.awk -v PILE="4 1 5 3 2" -v TRACE=1`

const DEUX_TOURS = `cd "$(mktemp -d)" && ${SIM}
printf 'ra\\nra\\n' | awk -f sim.awk -v PILE="7 -3 12" -v TRACE=1
echo ---
printf 'rra\\n' | awk -f sim.awk -v PILE="7 -3 12" -v TRACE=1`

const SORTIE_ORDRES = ['6 120', '     14 abc', '     16 acb', '     17 bac', '     18 bca', '     16 cab', '     19 cba', '49', '120']
const MOTIF_ORDRES = exacteMotif(['6 120', ...['abc', 'acb', 'bac', 'bca', 'cab', 'cba'].map((o) => ` *\\d+ ${o}`), '\\d+', '120'])

const SORTIE_FORME = [
  'final     a: 0 2 1  |  b:',
  'operations : 1 ( rra=1 )',
  'final     a: -5 30 10  |  b:',
  'operations : 1 ( rra=1 )',
  'final     a: 3 100 7  |  b:',
  'operations : 1 ( rra=1 )',
]

const TRACE_DE_COTE = [
  'init      a: 4 1 5 3 2  |  b:',
  'pb        a: 1 5 3 2  |  b: 4',
  'pb        a: 5 3 2  |  b: 1 4',
  'ra        a: 3 2 5  |  b: 1 4',
  'pa        a: 1 3 2 5  |  b: 4',
  'pa        a: 4 1 3 2 5  |  b:',
  'final     a: 4 1 3 2 5  |  b:',
  'operations : 5 ( pa=2 pb=2 ra=1 )',
]

const TRACE_DEUX_TOURS = [
  'init      a: 7 -3 12  |  b:',
  'ra        a: -3 12 7  |  b:',
  'ra        a: 12 7 -3  |  b:',
  'final     a: 12 7 -3  |  b:',
  'operations : 2 ( ra=2 )',
  '---',
  'init      a: 7 -3 12  |  b:',
  'rra       a: 12 7 -3  |  b:',
  'final     a: 12 7 -3  |  b:',
  'operations : 1 ( rra=1 )',
]

export const petitsCas: DocsPage = {
  projet: 'push_swap',
  slug: 'petits-cas',
  titre: `Petites piles${N}: 2, 3 et 5 nombres`,
  intro: `Après cette page, tu sauras ce que la feuille de correction attend pour 3 et 5 nombres (et ce que le sujet ne dit pas), combien d'ordres différents tu dois savoir traiter, pourquoi seul l'ordre des nombres compte et pas leurs valeurs, et comment chercher toi-même, à la main, des suites courtes. Aucune suite toute faite ici${N}: c'est la partie du projet que ton correcteur te fera expliquer.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'piles-et-operations', titre: 'Deux piles, onze opérations' },
  mans: [],
  comprendre: [
    { type: 'titre', id: 'seuils', texte: 'Ce que la fiche attend' },
    {
      type: 'texte',
      texte: `Le sujet v10.1 ne fixe **aucun** seuil pour 3 ou 5 nombres${N}: son benchmark ne parle que de 100 et de 500. Les seuils des petites piles viennent de la feuille de correction ([copie publique](https://github.com/wormav/42_eval/tree/main/Cursus/Push_swap), non datée, recoupée avec le [résumé de 42-guide](https://42-guide.gitbook.io/42-guide/core-curriculum/rank-02/push-swap/push-swap-eval-question)). Elle les teste dans cet ordre, chaque section notée oui ou non.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Identity test', texte: `\`./push_swap 42\`, \`./push_swap 2 3\`, \`./push_swap 0 1 2 3\`, \`./push_swap 0 1 2 3 4 5 6 7 8 9\`, puis «${N}Between 0 and 9 randomly sorted values chosen${N}», des valeurs déjà dans l'ordre, au choix du correcteur${N}: «${N}The program should display nothing (0 instruction).${N}» Une pile déjà triée, de n'importe quelle taille, coûte **zéro** ligne.` },
        { titre: 'Simple version', texte: `\`ARG="2 1 0"\`${N}: le checker doit répondre \`OK\` et «${N}the size of the list of instructions from push_swap is 2 OR 3${N}». Puis «${N}Between 0 and 3 randomly values chosen${N}», avec un résultat «${N}between 0 AND 3${N}». Ce second texte est ambigu${N}; la lecture la plus raisonnable${N}: trois valeurs au hasard, de 0 à 3 opérations.` },
        { titre: 'Another simple version', texte: `\`ARG="1 5 2 4 3"\`${N}: la taille de la liste «${N}isn't more than 12. Kudos if the size of the list of instructions is 8.${N}» Puis cinq valeurs au hasard, même limite, et la consigne au correcteur${N}: «${N}You should repeat this test couple of times with several permutations before you validate it.${N}»` },
      ],
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Retiens les vrais seuils${N}: **2 ou 3** opérations pour \`2 1 0\`, **12 au plus** pour cinq nombres. «${N}Kudos${N}» n'est pas un seuil${N}: 9, 10 ou 12 lignes valident la section. Et la fiche dit «${N}2 OR 3${N}» pour \`2 1 0\`${N}: deux longueurs acceptées, pas une seule. La fiche n'est pas datée${N}; si ton correcteur en a une autre version, le sujet fait foi, et il ne dit rien de ces tailles.`,
    },

    { type: 'titre', id: 'combien-d-ordres', texte: 'Combien d\'ordres possibles' },
    {
      type: 'texte',
      texte: `Trois nombres distincts peuvent arriver dans 3 × 2 × 1 = 3! = **6** ordres${N}: trois choix pour le sommet, deux pour le suivant, un pour le fond. Cinq nombres, 5! = **120**. Ci-dessous, \`awk\` fait le calcul, puis un petit script tire des ordres au hasard${N}: 100 fois un ordre de trois lettres, compté par \`uniq -c\`${N}; 60 puis 3${N}000 ordres de cinq lettres, dont on compte les ordres différents. Ce sont des lettres, pas des piles${N}: on ne trie rien, on regarde combien d'entrées différentes existent.`,
    },
    {
      type: 'prediction',
      id: 'six-et-cent-vingt',
      terminal: 'bash',
      commande: ORDRES,
      placeholder: `Combien de lignes affiche \`uniq -c\`${N}? Combien d'ordres différents en 60 tirages de cinq lettres, puis en 3${N}000${N}?`,
      sortie: SORTIE_ORDRES.join('\n'),
      surligner: ['6 120', '49', '120'],
      explication: `Les comptes changent à chaque lancement (c'est un tirage), pas la forme${N}: \`uniq -c\` affiche **six** lignes, les six ordres de trois nombres, et il n'y en a pas de septième. Pour cinq, 60 tirages ne voient même pas la moitié des 120 ordres (ici 49), et il faut des milliers de tirages pour les voir tous. Deux conséquences. Pour 3, tu peux écrire les six ordres sur une feuille et traiter chacun${N}: c'est ce que te demande l'onglet Essaie. Pour 5, cent vingt cas ne s'apprennent pas un par un${N}: il te faut une **idée** qui marche pour tous, et un correcteur qui tire «${N}several permutations${N}» finira par tomber sur celui que tu n'as pas prévu.`,
      verif: { commande: ORDRES, attendu: MOTIF_ORDRES },
    },

    { type: 'titre', id: 'seul-l-ordre', texte: 'Seul l\'ordre compte, pas les valeurs' },
    {
      type: 'texte',
      texte: `Les opérations déplacent des éléments sans jamais regarder leur valeur. \`2 1 0\`, \`30 10 -5\` et \`100 7 3\` ont la même **forme**${N}: le plus grand au sommet, le plus petit au fond. On leur applique la même opération, un seul \`rra\`, et on regarde où arrivent le plus petit, le moyen et le plus grand.`,
    },
    {
      type: 'prediction',
      id: 'meme-forme',
      terminal: 'bash',
      commande: FORME,
      placeholder: `Les trois piles après \`rra\`${N}: quel point commun${N}?`,
      sortie: SORTIE_FORME.join('\n'),
      surligner: ['final     a: 0 2 1  |  b:', 'final     a: -5 30 10  |  b:', 'final     a: 3 100 7  |  b:'],
      explication: `Trois piles différentes, une seule forme à l'arrivée${N}: le plus petit au sommet, puis le plus grand, puis le moyen. Une suite qui produit un état sur \`2 1 0\` produit le même état, à la forme près, sur toute pile de même forme. Donc trois nombres, c'est six cas et pas un de plus, quelles que soient leurs valeurs, négatives comprises. C'est aussi pourquoi la fiche peut tirer «${N}randomly values${N}» sans changer de difficulté${N}: elle change les valeurs, pas le nombre de formes. Pour reconnaître la forme d'une pile, ton programme compare les nombres entre eux${N}; leur valeur exacte ne lui sert à rien d'autre.`,
      verif: { commande: FORME, attendu: exacte(SORTIE_FORME) },
    },

    { type: 'titre', id: 'un-et-deux', texte: 'Un et deux nombres' },
    {
      type: 'texte',
      texte: `Un nombre est toujours trié${N}: \`./push_swap 42\` n'affiche rien, c'est le premier Identity test. Deux nombres n'ont que 2! = 2 ordres${N}: soit déjà dans l'ordre, et la fiche attend zéro ligne (\`./push_swap 2 3\`), soit à l'envers, et une seule opération suffit. Laquelle, tu la trouves en relisant les définitions${N}; tu n'auras aucun mal. Ce qui compte, c'est que ton programme ne tombe pas dans une branche générale qui afficherait des lignes inutiles, ou qui planterait sur une pile trop petite pour elle.`,
    },

    { type: 'titre', id: 'trois', texte: `Trois nombres${N}: chercher à la main` },
    {
      type: 'texte',
      texte: `Six ordres, dont un déjà trié (zéro ligne). Restent cinq, et une poignée d'opérations utiles quand \`b\` est vide${N}: \`sa\`, \`ra\`, \`rra\` (passer un nombre dans \`b\` coûte un aller et un retour, deux lignes). Tu peux chercher chaque cas à la main, en déroulant les piles sur papier comme dans [Deux piles, onze opérations](/comprendre/push_swap/piles-et-operations), puis en vérifiant au simulateur. Avant de chercher, une remarque qui élague. Sur la pile \`7 -3 12\`, on compare deux \`ra\` à un seul \`rra\`.`,
    },
    {
      type: 'prediction',
      id: 'deux-tours-ou-un',
      terminal: 'bash',
      commande: DEUX_TOURS,
      placeholder: `Les deux états finaux sont-ils égaux${N}? Combien de lignes pour chacun${N}?`,
      sortie: TRACE_DEUX_TOURS.join('\n'),
      surligner: ['final     a: 12 7 -3  |  b:', 'operations : 2', 'operations : 1'],
      explication: `Même état, \`a: 12 7 -3\`, en 2 lignes contre 1. Sur une pile de trois, tourner deux fois vers le haut revient à tourner une fois vers le bas${N}: trois rotations font un tour complet, donc deux rotations sont le tour moins une. Une suite que tu trouves et qui contient \`ra\` puis \`ra\` sur trois éléments n'est jamais la plus courte. Remarque au passage que \`a\` n'est toujours pas triée${N}: ce n'était pas le but.`,
      verif: { commande: DEUX_TOURS, attendu: exacte(TRACE_DEUX_TOURS) },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Tu ne trouveras ici aucune table «${N}tel ordre, telle suite${N}», pour 3 comme pour 5. Une table recopiée se reconnaît en soutenance${N}: «${N}pourquoi \`rra\` ici et pas \`ra\`${N}?${N}» n'a pas de réponse si tu ne l'as pas cherchée. Une table que tu as construite toi-même, en sachant justifier chaque ligne, est un choix défendable${N}; une règle courte qui couvre les six cas aussi.`,
    },

    { type: 'titre', id: 'cinq', texte: `Cinq nombres${N}: se ramener à plus petit` },
    {
      type: 'texte',
      texte: `Cent vingt ordres, une limite de 12 lignes. L'idée générale, connue de tous ceux qui ont fait le projet${N}: **ramener le problème à un plus petit**. \`b\` sert de place de côté${N}; ce qui reste dans \`a\` est une pile plus courte, que tu sais peut-être déjà traiter${N}; puis ce qui était de côté revient. Quels nombres mettre de côté, combien, dans quel ordre les ramener${N}: c'est ton travail, et cette page s'arrête là. Elle te montre seulement la mécanique d'un aller-retour, sur un fragment choisi à la main qui ne trie rien.`,
    },
    {
      type: 'prediction',
      id: 'mettre-de-cote',
      terminal: 'bash',
      commande: DE_COTE,
      placeholder: `L'ordre de \`b\` après les deux \`pb\`, et l'état final des deux piles`,
      sortie: TRACE_DE_COTE.join('\n'),
      surligner: ['pb        a: 5 3 2  |  b: 1 4', 'final     a: 4 1 3 2 5  |  b:'],
      explication: `Après deux \`pb\`, \`b\` vaut \`1 4\`${N}: le dernier passé est au sommet, l'ordre est renversé. Au retour, \`pa\` ramène d'abord \`1\`, puis \`4\` par-dessus${N}: les deux nombres reviennent au **sommet** de \`a\`, dans l'ordre inverse de leur sortie de \`b\`, et \`5\`, parti au fond par \`ra\`, y est resté. Deux choses à vérifier sur chacune de tes suites${N}: \`b\` est vide à la fin (le checker exige «${N}the stack b is empty${N}»), et chaque nombre mis de côté a coûté au moins deux lignes, un \`pb\` et un \`pa\`. Avec 12 lignes au plus, compte ce qu'il te reste.`,
      verif: { commande: DE_COTE, attendu: exacte(TRACE_DE_COTE) },
    },

    { type: 'titre', id: 'piege', texte: 'Le piège des cas de la fiche' },
    {
      type: 'texte',
      texte: `La fiche prévient le correcteur${N}: «${N}You'll have to specifically check that the program wasn't developed to only answer correctly on the test included in this scale.${N}» Un programme qui reconnaît \`2 1 0\` et \`1 5 2 4 3\` et les traite à part passe les deux premiers tests, puis échoue aux tirages qui suivent. Teste-toi sur **tous** les ordres de 3, et sur beaucoup d'ordres de 5${N}: certains testers publics le font de façon exhaustive pour les tailles 2 à 5 (voir [Mesurer et vérifier](/comprendre/push_swap/mesurer-et-verifier) pour lancer une série et lire son pire cas).`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'six-ordres', texte: 'Les six ordres, sur papier' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Écris les six ordres', texte: `Avec \`1 2 3\`, sommet à gauche. Commence par celui qui est déjà trié${N}: zéro ligne. Il en reste cinq. Ne regarde pas les valeurs, seulement la forme${N}: où est le plus petit, où est le plus grand.` },
        { titre: 'Cherche une suite courte pour chacun', texte: `Sur papier d'abord, avec \`sa\`, \`ra\` et \`rra\`. Pour chaque ordre, essaie une opération, regarde où tu arrives, recommence. Note la suite et son nombre de lignes.` },
        {
          titre: 'Vérifie au simulateur',
          texte: `Recopie la création de \`sim.awk\` (le début de n'importe quelle commande de cette page) dans un dossier de travail, puis remplace la suite et la pile par les tiennes. Le simulateur ne dit pas si \`a\` est triée${N}: lis l'état final et juge toi-même, puis note le nombre d'opérations.`,
          commande: { terminal: 'bash', commande: `printf 'sa\\n' | awk -f sim.awk -v PILE="3 1 2" -v TRACE=1` },
        },
        { titre: 'Note ton maximum', texte: `Sur les six ordres, quelle est ta suite la plus longue${N}? Si elle dépasse 3, la fiche te refuserait au moins un cas. Garde ce maximum${N}: il sert à la question ci-dessous.` },
      ],
    },

    { type: 'titre', id: 'question-ouverte', texte: 'Une question ouverte' },
    {
      type: 'texte',
      texte: `La fiche accepte 2 ou 3 opérations pour \`2 1 0\`. Mais peut-on faire mieux partout${N}: **chacun des six ordres de trois nombres se trie-t-il en 2 opérations au plus${N}?** Ne lance pas un programme qui essaie toutes les suites${N}: cherche un argument que tu pourrais dire à voix haute en soutenance. Si tu penses que oui, explique pourquoi aucun ordre ne demande 3 lignes. Si tu penses que non, montre l'ordre qui résiste. Cette page ne donne pas la réponse${N}; ton correcteur, peut-être, te posera la question.`,
    },

    { type: 'titre', id: 'tirer', texte: 'Tirer des petites piles au hasard' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Dix tirages de trois', texte: `Lance dix fois la commande ci-dessous et écris la **forme** de chaque tirage (par exemple «${N}grand, petit, moyen${N}»). Combien de formes différentes as-tu vues${N}? Jamais plus de six.`, commande: { terminal: 'bash', commande: `shuf -i 0-100 -n 3 | tr '\\n' ' '; echo` } },
        { titre: 'Mets des nombres de côté', texte: `Sur une pile de cinq de ton choix, passe un ou plusieurs nombres dans \`b\`, autant que tu veux, puis ramène-les. Prédis l'état final avant de lancer le simulateur, et vérifie que \`b\` est vide à la fin.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Combien d'ordres différents pour trois nombres distincts${N}?`,
      options: ['3', '6', '9'],
      bonne: 1,
      explication: `3! = 3 × 2 × 1 = 6${N}: trois choix pour le sommet, deux pour le suivant, un pour le fond. Cinq nombres en donnent 120.`,
      revoir: 'combien-d-ordres',
    },
    {
      question: `\`./push_swap 5 -3 100\` et \`./push_swap 2 0 3\`${N}: une même suite peut-elle trier les deux${N}?`,
      options: [
        `Oui${N}: les deux piles ont la même forme (moyen, petit, grand)`,
        `Non${N}: les valeurs négatives demandent des opérations en plus`,
        `Non${N}: les écarts entre les valeurs ne sont pas les mêmes`,
      ],
      bonne: 0,
      explication: `Les opérations ne regardent jamais les valeurs. Les deux piles ont le moyen au sommet, puis le petit, puis le grand${N}: toute suite agit sur elles de la même façon.`,
      revoir: 'seul-l-ordre',
    },
    {
      question: `Ton programme trie \`2 1 0\` en 3 opérations. La fiche l'accepte-t-elle${N}?`,
      options: [
        `Non, la fiche exige 2 opérations`,
        `Seulement avec la mention «${N}Kudos${N}»`,
        `Oui${N}: «${N}2 OR 3${N}»`,
      ],
      bonne: 2,
      explication: `«${N}the size of the list of instructions from push_swap is 2 OR 3${N}». Faire moins est une question intéressante, pas une exigence de la fiche.`,
      revoir: 'seuils',
    },
    {
      question: `Pour \`1 5 2 4 3\`, ton programme affiche 10 lignes et le checker dit \`OK\`. La section est-elle validée${N}?`,
      options: [
        `Non, il faut 8 lignes («${N}Kudos${N}»)`,
        `Oui, la limite est 12`,
        `Non, il faut moins de 10 lignes`,
      ],
      bonne: 1,
      explication: `«${N}isn't more than 12. Kudos if the size of the list of instructions is 8.${N}» Seul 12 est une limite${N}; 8 est un compliment.`,
      revoir: 'seuils',
    },
    {
      question: `Que doit afficher \`./push_swap 0 1 2 3\`${N}?`,
      options: [
        `\`Error\`, la pile est déjà triée`,
        `Une seule opération, pour prouver que le programme a tourné`,
        `Rien du tout`,
      ],
      bonne: 2,
      explication: `Identity test${N}: «${N}The program should display nothing (0 instruction).${N}» Une pile déjà triée est une entrée valide, et elle ne coûte aucune ligne.`,
      revoir: 'seuils',
    },
  ],
  defi: `Modification de soutenance${N}: ton correcteur te demande de faire afficher, sur la sortie d'erreur, quelle branche ton programme a prise («${N}petit cas${N}» ou «${N}cas général${N}»), sans changer une seule ligne de la sortie standard. Où places-tu cet affichage, et comment montres-tu que \`wc -l\` donne toujours le même compte${N}? Variante${N}: il te demande de traiter spécialement les piles de **quatre** nombres. Combien d'ordres possibles, quel budget te fixes-tu, et réutilises-tu ce que tu fais déjà pour 3 et 5${N}?`,
  precedent: { slug: 'mesurer-et-verifier', titre: 'Mesurer et vérifier' },
  suivant: { slug: 'complexite-et-bornes', titre: `Combien d'opérations attendre${N}?` },
}
