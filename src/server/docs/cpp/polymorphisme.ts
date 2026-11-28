// Page « Polymorphisme et classes abstraites » : matiere dans docs/ressources/cpp-carte.md, concept 6 et annexe A (slicing.cpp, dtor.cpp, abstraite.cpp, adaptes) ; sorties du banc amd64 (g++ 11.4, valgrind 3.18), rejouees par npm run docs:verifier.
// Anti-corrige (carte 5.B.1 et 5.B.2) : jouets Capteur/Thermometre et Sortie/Journal/Console/Compteur, une fonction qui RENVOIE une valeur (rien n'affiche un son) ;
// la version sans `virtual` est le meme programme sous -DVIRT, sans hierarchie jumelle ; pas de tableau de pointeurs detruit en boucle ; copie d'un membre pointeur polymorphe laissee en question
// (ni entree de FAQ nommee ni lien vers elle, sans code) ; destructeurs `{}` des interfaces du module 04 : renvoi a la Vue d'ensemble.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const LIAISON = `cd "$(mktemp -d)" && cat > liaison.cpp <<'EOF'
#include <iostream>

#ifdef VIRT
# define V virtual
#else
# define V
#endif

class Capteur
{
public:
	V int	mesure() const { return (0); }
};

class Thermometre : public Capteur
{
public:
	int	mesure() const { return (21); }
};

