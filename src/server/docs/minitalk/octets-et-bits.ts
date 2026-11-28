// Page « Octets et bits » : matiere dans docs/ressources/minitalk-carte.md, concept 7 et §5 (experiences 11, 12 et 17 de l'annexe A).
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35, bash 5.1) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Le resultat Linux arm64 de signe.c (char 195) vient de la carte (experience 12, trois plateformes), pas d'une verif.
// Citations : sujet v5.0 au mot pres (carte 1.2) ; N1570 relu dans le PDF (6.2.5p15, 6.5.7p5), 5.2.4.2.1 et 6.5.7, 6.5.10-12 cites d'apres leur objet.
// Limite anti-corrige : aucune boucle sur les bits d'un caractere, aucun octet decoupe en bits ni reconstruit, aucune correspondance signal / bit.
// Les operateurs se montrent en bash sur des droits de fichier ou des valeurs isolees ; le binaire s'ecrit a la main sur une seule valeur (0x41).
// Le calcul de vitesse s'arrete au budget (800 signaux, 1,25 ms chacun) : aucune valeur d'attente.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const OD_A = `printf 'A' | od -An -tx1 -to1 -tu1`

const BASES = `echo $(( 2#01000001 )) $(( 0x41 )) $(( 0101 ))`

const DROITS = `m=0754
echo "m            = $((m)) en decimal"
echo "(m >> 6) & 7 = $(( (m >> 6) & 7 ))"
echo "(m >> 3) & 7 = $(( (m >> 3) & 7 ))"
echo "m & 7        = $(( m & 7 ))"
echo "m & 0100     = $(( m & 0100 ))"
echo "m & 0002     = $(( m & 0002 ))"
cd "$(mktemp -d)" && touch f && chmod 754 f && stat -c '%a %A' f`

const MASQUES = `printf '%o\\n' $(( 0666 & ~0022 )) $(( 0644 | 0100 )) $(( 0754 ^ 0111 )) $(( 0644 & 0022 ))`

const DECALAGES = `echo $(( 1 << 6 )) $(( 0100 )) $(( 1 << 8 )) $(( 0400 ))`

const SIGNE = `cd "$(mktemp -d)" && cat > signe.c <<'EOF'
#include <stdio.h>

int	main(int argc, char **argv)
{
	char			c;
	unsigned char	u;

	if (argc != 2)
		return (1);
	c = argv[1][0];
	u = argv[1][0];
	printf("premier octet de %s : char %d, unsigned char %d\\n", argv[1], c, u);
	return (0);
}
EOF
cc -Wall -Wextra -Werror signe.c -o signe && ./signe A && ./signe é`

const BUDGET = `echo "$(( 100 * 8 )) signaux, $(( 1000000 / 800 )) us par signal au plus"`

const OD_MOT = `printf 'Hi\\n' | od -An -tx1 -c`

