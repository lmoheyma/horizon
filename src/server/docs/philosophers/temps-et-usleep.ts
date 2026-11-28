// Page « Mesurer le temps et dormir » : matiere dans docs/ressources/philosophers-carte.md, concept 6 (regle anti-corrige en 5).
// Les sorties sont celles de l'image amd64 du banc (gcc 11.4, glibc 2.35, sous emulation) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Aucune verif ne depend d'une duree : horloge et int ne verifient que la forme des lignes (tv_usec sur 1 a 6 chiffres) et des tailles stables ;
// dodo mesure avec `date +%s%N` dans le shell et compare lui-meme mesure >= demande (`ok`), les millisecondes affichees sont libres (\d+).
// mesure-sous-charge (32 boucles actives) : banc seulement, verif null ; la faire tourner 4 fois en parallele chargerait toute la suite.
// Anti-corrige : aucune conversion de timeval en millisecondes ecrite, aucune fonction de sommeil precis, aucun type impose ; la solution reste une question.
// Citations : gettimeofday(2), usleep(3) (man-pages 5.10, Ubuntu jammy), sujet v13.0.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' '

const HORLOGE = `cd "$(mktemp -d)" && cat > horloge.c <<'EOF'
#include <stdio.h>
#include <sys/time.h>
#include <unistd.h>

/* Deux lectures de gettimeofday, separees par usleep(250000).
   Le programme n'affiche que les champs bruts : a toi de calculer. */
int	main(void)
{
	struct timeval	t0;
	struct timeval	t1;

	gettimeofday(&t0, NULL);
	usleep(250000);
	gettimeofday(&t1, NULL);
	printf("t0 : tv_sec = %ld, tv_usec = %ld\\n", (long)t0.tv_sec, (long)t0.tv_usec);
	printf("t1 : tv_sec = %ld, tv_usec = %ld\\n", (long)t1.tv_sec, (long)t1.tv_usec);
	printf("sizeof(tv_sec) = %zu, sizeof(tv_usec) = %zu, sizeof(int) = %zu\\n",
		sizeof(t0.tv_sec), sizeof(t0.tv_usec), sizeof(int));
	return (0);
}
EOF
cc -Wall -Wextra -Werror horloge.c -o horloge && ./horloge`

const INT = `s=$(date +%s)
echo "secondes depuis 1970 : $s"
echo "en millisecondes : $((s * 1000))"
echo "INT_MAX : $(getconf INT_MAX)"
if [ $((s * 1000)) -gt $(getconf INT_MAX) ]; then echo "plus grand que INT_MAX"; else echo "tient dans un int"; fi`

const DODO_C = `cat > dodo.c <<'EOF'
#include <stdlib.h>
#include <unistd.h>

/* ./dodo N D : N appels a usleep(D), rien d'autre. */
int	main(int argc, char **argv)
{
	int	n;

	if (argc != 3)
		return (1);
	n = atoi(argv[1]);
	while (n-- > 0)
		usleep(atoi(argv[2]));
	return (0);
}
EOF
cc -Wall -Wextra -Werror dodo.c -o dodo || exit 1`

const DODO = `cd "$(mktemp -d)" && ${DODO_C}
for essai in "0 0" "1 200000" "100 1000" "100 100"; do
	set -- $essai
	t0=$(date +%s%N); ./dodo $1 $2; t1=$(date +%s%N)
	if [ $((t1 - t0)) -ge $(($1 * $2 * 1000)) ]; then v=ok; else v="TROP COURT"; fi
	echo "$1 x usleep($2) : demande $(($1 * $2 / 1000)) ms, mesure $(((t1 - t0) / 1000000)) ms : $v"
done`

const CHARGE = `cd "$(mktemp -d)" && ${DODO_C}
mesure() { t0=$(date +%s%N); ./dodo 100 1000; t1=$(date +%s%N); echo "$1 : 100 x usleep(1000) en $(((t1 - t0) / 1000000)) ms"; }
mesure "machine calme"
for i in $(seq 32); do (while :; do :; done) & done
sleep 0.5; mesure "32 boucles actives"
kill $(jobs -p)`

