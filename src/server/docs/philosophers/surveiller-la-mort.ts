// Page « Surveiller la mort » : matiere dans docs/ressources/philosophers-carte.md, concept 7 (regle anti-corrige en 5, decisions 5.B.5, 5.B.6, 5.B.9).
// Page de questions : aucun moniteur, aucune frequence de verification, aucune structure ni aucun verrou propose pour le dernier repas ou la fin.
// Les deux questions jugees trop dirigees par la carte (sommeil interruptible, « celui qui doit remarquer la mort est occupe ») sont absentes ;
// le philosophe seul n'est rapproche d'aucun blocage (mutex jamais rendu : page deadlock seulement).
// Deux verifs, sans duree ni ordonnancement : juger (arithmetique du shell sur quatre cas ecrits a la main, bc absent de l'image) ;
// porte (le thread rend 42 par son return, main le joint : valeur rendue par join garantie).
// Citations : sujet v13.0 (chapitres IV, V, VI), feuille de correction (copie publique 2023-01-25), pthread_join(3) (man-pages 5.10).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' '

const JUGER = `juger() {
	mort=$(($1 + $2))
	ecart=$(($3 - mort))
	if [ $ecart -lt 0 ]; then v="TROP TOT"; elif [ $ecart -le 10 ]; then v=ok; else v="TROP TARD"; fi
	echo "$1 + $2 = mort a $mort, died a $3 : ecart $ecart ms, $v"
}
juger 0 800 803
juger 400 310 722
juger 200 410 600
juger 1000 410 1418`

const PORTE = `cd "$(mktemp -d)" && cat > porte.c <<'EOF'
#include <pthread.h>
#include <stdio.h>

static void	*lire(void *arg)
{
	(void)arg;
	return ((void *)42);
}

int	main(void)
{
	pthread_t	t;
	void		*rendu;
	int			r;

	pthread_create(&t, NULL, lire, NULL);
	r = pthread_join(t, &rendu);
	printf("pthread_join -> %d, le thread a rendu %ld\\n", r, (long)rendu);
	return (0);
}
EOF
cc -Wall -Wextra -Werror -pthread porte.c -o porte && ./porte`

