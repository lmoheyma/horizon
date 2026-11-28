// Page « Héritage » : matiere dans docs/ressources/cpp-carte.md, concept 5 et annexe A (ordre, diamant) ; sorties du banc amd64 (g++ 11.4), rejouees par npm run docs:verifier.
// Anti-corrige (carte 5.B.1 a 5.B.3) : jouets neutres, messages = nom du constructeur ; une derivee ne fait que LIRE un attribut `protected` ; diamant non relie au module 03,
// constructeur de la base commune laisse en question, sans `using`, sans acces qualifie `Base::attribut`, sans fonction qui affiche deux noms ; `-Wshadow` sur un parametre, dans une seule classe.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const BASES = `#include <iostream>

class Moteur
{
public:
	Moteur() { std::cout << "  Moteur()" << std::endl; }
	~Moteur() { std::cout << "  ~Moteur()" << std::endl; }
};

class Vehicule
{
public:
	Vehicule() { std::cout << "  Vehicule()" << std::endl; }
	~Vehicule() { std::cout << "  ~Vehicule()" << std::endl; }
};
`

const ORDRE = `cd "$(mktemp -d)" && cat > ordre.cpp <<'EOF'
${BASES}
class Camion : public Vehicule
{
	Moteur	_moteur;
public:
	Camion() { std::cout << "  Camion()" << std::endl; }
	~Camion() { std::cout << "  ~Camion()" << std::endl; }
};