export const tempsEtUsleep: DocsPage = {
  projet: 'philosophers',
  slug: 'temps-et-usleep',
  titre: 'Mesurer le temps et dormir',
  intro: `Après cette page, tu sauras ce que contient la \`struct timeval\` remplie par \`gettimeofday\`, pourquoi un nombre de millisecondes depuis 1970 ne tient pas dans un \`int\`, et pourquoi \`usleep\` dort toujours **au moins** ce que tu demandes, souvent plus, et davantage quand la machine est chargée.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'deadlock', titre: 'Deadlock et famine' },
  mans: ['man 2 gettimeofday', 'man 3 usleep'],
  comprendre: [
    { type: 'titre', id: 'millisecondes', texte: 'Le sujet compte en millisecondes' },
    {
      type: 'texte',
      texte: `Les trois durées passées à \`philo\` sont en millisecondes${N}: «${N}time_to_die (in milliseconds)${N}», «${N}time_to_eat (in milliseconds)${N}», «${N}time_to_sleep (in milliseconds)${N}». Chaque ligne affichée commence par un \`timestamp_in_ms\`${N}: «${N}Replace timestamp_in_ms with the current timestamp in milliseconds and X with the philosopher number.${N}» Et une règle fixe une tolérance${N}: «${N}A message announcing a philosopher's death must be displayed within 10 ms of their actual death.${N}»`,
    },
    {
      type: 'texte',
      texte: `Pour mesurer et pour attendre, la liste des fonctions autorisées n'en donne que deux${N}: \`gettimeofday\`, qui lit l'heure, et \`usleep\`, qui dort. Ni \`clock_gettime\`, ni \`nanosleep\`, ni \`sleep\`. Aucune des deux ne parle en millisecondes${N}: \`gettimeofday\` rend des secondes et des **microsecondes**, \`usleep\` prend des microsecondes. Les unités à garder en tête${N}: 1${N}s = 1${N}000${N}ms = 1${N}000${N}000${N}µs.`,
    },

    { type: 'titre', id: 'gettimeofday', texte: 'gettimeofday et struct timeval' },
    {
      type: 'texte',
      texte: `\`int gettimeofday(struct timeval *tv, struct timezone *tz);\`, déclarée dans \`<sys/time.h>\`. Le man montre la structure${N}: \`struct timeval { time_t tv_sec; suseconds_t tv_usec; };\`, «${N}and gives the number of seconds and microseconds since the Epoch${N}». L'Epoch, c'est le 1er janvier 1970 à minuit (UTC). Le second argument est un reste du passé${N}: «${N}The use of the timezone structure is obsolete; the tz argument should normally be specified as NULL.${N}» La fonction rend 0, ou -1 en cas d'échec.`,
    },
    {
      type: 'texte',
      texte: `Une \`struct timeval\` n'est pas un nombre${N}: ce sont **deux** champs, à lire ensemble. \`tv_sec\` compte les secondes entières, \`tv_usec\` les microsecondes écoulées depuis le début de la seconde en cours, de 0 à 999${N}999. \`horloge.c\` lit l'heure, dort 250${N}ms, la relit, et affiche les champs bruts, sans rien convertir. Il affiche aussi la taille de chaque champ, et celle d'un \`int\`.`,
    },
    {
      type: 'prediction',
      id: 'horloge',
      terminal: 'bash',
      commande: HORLOGE,
      placeholder: 'La forme des deux lignes t0 et t1, et les trois tailles',
      sortie: 't0 : tv_sec = 1794097669, tv_usec = 48216\nt1 : tv_sec = 1794097669, tv_usec = 298577\nsizeof(tv_sec) = 8, sizeof(tv_usec) = 8, sizeof(int) = 4',
      surligner: ['tv_usec = 48216', 'tv_usec = 298577', 'sizeof(int) = 4'],
      explication: `Tes nombres seront autres, puisque c'est l'heure du lancement${N}; la forme reste${N}: \`tv_sec\` autour de 1,79 milliard, \`tv_usec\` jamais plus de six chiffres. Avant de lire la suite, calcule à la main combien de millisecondes séparent \`t0\` de \`t1\` dans la sortie ci-dessus${N}: le programme a demandé 250${N}ms de sommeil, trouves-tu exactement 250${N}? Recommence avec un \`t0\` dont \`tv_usec\` vaut 900${N}000 et un \`t1\` à la seconde suivante${N}: que se passe-t-il si tu ne regardes que \`tv_usec\`${N}? La conversion d'une \`struct timeval\` en millisecondes est une ligne de ton projet${N}: cette page ne l'écrit pas.`,
      verif: { commande: HORLOGE, attendu: '(?<![\\s\\S])t0 : tv_sec = \\d{10}, tv_usec = \\d{1,6}\\nt1 : tv_sec = \\d{10}, tv_usec = \\d{1,6}\\nsizeof\\(tv_sec\\) = 8, sizeof\\(tv_usec\\) = 8, sizeof\\(int\\) = 4\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `\`gettimeofday\` lit l'heure du système, et l'heure du système peut changer. NOTES du man${N}: «${N}The time returned by gettimeofday() is affected by discontinuous jumps in the system time (e.g., if the system administrator manually changes the system time). If you need a monotonically increasing clock, see clock_gettime(2).${N}» \`clock_gettime\` n'est pas autorisée dans \`philo\`${N}: tu fais avec une horloge qui, en théorie, peut sauter. En pratique, pendant une soutenance, personne ne change l'heure de la machine${N}; sache seulement que la garantie n'existe pas.`,
    },

    { type: 'titre', id: 'int', texte: `Des millisecondes depuis 1970 dans un int${N}?` },
    {
      type: 'texte',
      texte: `\`horloge.c\` le montre${N}: au banc, \`tv_sec\` et \`tv_usec\` font 8 octets chacun, un \`int\` en fait 4. Le plus grand \`int\` vaut 2${N}147${N}483${N}647. Le calcul tient en une ligne de shell, qui compte en 64 bits${N}: le nombre de secondes depuis 1970, multiplié par 1${N}000, comparé à \`INT_MAX\` (que \`getconf\` affiche).`,
    },
    {
      type: 'prediction',
      id: 'int-max',
      terminal: 'bash',
      commande: INT,
      placeholder: `Le nombre de millisecondes depuis 1970 tient-il dans un int${N}?`,
      sortie: 'secondes depuis 1970 : 1794097516\nen millisecondes : 1794097516000\nINT_MAX : 2147483647\nplus grand que INT_MAX',
      surligner: ['plus grand que INT_MAX'],
      explication: `Environ 1,79${N}×${N}10¹² contre 2,1${N}×${N}10⁹${N}: près de mille fois trop grand. Même en secondes, un \`int\` déborde en janvier 2038. Un compteur de millisecondes rangé dans un \`int\` donne donc des valeurs fausses, parfois négatives, sans que le compilateur dise rien. Deux questions pour ton projet${N}: quel type choisis-tu pour un instant en millisecondes, et as-tu besoin de compter depuis 1970${N}? Le sujet dit «${N}the current timestamp in milliseconds${N}» sans préciser depuis quand${N}; la feuille de correction publique ne le dit pas non plus.`,
      verif: { commande: INT, attendu: '(?<![\\s\\S])secondes depuis 1970 : \\d{10}\\nen millisecondes : \\d{13}\\nINT_MAX : 2147483647\\nplus grand que INT_MAX\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'usleep', texte: 'usleep dort au moins' },
    {
      type: 'texte',
      texte: `\`int usleep(useconds_t usec);\`, déclarée dans \`<unistd.h>\`. Le man${N}: «${N}The usleep() function suspends execution of the calling thread for (at least) usec microseconds. The sleep may be lengthened slightly by any system activity or by the time spent processing the call or by the granularity of system timers.${N}» Trois mots à retenir. **Au moins**${N}: jamais moins que demandé, sauf si un signal l'interrompt. **Lengthened**${N}: plus, de combien, le man ne le dit pas. **Granularity**${N}: le système ne réveille pas un thread à n'importe quel instant, et un sommeil très court peut coûter bien plus que sa durée.`,
    },
    {
      type: 'texte',
      texte: `\`usleep\` endort le thread qui l'appelle, pas les autres. Elle rend 0, ou -1 avec \`errno\`${N}; ERRORS cite \`EINTR\`${N}: interrompue par un signal, \`usleep\` rend -1 avant la fin du sommeil${N}; \`philo\` n'installe aucun gestionnaire de signal, ce cas ne te concerne pas. ERRORS cite aussi «${N}EINVAL usec is greater than or equal to 1000000. (On systems where that is considered an error.)${N}» \`dodo.c\` fait N appels à \`usleep(D)\`, rien d'autre${N}; le shell lit l'heure avant et après avec \`date +%s%N\` (en nanosecondes), affiche la durée demandée et la durée mesurée, puis écrit \`ok\` si la mesure est au moins égale à la demande. La première ligne, sans aucun sommeil, mesure le seul coût du lancement d'un programme.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `\`atoi\` n'est pas autorisée dans \`philo\`${N}: \`dodo.c\` est un jouet, et ses arguments sont fournis par la commande.`,
    },
    {
      type: 'prediction',
      id: 'dodo',
      terminal: 'bash',
      commande: DODO,
      placeholder: `Pour chaque ligne${N}: la mesure est-elle au-dessus ou au-dessous de la demande, et de combien environ${N}?`,
      sortie: '0 x usleep(0) : demande 0 ms, mesure 33 ms : ok\n1 x usleep(200000) : demande 200 ms, mesure 233 ms : ok\n100 x usleep(1000) : demande 100 ms, mesure 235 ms : ok\n100 x usleep(100) : demande 10 ms, mesure 150 ms : ok',
      surligner: ['mesure 235 ms', 'demande 10 ms, mesure 150 ms'],
      explication: `Les quatre lignes disent \`ok\`${N}: \`usleep\` n'a jamais dormi moins que demandé, c'est la seule chose garantie, et la seule que la vérification de cette page contrôle. Les durées, elles, viennent d'un conteneur Docker sous émulation, et changent à chaque lancement${N}: au banc, le lancement seul coûte de 25 à 70${N}ms, un \`usleep(200000)\` mesure de 230 à 285${N}ms lancement compris (dans un conteneur arm64 natif, 208 à 212${N}ms), et cent \`usleep(1000)\` plus du double de ce qui est demandé. La dernière ligne est la plus parlante${N}: cent sommeils de 0,1${N}ms ne font pas 10${N}ms, parce que dans ce conteneur aucun \`usleep\` ne dure moins d'environ 1${N}ms. Sur un Linux sans machine virtuelle, ce plancher est bien plus bas${N}: mesure-le au cluster, aucun chiffre de cette page n'est celui du cluster.`,
      verif: { commande: DODO, attendu: '(?<![\\s\\S])0 x usleep\\(0\\) : demande 0 ms, mesure \\d+ ms : ok\\n1 x usleep\\(200000\\) : demande 200 ms, mesure \\d+ ms : ok\\n100 x usleep\\(1000\\) : demande 100 ms, mesure \\d+ ms : ok\\n100 x usleep\\(100\\) : demande 10 ms, mesure \\d+ ms : ok\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Trois faits à séparer. Un sommeil long dépasse un peu${N}: «${N}lengthened slightly${N}», quelques millisecondes ou dizaines de millisecondes selon la machine. Un sommeil très court coûte au moins le plancher du système, quelle que soit la durée demandée. Et chaque appel paie son propre dépassement${N}: cent sommeils, c'est cent retards qui s'additionnent. Rien de tout cela n'est une erreur de \`usleep\`${N}: le man promet «${N}at least${N}», pas «${N}exactly${N}».`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Ton \`time_to_sleep\` vaut 200${N}: le sujet attend 200${N}ms de sommeil, et le banc montre qu'un seul \`usleep(200000)\` dépasse${N}: de quelques millisecondes à quelques dizaines, selon la machine. Quand le thread se réveille, quelle heure est-il vraiment, et comment ton programme le sait-il${N}? Et si ce retard se répète à chaque cycle, un philosophe qui ne disposait que de quelques millisecondes de marge la garde-t-il encore${N}? Comment ton programme s'en protège, c'est à toi de le concevoir${N}: cette page ne le dit pas, et le correcteur te le demandera.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** \`man 2 gettimeofday\`${N}: DESCRIPTION (la \`struct timeval\`), puis NOTES («${N}discontinuous jumps${N}»). \`man 3 usleep\`${N}: DESCRIPTION, puis ERRORS. En ligne, les versions du banc${N}: [gettimeofday(2)](https://manpages.ubuntu.com/manpages/jammy/man2/gettimeofday.2.html), [usleep(3)](https://manpages.ubuntu.com/manpages/jammy/man3/usleep.3.html). Le même plancher d'environ 1${N}ms se retrouve dans minitalk, où un \`usleep\` entre deux signaux ralentit tout l'envoi${N}: dans un conteneur Docker, c'est la machine virtuelle qui fixe ce plancher.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'charge', texte: 'Quand la machine est chargée' },
    {
      type: 'texte',
      texte: `Avec 200 philosophes, ton programme lance 200 threads. Le système doit les faire tourner sur quelques cœurs${N}: un thread qui se réveille de \`usleep\` attend parfois son tour avant de reprendre. Cette expérience refait cent \`usleep(1000)\`, d'abord sur une machine calme, puis pendant que 32 boucles infinies occupent le processeur.`,
    },
    {
      type: 'prediction',
      id: 'mesure-sous-charge',
      terminal: 'bash',
      commande: CHARGE,
      placeholder: `La même mesure, calme puis chargée${N}: plus longue, plus courte, pareille${N}?`,
      sortie: 'machine calme : 100 x usleep(1000) en 238 ms\n32 boucles actives : 100 x usleep(1000) en 662 ms',
      surligner: ['en 662 ms'],
      explication: `Au banc amd64 (émulé), cinq lancements ont donné de 227 à 250${N}ms au calme, et de 532 à 956${N}ms avec les 32 boucles${N}: deux à quatre fois plus. Dans un conteneur arm64 natif, la même expérience ne change presque rien. Ça dépend de la machine, du nombre de cœurs, de ce qui tourne à côté${N}: n'en tire aucune promesse, et teste ton programme avec 200 philosophes sur la machine de la soutenance.`,
      verif: null,
      noteVerif: `Banc seulement${N}: la durée sous charge dépend de la machine, et 32 boucles actives lancées pendant la vérification ralentiraient la machine du banc et les commandes lancées en même temps.`,
    },

    { type: 'titre', id: 'ton-code', texte: 'Sur ton propre code' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Les unités', texte: `Pour chaque variable qui contient une durée ou un instant${N}: en quelle unité est-elle, secondes, millisecondes ou microsecondes${N}? Et son type peut-il contenir la plus grande valeur qu'elle prendra${N}? Un nom qui dit l'unité évite bien des erreurs.` },
        { titre: 'La conversion', texte: `Écris toi-même la conversion d'une \`struct timeval\` en millisecondes, puis teste-la à la main sur les deux lignes de \`horloge.c\`, et sur un \`t0\` et un \`t1\` qui changent de seconde. Le résultat est-il celui que tu as calculé${N}?` },
        { titre: 'Mesurer un sommeil', texte: `Dans ton programme, mesure combien dure vraiment un de tes sommeils, comparé à ce que tu as demandé, avec 4 philosophes puis avec 200. L'écart est-il le même${N}? Et sur ta machine, comparé au cluster${N}?` },
        { titre: 'Sous charge', texte: `Lance ton programme avec 200 philosophes, puis recommence pendant qu'un autre programme occupe le processeur. Les timestamps de tes lignes s'écartent-ils davantage de ce que tu attends${N}? Ton programme respecte-t-il encore la règle des 10${N}ms${N}?` },
        { titre: 'L\'heure affichée', texte: `D'où vient le timestamp de chaque ligne${N}? Le sujet demande «${N}the current timestamp in milliseconds${N}»${N}: ton programme le respecte-t-il même quand \`usleep\` dépasse${N}?` },
        { titre: 'Un million', texte: `Le man prévoit qu'un \`usleep\` d'un million de microsecondes ou plus puisse échouer «${N}On systems where that is considered an error${N}». Ton programme peut-il appeler \`usleep\` avec une telle valeur, et vérifie-t-il ce qu'elle rend${N}?` },
      ],
    },
  ],
  verifie: [
    {
      question: `\`t0\` vaut \`tv_sec = 10, tv_usec = 900000\`, \`t1\` vaut \`tv_sec = 11, tv_usec = 100000\`. Combien de millisecondes se sont écoulées${N}?`,
      options: [`200`, `800`, `1${N}200`, `Un nombre négatif`],
      bonne: 0,
      explication: `\`t0\` est à 10,9${N}s, \`t1\` à 11,1${N}s${N}: 0,2${N}s, soit 200${N}ms. Ne regarder que \`tv_usec\` donne un nombre négatif${N}; les deux champs se lisent ensemble.`,
      revoir: 'gettimeofday',
    },
    {
      question: `\`usleep(1000)\` peut-il dormir moins d'une milliseconde${N}?`,
      options: [`Oui, si la machine est rapide`, `Non${N}: sauf interruption par un signal, le man promet au moins la durée demandée`, `Oui, si un autre thread appelle \`usleep\` en même temps`],
      bonne: 1,
      explication: `«${N}for (at least) usec microseconds${N}». Il peut dormir plus${N}; moins, seulement si un signal l'interrompt (\`EINTR\`), et \`philo\` n'en installe aucun. Dans \`dodo.c\`, chaque ligne dit \`ok\`.`,
      revoir: 'usleep',
    },
    {
      question: `Le nombre de millisecondes écoulées depuis le 1er janvier 1970 tient-il dans un \`int\` de 4 octets${N}?`,
      options: [`Oui, largement`, `Oui, jusqu'en 2038`, `Non${N}: il dépasse \`INT_MAX\` d'un facteur proche de mille`],
      bonne: 2,
      explication: `Environ 1,79${N}×${N}10¹² contre 2${N}147${N}483${N}647. C'est le nombre de **secondes** qui déborde d'un \`int\` en 2038.`,
      revoir: 'int',
    },
    {
      question: `\`clock_gettime\`, qui offre une horloge monotone, est-elle autorisée dans \`philo\`${N}?`,
      options: [`Oui`, `Non${N}: seules \`gettimeofday\` et \`usleep\` touchent au temps`, `Seulement dans le bonus`],
      bonne: 1,
      explication: `La liste des fonctions autorisées de \`philo\` comme de \`philo_bonus\` contient \`usleep\` et \`gettimeofday\`, pas \`clock_gettime\`.`,
      revoir: 'millisecondes',
    },
    {
      question: `Cent appels à \`usleep(100)\` demandent 10${N}ms. Que peut-on attendre${N}?`,
      options: [`10${N}ms, à la microseconde près`, `Au moins 10${N}ms, et souvent bien plus${N}: chaque appel paie son propre dépassement`, `Moins de 10${N}ms, les appels se chevauchent`],
      bonne: 1,
      explication: `Au banc, la dernière ligne de \`dodo.c\` mesure plus de 100${N}ms${N}: dans ce conteneur, aucun \`usleep\` ne dure moins d'environ 1${N}ms, et cent retards s'additionnent.`,
      revoir: 'usleep',
    },
  ],
  defi: `Ton correcteur te demande d'afficher les timestamps en dixièmes de seconde au lieu de millisecondes, ou de les faire partir de 1${N}000 au lieu de 0. Avant de toucher au code, dis-lui à quel endroit de ton programme l'unité et l'origine du temps sont décidées, et combien de lignes changent. Fais-le sans IA, en quelques minutes.`,
  precedent: { slug: 'deadlock', titre: 'Deadlock et famine' },
  suivant: { slug: 'surveiller-la-mort', titre: 'Surveiller la mort' },
}
