// Page « Lire le fichier .ber » : matiere dans docs/ressources/so_long-carte.md, concept 2, §2.2, §2.3, §5.B.4, §5.B.6 et annexe A (fichiers de m/).
// Les sorties sont celles de l'image amd64 du banc so_long (coreutils 8.32) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// `cat -e`, `wc -l`, `tail -c 1 | od -c` et les messages de `cat` sur un fichier absent ou un repertoire ont ete relus sur macOS (BSD) : memes informations.
// Le banc tourne en root : un fichier en chmod 000 s'y lit. « Permission denied » a ete observe au banc sous l'uid 65534 (setpriv) et reste en prose.
// Regle anti-corrigé (carte §5) : aucun programme ne lit une carte, ne la range ni ne controle son extension. On observe des fichiers avec printf, od -c,
// cat -A, wc et ls ; la lecture en lignes renvoie a get_next_line. Le sujet se tait sur \r, ligne vide, \n final et extension : la page ne tranche pas.
import type { DocsPage } from '../../../partage/docs.js'

const N = '\u00a0' // espace insecable avant : ; ? ! » et apres «

const SANS_NL = `cd "$(mktemp -d)"
printf '11111\\n1PCE1\\n11111\\n' > carte.ber
printf '11111\\n1PCE1\\n11111' > sans_nl.ber
cat -A sans_nl.ber; echo
wc -l carte.ber sans_nl.ber`

const LIGNE_VIDE = `cd "$(mktemp -d)"
printf '11111\\n1PCE1\\n11111\\n\\n' > vide_fin.ber
cat -A vide_fin.ber
wc -l vide_fin.ber`

const CRLF = `cd "$(mktemp -d)"
printf '11111\\r\\n1PCE1\\r\\n11111\\r\\n' > crlf.ber
wc -c crlf.ber
od -c crlf.ber
cat -A crlf.ber`

const VIDE = `cd "$(mktemp -d)"
printf '' > vide.ber
printf '\\n' > nl.ber
wc -lc vide.ber nl.ber`

const NOMS = `cd "$(mktemp -d)"
touch carte.ber carte.ber.txt carte.bber carte.BER .ber
ls
echo ---
ls -A`

const CHEMINS = `cd "$(mktemp -d)"
mkdir cartes.ber
cat absent.ber
cat cartes.ber`

const MELANGE = `cd "$(mktemp -d)"
printf '11111\\r\\n1PCE1\\r\\n11111' > mystere.ber
cat -A mystere.ber; echo
wc -l mystere.ber`

const DERNIER_OCTET = `cd "$(mktemp -d)"
printf '11111\\n1PCE1\\n11111\\n' > carte.ber
printf '11111\\n1PCE1\\n11111' > sans_nl.ber
tail -c 1 carte.ber | od -c
tail -c 1 sans_nl.ber | od -c`