export const surveillerLaMort: DocsPage = {
  projet: 'philosophers',
  slug: 'surveiller-la-mort',
  titre: 'Surveiller la mort',
  intro: `Après cette page, tu sauras lire dans une sortie si une mort est annoncée à l'heure, ce que le sujet et la feuille de correction exigent de la mort d'un philosophe, et quelles questions ton correcteur te posera sur la façon dont ton programme la constate et s'arrête. Les réponses, c'est à toi de les trouver${N}: cette page ne les donne pas.`,
  duree: '15 min avec les questions',
  prerequis: { slug: 'temps-et-usleep', titre: 'Mesurer le temps et dormir' },
  mans: ['man 3 pthread_join', 'man 3 usleep'],
  comprendre: [
    { type: 'titre', id: 'regle', texte: 'Ce que le sujet exige' },
    {
      type: 'texte',
      texte: `Cette page n'apporte aucun mécanisme nouveau. Elle rassemble ce que le sujet dit de la mort, les faits des pages précédentes qui s'y rattachent, et les questions de conception que la feuille de correction annonce${N}: «${N}Check how the death of a philosopher is verified${N}». C'est ta conception que le correcteur évalue${N}; une page qui te la donnerait ne t'aiderait pas à la défendre.`,
    },
    {
      type: 'texte',
      texte: `La définition, chapitre V${N}: «${N}time_to_die (in milliseconds): If a philosopher has not started eating within time_to_die milliseconds since the start of their last meal or the start of the simulation, they die.${N}» La tolérance, même chapitre${N}: «${N}A message announcing a philosopher's death must be displayed within 10 ms of their actual death.${N}» Et la conséquence, chapitre IV${N}: «${N}The simulation stops when a philosopher dies of starvation.${N}» Sans le cinquième argument, c'est la seule fin prévue${N}: «${N}If not specified, the simulation stops when a philosopher dies.${N}»`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Deux instants à ne pas confondre. La **mort réelle** se calcule${N}: début du dernier repas (ou début de la simulation) plus \`time_to_die\`. La **ligne** \`died\` est ce que ton programme affiche, avec son timestamp. La règle demande que la seconde tombe au plus 10${N}ms après la première. Une ligne qui sort **avant** la mort réelle n'est pas en avance, elle est fausse${N}: la feuille de correction demande «${N}Ensure philosophers die at the right time${N}».`,
    },
    {
      type: 'texte',
      texte: `Le décor du chapitre IV ajoute deux phrases${N}: «${N}Philosophers do not communicate with each other.${N}» et «${N}Philosophers do not know if another philosopher is about to die.${N}» Garde-les en tête pour les questions plus bas.`,
    },

    { type: 'titre', id: 'juger', texte: 'Lire une mort dans une sortie' },
    {
      type: 'texte',
      texte: `Pour juger les 10${N}ms, le correcteur ne lit pas ton code${N}: il lit tes timestamps. La feuille de correction${N}: «${N}Test with 2 philosophers and check the different times: a death delayed by more than 10 ms is unacceptable.${N}» Elle ne dit pas comment il mesure. Le plus simple est de prendre le dernier \`is eating\` du philosophe mort, d'ajouter \`time_to_die\`, et de comparer au timestamp de la ligne \`died\`. Le calcul tient en une fonction de shell. \`juger\` l'applique à quatre cas écrits à la main, sans aucun programme de philosophes${N}: début du dernier repas, \`time_to_die\`, timestamp de \`died\`.`,
    },
    {
      type: 'prediction',
      id: 'juger-ecart',
      terminal: 'bash',
      commande: JUGER,
      placeholder: `Pour chaque cas${N}: l'heure de la mort réelle, l'écart, et le verdict`,
      sortie: '0 + 800 = mort a 800, died a 803 : ecart 3 ms, ok\n400 + 310 = mort a 710, died a 722 : ecart 12 ms, TROP TARD\n200 + 410 = mort a 610, died a 600 : ecart -10 ms, TROP TOT\n1000 + 410 = mort a 1410, died a 1418 : ecart 8 ms, ok',
      surligner: ['ecart 12 ms, TROP TARD', 'ecart -10 ms, TROP TOT'],
      explication: `Le premier cas est un philosophe qui n'a jamais mangé${N}: le compte part du début de la simulation, 0. Le deuxième est la question 1 du quiz${N}: 12${N}ms de retard, c'est 2 de trop. Le troisième annonce une mort à 600 alors qu'à 600, le philosophe avait encore 10${N}ms pour commencer à manger${N}: le programme l'a tué trop tôt, ce qui est aussi faux qu'un retard. Ce calcul ne vaut que si tes timestamps disent l'heure vraie de chaque ligne${N}; la page [Mesurer le temps et dormir](/comprendre/philosophers/temps-et-usleep) a montré ce que \`usleep\` fait des durées demandées. Le [tester de newlinuxbot](https://github.com/newlinuxbot/Philosphers-42Project-Tester) mesure autre chose${N}: il compare l'heure du premier \`died\` d'un lancement à l'autre, une **convention de tester**, pas une phrase du sujet.`,
      verif: { commande: JUGER, attendu: '(?<![\\s\\S])0 \\+ 800 = mort a 800, died a 803 : ecart 3 ms, ok\\n400 \\+ 310 = mort a 710, died a 722 : ecart 12 ms, TROP TARD\\n200 \\+ 410 = mort a 610, died a 600 : ecart -10 ms, TROP TOT\\n1000 \\+ 410 = mort a 1410, died a 1418 : ecart 8 ms, ok\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'qui-quand', texte: `Qui le sait, et quand${N}?` },
    {
      type: 'texte',
      texte: `Le sujet pose deux contraintes qui se répondent${N}: les philosophes ne se parlent pas et ne savent pas qu'un autre va mourir${N}; pourtant, la mort de l'un doit être affichée dans les 10${N}ms et arrêter la simulation. Le sujet ne dit pas comment. Chaque question ci-dessous a plusieurs réponses défendables${N}; ton correcteur te demandera la tienne, et pourquoi.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: `Qui peut savoir${N}?`, texte: `Dans ton programme, qui peut savoir qu'un philosophe est mort${N}? Qu'a-t-il besoin de connaître pour le constater, et d'où tient-il cette information${N}?` },
        { titre: `À quel moment${N}?`, texte: `La mort tombe à un instant que tu sais calculer. Ton programme s'en aperçoit à un autre instant. Quel est l'écart le plus grand possible entre les deux, dans ton programme${N}? Dépend-il des arguments${N}? Reste-t-il sous 10${N}ms dans tous les tests de la feuille de correction${N}?` },
        { titre: 'Ce que tu ne contrôles pas', texte: `Les 10${N}ms se mesurent sur ta sortie, pas dans ton code${N}: tout ce qui retarde la ligne compte, y compris la charge de la machine (page précédente). Quelle marge te reste-t-il avec 200 philosophes, sur la machine de la soutenance${N}?` },
        { titre: 'La famine', texte: `Un philosophe peut-il attendre pendant que ses voisins mangent tour à tour, jusqu'à mourir (page [Deadlock et famine](/comprendre/philosophers/deadlock))${N}? La feuille de correction attend une mort avec \`4 310 200 100\` et aucune avec \`4 410 200 200\`${N}: sais-tu dire, pour chacun de ces deux tests, pourquoi${N}?` },
      ],
    },

    { type: 'titre', id: 'seul', texte: 'Un philosophe seul' },
    {
      type: 'texte',
      texte: `Chapitre VI${N}: «${N}If there is only one philosopher, they will have access to just one fork.${N}» La feuille de correction${N}: «${N}Test 1 800 200 200. The philosopher should not eat and should die.${N}» (ce test n'est pas dans la partie bonus). Le sujet ne dit pas comment. Quatre questions${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Sa vie', texte: `Que fait ton philosophe seul, de son premier message au dernier${N}? Quelles lignes ton programme affiche-t-il, dans quel ordre${N}?` },
        { titre: 'Sa mort', texte: `À quel timestamp la ligne \`died\` doit-elle sortir, d'après la définition de \`time_to_die\` et la règle des 10${N}ms${N}? Qui la constate dans ton programme, et ta réponse est-elle la même qu'avec plusieurs philosophes${N}?` },
        { titre: 'La fin', texte: `Après la ligne \`died\`, ton programme rend-il la main au shell de lui-même, et combien de temps après${N}?` },
        { titre: `Un cas à part${N}?`, texte: `Ton code traite-t-il ce cas à part, ou le même code sert-il pour 1 et pour 200 philosophes${N}? Qu'en dirais-tu à ton correcteur${N}?` },
      ],
    },

    { type: 'titre', id: 'dernier-repas', texte: 'L\'heure du dernier repas' },
    {
      type: 'texte',
      texte: `Pour juger une mort, il faut connaître le début du dernier repas du philosophe. Dans ton programme, qui écrit cette heure${N}? Qui la lit${N}? Si ce ne sont pas les mêmes threads, tu retrouves \`drapeau.c\` de la page [Mémoire partagée et data race](/comprendre/philosophers/data-races)${N}: un thread écrit, un autre lit, et sans rien pour ordonner les deux accès, c'est une data race, que helgrind signale même quand la sortie paraît juste.`,
    },
    {
      type: 'texte',
      texte: `La feuille de correction (copie publique de janvier 2023, antérieure à la 13.0) dit ce que le correcteur va chercher${N}: «${N}Check how the death of a philosopher is verified and if there is a mutex to prevent a philosopher from dying and starting eating at the same time.${N}» Cette phrase décrit un contrôle, pas une solution${N}: c'est à toi de savoir quel code elle désigne chez toi.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Deux événements', texte: `«${N}dying and starting eating at the same time${N}»${N}: quels sont ces deux événements dans ton programme, et quel thread produit chacun${N}? Que se passe-t-il si les deux tombent dans la même milliseconde${N}?` },
        { titre: 'Ce que lit le jugement', texte: `Le code qui juge une mort lit-il d'autres données que cette heure${N}? Pour chacune${N}: qui l'écrit, et à quel moment de la simulation${N}?` },
        { titre: 'Ton tableau', texte: `Reprends le tableau des données partagées de la page [Mutex](/comprendre/philosophers/mutex)${N}: les données que lit le jugement d'une mort y figurent-elles, et que dit ta colonne «${N}mutex${N}» pour chacune${N}?` },
      ],
    },

    { type: 'titre', id: 'arreter', texte: 'Arrêter tout le monde' },
    {
      type: 'texte',
      texte: `Pour un programme à threads, «${N}the simulation stops${N}» veut dire que chaque thread finit, que \`main\` les joint tous, puis détruit les mutex et libère la mémoire (pages [Threads](/comprendre/philosophers/threads) et [Mutex](/comprendre/philosophers/mutex)). Dans \`philo\`, ni \`exit\`, ni \`pthread_exit\`, ni \`pthread_cancel\`${N}: un thread finit par le \`return\` de sa fonction${N}; sinon, il ne s'arrête que si tout le processus s'arrête, quand \`main\` rend la main sans l'attendre (page [Threads](/comprendre/philosophers/threads)). \`pthread_join\` ne fait qu'attendre ce moment. \`porte.c\` rappelle ce qu'il rend${N}: son unique thread rend 42 par le \`return\` de sa fonction, et \`main\` le joint.`,
    },
    {
      type: 'prediction',
      id: 'join-rendu',
      terminal: 'bash',
      commande: PORTE,
      placeholder: 'Ce que rend pthread_join, et la valeur reçue',
      sortie: 'pthread_join -> 0, le thread a rendu 42',
      surligner: ['le thread a rendu 42'],
      explication: `\`pthread_join\` rend 0 et range dans \`rendu\` le \`void *\` que la fonction du thread a rendu${N}: «${N}If retval is not NULL, then pthread_join() copies the exit status of the target thread [...] into the location pointed to by retval.${N}» Ce 42 est garanti${N}: \`pthread_join\` ne rend la main qu'une fois le thread fini. Ce jouet n'a qu'un thread, qui n'a rien à faire avant son \`return\`. Les tiens ont toute une simulation à vivre${N}: les questions ci-dessous portent sur eux.`,
      verif: { commande: PORTE, attendu: '(?<![\\s\\S])pthread_join -> 0, le thread a rendu 42\\s*(?![\\s\\S])' },
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Apprendre la fin', texte: `Une mort vient d'être constatée. Comment chacun des autres threads apprend-il que la simulation est finie, avec les seules fonctions de la liste du sujet${N}?` },
        { titre: 'Le chemin du retour', texte: `À l'instant où la simulation s'arrête, où peut se trouver chacun de tes threads${N}? De chacun de ces endroits, combien de temps lui faut-il pour atteindre le \`return\` de sa fonction${N}?` },
        { titre: 'Ce qu\'il ne fait plus', texte: `Que doit ne plus faire un thread qui sait que c'est fini${N}? Le sujet ne dit pas si une ligne peut sortir après \`died\`${N}: un \`is eating\` imprimé 1${N}ms après est-il acceptable${N}? Lis la feuille de correction de l'intra avant de décider, et sache justifier ton choix ([Vue d'ensemble](/comprendre/philosophers/vue-ensemble)).` },
        { titre: 'La fin par repas', texte: `Avec \`number_of_times_each_philosopher_must_eat\`, la simulation s'arrête aussi quand chacun a mangé assez. Qui le constate, et tes réponses aux trois questions précédentes changent-elles${N}?` },
      ],
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `**Ouvre le man.** \`man 3 pthread_join\`${N}: DESCRIPTION (\`retval\`) et RETURN VALUE. \`man 3 usleep\`${N}: relis DESCRIPTION, «${N}(at least)${N}». En ligne, les versions du banc${N}: [pthread_join(3)](https://manpages.ubuntu.com/manpages/jammy/man3/pthread_join.3.html), [usleep(3)](https://manpages.ubuntu.com/manpages/jammy/man3/usleep.3.html). La feuille de correction citée ici est la [copie publique en anglais](https://github.com/wormav/42_eval/tree/main/Cursus/Philosophers)${N}; celle de l'intra peut différer.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'ta-sortie', texte: 'Juger ta propre sortie' },
    {
      type: 'texte',
      texte: `Fais sur ta sortie ce que \`juger\` fait sur des nombres, comme le correcteur le fera. Il te faut un \`philo\` qui tourne${N}; garde la sortie dans un fichier pour la relire.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Deux philosophes', texte: `Lance \`./philo 2 400 200 200 > sortie.txt\`, puis \`./philo 4 310 200 100 > sortie.txt\`. Pour chaque ligne \`died\`, retrouve le dernier \`is eating\` du même philosophe, ajoute \`time_to_die\`, et calcule l'écart. Est-il entre 0 et 10${N}ms${N}?` },
        { titre: 'Répéter', texte: `Relance vingt fois le cas où quelqu'un meurt et note l'écart à chaque fois. Quel est le plus grand${N}? Recommence pendant qu'un autre programme occupe le processeur${N}: l'écart grandit-il${N}?` },
        { titre: 'La frise', texte: `Colle ta sortie dans [philosophers-visualizer](https://github.com/nafuka11/philosophers-visualizer), qui dessine une frise par philosophe${N}: la mort tombe-t-elle là où ton calcul l'attend${N}? L'outil aide à lire${N}; il ne vérifie rien.` },
        { titre: 'Un seul', texte: `Lance \`./philo 1 800 200 200\`. Le timestamp de \`died\` est-il celui que tu as calculé en lisant la section «${N}Un philosophe seul${N}»${N}? Le programme rend-il la main de lui-même${N}?` },
      ],
    },

    { type: 'titre', id: 'ton-code', texte: 'Sur ton propre code' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Répondre par écrit', texte: `Reprends les questions de cet onglet Comprendre et écris tes réponses, en une ou deux phrases chacune, avec les lignes de ton code qui les justifient. Une question sans réponse écrite est une question que ton correcteur te posera.` },
        { titre: 'helgrind sur une mort', texte: `Lance \`valgrind --tool=helgrind ./philo 4 310 200 100\`. Sous valgrind, tout est plus lent, et les timestamps ne veulent plus rien dire${N}; ce qui compte, c'est \`ERROR SUMMARY: 0 errors\`, sur un cas où quelqu'un meurt comme sur un cas qui s'arrête par les repas.` },
        { titre: 'Les fuites', texte: `Même cas sous \`valgrind --leak-check=full\`${N}: le résumé dit-il «${N}All heap blocks were freed${N}»${N}? Un thread non joint laisse des octets «${N}possibly lost${N}» venus de \`pthread_create\` (page [Threads](/comprendre/philosophers/threads)).` },
        { titre: '200 philosophes', texte: `Tes réponses tiennent-elles avec 200 philosophes, la borne de la feuille de correction${N}? Lance \`./philo 200 800 200 200\` puis un cas à 200 où quelqu'un doit mourir, et juge l'écart comme plus haut.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Dernier \`is eating\` du philosophe 2 à 400${N}ms, \`time_to_die\` à 310, ligne \`died\` à 722. Acceptable${N}?`,
      options: [
        `Oui${N}: la ligne sort après la mort`,
        `Non${N}: mort réelle à 710, message 12${N}ms après`,
        `Oui${N}: 722 − 400 = 322, proche de 310`,
      ],
      bonne: 1,
      explication: `400 + 310 = 710${N}; 722 − 710 = 12, au-delà des 10${N}ms. «${N}a death delayed by more than 10 ms is unacceptable.${N}»`,
      revoir: 'juger',
    },
    {
      question: `\`time_to_die\` vaut 800. Un philosophe n'a jamais réussi à manger. Quand meurt-il${N}?`,
      options: [
        `800${N}ms après le début de la simulation`,
        `Jamais, puisqu'il n'a pas de dernier repas`,
        `800${N}ms après son premier \`is thinking\``,
      ],
      bonne: 0,
      explication: `«${N}since the start of their last meal or the start of the simulation${N}»${N}: sans repas, le compte part du début de la simulation.`,
      revoir: 'regle',
    },
    {
      question: `Un thread lit l'heure du dernier repas d'un philosophe pendant qu'un autre peut l'écrire, sans mutex. Data race${N}?`,
      options: [
        `Non, tant que la valeur lue paraît juste`,
        `Non${N}: seul un des deux écrit`,
        `Oui${N}: une écriture et une lecture que rien n'ordonne`,
      ],
      bonne: 2,
      explication: `C'est \`drapeau.c\`${N}: «${N}one of them modifies a memory location and the other one reads or modifies${N}» (N1570, 5.1.2.4p4). helgrind le signale quelle que soit la valeur lue.`,
      revoir: 'dernier-repas',
    },
    {
      question: `Le sujet interdit-il en toutes lettres qu'une ligne sorte après \`died\`${N}?`,
      options: [
        `Oui, chapitre V`,
        `Non${N}: il dit que la simulation s'arrête, sans parler des lignes qui suivraient`,
        `Oui, mais seulement pour le bonus`,
      ],
      bonne: 1,
      explication: `«${N}The simulation stops when a philosopher dies of starvation.${N}» Aucune phrase n'interdit ni n'autorise une ligne après \`died\`${N}: lis la feuille de l'intra, décide, et justifie.`,
      revoir: 'arreter',
    },
    {
      question: `\`./philo 1 800 200 200\`${N}: que demande la feuille de correction${N}?`,
      options: [
        `Que le philosophe ne mange pas et meure`,
        `Que le philosophe mange une fois, puis meure`,
        `Que le programme refuse de se lancer`,
      ],
      bonne: 0,
      explication: `«${N}The philosopher should not eat and should die.${N}» Le sujet précise seulement «${N}they will have access to just one fork${N}».`,
      revoir: 'seul',
    },
    {
      question: `La fonction d'un thread fait \`return ((void *)42)\`. Que donne \`pthread_join(t, &rendu)\`${N}?`,
      options: [
        `Il rend 42`,
        `Il rend 0, et \`rendu\` reste \`NULL\``,
        `Il rend 0, et \`rendu\` vaut 42`,
      ],
      bonne: 2,
      explication: `\`pthread_join\` rend 0 ou un numéro d'erreur, et copie dans \`*retval\` ce que le thread a rendu. \`porte.c\` affiche \`pthread_join -> 0, le thread a rendu 42\`.`,
      revoir: 'arreter',
    },
  ],
  defi: `Ton correcteur te demande de faire afficher, au moment de la mort, depuis combien de millisecondes le philosophe n'avait pas commencé à manger, ou d'ajouter un sixième argument qui arrête la simulation au bout de N${N}ms même si personne n'est mort. Avant de toucher au code, dis-lui quel endroit de ton programme change, quelles données il lit, et qui d'autre les écrit${N}; puis montre que helgrind ne signale rien. Fais-le sans IA, en quelques minutes.`,
  precedent: { slug: 'temps-et-usleep', titre: 'Mesurer le temps et dormir' },
  suivant: { slug: 'afficher-sans-melanger', titre: 'Afficher sans mélanger les lignes' },
}