export const octetsEtBits: DocsPage = {
  projet: 'minitalk',
  slug: 'octets-et-bits',
  titre: 'Octets et bits',
  intro: `Après cette page, tu sauras lire les octets d'une chaîne avec \`od\`, écrire un octet en binaire à la main, te servir de \`>>\`, \`<<\`, \`&\`, \`|\` et \`^\` sur des droits de fichier, dire pourquoi un \`char\` peut être négatif, et ce que le seuil des 100 caractères par seconde impose à chaque signal.`,
  duree: '15 min avec les tests',
  prerequis: null,
  mans: ['man 1 od', 'man 7 ascii', 'man 1 bash'],
  comprendre: [
    { type: 'titre', id: 'octet', texte: 'Un caractère, un octet' },
    {
      type: 'texte',
      texte: `Le client reçoit une chaîne, et une chaîne C est un tableau de \`char\`. Un \`char\` occupe un **octet**${N}: le standard C appelle \`CHAR_BIT\` son nombre de bits (N1570 5.2.4.2.1), au moins 8, et exactement 8 sur les machines du cluster comme sur ton portable. Huit bits, chacun à 0 ou à 1, donnent 2 × 2 × … × 2 = 256 valeurs, de 0 à 255.`,
    },
    {
      type: 'texte',
      texte: `Pour voir les octets d'une chaîne sans écrire de C, il y a \`od\` («${N}octal dump${N}»). \`-An\` retire la colonne d'adresses, et chaque \`-t\` ajoute une ligne${N}: \`x1\` écrit chaque octet en hexadécimal, \`o1\` en octal, \`u1\` en décimal non signé. Le \`1\` veut dire «${N}un octet à la fois${N}».`,
    },
    {
      type: 'prediction',
      id: 'od-a',
      terminal: 'bash',
      commande: OD_A,
      placeholder: 'Trois lignes : A en hexadécimal, en octal, en décimal',
      sortie: '  41\n 101\n  65',
      surligner: ['41', '101', '65'],
      explication: `Un seul octet, écrit trois fois${N}: \`0x41\` en hexadécimal, \`0101\` en octal, 65 en décimal. C'est la même valeur, comme la page [Bases et représentation](/comprendre/ft_printf/bases-et-representation) de ft_printf le montre pour \`%u\` et \`%x\`. \`man 7 ascii\` donne la table complète${N}: cherche \`A\`, tu y trouves les trois colonnes Oct, Dec et Hex. Note que \`printf 'A'\` n'écrit pas de retour à la ligne${N}: sinon \`od\` afficherait un deuxième octet, \`0a\`.`,
      verif: { commande: OD_A, attendu: '(?<![\\s\\S])\\s*41\\n\\s*101\\n\\s*65\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'binaire', texte: 'Le binaire, à la main, une fois' },
    {
      type: 'texte',
      texte: `Pourquoi \`od\` propose-t-il l'hexadécimal et pas le binaire${N}? Parce qu'un chiffre hexadécimal vaut exactement 4 bits (16 = 2 × 2 × 2 × 2)${N}: deux chiffres font un octet, et la conversion se fait de tête, chiffre par chiffre. Fais-la une fois sur \`0x41\`, sur une feuille${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Sépare les deux chiffres', texte: `\`0x41\`, c'est \`4\` puis \`1\`. Le premier donne les 4 bits de gauche (les «${N}poids forts${N}»), le second les 4 bits de droite.` },
        { titre: 'Écris chaque chiffre sur 4 bits', texte: `Les quatre positions valent 8, 4, 2 et 1. \`4\` = 4, donc \`0100\`. \`1\` = 1, donc \`0001\`. L'octet s'écrit \`0100 0001\`.` },
        { titre: 'Relis avec les poids', texte: `Sur 8 bits, de gauche à droite, les positions valent 128, 64, 32, 16, 8, 4, 2, 1. Dans \`0100 0001\`, seuls 64 et 1 sont allumés${N}: 64 + 1 = 65. Tu retrouves la ligne décimale de \`od\`.` },
      ],
    },
    {
      type: 'texte',
      texte: `bash n'affiche pas de binaire, mais il en lit${N}: dans \`$(( ))\`, l'écriture \`base#chiffres\` donne un nombre dans la base de ton choix, \`0x\` lit de l'hexadécimal et un \`0\` en tête de l'octal. De quoi vérifier ton calcul dans l'autre sens.`,
    },
    {
      type: 'prediction',
      id: 'trois-ecritures',
      terminal: 'bash',
      commande: BASES,
      placeholder: 'Trois nombres en décimal',
      sortie: '65 65 65',
      surligner: ['65 65 65'],
      explication: `\`2#01000001\`, \`0x41\` et \`0101\` sont trois écritures du même octet, et bash les affiche toutes en décimal. Si ton calcul à la main donne autre chose que 65, reprends les poids. Les zéros de gauche ne changent pas la valeur${N}: \`2#1000001\` vaut aussi 65, mais garder les 8 chiffres t'aide à voir l'octet entier.`,
      verif: { commande: BASES, attendu: '(?<![\\s\\S])65 65 65\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Tous les caractères ASCII vont de 0 à 127 (\`0x7f\`)${N}: leur bit de gauche, celui qui vaut 128, est toujours à 0. Essaie \`printf 'é' | od -An -tx1\`${N}: tu lis \`c3 a9\`, deux octets, tous deux à 128 ou plus. Ce sont eux qui posent le problème du signe, plus bas, et la page [Unicode et UTF-8](/comprendre/minitalk/unicode-utf8) explique pourquoi un caractère en prend deux.`,
    },

    { type: 'titre', id: 'operateurs', texte: 'Des opérateurs sur des droits de fichier' },
    {
      type: 'texte',
      texte: `Le C a six opérateurs qui travaillent sur les bits d'un entier (N1570 6.5.3.3, 6.5.7 et 6.5.10 à 6.5.12)${N}: \`~\` inverse tous les bits, \`>>\` décale vers la droite, \`<<\` vers la gauche, \`&\` garde les bits allumés des deux côtés, \`|\` ceux allumés d'un côté au moins, \`^\` ceux allumés d'un seul côté. bash a les mêmes dans \`$(( ))\`, avec la même écriture${N}: tu peux les essayer sans compiler.`,
    },
    {
      type: 'texte',
      texte: `Il te faut un nombre dont les bits ont un sens. Les **droits d'un fichier** en sont un${N}: \`chmod 754\` écrit trois chiffres octaux, et un chiffre octal vaut 3 bits, lecture (4), écriture (2), exécution (1). De gauche à droite${N}: le propriétaire (7 = \`rwx\`), le groupe (5 = \`r-x\`), les autres (4 = \`r--\`). Prédis chaque ligne avant de lancer.`,
    },
    {
      type: 'prediction',
      id: 'droits',
      terminal: 'bash',
      commande: DROITS,
      placeholder: 'Six valeurs, puis la ligne de stat',
      sortie: 'm            = 492 en decimal\n(m >> 6) & 7 = 7\n(m >> 3) & 7 = 5\nm & 7        = 4\nm & 0100     = 64\nm & 0002     = 0\n754 -rwxr-xr--',
      surligner: ['= 7', '= 5', '= 4', '= 64', '= 0', '-rwxr-xr--'],
      explication: `\`0754\` vaut 492${N}: même nombre, autre écriture. \`>> 6\` pousse les 6 bits de droite hors du nombre (deux chiffres octaux)${N}; il reste le chiffre du propriétaire, et \`& 7\` (\`111\` en binaire) garde ses 3 bits. \`>> 3\` puis \`& 7\` isole le groupe, \`& 7\` seul les autres. \`m & 0100\` ne garde qu'un bit, l'exécution par le propriétaire${N}: le résultat n'est pas 1 mais 64, la valeur de ce bit. Ce qui compte, c'est **nul ou non nul**. \`m & 0002\` vaut 0${N}: les autres ne peuvent pas écrire, ce que \`stat\` confirme dans \`-rwxr-xr--\`. Sur macOS, \`stat\` n'a pas \`-c\`${N}: \`ls -l f\` donne la même colonne.`,
      verif: { commande: DROITS, attendu: '(?<![\\s\\S])m {12}= 492 en decimal\\n\\(m >> 6\\) & 7 = 7\\n\\(m >> 3\\) & 7 = 5\\nm & 7 {8}= 4\\nm & 0100 {5}= 64\\nm & 0002 {5}= 0\\n754 -rwxr-xr--\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `\`&\` sert aussi à **éteindre** des bits, avec \`~\` qui les inverse tous${N}; \`|\` à en **allumer**${N}; \`^\` à en **basculer**. Ce sont exactement les gestes de \`umask\` et de \`chmod\`. \`printf '%o'\` réécrit chaque résultat en octal pour qu'on le lise comme des droits.`,
    },
    {
      type: 'prediction',
      id: 'masques',
      terminal: 'bash',
      commande: MASQUES,
      placeholder: 'Quatre droits en octal, un par ligne',
      sortie: '644\n744\n645\n0',
      surligner: ['644', '744', '645', '0'],
      explication: `\`0666 & ~0022\` éteint l'écriture du groupe et des autres${N}: c'est ce que fait un \`umask\` de \`022\` aux fichiers que tu crées, d'où leurs droits \`644\`. \`0644 | 0100\` allume l'exécution du propriétaire, comme \`chmod u+x\`. \`0754 ^ 0111\` bascule les trois bits d'exécution${N}: ceux qui étaient allumés s'éteignent, l'autre s'allume. \`0644 & 0022\` vaut 0${N}: les deux nombres n'ont aucun bit allumé en commun.`,
      verif: { commande: MASQUES, attendu: '(?<![\\s\\S])644\\n744\\n645\\n0\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Reste \`<<\`. \`1 << n\` allume le seul bit de rang \`n\`, en comptant de 0 à droite, et vaut 2 × 2 × … × 2, avec \`n\` facteurs 2. Sur des droits, chaque chiffre octal fait 3 bits${N}: \`1 << 6\` tombe sur le dernier bit du chiffre du propriétaire, \`1 << 8\` sur le premier.`,
    },
    {
      type: 'prediction',
      id: 'decalages',
      terminal: 'bash',
      commande: DECALAGES,
      placeholder: 'Quatre nombres en décimal',
      sortie: '64 64 256 256',
      surligner: ['64 64', '256 256'],
      explication: `\`1 << 6\` et \`0100\` sont la même valeur, 64${N}: le bit d'exécution du propriétaire, celui que \`m & 0100\` gardait plus haut. \`1 << 8\` et \`0400\` valent 256${N}: le bit de lecture du propriétaire. 256, c'est aussi \`1 << 8\` au sens du compte${N}: le nombre de valeurs que peuvent prendre 8 bits. Retiens-le pour le calcul de vitesse, plus bas.`,
      verif: { commande: DECALAGES, attendu: '(?<![\\s\\S])64 64 256 256\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'signe', texte: 'Un char peut être négatif' },
    {
      type: 'texte',
      texte: `Le standard laisse chaque plateforme choisir si un \`char\` simple se comporte comme un \`signed char\` ou comme un \`unsigned char\` («${N}either signed char or unsigned char${N}», N1570 6.2.5p15). La page [Octets et classification](/comprendre/libft/octets-et-classification) de libft le montre avec les deux octets de \`é\`${N}; regarde ici seulement le premier, lu de deux façons. \`signe.c\` range le premier octet de son argument dans un \`char\` et dans un \`unsigned char\`.`,
    },
    {
      type: 'prediction',
      id: 'signe-char',
      terminal: 'bash',
      commande: SIGNE,
      placeholder: 'Deux lignes : A, puis é',
      sortie: 'premier octet de A : char 65, unsigned char 65\npremier octet de é : char -61, unsigned char 195',
      surligner: ['char -61', 'unsigned char 195'],
      explication: `Pour \`A\`, les deux lectures donnent 65${N}: son bit de gauche est à 0. Pour \`é\`, le premier octet est \`0xc3\`, 195${N}; son bit de gauche est à 1, et un \`char\` signé le lit comme 195 − 256 = −61. C'est le cas sur un Linux x86_64, la machine du cluster, et sur macOS. Le même programme sur un Linux arm64 affiche \`char 195\`${N}: là, \`char\` est non signé. Les bits sont les mêmes partout${N}; c'est leur lecture qui change. Le programme utilise \`printf\`, interdit dans ton rendu${N}: c'est un outil d'expérience.`,
      verif: { commande: SIGNE, attendu: '(?<![\\s\\S])premier octet de A : char 65, unsigned char 65\\npremier octet de é : char -61, unsigned char 195\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'vitesse', texte: 'Ce que le seuil des 100 caractères impose' },
    {
      type: 'texte',
      texte: `Le sujet fixe une vitesse${N}: «${N}The server must display the string without delay. If it seems slow, it is likely too slow.${N}» et l'encadré «${N}If displaying 100 characters takes 1 second, the program is too slow!${N}» Fais le compte de ce que ça demande.`,
    },
    {
      type: 'texte',
      texte: `Tu n'as que deux signaux, SIGUSR1 et SIGUSR2. Un signal seul ne peut donc dire qu'une chose parmi deux. Une suite de 2 signaux peut prendre 4 formes, une suite de 3 en prend 8, une suite de \`k\` en prend \`1 << k\`. Un octet a 256 valeurs possibles, et \`1 << 8\` vaut 256${N}: il faut **au moins 8 signaux** pour un octet quelconque, quel que soit ton choix. Ton serveur doit recevoir n'importe quel octet, \`é\` compris${N}: 100 caractères, ce sont au moins 100 octets, donc au moins 800 signaux.`,
    },
    {
      type: 'prediction',
      id: 'budget',
      terminal: 'bash',
      commande: BUDGET,
      placeholder: 'Combien de signaux, et combien de microsecondes chacun',
      sortie: '800 signaux, 1250 us par signal au plus',
      surligner: ['800 signaux', '1250 us'],
      explication: `Une seconde, c'est 1${N}000${N}000 microsecondes${N}; partagée entre 800 signaux, il reste 1${N}250 µs, soit 1,25 ms par signal. Et c'est la limite où le sujet dit déjà «${N}too slow${N}»${N}: il faut faire nettement mieux. Ces 1,25 ms comprennent **tout**${N}: l'envoi par \`kill\`, le réveil du serveur, son handler, l'affichage.`,
      verif: { commande: BUDGET, attendu: '(?<![\\s\\S])800 signaux, 1250 us par signal au plus\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Ce budget n'est pas un délai à attendre. La page [Les signaux ne font pas la queue](/comprendre/minitalk/signaux-non-mis-en-file) a montré qu'un signal envoyé trop tôt se perd${N}; celle-ci montre qu'un signal envoyé trop tard rend le programme trop lent. Entre les deux, la page [Se synchroniser](/comprendre/minitalk/synchronisation-accuse-reception) explique pourquoi attendre une durée fixe est fragile, quelle que soit la durée choisie.`,
    },

    { type: 'titre', id: 'questions', texte: 'Les questions que tu dois trancher' },
    {
      type: 'texte',
      texte: `Tu sais maintenant lire un octet, nommer ses bits et les isoler sur des droits de fichier. Ce qui fait le projet, c'est ce que tu en décides. Cette page te laisse les questions, sans réponse${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Dans quel ordre', texte: `Tu as au moins 8 signaux par octet. Dans quel ordre le client les envoie-t-il, et comment le serveur sait-il lequel est lequel${N}?` },
        { titre: 'Quand un octet est complet', texte: `Le serveur reçoit des signaux un par un. À quel moment sait-il qu'il a un octet entier, et que fait-il de cet octet${N}?` },
        { titre: 'Quand la chaîne est finie', texte: `Le serveur ne connaît pas la longueur du message. Comment sait-il que la chaîne est terminée, pour l'afficher ou passer au client suivant${N}?` },
        { titre: 'Et é', texte: `Ton choix marche-t-il pour un octet de 128 ou plus${N}? Teste-le avec \`é\` avant d'ouvrir la page [Unicode et UTF-8](/comprendre/minitalk/unicode-utf8).` },
      ],
    },
  ],
  essaie: [
    { type: 'titre', id: 'tes-octets', texte: 'Lire tes propres octets' },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Ouvre la table ASCII',
          texte: `Dans \`man 7 ascii\`, trouve \`A\`, \`a\`, \`0\` et le retour à la ligne (\`LF\`, \`\\n\`). Quel écart sépare \`A\` de \`a\` en hexadécimal, et combien de bits diffèrent entre les deux${N}?`,
          commande: { terminal: 'bash', commande: 'man 7 ascii' },
        },
        {
          titre: 'Deux lignes pour un mot',
          texte: `\`-c\` ajoute une ligne qui montre chaque octet comme un caractère. Prédis les deux lignes de \`od\` pour \`Hi\` suivi d'un retour à la ligne.`,
          prediction: {
            id: 'od-mot',
            terminal: 'bash',
            commande: OD_MOT,
            placeholder: 'Trois octets en hexadécimal, puis les mêmes en caractères',
            sortie: '  48  69  0a\n   H   i  \\n',
            surligner: ['48  69  0a'],
            explication: `\`H\` vaut \`0x48\`, \`i\` vaut \`0x69\`, et le \`\\n\` de \`printf\` est un octet de plus, \`0a\` (10). \`od\` aligne les colonnes${N}: avec \`-c\`, chaque octet prend 4 caractères de large. Lance-le sur tes propres messages de test${N}: c'est la façon la plus sûre de savoir ce que ton client reçoit vraiment.`,
            verif: { commande: OD_MOT, attendu: '(?<![\\s\\S])\\s*48\\s+69\\s+0a\\n\\s*H\\s+i\\s+\\\\n\\s*(?![\\s\\S])' },
          },
        },
      ],
    },

    { type: 'titre', id: 'tes-droits', texte: 'Décortiquer tes droits' },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Lis les droits de ton Makefile',
          texte: `Dans ton dépôt, \`stat -c '%a' Makefile\` affiche ses droits en octal (sur macOS, \`stat -f '%Lp' Makefile\`). Range-les dans \`m\` avec un \`0\` devant, puis calcule à la main ce que valent \`(m >> 6) & 7\`, \`(m >> 3) & 7\` et \`m & 7\` avant de les demander à bash.`,
          commande: { terminal: 'bash', commande: `stat -c '%a' Makefile` },
        },
        {
          titre: 'Allume et éteins',
          texte: `Avec \`|\`, \`&\` et \`~\`, écris l'expression qui donne les droits de ton Makefile après \`chmod g+w\`, puis après \`chmod o-r\`. Vérifie chaque fois avec \`printf '%o\\n' $(( ... ))\`, puis avec le vrai \`chmod\` et \`stat\` sur une copie.`,
        },
      ],
    },
  ],
  verifie: [
    {
      question: `\`0x41\` en binaire${N}?`,
      options: ['0100 0001', '0001 0100', '0100 1001'],
      bonne: 0,
      explication: `\`4\` donne \`0100\`, \`1\` donne \`0001\`${N}: un chiffre hexadécimal, 4 bits. Avec les poids, 64 + 1 = 65, la valeur de \`A\`.`,
      revoir: 'binaire',
    },
    {
      question: `Que vaut \`(0754 >> 3) & 7\`${N}?`,
      options: ['7', '4', '5'],
      bonne: 2,
      explication: `\`>> 3\` retire le dernier chiffre octal (4), \`& 7\` garde le nouveau dernier, 5${N}: les droits du groupe, \`r-x\`.`,
      revoir: 'operateurs',
    },
    {
      question: `Que vaut \`printf '%o' $(( 0644 | 0100 ))\`${N}?`,
      options: ['0', '744', '645'],
      bonne: 1,
      explication: `\`|\` allume le bit \`0100\`, l'exécution par le propriétaire, et laisse les autres${N}: \`744\`, comme après \`chmod u+x\`. 0 serait le résultat de \`&\`, qui ne garde que les bits communs.`,
      revoir: 'operateurs',
    },
    {
      question: `Le premier octet de \`é\` (\`0xc3\`), rangé dans un \`char\` sur un Linux x86_64 comme au cluster, vaut${N}:`,
      options: ['195', '-61', '169'],
      bonne: 1,
      explication: `Sur x86_64, \`char\` est signé${N}: 195 − 256 = −61. Dans un \`unsigned char\`, ou dans un \`char\` sur un Linux arm64, il vaudrait 195. 169 est le second octet, \`0xa9\`.`,
      revoir: 'signe',
    },
    {
      question: `Avec deux signaux possibles, combien de signaux faut-il au minimum pour 100 octets, chacun pouvant prendre ses 256 valeurs${N}?`,
      options: ['800', '100', '256'],
      bonne: 0,
      explication: `Un signal ne dit qu'une chose parmi deux${N}; il en faut 8 pour couvrir les 256 valeurs d'un octet (\`1 << 8\`). 100 octets, 800 signaux au moins, et moins de 1,25 ms chacun pour rester sous la seconde.`,
      revoir: 'vitesse',
    },
  ],
  defi: `Ton correcteur te demande que le serveur affiche, après chaque message, la valeur hexadécimale de chaque octet reçu, comme \`od -An -tx1\`. Fais-le dans ton minitalk, sans IA et sans \`printf\`, et chronomètre-toi${N}: ton affichage donne-t-il bien \`c3 a9\` pour \`é\`, et le message lui-même reste-t-il correct${N}?`,
  precedent: { slug: 'signaux-non-mis-en-file', titre: 'Les signaux ne font pas la queue' },
  suivant: { slug: 'synchronisation-accuse-reception', titre: 'Se synchroniser' },
}
