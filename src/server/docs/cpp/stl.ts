// Page « Conteneurs, itérateurs et algorithmes » : matiere dans docs/ressources/cpp-carte.md, concept 10 et annexe A (map.cpp, iterinval.cpp, capacite.cpp, stack.cpp, comparaisons.cpp, adaptes) ;
// sorties du banc amd64 (g++ 11.4, valgrind 3.18, coreutils de l'Ubuntu 22.04), rejouees par npm run docs:verifier.
// Anti-corrige (carte 5.B.1, 5.B.2, 5.B.4 a 5.B.6) : std::find seulement dans un main, sur un std::vector<std::string> local, aucun template qui prend un conteneur ;
// ni min_element, ni max_element, ni adjacent_*, ni insertion ou construction par plage ; les adaptateurs ne sont montres que par l'erreur begin, sans heritage
// ni acces au conteneur sous-jacent (le conteneur par defaut n'est nomme que dans l'encadre 5.A.4), lien stack sans ancre ; une std::map de fruits, sans recherche de cle voisine ;
// aucune pile de calcul, aucun fichier lu ; Ford-Johnson : la formule F(n) seule, calculee pour n = 3000 et comparee a la borne et a std::sort, aucune etape ni mesure de temps ;
// doublons : constat sans recommandation ; le jot -r du sujet et de la fiche est cite sans verif (jot absent du banc, doublons mesures sous macOS 26.3.1).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const FRUITS = `cd "$(mktemp -d)" && cat > fruits.cpp <<'EOF'
#include <iostream>
#include <map>
#include <string>