int	main()
{
	Thermometre	t;
	Capteur		*p = &t;
	Capteur		&r = t;

	std::cout << t.mesure() << " " << p->mesure() << " " << r.mesure() << std::endl;
	std::cout << "sizeof(Capteur) = " << sizeof(Capteur) << std::endl;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 liaison.cpp && ./a.out
c++ -Wall -Wextra -Werror -std=c++98 -DVIRT liaison.cpp && ./a.out`

const TRANCHE = `cd "$(mktemp -d)" && cat > tranche.cpp <<'EOF'
#include <iostream>

class Capteur
{
public:
	virtual ~Capteur() {}
	virtual int	mesure() const { return (0); }
};

class Thermometre : public Capteur
{
public:
	int	mesure() const { return (21); }
};

void	par_valeur(Capteur c) { std::cout << "par valeur : " << c.mesure() << std::endl; }
void	par_reference(Capteur const &c) { std::cout << "par reference : " << c.mesure() << std::endl; }

int	main()
{
	Thermometre	t;

	par_valeur(t);
	par_reference(t);
	Capteur		copie = t;
	std::cout << "copie : " << copie.mesure() << std::endl;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 tranche.cpp && ./a.out`

const DTOR_SRC = `cd "$(mktemp -d)" && cat > journal.cpp <<'EOF'
#include <iostream>

class Sortie
{
public:
#ifdef POLY
	virtual void	ecrire() const {}
#endif
#ifdef VIRTUEL
	virtual
#endif
	~Sortie() { std::cout << "~Sortie" << std::endl; }
};

class Journal : public Sortie
{
	char	*_tampon;
public:
	Journal() : _tampon(new char[64]) {}
	~Journal() { delete[] _tampon; std::cout << "~Journal" << std::endl; }
};

int	main()
{
	Sortie	*s = new Journal;

	delete s;
	return (0);
}
EOF`

const DTOR = `${DTOR_SRC}
c++ -Wall -Wextra -Werror -std=c++98 -g journal.cpp && echo "compile sans avertissement"
valgrind --leak-check=full ./a.out 2>&1 | grep -oE '^~[A-Za-z]+|definitely lost: .*'`

const DTOR_VIRT = `${DTOR_SRC}
c++ -Wall -Wextra -Werror -std=c++98 -DPOLY journal.cpp 2>&1 | grep -oE "error: [^[]*"
c++ -Wall -Wextra -Werror -std=c++98 -g -DPOLY -DVIRTUEL journal.cpp && valgrind ./a.out 2>&1 | grep -oE '^~[A-Za-z]+|All heap blocks were freed.*'`

const ABSTRAITE = `cd "$(mktemp -d)" && cat > abstraite.cpp <<'EOF'
#include <iostream>

class Capteur
{
public:
	virtual ~Capteur() {}
	virtual int	mesure() const = 0;
};

class Thermometre : public Capteur
{
public:
#ifndef OUBLI
	int	mesure() const { return (21); }
#endif
};

int	main()
{
	Thermometre	t;
	Capteur		&c = t;

	std::cout << c.mesure() << std::endl;
#ifdef DIRECT
	Capteur		x;
#endif
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 abstraite.cpp && ./a.out
c++ -Wall -Wextra -Werror -std=c++98 -DDIRECT abstraite.cpp 2>&1 | grep -oE "(error|note): [^[]*" | tr -s ' '
c++ -Wall -Wextra -Werror -std=c++98 -DOUBLI abstraite.cpp 2>&1 | grep -oE "error: [^[]*" | head -1`

const INTERFACE = `cd "$(mktemp -d)" && cat > sortie.cpp <<'EOF'
#include <iostream>
#include <string>

class Sortie
{
public:
	virtual ~Sortie() {}
	virtual void	ecrire(std::string const &ligne) = 0;
};

class Console : public Sortie
{
public:
	void	ecrire(std::string const &ligne) { std::cout << "[console] " << ligne << std::endl; }
};

class Compteur : public Sortie
{
	int	_lignes;
public:
	Compteur() : _lignes(0) {}
	void	ecrire(std::string const &) { _lignes++; }
	int		lignes() const { return (_lignes); }
};

void	rapport(Sortie &s)
{
	s.ecrire("debut");
	s.ecrire("fin");
}

int	main()
{
	Console		console;
	Compteur	compteur;

	rapport(console);
	rapport(compteur);
	std::cout << "compteur : " << compteur.lignes() << " lignes" << std::endl;
	std::cout << "sizeof(Sortie) = " << sizeof(Sortie) << std::endl;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 sortie.cpp && ./a.out`

const APPEL = `cd "$(mktemp -d)" && cat > appel.cpp <<'EOF'
#include <iostream>
#include <string>

class Capteur
{
public:
	Capteur() { std::cout << "Capteur() : " << nom() << std::endl; }
	virtual ~Capteur() { std::cout << "~Capteur() : " << nom() << std::endl; }
	virtual std::string	nom() const { return ("capteur"); }
	void	presenter() const { std::cout << "presenter() : " << nom() << std::endl; }
};

class Thermometre : public Capteur
{
public:
	Thermometre() { std::cout << "Thermometre() : " << nom() << std::endl; }
	~Thermometre() { std::cout << "~Thermometre() : " << nom() << std::endl; }
	std::string	nom() const { return ("thermometre"); }
};

int	main()
{
	Thermometre	t;

	t.presenter();
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 appel.cpp && ./a.out`

export const polymorphisme: DocsPage = {
  projet: 'cpp',
  slug: 'polymorphisme',
  titre: 'Polymorphisme et classes abstraites',
  intro: `Après cette page, tu sauras ce que change le mot-clé \`virtual\` sur un appel fait par un pointeur ou une référence de base, pourquoi un objet passé par valeur perd sa partie dérivée, ce que valgrind montre quand le destructeur de la base n'est pas virtuel, ce qu'une fonction \`= 0\` interdit, et ce que le C++98 appelle une interface.`,
  duree: '30 min avec les tests',
  prerequis: { slug: 'heritage', titre: 'Héritage' },
  mans: ['man g++', 'man valgrind'],
  comprendre: [
    { type: 'titre', id: 'virtual', texte: 'Le mot-clé virtual, un choix à l\'exécution' },
    {
      type: 'texte',
      texte: `Le module 04 s'intitule «${N}Subtype Polymorphism, Abstract Classes, and Interfaces${N}». La page précédente s'arrêtait sur une surprise${N}: à travers une référence de base, c'est la version de la base qui s'exécute, même quand l'objet est une dérivée. Sans \`virtual\`, le compilateur choisit la fonction d'après le **type de l'expression**, au moment de compiler. Avec \`virtual\` devant la déclaration dans la base, le choix se fait **à l'exécution**, d'après le **type réel** de l'objet désigné${N}: c'est la liaison dynamique. Dans le programme, \`Thermometre\` redéfinit \`mesure\` de \`Capteur\`. \`main\` l'appelle sur l'objet, par un \`Capteur *\` et par un \`Capteur &\`, puis affiche la taille de \`Capteur\`. Le même fichier est compilé deux fois, la seconde avec \`-DVIRT\`, qui ajoute \`virtual\` devant \`mesure\` dans \`Capteur\`, et rien d'autre.`,
    },
    {
      type: 'prediction',
      id: 'liaison',
      terminal: 'bash',
      commande: LIAISON,
      placeholder: 'Les trois valeurs et la taille, sans puis avec virtual',
      sortie: '21 0 0\nsizeof(Capteur) = 1\n21 21 21\nsizeof(Capteur) = 8',
      surligner: ['21 0 0', '21 21 21', 'sizeof(Capteur) = 8'],
      explication: `Sur l'objet lui-même, le type est connu et c'est toujours la version de \`Thermometre\`. Par le pointeur et la référence, sans \`virtual\`, le compilateur ne voit qu'un \`Capteur\` et appelle \`Capteur::mesure\`${N}: 0. Avec \`virtual\`, l'appel cherche la version de l'objet réel${N}: 21 partout. La taille trahit le mécanisme. Une classe sans attribut occupe un octet${N}; dès qu'elle a une fonction virtuelle, chaque objet porte un pointeur caché vers une table des fonctions virtuelles de sa classe, que l'appel consulte à l'exécution. Ce pointeur et ces 8 octets sont la façon de faire de g++ sur le banc, pas une règle du langage${N}; seul le principe compte. Une redéfinition dans la dérivée est virtuelle elle aussi, avec ou sans le mot-clé${N}: l'écrire quand même rend le code plus lisible. Le mot \`override\` qu'on lit ailleurs est du C++11, donc interdit ici.`,
      verif: { commande: LIAISON, attendu: '(?<![\\s\\S])21 0 0\\nsizeof\\(Capteur\\) = 1\\n21 21 21\\nsizeof\\(Capteur\\) = 8\\s*(?![\\s\\S])' },
    },
    { type: 'titre', id: 'slicing', texte: 'Par valeur, la dérivée est tranchée' },
    {
      type: 'texte',
      texte: `La liaison dynamique ne passe que par un pointeur ou une référence. Ici, \`mesure\` est virtuelle. Le même \`Thermometre\` est donné à une fonction qui prend un \`Capteur\` **par valeur**, puis à une fonction qui prend un \`Capteur const &\`, et enfin copié dans une variable \`Capteur\`.`,
    },
    {
      type: 'prediction',
      id: 'tranche',
      terminal: 'bash',
      commande: TRANCHE,
      placeholder: 'Trois lignes, trois valeurs',
      sortie: 'par valeur : 0\npar reference : 21\ncopie : 0',
      surligner: ['par valeur : 0', 'copie : 0'],
      explication: `Le paramètre par valeur et la variable \`copie\` sont de **vrais** objets \`Capteur\`, construits par copie à partir du \`Capteur\` contenu dans le thermomètre${N}: la partie \`Thermometre\` est laissée de côté. C'est le **slicing**. L'objet obtenu est un \`Capteur\` à part entière, et \`virtual\` appelle donc, correctement, la version de \`Capteur\`. Rien ne prévient, ni à la compilation ni à l'exécution. La référence, elle, désigne le thermomètre d'origine. Un tableau de \`Capteur\` rempli à partir de thermomètres subit le même sort, case par case${N}; un tableau de \`Capteur *\` garde chaque objet entier. Que faut-il alors pour qu'une fonction qui reçoit «${N}un capteur${N}» travaille sur le bon${N}?`,
      verif: { commande: TRANCHE, attendu: '(?<![\\s\\S])par valeur : 0\\npar reference : 21\\ncopie : 0\\s*(?![\\s\\S])' },
    },
    { type: 'titre', id: 'destructeur', texte: 'Le destructeur de la base' },
    {
      type: 'texte',
      texte: `Un objet dérivé créé par \`new\` et rangé dans un pointeur de base finit par un \`delete\` sur ce pointeur. Le destructeur est une fonction comme les autres${N}: s'il n'est pas virtuel, \`delete\` appelle celui du type du pointeur. \`Journal\` hérite de \`Sortie\` et alloue 64 octets, qu'elle libère dans son destructeur. Le programme est compilé avec \`-g\`, puis lancé sous valgrind${N}; seuls les messages des destructeurs et la ligne des fuites sont gardés.`,
    },
    {
      type: 'prediction',
      id: 'fuite',
      terminal: 'bash',
      commande: DTOR,
      placeholder: 'La compilation, les destructeurs appelés, la fuite',
      sortie: 'compile sans avertissement\n~Sortie\ndefinitely lost: 64 bytes in 1 blocks',
      surligner: ['compile sans avertissement', 'definitely lost: 64 bytes in 1 blocks'],
      explication: `Seul \`~Sortie\` s'affiche${N}: le destructeur de \`Journal\` n'a jamais tourné, et ses 64 octets sont perdus. Pour le standard, ce \`delete\` est un comportement indéfini${N}; en pratique, c'est une fuite que seul valgrind montre. Et \`-Wall -Wextra -Werror\` n'ont rien dit. La règle de la FAQ isocpp, à la question «${N}When should my destructor be virtual?${N}»${N}: «${N}make your destructor virtual if your class has any virtual functions${N}». Une classe faite pour être dérivée, et manipulée par un pointeur de base, a besoin d'un destructeur virtuel.`,
      verif: { commande: DTOR, attendu: '(?<![\\s\\S])compile sans avertissement\\n~Sortie\\ndefinitely lost: 64 bytes in 1 blocks\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Pourquoi le compilateur s'est-il tu${N}? \`Sortie\` n'avait aucune fonction virtuelle${N}: rien ne lui disait qu'elle servirait de base polymorphe. La première compilation ajoute, avec \`-DPOLY\`, une fonction virtuelle \`ecrire\` à \`Sortie\`, sans toucher au destructeur. La seconde ajoute aussi \`-DVIRTUEL\`, qui rend le destructeur virtuel, et relance valgrind.`,
    },
    {
      type: 'prediction',
      id: 'virtuel',
      terminal: 'bash',
      commande: DTOR_VIRT,
      placeholder: "L'erreur de la première compilation, puis les destructeurs et le bilan de valgrind",
      sortie: "error: deleting object of polymorphic class type 'Sortie' which has non-virtual destructor might cause undefined behavior\n~Journal\n~Sortie\nAll heap blocks were freed -- no leaks are possible",
      surligner: ['polymorphic class type', '~Journal\n~Sortie'],
      explication: `Dès que la base a une fonction virtuelle, g++ repère le \`delete\` dangereux. Le [manuel de GCC](https://gcc.gnu.org/onlinedocs/gcc-11.4.0/gcc/C_002b_002b-Dialect-Options.html) décrit \`-Wdelete-non-virtual-dtor\` ainsi${N}: «${N}Warn when delete is used to destroy an instance of a class that has virtual functions and non-virtual destructor.${N}» Il ajoute «${N}This warning is enabled by -Wall${N}», et \`-Werror\` en fait une erreur. Avec le destructeur virtuel, \`delete\` part du type réel${N}: \`~Journal\`, puis \`~Sortie\`, dans l'ordre inverse de la construction vu à la page précédente, et plus rien ne fuit. Le compilateur ne protège donc que la base déjà polymorphe${N}: pour l'autre cas, seuls ton destructeur virtuel et valgrind te protègent.`,
      verif: { commande: DTOR_VIRT, attendu: "(?<![\\s\\S])error: deleting object of polymorphic class type 'Sortie' which has non-virtual destructor might cause undefined behavior\\s*\\n~Journal\\n~Sortie\\nAll heap blocks were freed -- no leaks are possible\\s*(?![\\s\\S])" },
    },
    { type: 'titre', id: 'abstraite', texte: 'Une fonction = 0, une classe abstraite' },
    {
      type: 'texte',
      texte: `Certaines bases n'ont pas de version sensée à proposer${N}: que mesure un capteur qui n'est rien de précis${N}? Écrire \`= 0\` à la fin de la déclaration rend la fonction **virtuelle pure**${N}: la base n'en donne pas de définition, chaque dérivée devra fournir la sienne. Une classe qui contient au moins une fonction virtuelle pure est **abstraite**${N}: on ne peut créer aucun objet de ce type, seulement des pointeurs et des références. La première compilation montre qu'un \`Thermometre\` reste utilisable par un \`Capteur &\`. \`-DDIRECT\` ajoute une variable \`Capteur x;\`${N}; \`-DOUBLI\` retire la définition de \`mesure\` dans \`Thermometre\`. Ces deux dernières compilations sont des démonstrations d'erreur.`,
    },
    {
      type: 'prediction',
      id: 'pure',
      terminal: 'bash',
      commande: ABSTRAITE,
      placeholder: 'La valeur, puis ce que dit le compilateur dans chaque cas',
      sortie: "21\nerror: cannot declare variable 'x' to be of abstract type 'Capteur'\nnote: because the following virtual functions are pure within 'Capteur':\nnote: 'virtual int Capteur::mesure() const'\nerror: cannot declare variable 't' to be of abstract type 'Thermometre'",
      surligner: ["abstract type 'Capteur'", "abstract type 'Thermometre'"],
      explication: `\`Capteur x;\` est refusé, et la \`note\` liste les fonctions pures responsables. Le second refus est le moins attendu${N}: une dérivée qui ne définit pas **toutes** les fonctions pures dont elle hérite est abstraite à son tour, et c'est la ligne \`Thermometre t;\` qui casse. Une classe abstraite garde pourtant ses constructeurs, ses attributs et ses autres fonctions${N}: le constructeur de la base est appelé à chaque création d'une dérivée. Ce qu'interdit l'abstraction, c'est l'objet seul. La page [Abstract class](https://en.cppreference.com/w/cpp/language/abstract_class) de cppreference donne les règles complètes.`,
      verif: { commande: ABSTRAITE, attendu: "(?<![\\s\\S])21\\nerror: cannot declare variable 'x' to be of abstract type 'Capteur'\\s*\\nnote: because the following virtual functions are pure within 'Capteur':\\s*\\nnote: 'virtual int Capteur::mesure\\(\\) const'\\s*\\nerror: cannot declare variable 't' to be of abstract type 'Thermometre'\\s*(?![\\s\\S])" },
    },
    { type: 'titre', id: 'interface', texte: 'Une interface' },
    {
      type: 'texte',
      texte: `Le C++ n'a pas de mot-clé \`interface\`. Le sujet du module 04 le dit${N}: «${N}Interfaces don’t exist in C++98 (not even in C++20). However, pure abstract classes are commonly called interfaces.${N}» Une interface est donc une classe sans attribut, dont toutes les fonctions sont virtuelles pures, plus un destructeur virtuel. Elle décrit **ce qu'on peut demander** à un objet, sans rien dire de la façon de le faire. \`Sortie\` ne déclare que \`ecrire\`${N}; \`Console\` affiche chaque ligne, \`Compteur\` se contente de les compter. La fonction \`rapport\` ne connaît que \`Sortie &\`.`,
    },
    {
      type: 'prediction',
      id: 'sortie',
      terminal: 'bash',
      commande: INTERFACE,
      placeholder: 'Ce que produit rapport avec chaque objet, puis la taille de Sortie',
      sortie: '[console] debut\n[console] fin\ncompteur : 2 lignes\nsizeof(Sortie) = 8',
      surligner: ['compteur : 2 lignes', 'sizeof(Sortie) = 8'],
      explication: `\`rapport\` a été écrite une fois et sert aux deux classes, sans savoir laquelle elle reçoit${N}; une troisième classe qui écrirait dans un fichier s'y brancherait sans changer une ligne de \`rapport\`. L'objet \`Sortie\` ne contient que le pointeur caché des fonctions virtuelles, puisqu'il n'a aucun attribut. Une classe peut hériter de plusieurs interfaces à la fois${N}: comme elles n'ont pas d'attributs, aucun attribut n'est dupliqué. Mais si deux d'entre elles héritent d'une même interface de base, le diamant de la page précédente revient${N}: ce sous-objet existe en double, et la conversion vers lui devient ambiguë. Les programmes de cette page tiennent dans un seul fichier, d'où les corps écrits dans les classes${N}; pour ce que les sujets autorisent dans un en-tête, et le cas particulier des interfaces du module 04, voir la [Vue d'ensemble](/comprendre/cpp/vue-ensemble).`,
      verif: { commande: INTERFACE, attendu: '(?<![\\s\\S])\\[console\\] debut\\n\\[console\\] fin\\ncompteur : 2 lignes\\nsizeof\\(Sortie\\) = 8\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Une classe qui possède un objet par un pointeur de base, par exemple un \`Sortie *\`, doit le copier en profondeur (page [Forme canonique et opérateurs](/comprendre/cpp/forme-canonique-et-operateurs)). Mais quel \`new\` écrire, quand le type réel n'est connu qu'à l'exécution et que \`Sortie\` est abstraite${N}? Un constructeur ne peut pas être virtuel. Demande-toi aussi qui, dans ton programme, doit libérer chaque objet.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'pendant-construction', texte: 'Une fonction virtuelle dans un constructeur' },
    {
      type: 'texte',
      texte: `\`nom\` est virtuelle. Le constructeur et le destructeur de \`Capteur\` l'appellent, ceux de \`Thermometre\` aussi, et \`presenter\`, une fonction ordinaire de \`Capteur\`, l'appelle à son tour. Avant de lancer, écris les cinq lignes.`,
    },
    {
      type: 'prediction',
      id: 'appel',
      terminal: 'bash',
      commande: APPEL,
      placeholder: 'Quel nom à chaque ligne',
      sortie: 'Capteur() : capteur\nThermometre() : thermometre\npresenter() : thermometre\n~Thermometre() : thermometre\n~Capteur() : capteur',
      surligner: ['Capteur() : capteur', '~Capteur() : capteur'],
      explication: `Pendant le constructeur de \`Capteur\`, la partie \`Thermometre\` n'existe pas encore${N}: l'objet est, pour l'instant, un \`Capteur\`, et l'appel virtuel s'arrête à sa version. Même chose dans le destructeur de \`Capteur\`, où la partie \`Thermometre\` est déjà détruite. Entre les deux, \`presenter\`, bien que définie dans la base, trouve la version de l'objet réel. Une base ne peut donc pas compter sur une dérivée pendant sa propre construction.`,
      verif: { commande: APPEL, attendu: '(?<![\\s\\S])Capteur\\(\\) : capteur\\nThermometre\\(\\) : thermometre\\npresenter\\(\\) : thermometre\\n~Thermometre\\(\\) : thermometre\\n~Capteur\\(\\) : capteur\\s*(?![\\s\\S])' },
    },
    { type: 'titre', id: 'signature', texte: 'Une signature presque identique' },
    {
      type: 'texte',
      texte: `Reprends \`tranche.cpp\` et retire le \`const\` de \`mesure\` dans \`Thermometre\` seulement. Que vaut maintenant la ligne \`par reference\`${N}? La fonction de la dérivée redéfinit-elle encore celle de la base, ou en cache-t-elle simplement le nom${N}? Compile ensuite avec \`-Woverloaded-virtual\`, qui n'est pas dans \`-Wall\` en g++ 11${N}: que signale-t-il${N}? Fais enfin la même expérience avec \`abstraite.cpp\`, où \`mesure\` est pure.`,
    },
  ],
  verifie: [
    {
      question: `\`mesure\` n'est pas virtuelle. Un \`Capteur *\` désigne un \`Thermometre\` qui la redéfinit. Quelle version l'appel \`p->mesure()\` exécute-t-il${N}?`,
      options: [`Celle de \`Thermometre\``, `Celle de \`Capteur\``, `Le compilateur refuse l'appel`],
      bonne: 1,
      explication: `Sans \`virtual\`, le choix se fait à la compilation, d'après le type du pointeur. Au banc${N}: \`21 0 0\`.`,
      revoir: 'virtual',
    },
    {
      question: `\`mesure\` est virtuelle. Une fonction prend un \`Capteur\` **par valeur** et reçoit un \`Thermometre\`. Quelle version s'exécute dans la fonction${N}?`,
      options: [`Celle de \`Thermometre\`, puisque \`mesure\` est virtuelle`, `Celle de \`Capteur\`, car le paramètre est une copie de la seule partie \`Capteur\``, `Aucune, la compilation échoue`],
      bonne: 1,
      explication: `C'est le slicing${N}: le paramètre est un vrai \`Capteur\`, et \`virtual\` appelle correctement sa version. Par référence ou par pointeur, l'objet d'origine est gardé.`,
      revoir: 'slicing',
    },
    {
      question: `Le destructeur de la base n'est pas virtuel, et la base n'a aucune autre fonction virtuelle. Que se passe-t-il au \`delete\` d'une dérivée par un pointeur de base, compilé avec \`-Wall -Wextra -Werror\`${N}?`,
      options: [`La compilation échoue`, `Les deux destructeurs sont appelés`, `En pratique, seul celui de la base est appelé, sans aucun avertissement`],
      bonne: 2,
      explication: `g++ ne prévient que si la base a déjà une fonction virtuelle. Ici, il se tait${N}; valgrind montre la fuite de ce que la dérivée devait libérer. Pour le standard, ce \`delete\` est un comportement indéfini${N}: ce que montre g++ n'est pas une règle.`,
      revoir: 'destructeur',
    },
    {
      question: `\`Capteur\` déclare \`virtual int mesure() const = 0;\`. Laquelle de ces lignes compile${N}?`,
      options: [`\`Capteur c;\``, `\`Capteur *p = new Capteur;\``, `\`Capteur &r = t;\`, où \`t\` est un objet d'une dérivée qui définit \`mesure\``],
      bonne: 2,
      explication: `Une classe abstraite ne peut pas être instanciée, ni sur la pile ni par \`new\`. Une référence ou un pointeur vers une dérivée concrète est permis.`,
      revoir: 'abstraite',
    },
    {
      question: `En C++98, qu'appelle-t-on une interface${N}?`,
      options: [`Une classe déclarée avec le mot-clé \`interface\``, `Une classe sans attribut, dont les fonctions sont toutes virtuelles pures, avec un destructeur virtuel`, `Toute classe qui a au moins une fonction virtuelle`],
      bonne: 1,
      explication: `Le mot-clé n'existe pas. Le sujet du module 04${N}: «${N}pure abstract classes are commonly called interfaces${N}».`,
      revoir: 'interface',
    },
  ],
  defi: `Le correcteur te demande de retirer \`virtual\` du destructeur de ta classe de base, de relancer ton programme sous valgrind, d'expliquer chaque ligne qui change, puis de remettre le mot-clé. Autre demande possible${N}: passer par valeur un objet que tu passes par référence, et prédire ce qu'affiche ton programme avant de le lancer. Fais-le sans IA, et chronomètre-toi.`,
  precedent: { slug: 'heritage', titre: 'Héritage' },
  suivant: { slug: 'exceptions', titre: 'Exceptions' },
}