export const lireLeFichierBer: DocsPage = {
  projet: 'so_long',
  slug: 'lire-le-fichier-ber',
  titre: 'Lire le fichier .ber',
  intro: `Après cette page, tu sauras ce que contient vraiment un fichier \`.ber\`, octet par octet${N}: une dernière ligne sans \`\\n\`, une ligne vide en trop, des fins de ligne Windows, un fichier vide. Tu sauras pourquoi \`wc -l\` ne compte pas les lignes, ce que le sujet dit (et ne dit pas) de l'extension, et ce qui se passe quand le chemin ne mène pas à un fichier. Tu sauras aussi où le sujet se tait, pour choisir toi-même.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  mans: ['man 2 open', 'man 2 read', 'man 3 perror', 'man 3 strerror'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que le sujet dit du fichier' },
    {
      type: 'texte',
      texte: `Trois phrases. Le tableau de rendu${N}: «${N}A map in format *.ber${N}». Les règles générales${N}: «${N}Your program must take a map description file with the extension .ber as a parameter.${N}» Et le chapitre V.3${N}: «${N}The map can be composed of only these 5 characters: 0 for an empty space, 1 for a wall, C for a collectible, E for a map exit, P for the player's starting position.${N}» C'est tout. Le \`\\n\` n'est pas un des cinq caractères${N}: il sépare les lignes, et le sujet ne le nomme pas.`,
    },
    {
      type: 'texte',
      texte: `Pour lire, tu as \`open\`, \`read\` et \`close\`, et ta get_next_line, qui n'appelle que \`read\`, \`malloc\` et \`free\`. Cette page ne refait pas la lecture${N}: ce que rend \`read\` est dans [File descriptors et read](/comprendre/get_next_line/fd-et-read), et ce qu'est une ligne (avec son \`\\n\`, la dernière sans, la ligne vide qui vaut \`"\\n"\`, le fichier vide qui donne \`NULL\` tout de suite) dans [Ligne, dernière ligne et fichier vide](/comprendre/get_next_line/ligne-et-fin-de-fichier). Ici, on regarde **les fichiers** que ta fonction recevra, avec trois outils du shell${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'od -c', texte: `Chaque octet, un par colonne, les invisibles écrits \`\\n\`, \`\\r\`, \`\\0\`. La colonne de gauche numérote les octets en octal. La [Vue d'ensemble](/comprendre/so_long/vue-ensemble) l'a lancé sur la carte du sujet${N}: 70 octets, cinq lignes de 13 caractères, chacune suivie d'un \`\\n\`.` },
        { titre: 'cat -A', texte: `Le fichier tel quel, mais avec un \`$\` à chaque \`\\n\` et \`^M\` à la place d'un \`\\r\`. Plus lisible que \`od\` pour une carte. C'est une option de GNU \`cat\`${N}; sur macOS, \`cat -e\` affiche la même chose pour ces fichiers.` },
        { titre: 'wc -l', texte: `Le nombre de \`\\n\` du fichier. Pas le nombre de lignes${N}: la suite montre la différence.` },
      ],
    },
    {
      type: 'texte',
      texte: `Chaque fichier ci-dessous est écrit par la commande \`printf\` du shell, avec une petite carte jouet de trois lignes${N}: tu sais exactement quels octets il contient.`,
    },

    { type: 'titre', id: 'derniere-ligne', texte: 'Une dernière ligne sans \\n' },
    {
      type: 'texte',
      texte: `\`carte.ber\` finit par un \`\\n\`, \`sans_nl.ber\` non. À l'écran, dans un éditeur, les deux se ressemblent. Le \`echo\` après \`cat -A\` ne sert qu'à revenir à la ligne, puisque le fichier ne le fait pas.`,
    },
    {
      type: 'prediction',
      id: 'sans-nl',
      terminal: 'bash',
      commande: SANS_NL,
      placeholder: `Où manque le $, et ce que wc -l compte pour chaque fichier`,
      sortie: '11111$\n1PCE1$\n11111\n 3 carte.ber\n 2 sans_nl.ber\n 5 total',
      surligner: ['2 sans_nl.ber'],
      explication: `La dernière ligne de \`sans_nl.ber\` n'a pas de \`$\`${N}: pas de \`\\n\`. Et \`wc -l\` dit **2** pour une carte de trois lignes, parce qu'il compte les \`\\n\`. Son man le dit en une phrase${N}: «${N}print the newline counts${N}». Une hauteur de carte calculée en comptant les \`\\n\` a le même défaut. Pour get_next_line, la troisième ligne existe bien${N}: elle est rendue sans \`\\n\`, puis vient \`NULL\`. Une ligne qui finit par \`\\n\` et une ligne qui n'en a pas n'ont donc pas la même longueur, alors qu'elles ont autant de cases${N}: garde-le en tête pour «${N}The map must be rectangular.${N}»`,
      verif: { commande: SANS_NL, attendu: '(?<![\\s\\S])11111\\$\\n1PCE1\\$\\n11111\\n\\s*3 carte\\.ber\\n\\s*2 sans_nl\\.ber\\n\\s*5 total\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ligne-vide', texte: 'Une ligne vide en trop' },
    {
      type: 'texte',
      texte: `L'inverse${N}: un \`\\n\` de plus après la dernière ligne. C'est ce que laisse un éditeur quand on appuie une fois de trop sur Entrée à la fin.`,
    },
    {
      type: 'prediction',
      id: 'vide-fin',
      terminal: 'bash',
      commande: LIGNE_VIDE,
      placeholder: `Combien de $, et ce que dit wc -l`,
      sortie: '11111$\n1PCE1$\n11111$\n$\n4 vide_fin.ber',
      surligner: ['4 vide_fin.ber'],
      explication: `Un \`$\` seul sur la quatrième ligne${N}: une ligne vide, faite d'un \`\\n\` et de rien d'autre. \`wc -l\` dit 4. Ta get_next_line la rend comme \`"\\n"\`, une ligne de zéro case. Une ligne vide en fin de fichier fait-elle partie de la carte${N}? Le sujet ne le dit pas. Le tester d'augustobecker a quatre cartes «${N}empty line${N}», avec la ligne vide au début, au milieu ou à la fin, et les attend toutes **invalides**${N}: c'est la convention d'un tester, pas une phrase du sujet. Une ligne vide au milieu de la carte coupe le rectangle${N}; à la fin, c'est à toi de décider si elle compte.`,
      verif: { commande: LIGNE_VIDE, attendu: '(?<![\\s\\S])11111\\$\\n1PCE1\\$\\n11111\\$\\n\\$\\n4 vide_fin\\.ber\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'crlf', texte: 'Des fins de ligne Windows' },
    {
      type: 'texte',
      texte: `Sous Windows, une ligne se termine par deux octets${N}: \`\\r\` (retour chariot) puis \`\\n\`. Un fichier écrit là-bas peut arriver ainsi sur ton poste. Un éditeur ne montre rien.`,
    },
    {
      type: 'prediction',
      id: 'crlf-od',
      terminal: 'bash',
      commande: CRLF,
      placeholder: `Combien d'octets pour trois lignes de 5 cases, et ce que montre cat -A`,
      sortie: '21 crlf.ber\n0000000   1   1   1   1   1  \\r  \\n   1   P   C   E   1  \\r  \\n   1   1\n0000020   1   1   1  \\r  \\n\n0000025\n11111^M$\n1PCE1^M$\n11111^M$',
      surligner: ['21 crlf.ber', '\\r', '^M$'],
      explication: `21 octets, soit 3 × (5 + 2)${N}: chaque ligne a un \`\\r\` avant son \`\\n\`. Pour \`read\` et pour get_next_line, le \`\\r\` est un octet comme un autre${N}: la ligne rendue est \`"11111\\r\\n"\`, et le \`\\r\` y est un **sixième caractère** avant le \`\\n\`, qui n'est ni \`0\`, ni \`1\`, ni \`C\`, ni \`E\`, ni \`P\`. Le sujet ne dit rien des \`\\r\`. Rappel de la [Vue d'ensemble](/comprendre/so_long/vue-ensemble)${N}: les 37 cartes invalides d'augustobecker sont toutes en \`\\r\\n\`, et ses cinq cartes valides en \`\\n\`. Refuser le \`\\r\` comme caractère inconnu ou l'accepter comme fin de ligne sont deux choix défendables${N}; ce qui compte, c'est de savoir lequel est le tien, et ce qu'il fait des résultats du tester.`,
      verif: { commande: CRLF, attendu: '(?<![\\s\\S])21 crlf\\.ber\\n0000000(\\s+1){5}\\s+\\\\r\\s+\\\\n\\s+1\\s+P\\s+C\\s+E\\s+1\\s+\\\\r\\s+\\\\n\\s+1\\s+1\\n0000020(\\s+1){3}\\s+\\\\r\\s+\\\\n\\n0000025\\n11111\\^M\\$\\n1PCE1\\^M\\$\\n11111\\^M\\$\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'vide', texte: 'Un fichier vide, un fichier d\'un seul \\n' },
    {
      type: 'texte',
      texte: `Deux fichiers qu'on confond${N}: \`vide.ber\`, 0 octet, et \`nl.ber\`, un \`\\n\` seul. \`wc -lc\` affiche le nombre de \`\\n\` puis le nombre d'octets.`,
    },
    {
      type: 'prediction',
      id: 'vide-nl',
      terminal: 'bash',
      commande: VIDE,
      placeholder: `Les deux nombres pour chaque fichier`,
      sortie: '0 0 vide.ber\n1 1 nl.ber\n1 1 total',
      surligner: ['0 0 vide.ber', '1 1 nl.ber'],
      explication: `\`vide.ber\` n'a aucun octet${N}: ta get_next_line rend \`NULL\` dès le premier appel, il n'y a jamais eu de ligne. \`nl.ber\` a une ligne, vide${N}: \`"\\n"\`, puis \`NULL\`. Aucun des deux n'est une carte, et le sujet exige «${N}1 exit, 1 starting position and at least 1 collectible${N}»${N}: les deux doivent donner \`Error\\n\`. Une carte de zéro case, mieux vaut donc la refuser avant la MiniLibX${N}: une fenêtre de 0 pixel de côté fait mourir le programme sur une erreur X, sans repasser par ton code, donc sans \`Error\\n\`.`,
      verif: { commande: VIDE, attendu: '(?<![\\s\\S])\\s*0\\s+0 vide\\.ber\\n\\s*1\\s+1 nl\\.ber\\n\\s*1\\s+1 total\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Ces quatre cas (dernière ligne sans \`\\n\`, ligne vide en trop, \`\\r\\n\`, fichier vide) sont tous possibles, et le sujet n'en tranche aucun. Il dit seulement «${N}You must be able to parse any kind of map, as long as it respects the above rules.${N}» Pour chacun, choisis ce que fait ton programme, et sache dire pourquoi en soutenance. Un choix se défend mieux quand il est écrit avant le code.`,
    },

    { type: 'titre', id: 'extension', texte: "L'extension .ber" },
    {
      type: 'texte',
      texte: `«${N}with the extension .ber${N}»${N}: le sujet ne dit pas plus. \`carte.ber.txt\` a-t-elle l'extension \`.ber\`${N}? Et \`carte.BER\`${N}? Un fichier qui s'appelle \`.ber\`, sans rien devant${N}? Le tester de gemartin99 essaie \`.ber.txt\`, \`.bber\` et un fichier nommé \`.ber\`, et les attend tous invalides${N}: là encore, c'est la lecture d'un tester. Avant de décider, regarde ce que fait \`ls\` de ces noms.`,
    },
    {
      type: 'prediction',
      id: 'noms',
      terminal: 'bash',
      commande: NOMS,
      placeholder: `Combien de noms affiche ls, puis ls -A`,
      sortie: 'carte.BER\ncarte.bber\ncarte.ber\ncarte.ber.txt\n---\n.ber\ncarte.BER\ncarte.bber\ncarte.ber\ncarte.ber.txt',
      surligner: ['.ber'],
      explication: `\`ls\` n'affiche pas \`.ber\`${N}: sous Unix, un nom qui commence par un point est un fichier caché, et seul \`ls -A\` (ou \`ls -a\`) le montre. Le shell non plus ne le prend pas dans \`*.ber\`. Pour beaucoup d'outils, \`.ber\` est donc un nom, pas une extension${N}; pour ton programme, c'est à toi de dire. Et \`carte.BER\` est un autre fichier que \`carte.ber\` sur Linux${N}; sur macOS, le système de fichiers ignore souvent la casse, et \`touch\` n'en crée qu'un des deux (observé).`,
      verif: { commande: NOMS, attendu: '(?<![\\s\\S])(carte\\.(BER|bber|ber|ber\\.txt)\\n){4}---\\n\\.ber\\n(carte\\.(BER|bber|ber|ber\\.txt)\\n){3}carte\\.(BER|bber|ber|ber\\.txt)\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'chemin', texte: 'Un chemin qui ne mène pas à un fichier' },
    {
      type: 'texte',
      texte: `La feuille de correction demande de tester «${N}an invalid file path${N}». Un nom en \`.ber\` ne garantit pas un fichier lisible${N}: il peut ne pas exister, ou être un répertoire. \`cat\` fait ce que ferait ton programme, \`open\` puis \`read\`, et affiche le message de l'erreur.`,
    },
    {
      type: 'prediction',
      id: 'chemins',
      terminal: 'bash',
      commande: CHEMINS,
      placeholder: `Le message de cat pour chaque nom`,
      sortie: 'cat: absent.ber: No such file or directory\ncat: cartes.ber: Is a directory',
      surligner: ['No such file or directory', 'Is a directory'],
      explication: `Deux erreurs différentes, à deux étapes différentes. Le fichier absent fait échouer \`open\` (\`ENOENT\`). Le répertoire, lui, s'ouvre${N}: c'est \`read\` qui échoue (\`EISDIR\`). La page [Erreurs et fd invalides](/comprendre/get_next_line/erreurs-et-fd-invalides) le mesure en C. Ces messages sont ceux de \`strerror\`, que \`perror\` affiche aussi, et ils sont autorisés${N}: «${N}an explicit error message of your choice${N}» peut en venir. Sur un poste en français, ils sont traduits. Troisième cas de gemartin99${N}: un fichier sans droits de lecture (\`chmod 000\`), où \`open\` échoue avec «${N}Permission denied${N}» (\`EACCES\`). Au banc, qui tourne en root, ce fichier se lit quand même${N}; sur ton poste, non.`,
      verif: { commande: CHEMINS, attendu: '(?<![\\s\\S])cat: absent\\.ber: No such file or directory\\ncat: cartes\\.ber: Is a directory\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Ces erreurs, comme une carte invalide, arrivent **avant** la fenêtre. La taille de la fenêtre dépend de la carte, et le sujet veut, pour une carte invalide, «${N}exit cleanly${N}» avec \`Error\\n\`${N}: une fenêtre qui s'ouvre puis se ferme sur une carte refusée, le correcteur la voit. Pour la suite${N}: [Une carte en mémoire](/comprendre/so_long/grille-en-memoire) et [Les règles d'une carte valide](/comprendre/so_long/valider-une-carte).`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'mystere', texte: 'Deux pièges dans le même fichier' },
    {
      type: 'texte',
      texte: `Ce fichier mélange deux cas vus plus haut. Prédis ce que montrent \`cat -A\` et \`wc -l\` avant de lancer.`,
    },
    {
      type: 'prediction',
      id: 'deux-pieges',
      terminal: 'bash',
      commande: MELANGE,
      placeholder: `Les ^M, les $, et le nombre que donne wc -l`,
      sortie: '11111^M$\n1PCE1^M$\n11111\n2 mystere.ber',
      surligner: ['11111\n2'],
      explication: `Des \`\\r\\n\` sur les deux premières lignes, rien sur la dernière, ni \`\\r\` ni \`\\n\`. \`wc -l\` dit 2. Ta get_next_line rend donc \`"11111\\r\\n"\`, \`"1PCE1\\r\\n"\`, puis \`"11111"\`${N}: trois longueurs différentes (7, 7 et 5) pour trois lignes de cinq cases. Si ton programme accepte les \`\\r\\n\`, il doit aussi accepter une dernière ligne qui n'en a pas.`,
      verif: { commande: MELANGE, attendu: '(?<![\\s\\S])11111\\^M\\$\\n1PCE1\\^M\\$\\n11111\\n2 mystere\\.ber\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'dernier-octet', texte: 'Le dernier octet de tes cartes' },
    {
      type: 'texte',
      texte: `Ton éditeur ajoute-t-il un \`\\n\` en fin de fichier${N}? vim le fait par défaut, d'autres selon un réglage. Pour le savoir sans deviner, \`tail -c 1\` garde le dernier octet et \`od -c\` le montre.`,
    },
    {
      type: 'prediction',
      id: 'tail-c',
      terminal: 'bash',
      commande: DERNIER_OCTET,
      placeholder: `Le dernier octet de chaque fichier`,
      sortie: '0000000  \\n\n0000001\n0000000   1\n0000001',
      surligner: ['\\n', '   1'],
      explication: `\`carte.ber\` finit par \`\\n\`, \`sans_nl.ber\` par le dernier \`1\` de la carte. Lance la même commande sur les cartes que tu rendras, et sur celles d'un tester avant de lui faire confiance${N}: \`od -c\` sur un fichier entier montre aussi s'il contient des \`\\r\`.`,
      verif: { commande: DERNIER_OCTET, attendu: '(?<![\\s\\S])0000000\\s+\\\\n\\n0000001\\n0000000\\s+1\\n0000001\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'tes-cartes', texte: 'Ton dossier de cartes, et ta get_next_line' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Les variantes', texte: `Dans le dossier de cartes commencé avec la [Vue d'ensemble](/comprendre/so_long/vue-ensemble), ajoute, pour une carte valide à toi${N}: la même sans \`\\n\` final, avec une ligne vide à la fin, avec une ligne vide au milieu, en \`\\r\\n\`, et le mélange de \`mystere.ber\`. Ajoute un fichier vide, un fichier d'un \`\\n\`, un répertoire \`cartes.ber\`, un nom absent, un fichier en \`chmod 000\`, \`carte.ber.txt\` et \`.ber\`. Écris-les avec \`printf\`, vérifie chacune avec \`cat -A\`.` },
        { titre: 'Ta get_next_line sur ces fichiers', texte: `Avec le \`main\` de test de ta get_next_line, lis chaque variante jusqu'à \`NULL\` et note, pour chaque appel, la longueur de la ligne rendue et si elle finit par \`\\n\`. Compare à \`cat -A\`${N}: le nombre de lignes, la dernière sans \`$\`, les \`^M\`. Si les deux ne disent pas la même chose, c'est ta get_next_line qu'il faut revoir, avec [Ligne, dernière ligne et fichier vide](/comprendre/get_next_line/ligne-et-fin-de-fichier).` },
        { titre: 'Tes choix, par écrit', texte: `Pour chaque fichier, écris ce que ton programme doit faire, et la phrase du sujet qui le justifie${N}; là où le sujet se tait (\`\\r\`, ligne vide, \`\\n\` final, extension), écris ton choix. Tu le relis en soutenance.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Une carte de 5 lignes dont la dernière ne finit pas par \`\\n\`. Que dit \`wc -l\`${N}?`,
      options: [
        `5${N}: il y a 5 lignes`,
        `4${N}: il compte les \`\\n\``,
        `6${N}: il compte aussi la fin du fichier`,
      ],
      bonne: 1,
      explication: `\`wc -l\` affiche «${N}the newline counts${N}»${N}: 4 \`\\n\`, donc 4. La cinquième ligne existe quand même, et get_next_line la rend sans \`\\n\`.`,
      revoir: 'derniere-ligne',
    },
    {
      question: `Une ligne \`1P0E1\\r\\n\`. Combien de caractères avant le \`\\n\`${N}?`,
      options: [
        `5${N}: le \`\\r\` fait partie de la fin de ligne`,
        `6${N}: le \`\\r\` est un octet de plus`,
        `7${N}: \`\\r\` et \`\\n\` comptent tous les deux`,
      ],
      bonne: 1,
      explication: `Pour \`read\` et pour get_next_line, seul le \`\\n\` termine une ligne. Le \`\\r\` est un sixième caractère, que \`cat -A\` montre en \`^M\`. Ce n'est aucun des cinq caractères du sujet.`,
      revoir: 'crlf',
    },
    {
      question: `Le sujet dit-il quoi faire d'une ligne vide à la fin du fichier${N}?`,
      options: [
        `Oui${N}: elle rend la carte invalide`,
        `Oui${N}: elle doit être ignorée`,
        `Non${N}: un tester l'attend invalide, mais le choix est à toi`,
      ],
      bonne: 2,
      explication: `Le sujet ne parle ni de ligne vide, ni de \`\\r\`, ni du \`\\n\` final. Le tester d'augustobecker attend invalides ses quatre cartes «${N}empty line${N}»${N}: c'est sa convention. Décide, et sache le défendre.`,
      revoir: 'ligne-vide',
    },
    {
      question: `\`cartes.ber\` est un répertoire. Où ton programme rencontre-t-il l'erreur${N}?`,
      options: [
        `À \`open\`${N}: un répertoire ne s'ouvre pas`,
        `Nulle part${N}: \`read\` rend 0, comme sur un fichier vide`,
        `À \`read\`${N}: \`open\` réussit, \`read\` rend -1 avec \`EISDIR\``,
      ],
      bonne: 2,
      explication: `Un répertoire s'ouvre en lecture${N}; c'est \`read\` qui échoue, «${N}Is a directory${N}». Un fichier absent, lui, fait échouer \`open\` (\`ENOENT\`).`,
      revoir: 'chemin',
    },
  ],
  defi: `Ton correcteur te demande que ton programme accepte les cartes en \`\\r\\n\`, ou qu'il affiche le numéro de la ligne fautive dans son message d'erreur. Fais l'un des deux, sans IA, et chronomètre-toi. Que fait-il d'un \`\\r\` qui n'est pas suivi d'un \`\\n\`, et accepte-t-il encore une dernière ligne sans \`\\n\`${N}?`,
  precedent: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  suivant: { slug: 'grille-en-memoire', titre: 'Une carte en mémoire' },
}