int	main()
{
	std::cout << "Camion *p = new Camion;" << std::endl;
	Camion	*p = new Camion;
	std::cout << "delete p;" << std::endl;
	delete p;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 ordre.cpp && ./a.out`

const PROTEGE = `cd "$(mktemp -d)" && cat > protege.cpp <<'EOF'
#include <iostream>

class Vehicule
{
protected:
	int	_roues;
public:
	Vehicule() : _roues(4) {}
};

class Camion : public Vehicule
{
public:
	int	essieux() const { return (_roues / 2); }
};

int	main()
{
	Camion	c;

	std::cout << c.essieux() << std::endl;
#ifdef DEHORS
	std::cout << c._roues << std::endl;
#endif
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 protege.cpp && ./a.out
c++ -Wall -Wextra -Werror -std=c++98 -DDEHORS protege.cpp 2>&1 | grep -oE "error: [^[]*" | head -1`

const REDEF = `cd "$(mktemp -d)" && cat > redef.cpp <<'EOF'
#include <iostream>

class Vehicule
{
public:
	void	decrire() const { std::cout << "un vehicule" << std::endl; }
	void	decrire(int n) const { std::cout << n << " vehicules" << std::endl; }
};

class Camion : public Vehicule
{
public:
	void	decrire() const { std::cout << "un camion" << std::endl; }
};

int	main()
{
	Camion		c;
	Vehicule	&r = c;

	c.decrire();
	r.decrire();
	r.decrire(2);
#ifdef MASQUE
	c.decrire(2);
#endif
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 redef.cpp && ./a.out
c++ -Wall -Wextra -Werror -std=c++98 -DMASQUE redef.cpp 2>&1 | grep -oE "error: [^[]*" | head -1`

const SHADOW = `cd "$(mktemp -d)" && cat > radio.cpp <<'EOF'
#include <iostream>

class Radio
{
	int	volume;
public:
	Radio() : volume(3) {}
	void	regler(int volume) { volume = volume; }
	int		lire() const { return (volume); }
};

int	main()
{
	Radio	r;

	r.regler(8);
	std::cout << "volume " << r.lire() << std::endl;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 radio.cpp && ./a.out
c++ -Wall -Wextra -Werror -std=c++98 -Wshadow radio.cpp 2>&1 | grep -oE "error: declaration of '[a-z]+' shadows a member of '[A-Za-z]+'" | uniq`

const DIAMANT_SRC = `cd "$(mktemp -d)" && cat > diamant.cpp <<'EOF'
#include <iostream>

#ifdef VIRT
# define V virtual
#else
# define V
#endif

class Appareil
{
public:
	int	serie;
	Appareil() : serie(0) { std::cout << "Appareil()" << std::endl; }
};

class Scanner : public V Appareil
{
public:
	Scanner() { std::cout << "Scanner()" << std::endl; }
};

class Imprimante : public V Appareil
{
public:
	Imprimante() { std::cout << "Imprimante()" << std::endl; }
};

class Multifonction : public Scanner, public Imprimante
{
public:
	Multifonction() { std::cout << "Multifonction()" << std::endl; }
};

int	main()
{
	Multifonction	m;

#ifdef AMBIGU
	m.serie = 1;
#endif
	std::cout << "sizeof = " << sizeof(m) << std::endl;
	return (0);
}
EOF`

const DIAMANT = `${DIAMANT_SRC}
c++ -Wall -Wextra -Werror -std=c++98 diamant.cpp && ./a.out
c++ -Wall -Wextra -Werror -std=c++98 -DAMBIGU diamant.cpp 2>&1 | grep -oE "error: [^[]*" | head -1`

const VIRTUEL = `${DIAMANT_SRC}
c++ -Wall -Wextra -Werror -std=c++98 -DVIRT diamant.cpp && ./a.out
c++ -Wall -Wextra -Werror -std=c++98 -DVIRT -DAMBIGU diamant.cpp && echo "m.serie = 1; compile"`

const ETAGE = `cd "$(mktemp -d)" && cat > etage.cpp <<'EOF'
${BASES}
class Utilitaire : public Vehicule
{
	Moteur	_moteur;
public:
	Utilitaire() { std::cout << "  Utilitaire()" << std::endl; }
	~Utilitaire() { std::cout << "  ~Utilitaire()" << std::endl; }
};

class Camion : public Utilitaire
{
public:
	Camion() { std::cout << "  Camion()" << std::endl; }
	~Camion() { std::cout << "  ~Camion()" << std::endl; }
};

int	main()
{
	std::cout << "debut du bloc" << std::endl;
	{
		Camion	c;
	}
	std::cout << "fin du bloc" << std::endl;
	return (0);
}
EOF
c++ -Wall -Wextra -Werror -std=c++98 etage.cpp && ./a.out`

export const heritage: DocsPage = {
  projet: 'cpp',
  slug: 'heritage',
  titre: 'Héritage',
  intro: `Après cette page, tu sauras dans quel ordre se construisent et se détruisent la base, les attributs et la classe dérivée, ce que \`protected\` ouvre et à qui, pourquoi une fonction redéfinie dans une dérivée cache toutes celles de même nom dans la base, ce que \`-Wshadow\` signale, et combien de sous-objets de base contient une classe qui hérite deux fois de la même classe, avec et sans héritage \`virtual\`.`,
  duree: '30 min avec les tests',
  prerequis: { slug: 'forme-canonique-et-operateurs', titre: 'Forme canonique et opérateurs' },
  mans: ['man g++'],
  comprendre: [
    { type: 'titre', id: 'est-un', texte: 'Une classe qui en prolonge une autre' },
    {
      type: 'texte',
      texte: `Le module 03 s'intitule simplement «${N}Inheritance${N}». \`class Camion : public Vehicule\` déclare qu'un \`Camion\` **est un** \`Vehicule\`${N}: il en reçoit tous les attributs et toutes les fonctions membres, et y ajoute les siens. Un \`Camion\` peut donc être passé partout où l'on attend un \`Vehicule &\`. Le mot \`public\` devant la base compte${N}: c'est lui qui garde publics, pour le reste du programme, les membres publics hérités. Sans lui, une \`class\` hérite en \`private\`, ce que les modules ne demandent jamais. Un objet \`Camion\` contient, en mémoire, un **sous-objet** \`Vehicule\` complet, en plus des attributs propres à \`Camion\`.`,
    },

    { type: 'titre', id: 'ordre', texte: 'Qui naît en premier' },
    {
      type: 'texte',
      texte: `Construire un \`Camion\`, c'est d'abord construire le \`Vehicule\` qu'il contient, puis ses attributs, puis exécuter le corps de son propre constructeur. Le sujet du module 03 demande que cet enchaînement se voie dans tes tests, et pose la question à propos de la destruction${N}: «${N}Destruction occurs in reverse order. Why?${N}» Dans le programme, chaque constructeur et chaque destructeur affiche son nom. \`Camion\` hérite de \`Vehicule\` et possède un attribut \`Moteur\`. L'objet est créé sur le tas, pour que sa destruction ait lieu à une ligne précise.`,
    },
    {
      type: 'prediction',
      id: 'camion',
      terminal: 'bash',
      commande: ORDRE,
      placeholder: 'Les trois lignes sous new, puis les trois sous delete',
      sortie: 'Camion *p = new Camion;\n  Vehicule()\n  Moteur()\n  Camion()\ndelete p;\n  ~Camion()\n  ~Moteur()\n  ~Vehicule()',
      surligner: ['  Vehicule()\n  Moteur()\n  Camion()', '  ~Camion()\n  ~Moteur()\n  ~Vehicule()'],
      explication: `La base d'abord, puis les attributs dans l'ordre de leur déclaration, puis le corps du constructeur de \`Camion\`. Quand ce corps s'exécute, tout ce dont il peut se servir est déjà prêt. La destruction suit l'ordre exactement inverse${N}: le destructeur de \`Camion\` peut encore utiliser son moteur et sa partie \`Vehicule\`, qui ne disparaissent qu'après lui. Détruire la base en premier laisserait la dérivée s'appuyer, le temps de son destructeur, sur un objet déjà détruit. Si un constructeur de la base attend des arguments, c'est la **liste d'initialisation** du constructeur de la dérivée qui les lui passe, en nommant la base${N}; sans rien écrire, le compilateur appelle le constructeur par défaut de la base.`,
      verif: { commande: ORDRE, attendu: '(?<![\\s\\S])Camion \\*p = new Camion;\\n  Vehicule\\(\\)\\n  Moteur\\(\\)\\n  Camion\\(\\)\\ndelete p;\\n  ~Camion\\(\\)\\n  ~Moteur\\(\\)\\n  ~Vehicule\\(\\)\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'protected', texte: 'Le niveau protected' },
    {
      type: 'texte',
      texte: `Un membre \`private\` de \`Vehicule\` existe bien dans un \`Camion\`, mais le code de \`Camion\` ne peut pas le nommer${N}: seules les fonctions de \`Vehicule\` y ont accès. \`protected\` est le niveau intermédiaire${N}: le membre reste caché du reste du programme, mais les classes dérivées peuvent s'en servir. Ici, \`_roues\` est \`protected\`, et \`Camion\` le lit dans sa fonction \`essieux\`. La seconde compilation ajoute, avec \`-DDEHORS\`, une ligne de \`main\` qui lit l'attribut directement${N}: c'est une démonstration d'erreur.`,
    },
    {
      type: 'prediction',
      id: 'protege',
      terminal: 'bash',
      commande: PROTEGE,
      placeholder: "Ce qu'affiche le programme, puis l'erreur de la seconde compilation",
      sortie: "2\nerror: 'int Vehicule::_roues' is protected within this context",
      surligner: ['is protected within this context'],
      explication: `La fonction membre de la dérivée a lu \`_roues\` sans difficulté${N}: 4 roues, 2 essieux. \`main\`, qui n'est ni \`Vehicule\` ni une dérivée, est refusé à la compilation. Pour \`main\`, \`protected\` se comporte exactement comme \`private\`. Le choix entre les deux est une question de conception${N}: \`protected\` permet aux dérivées de travailler directement sur l'état de la base, au prix d'un couplage plus fort, puisque toute dérivée peut alors modifier cet état. Qu'est-ce qui, dans ta hiérarchie, a réellement besoin d'y toucher${N}?`,
      verif: { commande: PROTEGE, attendu: "(?<![\\s\\S])2\\nerror: 'int Vehicule::_roues' is protected within this context\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'redefinition', texte: 'Redéfinir, et cacher sans le vouloir' },
    {
      type: 'texte',
      texte: `Une dérivée peut écrire une fonction qui porte le nom et la signature d'une fonction de la base${N}: on dit qu'elle la **redéfinit**. \`Vehicule\` a deux fonctions \`decrire\`, l'une sans paramètre, l'autre avec un \`int\`${N}; \`Camion\` redéfinit seulement la première. \`main\` appelle \`decrire\` sur le camion, puis à travers une référence \`Vehicule &\` vers ce même camion. La seconde compilation, avec \`-DMASQUE\`, ajoute \`c.decrire(2);\`${N}: autre démonstration d'erreur.`,
    },
    {
      type: 'prediction',
      id: 'redef',
      terminal: 'bash',
      commande: REDEF,
      placeholder: 'Les trois lignes, puis ce que dit le compilateur de c.decrire(2)',
      sortie: "un camion\nun vehicule\n2 vehicules\nerror: no matching function for call to 'Camion::decrire(int)'",
      surligner: ['un vehicule', "no matching function for call to 'Camion::decrire(int)'"],
      explication: `Deux surprises. La première${N}: à travers la référence \`Vehicule &\`, c'est la version de \`Vehicule\` qui s'exécute, alors que l'objet est un camion. Sans le mot-clé \`virtual\`, le compilateur choisit la fonction d'après le type de l'expression, ici \`Vehicule\`, et non d'après l'objet réel${N}: c'est le sujet de la page suivante. La seconde${N}: \`c.decrire(2)\` ne compile pas, alors que \`Vehicule\` possède bien \`decrire(int)\`. Pour résoudre \`c.decrire\`, le compilateur cherche le nom \`decrire\` dans \`Camion\`, l'y trouve, et s'arrête là${N}: le nom déclaré dans la dérivée **masque** tous les \`decrire\` de la base, quelle que soit leur signature. La fonction de la base existe toujours, comme le montre l'appel par la référence. La page «${N}Derived classes${N}» de cppreference parle de ce masquage.`,
      verif: { commande: REDEF, attendu: "(?<![\\s\\S])un camion\\nun vehicule\\n2 vehicules\\nerror: no matching function for call to 'Camion::decrire\\(int\\)'\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'wshadow', texte: 'Un nom qui en cache un autre' },
    {
      type: 'texte',
      texte: `Le masquage ne concerne pas que l'héritage. Un paramètre ou une variable locale qui porte le nom d'un attribut le cache dans tout le corps de la fonction${N}: le nom désigne alors la variable la plus proche. Le sujet du module 03 pose une question à ce propos${N}: «${N}Do you know the -Wshadow and -Wno-shadow compiler flags?${N}» \`-Wshadow\` n'est pas compris dans \`-Wall -Wextra\`${N}; le [manuel de GCC](https://gcc.gnu.org/onlinedocs/gcc-11.4.0/gcc/Warning-Options.html) le décrit comme l'avertissement donné «${N}whenever a local variable or type declaration shadows another variable, parameter, type, class member (in C++)${N}». La fonction \`regler\` de \`Radio\` reçoit un paramètre nommé comme l'attribut. Le programme est compilé deux fois, sans puis avec \`-Wshadow\`.`,
    },
    {
      type: 'prediction',
      id: 'radio',
      terminal: 'bash',
      commande: SHADOW,
      placeholder: 'Le volume affiché, puis ce que signale -Wshadow',
      sortie: "volume 3\nerror: declaration of 'volume' shadows a member of 'Radio'",
      surligner: ['volume 3', "shadows a member of 'Radio'"],
      explication: `\`volume = volume;\` affecte le paramètre à lui-même${N}: l'attribut n'est jamais touché, et le volume reste à 3. \`-Wall -Wextra\` ne disent rien, le programme compile et se trompe en silence. Avec \`-Wshadow\` (et \`-Werror\`), la même ligne devient une erreur qui nomme l'attribut caché. \`-Wno-shadow\` fait l'inverse${N}: il coupe l'avertissement. Dans une liste d'initialisation, \`volume(volume)\` fonctionne, parce que ce qui est hors des parenthèses ne peut être qu'un attribut${N}; \`-Wshadow\` le signale pourtant aussi, puisque le paramètre cache l'attribut dans le corps du constructeur. Ajoute \`-Wshadow\` à la compilation de tes propres exercices et regarde ce qu'il trouve.`,
      verif: { commande: SHADOW, attendu: "(?<![\\s\\S])volume 3\\nerror: declaration of 'volume' shadows a member of 'Radio'\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'diamant', texte: 'Le diamant' },
    {
      type: 'texte',
      texte: `Une classe peut hériter de plusieurs bases. \`Scanner\` et \`Imprimante\` héritent toutes deux d'\`Appareil\`, qui a un attribut public \`serie\`${N}; \`Multifonction\` hérite des deux. Dessinée, la hiérarchie a la forme d'un losange, d'où son nom, le diamant. La question est simple${N}: combien de \`Appareil\` un \`Multifonction\` contient-il${N}? La seconde compilation ajoute, avec \`-DAMBIGU\`, la ligne \`m.serie = 1;\`.`,
    },
    {
      type: 'prediction',
      id: 'losange',
      terminal: 'bash',
      commande: DIAMANT,
      placeholder: "Les messages des constructeurs, la taille, puis l'erreur",
      sortie: "Appareil()\nScanner()\nAppareil()\nImprimante()\nMultifonction()\nsizeof = 8\nerror: request for member 'serie' is ambiguous",
      surligner: ['Appareil()\nScanner()\nAppareil()', "request for member 'serie' is ambiguous"],
      explication: `Deux. Chaque base directe est construite avec sa propre base, dans l'ordre où elles sont listées après les deux-points${N}: \`Appareil\` puis \`Scanner\`, \`Appareil\` puis \`Imprimante\`, enfin le corps de \`Multifonction\`. L'objet contient deux \`int serie\`, d'où les 8 octets. \`m.serie\` est alors ambigu${N}: le compilateur ne sait pas de quel sous-objet il s'agit, et refuse de choisir.`,
      verif: { commande: DIAMANT, attendu: "(?<![\\s\\S])Appareil\\(\\)\\nScanner\\(\\)\\nAppareil\\(\\)\\nImprimante\\(\\)\\nMultifonction\\(\\)\\nsizeof = 8\\nerror: request for member 'serie' is ambiguous\\s*(?![\\s\\S])" },
    },
    {
      type: 'texte',
      texte: `L'**héritage virtuel** répond à ce cas${N}: \`class Scanner : public virtual Appareil\`, et de même pour \`Imprimante\`, déclare que la base \`Appareil\` doit être partagée avec toute autre classe qui en hérite aussi virtuellement. Le même programme, compilé avec \`-DVIRT\`, ajoute \`virtual\` aux deux héritages, et rien d'autre.`,
    },
    {
      type: 'prediction',
      id: 'virtuel',
      terminal: 'bash',
      commande: VIRTUEL,
      placeholder: 'Combien de Appareil() cette fois, et la taille',
      sortie: 'Appareil()\nScanner()\nImprimante()\nMultifonction()\nsizeof = 24\nm.serie = 1; compile',
      surligner: ['Appareil()\nScanner()\nImprimante()', 'sizeof = 24'],
      explication: `Un seul \`Appareil\`, construit en premier, et \`m.serie\` n'est plus ambigu. Une base virtuelle est construite une seule fois, avant les autres bases. La taille, elle, a triplé, alors qu'il y a un \`int\` de moins. Le partage a un coût${N}: pour retrouver la base commune, qui n'est plus à une place fixe, chaque sous-objet \`Scanner\` et \`Imprimante\` porte un pointeur caché. Ces 24 octets sont propres au compilateur et à l'architecture du banc${N}; seul le sens de la variation compte. Le \`virtual\` se place sur les classes du milieu, celles qui héritent de la base commune, et pas sur \`Multifonction\`. La FAQ isocpp consacre une section au «${N}dreaded diamond${N}», dans [Inheritance — multiple and virtual inheritance](https://isocpp.org/wiki/faq/multiple-inheritance).`,
      verif: { commande: VIRTUEL, attendu: "(?<![\\s\\S])Appareil\\(\\)\\nScanner\\(\\)\\nImprimante\\(\\)\\nMultifonction\\(\\)\\nsizeof = 24\\nm\\.serie = 1; compile\\s*(?![\\s\\S])" },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Partager la base ne règle pas tout. Que devient l'appel au constructeur d'\`Appareil\` quand chacune des deux classes du milieu en écrit un${N}? Pose-toi cette question, et teste ta réponse, avant de concevoir une hiérarchie en losange.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'etage', texte: 'Un étage de plus' },
    {
      type: 'texte',
      texte: `Une classe \`Utilitaire\` s'intercale entre \`Vehicule\` et \`Camion\`, et c'est elle qui possède désormais le \`Moteur\`. Le camion est un objet local d'un bloc. Avant de lancer, écris les huit lignes affichées entre \`debut du bloc\` et \`fin du bloc\`.`,
    },
    {
      type: 'prediction',
      id: 'utilitaire',
      terminal: 'bash',
      commande: ETAGE,
      placeholder: 'Quatre constructions, quatre destructions',
      sortie: 'debut du bloc\n  Vehicule()\n  Moteur()\n  Utilitaire()\n  Camion()\n  ~Camion()\n  ~Utilitaire()\n  ~Moteur()\n  ~Vehicule()\nfin du bloc',
      surligner: ['  Vehicule()\n  Moteur()\n  Utilitaire()\n  Camion()'],
      explication: `La règle s'applique à chaque étage${N}: construire un \`Camion\`, c'est construire d'abord un \`Utilitaire\` complet, qui lui-même construit d'abord son \`Vehicule\`, puis son moteur, puis exécute son corps. Le \`Moteur\` naît donc après \`Vehicule\` et avant \`Camion\`, à l'étage de la classe qui le déclare. La destruction, à la fin du bloc, défait tout dans l'ordre inverse.`,
      verif: { commande: ETAGE, attendu: '(?<![\\s\\S])debut du bloc\\n  Vehicule\\(\\)\\n  Moteur\\(\\)\\n  Utilitaire\\(\\)\\n  Camion\\(\\)\\n  ~Camion\\(\\)\\n  ~Utilitaire\\(\\)\\n  ~Moteur\\(\\)\\n  ~Vehicule\\(\\)\\nfin du bloc\\s*(?![\\s\\S])' },
    },
  ],
  verifie: [
    {
      question: `Dans quel ordre un objet d'une classe dérivée, qui a un attribut objet, est-il construit${N}?`,
      options: [`La base, les attributs, puis le corps du constructeur de la dérivée`, `Le corps du constructeur de la dérivée, puis la base`, `Les attributs, puis la base, puis le corps`],
      bonne: 0,
      explication: `La base d'abord, puis les attributs dans l'ordre de leur déclaration, enfin le corps. La destruction suit l'ordre inverse${N}: la dérivée d'abord, la base en dernier.`,
      revoir: 'ordre',
    },
    {
      question: `Un attribut \`protected\` de la base est-il accessible depuis \`main\`${N}?`,
      options: [`Oui, comme un attribut public`, `Non, seulement depuis la base et ses dérivées`, `Oui, à condition de passer par un objet de la dérivée`],
      bonne: 1,
      explication: `Pour \`main\`, \`protected\` équivaut à \`private\`. Au banc${N}: «${N}is protected within this context${N}», même à travers un objet de la dérivée.`,
      revoir: 'protected',
    },
    {
      question: `La base a \`f()\` et \`f(int)\`${N}; la dérivée redéfinit seulement \`f()\`. \`d.f(2)\` sur un objet de la dérivée compile-t-il${N}?`,
      options: [`Oui, \`f(int)\` est hérité`, `Non, le \`f\` de la dérivée masque les deux \`f\` de la base`, `Oui, mais avec un avertissement`],
      bonne: 1,
      explication: `Le compilateur trouve le nom \`f\` dans la dérivée et s'arrête${N}: les deux versions de la base sont masquées, quelle que soit leur signature.`,
      revoir: 'redefinition',
    },
    {
      question: `Sans \`virtual\`, combien de sous-objets \`Appareil\` contient un \`Multifonction\` qui hérite de \`Scanner\` et d'\`Imprimante\`${N}?`,
      options: [`Un`, `Deux`, `Aucun`],
      bonne: 1,
      explication: `Un par chemin${N}: \`Appareil()\` s'affiche deux fois et \`m.serie\` est ambigu. Avec l'héritage virtuel sur les classes du milieu, il n'en reste qu'un.`,
      revoir: 'diamant',
    },
    {
      question: `Dans une fonction membre, un paramètre porte le nom d'un attribut. Que désigne ce nom dans le corps${N}?`,
      options: [`L'attribut`, `Le paramètre`, `Le compilateur refuse toujours ce code`],
      bonne: 1,
      explication: `Le paramètre cache l'attribut. Sans \`-Wshadow\`, rien ne le signale${N}: \`volume = volume;\` compile et ne fait rien d'utile.`,
      revoir: 'wshadow',
    },
  ],
  defi: `Le correcteur te demande d'ajouter une classe entre la base et l'une de tes dérivées, et d'annoncer, avant de lancer le programme, l'ordre exact des messages de construction et de destruction. Autre demande possible${N}: compiler ton exercice avec \`-Wshadow\` et corriger tout ce qu'il signale, en expliquant chaque cas. Fais-le sans IA, et chronomètre-toi.`,
  precedent: { slug: 'forme-canonique-et-operateurs', titre: 'Forme canonique et opérateurs' },
  suivant: { slug: 'polymorphisme', titre: 'Polymorphisme et classes abstraites' },
}