int	main()
{
	std::map<std::string, int>	stock;

	stock["poire"] = 3;
	stock["abricot"] = 1;
	stock["mangue"] = 2;
	stock["abricot"] = 9;
	for (std::map<std::string, int>::const_iterator it = stock.begin(); it != stock.end(); ++it)
		std::cout << it->first << " " << it->second << std::endl;
	std::cout << "taille " << stock.size() << std::endl;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 fruits.cpp && ./a.out`

const MOTS = `cd "$(mktemp -d)" && cat > mots.cpp <<'EOF'
#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

int	main()
{
	std::vector<std::string>	mots;

	mots.push_back("poire");
	mots.push_back("abricot");
	mots.push_back("mangue");
	mots.push_back("abricot");
	std::sort(mots.begin(), mots.end());
	for (std::vector<std::string>::const_iterator it = mots.begin(); it != mots.end(); ++it)
		std::cout << *it << " ";
	std::cout << std::endl;
	std::cout << "abricot : " << std::count(mots.begin(), mots.end(), "abricot") << std::endl;
	std::cout << "mangue en position " << std::find(mots.begin(), mots.end(), "mangue") - mots.begin() << std::endl;
	std::cout << "kiwi en position " << std::find(mots.begin(), mots.end(), "kiwi") - mots.begin() << std::endl;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 mots.cpp && ./a.out`

const GARDE = `cd "$(mktemp -d)" && cat > garde.cpp <<'EOF'
#include <iostream>
#include <vector>

int	main()
{
	std::vector<int>			v(1, 7);
	std::vector<int>::iterator	it = v.begin();

	std::cout << "capacite avant : " << v.capacity() << std::endl;
	v.push_back(8);
	std::cout << "capacite apres : " << v.capacity() << std::endl;
	std::cout << "*it = " << *it << std::endl;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 garde.cpp && ./a.out
valgrind --num-callers=1 ./a.out 2>&1 | grep -oE '^(capacite|\\*it).*|Invalid read of size [0-9]+|ERROR SUMMARY: [0-9]+ errors'`

const CROISSANCE = `cd "$(mktemp -d)" && cat > croissance.cpp <<'EOF'
#include <iostream>
#include <list>
#include <vector>

int	main()
{
	std::vector<int>	v;
	std::size_t			cap = 0;

	for (int i = 0; i < 20; i++)
	{
		v.push_back(i);
		if (v.capacity() != cap)
		{
			cap = v.capacity();
			std::cout << "taille " << v.size() << " -> capacite " << cap << std::endl;
		}
	}
	std::list<int>				l(1, 7);
	std::list<int>::iterator	it = l.begin();

	for (int i = 0; i < 1000; i++)
		l.push_back(i);
	std::cout << "list, apres 1000 push_back : *it = " << *it << std::endl;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 croissance.cpp && valgrind ./a.out 2>&1 | grep -oE '^(taille|list).*|ERROR SUMMARY: [0-9]+ errors'`

const ADAPTATEURS = `cd "$(mktemp -d)" && cat > adaptateurs.cpp <<'EOF'
#include <queue>
#include <stack>

int	main()
{
	std::stack<int>				pile;
	std::queue<int>				file;
	std::priority_queue<int>	tas;

	pile.push(1);
	file.push(2);
	tas.push(3);
	return (*pile.begin() + *file.begin() + *tas.begin());
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 adaptateurs.cpp 2>&1 | grep -oE "error: [^[]*"`

const DOUBLONS = `echo "fiche, Linux : $(shuf -i 1-1000 -n 3000 | wc -l) lignes, $(shuf -i 1-1000 -n 3000 | sort -u | wc -l) differentes"
echo "sujet, Linux : $(shuf -i 1-100000 -n 3000 | wc -l) lignes, $(shuf -i 1-100000 -n 3000 | sort -u | wc -l) differentes"
echo "avec remise : $(shuf -r -i 1-1000 -n 3000 | wc -l) lignes, $(shuf -r -i 1-1000 -n 3000 | sort -u | wc -l) differentes"`

const COMPARAISONS = `cd "$(mktemp -d)" && cat > comparaisons.cpp <<'EOF'
#include <algorithm>
#include <cmath>
#include <iostream>
#include <vector>

static long	g_comparaisons = 0;

static bool	inferieur(int a, int b)
{
	g_comparaisons++;
	return (a < b);
}

int	main()
{
	int const			n = 3000;
	double				log2_fact = 0;
	long				f = 0;
	std::vector<int>	v;

	for (int k = 2; k <= n; k++)
		log2_fact += std::log(static_cast<double>(k)) / std::log(2.0);
	for (int k = 1; k <= n; k++)
		f += static_cast<long>(std::ceil(std::log(3.0 * k / 4.0) / std::log(2.0)));
	for (int k = 0; k < n; k++)
		v.push_back((k * 7919) % n);
	std::sort(v.begin(), v.end(), inferieur);
	std::cout << "n = " << n << std::endl;
	std::cout << "borne : " << static_cast<long>(std::ceil(log2_fact)) << std::endl;
	std::cout << "F(n) : " << f << std::endl;
	std::cout << "std::sort : " << g_comparaisons << std::endl;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 comparaisons.cpp && ./a.out`

const LISTE = `cd "$(mktemp -d)" && cat > liste.cpp <<'EOF'
#include <algorithm>
#include <iostream>
#include <list>

int	main()
{
	std::list<int>	l;

	l.push_back(3);
	l.push_back(1);
	l.push_back(2);
#ifdef ALGO
	std::sort(l.begin(), l.end());
#else
	l.sort();
#endif
	for (std::list<int>::const_iterator it = l.begin(); it != l.end(); ++it)
		std::cout << *it << " ";
	std::cout << std::endl;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 liste.cpp && ./a.out
c++ -Wall -Wextra -Werror -std=c++98 -DALGO liste.cpp 2>&1 | grep -oE "error: no match for 'operator-' [^[]*"`

export const stl: DocsPage = {
  projet: 'cpp',
  slug: 'stl',
  titre: 'Conteneurs, itérateurs et algorithmes',
  intro: `Après cette page, tu sauras ranger les conteneurs du C++98 en trois familles, faire travailler un algorithme de \`<algorithm>\` sur une plage d'itérateurs, reconnaître sous valgrind un itérateur qui ne vaut plus rien, dire pourquoi \`std::stack\` n'a pas de \`begin()\`, et ce que compte la formule de Ford-Johnson.`,
  duree: '30 min avec les tests',
  prerequis: { slug: 'templates', titre: 'Templates' },
  mans: ['man valgrind', 'man shuf'],
  comprendre: [
    { type: 'titre', id: 'familles', texte: 'Trois familles de conteneurs' },
    {
      type: 'texte',
      texte: `Jusqu'au module 07, la STL vaut -42. Le module 08, «${N}Templated containers, iterators, algorithms${N}», renverse la règle${N}: «${N}You must use the STL — especially the Containers (vector/list/map/and so forth) and the Algorithms (defined in header <algorithm>) — whenever they are appropriate.${N}» Un conteneur est un template de classe (page [Templates](/comprendre/cpp/templates))${N}: \`std::vector<int>\` et \`std::vector<std::string>\` sont deux classes. Le C++98 en range trois familles. Les conteneurs **séquentiels** gardent l'ordre d'insertion${N}: \`std::vector\` (un seul bloc contigu, accès par indice en temps constant), \`std::deque\` (indice en temps constant, ajout rapide aux deux bouts), \`std::list\` (des maillons chaînés, insertion en temps constant à une position déjà atteinte, pas d'indice). Les conteneurs **associatifs** rangent selon une clé, toujours triée${N}: \`std::set\` et \`std::map\` (clés uniques), \`std::multiset\` et \`std::multimap\` (clés répétées permises). Une recherche y coûte O(log n). Les **adaptateurs** \`std::stack\`, \`std::queue\` et \`std::priority_queue\` enveloppent un autre conteneur et n'en montrent qu'une partie. \`std::unordered_map\` et \`std::array\` n'existent qu'à partir du C++11${N}: interdits. La page [Containers library](https://en.cppreference.com/w/cpp/container) de cppreference donne la liste, avec la complexité par famille. Ici, une \`std::map\` reçoit quatre affectations, dont deux sur la même clé.`,
    },
    {
      type: 'prediction',
      id: 'cles',
      terminal: 'bash',
      commande: FRUITS,
      placeholder: 'L\'ordre des lignes, la valeur d\'abricot et la taille',
      sortie: 'abricot 9\nmangue 2\npoire 3\ntaille 3',
      surligner: ['abricot 9', 'taille 3'],
      explication: `Le parcours ne suit pas l'ordre d'insertion${N}: une \`std::map\` range ses clés selon leur \`<\`, ici l'ordre alphabétique des \`std::string\`. Chaque clé n'existe qu'une fois${N}: la seconde affectation à \`"abricot"\` remplace 1 par 9, et la taille reste 3. Chaque élément est une paire${N}: \`it->first\` est la clé, \`it->second\` la valeur. Le \`const_iterator\` promet de ne rien modifier pendant le parcours.`,
      verif: { commande: FRUITS, attendu: '(?<![\\s\\S])abricot 9\\nmangue 2\\npoire 3\\ntaille 3\\s*(?![\\s\\S])' },
    },
    { type: 'titre', id: 'iterateurs', texte: 'Itérateurs et algorithmes' },
    {
      type: 'texte',
      texte: `Un **itérateur** désigne un élément d'un conteneur. \`*it\` donne l'élément, \`++it\` passe au suivant, comme un pointeur dans un tableau. \`begin()\` désigne le premier élément, \`end()\` la place **après** le dernier${N}: ce n'est pas un élément, on ne le déréférence jamais. Les deux délimitent une **plage**, qu'on note [begin, end). Les fonctions de \`<algorithm>\` ne connaissent pas les conteneurs${N}: elles reçoivent une plage, deux itérateurs, et travaillent entre eux. Le même \`std::sort\` trie donc un \`std::vector\` entier, ou seulement ses trois premiers éléments. Ici, quatre mots dans un \`std::vector<std::string>\`, triés, comptés, puis cherchés.`,
    },
    {
      type: 'prediction',
      id: 'algorithmes',
      terminal: 'bash',
      commande: MOTS,
      placeholder: 'Les mots triés, le compte, puis les deux positions',
      sortie: 'abricot abricot mangue poire \nabricot : 2\nmangue en position 2\nkiwi en position 4',
      surligner: ['abricot : 2', 'kiwi en position 4'],
      explication: `\`std::sort\` trie en place, \`std::count\` compte les éléments égaux à la valeur donnée. \`std::find\` rend un **itérateur**, pas un indice${N}: la soustraction \`it - mots.begin()\` donne la position, parce qu'un itérateur de \`std::vector\` permet l'arithmétique comme un pointeur. Le \`std::vector\` n'a que quatre mots, numérotés de 0 à 3${N}: la position 4 de \`"kiwi"\` est celle de \`end()\`. \`std::find\` a parcouru toute la plage sans trouver et rend sa fin.`,
      verif: { commande: MOTS, attendu: '(?<![\\s\\S])abricot abricot mangue poire \\nabricot : 2\\nmangue en position 2\\nkiwi en position 4\\s*(?![\\s\\S])' },
    },
    { type: 'titre', id: 'invalidation', texte: 'Un itérateur qui ne vaut plus rien' },
    {
      type: 'texte',
      texte: `Un itérateur de \`std::vector\` désigne une place dans un bloc de mémoire. La **capacité** est le nombre d'éléments que ce bloc peut recevoir${N}; quand un \`push_back\` la dépasse, le \`std::vector\` alloue un bloc plus grand, y copie les éléments et libère l'ancien. Que devient un itérateur pris avant${N}? \`garde.cpp\` crée un \`std::vector<int>\` d'un élément, 7, garde un itérateur sur lui, ajoute 8, puis lit l'itérateur. Le programme tourne une fois seul, puis sous valgrind${N}; seuls les messages du programme et ceux de valgrind qui comptent sont gardés, et \`--num-callers=1\` raccourcit la pile d'appels de chaque erreur à une ligne.`,
    },
    {
      type: 'prediction',
      id: 'invalide',
      terminal: 'bash',
      commande: GARDE,
      placeholder: 'Les capacités, la valeur lue, et l\'avis de valgrind',
      sortie: 'capacite avant : 1\ncapacite apres : 2\n*it = 1431655788\ncapacite avant : 1\ncapacite apres : 2\nInvalid read of size 4\n*it = 7\nERROR SUMMARY: 1 errors',
      surligner: ['capacite apres : 2', 'Invalid read of size 4', '*it = 7'],
      explication: `La capacité passe de 1 à 2${N}: le \`push_back\` a réalloué, et \`it\` désigne maintenant un bloc rendu. Seul, le programme affiche un nombre sans rapport avec 7 (ici, \`free\` avait rangé dans le bloc libéré un pointeur à lui). Sous valgrind, il affiche 7, parce que valgrind remplace l'allocateur, n'écrit rien dans le bloc rendu et ne le réutilise pas tout de suite${N}: la valeur paraît juste, mais \`Invalid read of size 4\` dit que la lecture d'un \`int\` était fautive. C'est un comportement indéfini${N}: le nombre affiché change d'une machine à l'autre, et le programme peut aussi bien planter. La page [push_back](https://en.cppreference.com/w/cpp/container/vector/push_back) de cppreference l'écrit${N}: après une réallocation, «${N}all iterators (including the end() iterator) and all references to the elements are invalidated${N}». Un pointeur ou une référence pris sur un élément subit le même sort.`,
      verif: { commande: GARDE, attendu: '(?<![\\s\\S])capacite avant : 1\\ncapacite apres : 2\\n\\*it = -?[0-9]+\\ncapacite avant : 1\\ncapacite apres : 2\\nInvalid read of size 4\\n\\*it = -?[0-9]+\\nERROR SUMMARY: [1-9][0-9]* errors\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Quand un \`std::vector\` réalloue-t-il, et une \`std::list\` réalloue-t-elle${N}? \`croissance.cpp\` ajoute 20 \`int\` à un \`std::vector\` et affiche la capacité chaque fois qu'elle change. Il garde ensuite un itérateur sur le premier élément d'une \`std::list\`, ajoute 1000 éléments et le relit. Le tout tourne sous valgrind.`,
    },
    {
      type: 'prediction',
      id: 'croissance',
      terminal: 'bash',
      commande: CROISSANCE,
      placeholder: 'Les capacités successives, puis la valeur lue dans la list',
      sortie: 'taille 1 -> capacite 1\ntaille 2 -> capacite 2\ntaille 3 -> capacite 4\ntaille 5 -> capacite 8\ntaille 9 -> capacite 16\ntaille 17 -> capacite 32\nlist, apres 1000 push_back : *it = 7\nERROR SUMMARY: 0 errors',
      surligner: ['capacite 32', '*it = 7', 'ERROR SUMMARY: 0 errors'],
      explication: `La bibliothèque du banc (libstdc++) double la capacité à chaque réallocation${N}: après la première allocation, cinq réallocations pour 20 éléments, et autant de moments où tous les itérateurs pris avant deviennent invalides. Ce doublement est un choix de l'implémentation${N}; la norme exige seulement qu'un \`push_back\` coûte en moyenne un temps constant. Une \`std::list\` n'a pas de capacité${N}: chaque élément a son propre maillon, et en ajouter un ne déplace pas les autres. L'itérateur pris avant les 1000 ajouts désigne toujours 7, et valgrind ne trouve rien. Chaque conteneur a ses règles${N}: la page [Containers library](https://en.cppreference.com/w/cpp/container) de cppreference les résume dans un tableau, opération par opération.`,
      verif: { commande: CROISSANCE, attendu: '(?<![\\s\\S])taille 1 -> capacite 1\\ntaille 2 -> capacite 2\\ntaille 3 -> capacite 4\\ntaille 5 -> capacite 8\\ntaille 9 -> capacite 16\\ntaille 17 -> capacite 32\\nlist, apres 1000 push_back : \\*it = 7\\nERROR SUMMARY: 0 errors\\s*(?![\\s\\S])' },
    },
    { type: 'titre', id: 'adaptateurs', texte: 'Les adaptateurs n\'ont pas d\'itérateurs' },
    {
      type: 'texte',
      texte: `Un adaptateur ne montre qu'un bout de ses éléments. \`std::stack\` est une pile${N}: \`push\` pose au sommet, \`top\` le lit, \`pop\` le retire. \`std::queue\` est une file${N}: \`push\` ajoute à la fin, \`front\` lit le premier arrivé, \`pop\` le retire. \`std::priority_queue\` donne toujours accès au plus grand élément par \`top\`. \`adaptateurs.cpp\` en crée un de chaque, y range un nombre, puis tente de le lire par \`begin()\`. Une démonstration d'erreur.`,
    },
    {
      type: 'prediction',
      id: 'sans-begin',
      terminal: 'bash',
      commande: ADAPTATEURS,
      placeholder: 'Combien d\'erreurs, et lesquelles',
      sortie: "error: 'class std::stack<int>' has no member named 'begin'\nerror: 'class std::queue<int>' has no member named 'begin'\nerror: 'class std::priority_queue<int>' has no member named 'begin'",
      surligner: ["has no member named 'begin'"],
      explication: `Trois erreurs, une par adaptateur${N}: aucun n'a \`begin()\` ni \`end()\`. C'est voulu. Une pile promet qu'on n'accède qu'à son sommet${N}; un parcours casserait cette promesse. Sans itérateurs, pas de plage, donc aucun algorithme de \`<algorithm>\` ne s'applique à un adaptateur. La page [std::stack](https://en.cppreference.com/w/cpp/container/stack) de cppreference liste ce que la pile offre.`,
      verif: { commande: ADAPTATEURS, attendu: "(?<![\\s\\S])error: 'class std::stack<int>' has no member named 'begin'\\nerror: 'class std::queue<int>' has no member named 'begin'\\nerror: 'class std::priority_queue<int>' has no member named 'begin'\\s*(?![\\s\\S])" },
    },
    { type: 'titre', id: 'module-09', texte: 'Un conteneur par exercice' },
    {
      type: 'texte',
      texte: `Le module 09, «${N}STL${N}», ajoute une contrainte de décompte${N}: «${N}It is mandatory to use the standard containers to perform each exercise in this module. Once a container is used you cannot use it for the rest of the module.${N}» Et${N}: «${N}You must use at least one container for each exercise with the exception of exercise 02 which requires the use of two containers.${N}» La feuille de correction (copie publique de 2023, que le sujet ne reprend pas) pose la même question à chaque exercice${N}: «${N}The person being evaluated must explain why they chose to use this container and not another? If not, the evaluation stops here.${N}» Le choix se défend donc par les propriétés vues plus haut${N}: accès par indice ou non, ordre trié ou non, clés uniques ou non, coût d'une insertion, itérateurs qui survivent ou non.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Deux points que ni le sujet ni la feuille de correction ne tranchent. Un adaptateur «${N}utilise${N}»-t-il le conteneur qu'il enveloppe${N}? Par défaut, \`std::stack\` et \`std::queue\` s'appuient sur une \`std::deque\`, et \`std::priority_queue\` sur un \`std::vector\`${N}: le sujet du module 08 range pourtant \`std::stack\` parmi les «${N}STL Containers${N}». Et \`std::string\` compte-t-elle comme un conteneur${N}? Cette page ne répond pas${N}: renseigne-toi auprès de ton campus, et prépare de quoi défendre ton décompte.`,
    },
    {
      type: 'texte',
      texte: `Autre point à connaître sans qu'il y ait de règle. Le sujet du dernier exercice demande de traiter «${N}at least 3000 different integers${N}» et montre deux commandes${N}: \`shuf -i 1-100000 -n 3000\`, puis, «${N}For OSX USER${N}», \`jot -r 3000 1 100000\`. La feuille de correction donne \`shuf -i 1-1000 -n 3000\` sous Linux et \`jot -r 3000 1 1000\` sous macOS. Les deux \`jot -r\` tirent avec remise${N}: même celui du sujet, de 1 à 100000, a rendu de 35 à 51 doublons sur 3000 lors de six essais sous macOS. \`jot\` n'existe pas au banc, qui ne lance donc que les \`shuf\`${N}; \`shuf -r\` y tire avec remise, comme \`jot -r\`. Le sujet laisse le reste à chacun${N}: «${N}The management of errors related to duplicates is left to your discretion.${N}» La commande compte les lignes et les valeurs différentes de chaque tirage.`,
    },
    {
      type: 'prediction',
      id: 'doublons',
      terminal: 'bash',
      commande: DOUBLONS,
      placeholder: 'Combien de lignes, et combien de valeurs différentes, pour chaque tirage',
      sortie: 'fiche, Linux : 1000 lignes, 1000 differentes\nsujet, Linux : 3000 lignes, 3000 differentes\navec remise : 3000 lignes, 941 differentes',
      surligner: ['1000 lignes', '941 differentes'],
      explication: `Sans \`-r\`, \`shuf\` mélange l'intervalle et en tire chaque valeur au plus une fois${N}: de 1 à 1000, il ne peut sortir que 1000 nombres, tous différents, et non 3000. Avec remise, 3000 nombres entre 1 et 1000 contiennent forcément des doublons${N}; leur nombre exact change à chaque tirage. Les trois tirages ne donnent donc pas la même sorte d'entrée${N}: ni la même taille, ni la même présence de doublons. Le constat s'arrête là${N}: que fait ton programme de chacune${N}?`,
      verif: { commande: DOUBLONS, attendu: '(?<![\\s\\S])fiche, Linux : 1000 lignes, 1000 differentes\\nsujet, Linux : 3000 lignes, 3000 differentes\\navec remise : 3000 lignes, [0-9]{3} differentes\\s*(?![\\s\\S])' },
    },
    { type: 'titre', id: 'comparaisons', texte: 'Compter les comparaisons' },
    {
      type: 'texte',
      texte: `Le même exercice impose un tri précis${N}: «${N}To clarify, yes, you need to use the Ford-Johnson algorithm.${N}», avec pour source le volume 3 de «${N}The Art of Computer Programming${N}» de Knuth («${N}Merge Insertion, Page 184${N}»). Cette page ne décrit pas l'algorithme${N}; elle montre ce qu'il cherche à économiser. Trier n éléments distincts, c'est retrouver un ordre parmi n! possibles, et chaque comparaison n'a que deux réponses${N}: dans le pire cas, aucun tri par comparaisons ne peut faire moins de ⌈log₂ n!⌉ comparaisons. Knuth donne le nombre de comparaisons du tri de Ford et Johnson dans le pire cas${N}: F(n) = Σ ⌈log₂(3k/4)⌉, pour k allant de 1 à n. \`comparaisons.cpp\` calcule ces deux nombres pour n = 3000, puis compte les comparaisons que fait \`std::sort\` sur une permutation fixe de 0 à 2999, à travers une fonction de comparaison qui incrémente un compteur. Il n'implémente pas Ford-Johnson.`,
    },
    {
      type: 'prediction',
      id: 'formule',
      terminal: 'bash',
      commande: COMPARAISONS,
      placeholder: 'La borne, F(n), et ce que fait std::sort',
      sortie: 'n = 3000\nborne : 30332\nF(n) : 30546\nstd::sort : 39171',
      surligner: ['F(n) : 30546', 'std::sort : 39171'],
      explication: `F(3000) dépasse la borne de moins de 1${N}%${N}; \`std::sort\` en fait ici près de 30${N}% de plus. Attention à ce qu'on compare${N}: la borne et F(n) valent pour le **pire cas**, quelle que soit l'entrée, alors que 39171 est une mesure, sur une entrée, avec la libstdc++ du banc${N}; une autre entrée ou une autre bibliothèque donnerait un autre compte. Ce que vise Ford-Johnson, c'est donc le **nombre de comparaisons**, au plus près de ce que permet la théorie. Le temps est une autre affaire${N}: comparer deux \`int\` coûte peu, et le temps d'un tri dépend aussi des déplacements d'éléments et du conteneur.`,
      verif: { commande: COMPARAISONS, attendu: '(?<![\\s\\S])n = 3000\\nborne : 30332\\nF\\(n\\) : 30546\\nstd::sort : 39171\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Devant un conteneur, trois questions${N}: comment accède-t-on à un élément (par indice, par clé, ou seulement par un bout)${N}? Que coûte une insertion là où tu insères${N}? Quels itérateurs, pointeurs ou références gardes-tu pendant que le conteneur change, et survivent-ils${N}? Le tableau d'invalidation de cppreference répond à la troisième${N}; valgrind vérifie que ton code la respecte.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'liste', texte: 'Un algorithme qui refuse une list' },
    {
      type: 'texte',
      texte: `Tous les itérateurs ne savent pas tout faire. Celui d'un \`std::vector\` saute n'importe où (\`it + 5\`, \`it2 - it\`)${N}; celui d'une \`std::list\` n'avance ou ne recule que d'un maillon à la fois. \`liste.cpp\` trie trois \`int\` d'une \`std::list\` avec sa fonction membre \`sort\`${N}; avec \`-DALGO\`, il appelle \`std::sort\` à la place (une démonstration d'erreur). Avant de lancer, devine ce qui manque à \`std::sort\`.`,
    },
    {
      type: 'prediction',
      id: 'tri-liste',
      terminal: 'bash',
      commande: LISTE,
      placeholder: 'La sortie de l\'appel membre, puis l\'erreur de std::sort',
      sortie: "1 2 3 \nerror: no match for 'operator-' (operand types are 'std::_List_iterator<int>' and 'std::_List_iterator<int>')",
      surligner: ["no match for 'operator-'"],
      explication: `\`std::sort\` calcule la distance entre deux itérateurs et saute au milieu de la plage${N}: il exige des itérateurs à **accès direct** (en anglais, random access), et ceux d'une \`std::list\` ne sont que **bidirectionnels**. L'erreur naît dans l'en-tête de la bibliothèque, à l'instanciation, comme celles de la page [Templates](/comprendre/cpp/templates)${N}: le template demandait un \`-\` que le type ne fournit pas. C'est pourquoi \`std::list\` a sa propre fonction membre \`sort\`. Chaque algorithme de \`<algorithm>\` annonce la catégorie d'itérateurs qu'il attend.`,
      verif: { commande: LISTE, attendu: "(?<![\\s\\S])1 2 3 \\nerror: no match for 'operator-' \\(operand types are 'std::_List_iterator<int>' and 'std::_List_iterator<int>'\\)\\s*(?![\\s\\S])" },
    },
    { type: 'titre', id: 'pistes', texte: 'À toi de modifier' },
    {
      type: 'texte',
      texte: `Dans \`garde.cpp\`, appelle \`v.reserve(10)\` avant de prendre l'itérateur${N}: que dit valgrind, et pourquoi${N}? Dans \`croissance.cpp\`, remplace la \`std::list\` par une \`std::deque\`, puis cherche dans le tableau de cppreference ce que \`push_back\` fait aux itérateurs d'une \`std::deque\`, et à ses références${N}: est-ce la même chose${N}? Dans \`fruits.cpp\`, affiche \`stock["kiwi"]\` avant la boucle${N}: que devient la taille, et pourquoi${N}? Enfin, sans programme${N}: pour trier 5 éléments, combien de comparaisons faut-il au moins dans le pire cas${N}?`,
    },
  ],
  verifie: [
    {
      question: `Un itérateur de \`std::vector\` est pris avant un \`push_back\` qui réalloue. Peut-on encore le lire${N}?`,
      options: [`Oui, il suit l'élément dans le nouveau bloc`, `Non${N}: il est invalide, le lire est un comportement indéfini`, `Oui, si la valeur affichée est juste`],
      bonne: 1,
      explication: `Après une réallocation, tous les itérateurs et références sont invalidés. Au banc, la valeur lue paraît juste sous valgrind, qui signale pourtant \`Invalid read of size 4\`.`,
      revoir: 'invalidation',
    },
    {
      question: `Un itérateur sur le premier élément d'une \`std::list\`, puis 1000 \`push_back\`${N}: l'itérateur${N}?`,
      options: [`Reste valable`, `Est invalide, comme pour un \`std::vector\``, `Désigne le dernier élément ajouté`],
      bonne: 0,
      explication: `Chaque élément a son propre maillon${N}: un ajout ne déplace pas les autres. Au banc, \`*it = 7\` et \`ERROR SUMMARY: 0 errors\`.`,
      revoir: 'invalidation',
    },
    {
      question: `\`std::stack\` a-t-il une fonction membre \`begin()\`${N}?`,
      options: [`Oui, comme tous les conteneurs`, `Seulement en C++98`, `Non, aucun adaptateur n'en a`],
      bonne: 2,
      explication: `\`'class std::stack<int>' has no member named 'begin'\`, de même pour \`std::queue\` et \`std::priority_queue\`${N}: un adaptateur ne montre qu'un bout de ses éléments.`,
      revoir: 'adaptateurs',
    },
    {
      question: `Une \`std::map<std::string, int>\` reçoit \`m["a"] = 1\`, puis \`m["b"] = 2\`, puis \`m["a"] = 3\`. Sa taille${N}?`,
      options: ['3', '2', '1'],
      bonne: 1,
      explication: `Les clés d'une \`std::map\` sont uniques${N}: la seconde affectation à \`"a"\` remplace la valeur.`,
      revoir: 'familles',
    },
    {
      question: `Que cherche à réduire le tri de Ford-Johnson${N}?`,
      options: [`Le temps d'exécution`, `La mémoire utilisée`, `Le nombre de comparaisons dans le pire cas`],
      bonne: 2,
      explication: `F(n) = Σ ⌈log₂(3k/4)⌉ reste très proche de la borne ⌈log₂ n!⌉${N}: pour n = 3000, 30546 contre 30332.`,
      revoir: 'comparaisons',
    },
  ],
  defi: `Le correcteur te demande de remplacer le conteneur d'un de tes exercices du module 08 par un autre, puis de dire, avant de compiler, ce qui change${N}: les lignes qui ne compilent plus, le coût des opérations, les itérateurs qui restent valables. Autre demande possible${N}: afficher le nombre de comparaisons que fait ton tri sur l'entrée qu'il te donne, et le situer par rapport à ⌈log₂ n!⌉. Fais-le sans IA, et chronomètre-toi.`,
  precedent: { slug: 'templates', titre: 'Templates' },
  suivant: null,
}
