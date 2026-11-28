# Modules C++ (CPP00 à CPP09) : carte pédagogique (matière pour Horizon)

> Règle de cette carte : on explique les **notions** du C++98 (classes, forme canonique, héritage, polymorphisme, exceptions, casts, templates, STL) sur des **classes jouets sans rapport avec les exercices** (`Thermometre`, `Vehicule`/`Velo`/`Train`, `Carnet`, `Etiquette`, `Trace`, `Minutes`, `Radio`, `Badge`, `Ticket`, `Appareil`…), d'une dizaine de lignes au plus. On ne donne **jamais** une classe d'exercice (`Contact`, `PhoneBook`, `Zombie`, `Weapon`, `Harl`, `Fixed`, `Point`, `ClapTrap` et ses dérivées, `Animal`/`Dog`/`Cat`/`Brain`, `AMateria`, `Character`, `Bureaucrat`, `Form`/`AForm`, `Intern`, `ScalarConverter`, `Serializer`, `Base`/`A`/`B`/`C`, `Array`, `Span`, `MutantStack`, `BitcoinExchange`, `RPN`, `PmergeMe`…), ni même son interface complète, ni une fonction demandée (`newZombie`, `zombieHorde`, `bsp`, `swap`/`min`/`max`, `iter`, `easyfind`, `identify`…). Aucune implémentation de Ford-Johnson, de conversion de scalaires, de calcul RPN, de recherche de date, ni de la classe à virgule fixe : la virgule fixe s'explique sur un nombre calculé à la main (concept 4). Bout à bout, les pages ne doivent rien redonner d'un exercice (§5.B.1).
>
> Légende des niveaux de preuve :
> - **[sujet]** : lu dans les PDF de l'intra fournis par l'auteur (versions en §1.0).
> - **[fiche]** : lu dans la copie publique des feuilles de correction (wormav/42_eval, captures de janvier à mars 2023, voir 2.1).
> - **[man]** : lu dans une documentation de référence : cppreference, isocpp FAQ, manuel GCC ou Valgrind (liens en §3).
> - **[testé]** : exécuté par moi dans le banc décrit ci-dessous.
> - **[déduit]** : mon raisonnement, pas de source directe.
> - **[à vérifier]** : non confirmé.
>
> Recherche faite le 2026-11-08.
>
> **Banc de test** : l'image existante `horizon-docs-verif-libft:22.04-amd64` (Dockerfile `scripts/verifier-docs-libft.Dockerfile` : Ubuntu 22.04, `build-essential valgrind libbsd-dev clang make binutils`) suffit. Elle contient `c++` = `g++` **11.4.0** (`x86_64-linux-gnu-g++-11`), `clang++` **14.0.0**, valgrind **3.18.1**, libstdc++ de GCC 11 [testé]. **Aucun Dockerfile propre au C++ n'est nécessaire** : `scripts/verifier-docs-cpp.Dockerfile` n'a pas été créé.
> - **amd64** (référence, émulé par Rosetta sur un Mac à puce Apple) : `docker run --rm --init --platform linux/amd64 -v "$PWD":/w -w /w horizon-docs-verif-libft:22.04-amd64 bash ./verif.sh` (Annexe A).
> - **arm64** : image `horizon-libft-verif:22.04` (même contenu, native aarch64), même script, pour repérer ce qui dépend de l'architecture. Écarts relevés : seulement l'ordre d'entrelacement stdout/stderr, les octets du programme à comportement indéfini `autoaff.cpp`, et les offsets dans les messages de l'éditeur de liens [testé].
> - Pas de passe macOS pour ce projet (le cluster est sous Linux, cartes libft et gnl ; §5.A.6).
>
> **Compilation du banc** : `c++ -Wall -Wextra -Werror -std=c++98` partout (variable `CXX` de `verif.sh`), sauf mention. Ce n'est **pas** la ligne du sujet mot pour mot (1.2) : le sujet impose `-Wall -Wextra -Werror` et dit que le code « should still compile if you add the flag -std=c++98 ». Le banc ajoute `-std=c++98` parce que, sans lui, g++ 11 compile en C++17 et accepte le C++11 sans rien dire [testé, 2.3].
>
> **Contraintes des pages** : chaque vérification d'une page lance `docker run --rm --init --platform linux/amd64 IMAGE bash --posix -c '<commande>'` (timeout 20 s). Mesuré au banc, un `docker run` qui compile un programme jouet et le lance sous valgrind prend **2,1 à 2,7 s** ; sans valgrind, **1,0 à 1,3 s** (y compris un programme qui inclut `<map>`) [testé, `temps.sh`]. Rien ne dépend d'une durée ; les adresses, les numéros de process de valgrind (`==64==`) et les octets d'un programme indéfini se vérifient par une regex large ou ne sont pas cités.

---

## 1. Sujet

### 1.0 Versions de l'intra (PDF fournis par l'auteur) [sujet]

Dix PDF, un par module. Le module 00 s'appelle `CPP0.pdf` dans le dossier de l'auteur. Dates : métadonnées PDF (`CreationDate`).

| Module | Sous-titre (mot pour mot) | Version | Pages | Créé le |
|---|---|---|---|---|
| 00 | « Namespaces, classes, member functions, stdio streams, initialization lists, static, const, and some other basic stuff » | **11.2** | 14 | 2026-03-09 |
| 01 | « Memory allocation, pointers to members, references and switch statements » | **11.1** | 18 | 2026-01-12 |
| 02 | « Ad-hoc polymorphism, operator overloading and the Orthodox Canonical class form » | **9.1** | 18 | 2026-01-12 |
| 03 | « Inheritance » | **8.1** | 15 | 2026-01-12 |
| 04 | « Subtype Polymorphism, Abstract Classes, and Interfaces » | **13.1** | 18 | 2026-01-12 |
| 05 | « Repetition and Exceptions » | **11.1** | 17 | 2026-01-12 |
| 06 | « C++ casts » | **8.1** | 15 | 2026-01-12 |
| 07 | « C++ templates » | **10.1** | 13 | 2026-01-12 |
| 08 | « Templated containers, iterators, algorithms » | **10.1** | 15 | 2026-01-12 |
| 09 | « STL » | **3.1** | 17 | 2026-01-12 |

Plan commun : I « Introduction » (même texte partout, à la formulation près : « your code will comply with the C++98 standard »), II « General rules » (identique dans les dix PDF, vérifié par `diff`), un chapitre de règles propres au module pour 02, 06, 08 et 09, « AI Instructions » (même texte que les projets C), les exercices, « Submission and peer-evaluation » (modification en soutenance, même texte que get_next_line v14.3).

**Ce qui change par rapport aux projets C (à dire en tête de la Vue d'ensemble)** [sujet] :
- **« Goodbye Norminette! No coding style is enforced in the C++ modules. »** Mais : « code your peer evaluators can't understand is code they can't grade. »
- **Un projet = dix modules, chacun noté seul**, avec des exercices `ex00`, `ex01`… dans des dossiers séparés, un Makefile par exercice.
- **Des exercices facultatifs pour valider le module** : CPP00 ex02 (« Completing exercise 02 is not mandatory to pass this module »), CPP01 ex06, CPP02 ex03, CPP03 ex03, CPP04 ex03 (« You can pass this module without… »).
- **Des sanctions nouvelles** : -42 (et non 0) pour `using namespace`, `friend`, ou la STL avant le module 08.

### 1.1 Copies publiques et historique

- Les feuilles de correction publiques (2.1) datent de janvier à mars 2023 : elles précèdent toutes les versions ci-dessus. Écarts relevés en 2.1 [fiche ; déduit].
- Je n'ai pas reconstitué l'historique des numéros de version ; les PDF de l'auteur sont la référence.

### 1.2 Règles communes (chapitre II, identique dans les dix PDF) [sujet]

**Compilation**
- « Compile your code with c++ and the flags -Wall -Wextra -Werror »
- « Your code should still compile if you add the flag -std=c++98 »

Le sujet n'impose donc pas `-std=c++98` dans le Makefile ; il exige que le code reste du C++98. Sans ce flag, g++ 11.4 compile en **C++17** (`__cplusplus` = `201703L`) et clang++ 14 en **C++14** (`201402L`) ; avec, `199711L` [testé]. Conséquence : `auto`, `nullptr`, `std::to_string` passent sans `-std=c++98` et ne sont refusés qu'avec [testé, 2.3]. La fiche : « this project has to follow the C++98 standard. Thus, C++11 (and later) functions or containers are NOT expected » [fiche].

**Nommage et format**
- « The exercise directories will be named this way: ex00, ex01, ... , exn »
- « Write class names in UpperCamelCase format. Files containing class code will always be named according to the class name. For instance: ClassName.hpp/ClassName.h, ClassName.cpp, or ClassName.tpp. »
- « Unless specified otherwise, every output message must end with a newline character and be displayed to the standard output. »

**Autorisé, interdit** (mot pour mot)
- « You are allowed to use almost everything from the standard library. Thus, instead of sticking to what you already know, it would be smart to use the C++-ish versions of the C functions you are used to as much as possible. »
- « However, you can't use any other external library. It means C++11 (and derived forms) and Boost libraries are forbidden. The following functions are forbidden too: *printf(), *alloc() and free(). If you use them, your grade will be 0 and that's it. »
- « Note that unless explicitly stated otherwise, the using namespace <ns_name> and friend keywords are forbidden. Otherwise, your grade will be -42. »
- « You are allowed to use the STL only in Modules 08 and 09. That means: no Containers (vector/list/map, and so forth) and no Algorithms (anything that requires including the <algorithm> header) until then. Otherwise, your grade will be -42. »

**Exigences de conception** (mot pour mot)
- « Memory leakage occurs in C++ too. When you allocate memory (by using the new keyword), you must avoid memory leaks. »
- « From Module 02 to Module 09, your classes must be designed in the Orthodox Canonical Form, except when explicitly stated otherwise. »
- « Any function implementation put in a header file (except for function templates) means 0 to the exercise. »
- « You should be able to use each of your headers independently from others. Thus, they must include all the dependencies they need. However, you must avoid the problem of double inclusion by adding include guards. Otherwise, your grade will be 0. »

**Read me**
- « Sometimes, the guidelines of an exercise look short but the examples can show requirements that are not explicitly written in the instructions. »
- « Read each module completely before starting! Really, do it. »
- « Regarding the Makefile for C++ projects, the same rules as in C apply (see the Norm chapter about the Makefile). »

**Ce que les règles ne disent pas** [sujet ; relu en entier] :
- Rien sur `std::string` : ce n'est pas cité parmi les « Containers » interdits, et CPP00 renvoie à sa documentation (« http://www.cplusplus.com/reference/string/string/ ») ; CPP01 ex04 l'utilise explicitement. Utilisable dès le module 00 [sujet ; déduit].
- Rien sur les variables globales (pas de Norme) [déduit].
- « function implementation put in a header file » ne distingue pas fonction libre et fonction membre définie dans le corps de la classe : les deux sont interdites par cette règle (seules les **fonctions templates** sont exemptées) ; voir l'exception que le sujet CPP04 se fait à lui-même en §5.A.2.

### 1.3 Règles propres à certains modules [sujet]

- **CPP02, « New rules »** : « From now on, all your classes must be designed in the Orthodox Canonical Form, unless explicitly stated otherwise. They will then implement the four required member functions below: Default constructor, Copy constructor, Copy assignment operator, Destructor. Split your class code into two files. The header file (.hpp/.h) contains the class definition, whereas the source file (.cpp) contains the implementation. »
- **CPP05** : « Please note that exception classes do not have to be designed in Orthodox Canonical Form. However, every other class must follow it. »
- **CPP06, « Additional Rule »** : « For each exercise, type conversion must be handled using a specific type of casting. Your choice will be reviewed during the defense. » ; ex02 : « These four classes don't have to be designed in the Orthodox Canonical Form. »
- **CPP08, « Module-specific rules »** : « You must use the STL — especially the Containers (vector/list/map/and so forth) and the Algorithms (defined in header <algorithm>) — whenever they are appropriate. Moreover, you should use them as much as you can. » ; « You will get a very bad grade if you don't, even if your code works as expected. » ; « You can define your templates in the header files as usual. Or, if you want to, you can write your template declarations in the header files and write their implementations in .tpp files. In any case, the header files are mandatory while the .tpp files are optional. »
- **CPP09, « Module-specific rules »** : « It is mandatory to use the standard containers to perform each exercise in this module. Once a container is used you cannot use it for the rest of the module. » ; « You must use at least one container for each exercise with the exception of exercise 02 which requires the use of two containers. » ; Makefile avec `-Wall, -Wextra and -Werror`, « You must use c++, and your Makefile must not relink », règles `$(NAME), all, clean, fclean and re`.

### 1.4 Module par module : notions demandées [sujet]

Les exercices sont nommés, pas résumés : la carte dit **ce qu'il faut comprendre**, pas comment le faire.

| Module | Notions que les exercices exigent de comprendre | Exercices concernés | Concept |
|---|---|---|---|
| 00 | Flux (`std::cout`, `std::cin`, `std::getline`), `std::string`, `<iomanip>` (« We expect you to use iomanip to reproduce the attended display »), première classe, `private`/`public` (« anything that will always be used inside a class is private, and that anything that can be used outside a class is public »), pas d'allocation dynamique dans un exercice ; membres `static` et `const` annoncés par le sous-titre (ex02 : `Account.hpp`, `tests.cpp` et un log fournis sur l'intra, non lus ici [à vérifier]) | ex00 Megaphone ; ex01 My Awesome PhoneBook ; ex02 The Job Of Your Dreams (facultatif) | 1, 2 |
| 01 | Pile ou tas (« determine in which case it is better to allocate zombies on the stack or the heap »), `new`/`delete`, `new[]` en une seule allocation (« in a single allocation »), références contre pointeurs (« demystify references »), membre référence ou pointeur selon la durée de vie, `std::ifstream`/`std::ofstream` sans fonctions C de fichier, `std::string` sans `replace`, pointeurs sur fonctions membres (« This is not a suggestion »), `switch` | ex00 BraiiiiiiinnnzzzZ ; ex01 Moar brainz! ; ex02 HI THIS IS BRAIN ; ex03 Unnecessary violence ; ex04 Sed is for losers ; ex05 Harl 2.0 ; ex06 Harl filter (facultatif) | 1, 2, 3 |
| 02 | Forme canonique orthodoxe (les quatre fonctions), surcharge d'opérateurs (comparaison, arithmétique, pré- et post-incrémentation, `<<` non membre), fonctions membres `static` surchargées pour objets `const` et non `const`, membres `static const`, nombres à virgule fixe (8 bits fractionnaires, `roundf` autorisé), attributs `const` | ex00 My First Class in Orthodox Canonical Form ; ex01 Towards a more useful fixed-point number class ; ex02 Now we're talking ; ex03 BSP (facultatif) | 2, 4 |
| 03 | Héritage public, `protected`, chaînage des constructeurs et destructeurs (« When a ScavTrap is created, the program starts by constructing a ClapTrap. Destruction occurs in reverse order. Why? »), redéfinition d'une fonction, héritage multiple et en diamant (« the ClapTrap instance of DiamondTrap will be created once, and only once. Yes, there's a trick. »), masquage de nom (« Do you know the -Wshadow and -Wno-shadow compiler flags? ») | ex00 Aaaaand... OPEN! ; ex01 Serena, my love! ; ex02 Repetitive work ; ex03 Now it's weird! (facultatif) | 5 |
| 04 | Fonctions `virtual`, liaison dynamique, la version « Wrong » sans `virtual`, destructeur virtuel (« You must delete directly dogs and cats as Animals »), copie profonde (« A copy of a Dog or a Cat mustn't be shallow »), classe abstraite (« nobody can instantiate it »), interface = classe abstraite pure, `clone()`, propriété des objets alloués (« The unequip() member function must NOT delete the Materia! ») | ex00 Polymorphism ; ex01 I don't want to set the world on fire ; ex02 Abstract class ; ex03 Interface & recap (facultatif) | 3, 4, 6 |
| 05 | Exceptions : lancer, rattraper par `std::exception &`, classes d'exception imbriquées, surcharge de `<<`, classe de base abstraite, `const` sur les fonctions membres, choix d'une répartition élégante (« one way is more elegant than the other »), fabrique sans `if/else if` | ex00 Mommy, when I grow up, I want to be a bureaucrat! ; ex01 Form up, maggots! ; ex02 No, you need form 28B, not 28C... ; ex03 At least this beats coffee-making | 6, 7 |
| 06 | Les quatre casts C++ et le choix de chacun (« Your choice will be reviewed during the defense »), littéraux et pseudo-littéraux (`nan`, `inf`, `nanf`, `inff`), limites numériques, classe non instanciable (« must not be instantiable by users »), méthodes `static`, `uintptr_t`, identification du type réel sans `<typeinfo>` (« Including the typeinfo header is forbidden ») | ex00 Conversion of scalar types ; ex01 Serialization ; ex02 Identify real type | 8 |
| 07 | Templates de fonction et de classe, définis dans les en-têtes (« Templates must be defined in the header files »), opérateurs exigés du type paramètre, `const` et non `const` (« Think carefully about how to support both const and non-const elements »), `new[]` obligatoire, initialisation par défaut (« Tip: Try to compile int * a = new int(); then display *a. »), `operator[]` qui lance `std::exception`, copie profonde | ex00 Start with a few functions ; ex01 Iter ; ex02 Array | 3, 7, 9 |
| 08 | Conteneurs, itérateurs, algorithmes de `<algorithm>` (« whenever they are appropriate »), templates sur un type de conteneur, insertion d'une plage d'itérateurs, adaptateurs de conteneurs (`std::stack` « one of the only STL Containers that is NOT iterable »), au moins 10 000 nombres | ex00 Easy find ; ex01 Span ; ex02 Mutated abomination | 9, 10 |
| 09 | Un conteneur standard différent par exercice, jamais réutilisé ; lecture et validation d'entrées (fichier, arguments) ; conteneur ordonné ; pile ; tri par fusion-insertion de Ford-Johnson (« yes, you need to use the Ford-Johnson algorithm », Knuth vol. 3, p. 184), sur **deux** conteneurs, au moins 3000 entiers, temps affiché pour chacun | ex00 Bitcoin Exchange ; ex01 Reverse Polish Notation ; ex02 PmergeMe | 7, 10 |

**Fonctions autorisées ou interdites par exercice** (cases « Forbidden » / « Authorized » des tableaux) : CPP01 ex04 « Forbidden: std::string::replace » ; CPP02 ex01-ex03 « Authorized: roundf (from <cmath>) » ; CPP06 ex00 « Authorized: Any function to convert from a string to an int, a float, or a double. This will help, but won't do the whole job. » ; CPP06 ex02 « Forbidden: std::typeinfo ». Partout ailleurs « Forbidden: None ».

**Sorties d'exemple du sujet** : les pages ne les reproduisent pas (elles sont la cible des exercices). Elles servent à l'étudiant pour comparer son propre programme ; une page peut lui dire « compare ta sortie à celle du sujet », sans la recopier [décision §5.B.1].

### 1.5 Chapitres « AI Instructions » et « Submission and peer-evaluation » [sujet]

- **AI Instructions** : même texte que libft, ft_printf et get_next_line (« You should not ask for direct answers to the AI », bonne et mauvaise pratique). Rien de propre au C++.
- **Submission** : « During the evaluation, a brief modification of the project may occasionally be requested. This could involve a minor behaviour change, a few lines of code to write or rewrite, or an easy-to-add feature. » ; « it should be feasible within a few minutes ». Pas de README demandé (contrairement à get_next_line v14.3) [sujet ; déduit].

---

## 2. Cas limites et questions de soutenance

### 2.1 Feuilles de correction (scales)

Copie publique : dépôt `wormav/42_eval`, dossiers `Cursus/CPP00` à `Cursus/CPP09` (<https://github.com/wormav/42_eval/tree/main/Cursus>), commit unique du 2025-01-30. Chaque dossier a une transcription `index.html` ; sept ont une capture `img/all.jpg` datée par ses métadonnées EXIF : CPP00 **2023-01-31**, CPP01 **2023-02-03**, CPP02 **2023-01-25** (en français), CPP03 **2023-02-18**, CPP06 **2023-02-03**, CPP07 **2023-01-20**, CPP09 **2023-03-17**. CPP04, CPP05 et CPP08 n'ont pas de capture (CPP04 renvoie à une copie de rphlr/42-Evals, qui n'a pas répondu ce jour) : **non datées**. Je n'ai recoupé la transcription avec la capture que sur un point (la commande `shuf` de CPP09, conforme) [§5.A.1].

**Prérequis communs aux dix fiches** [fiche] :
- « The code must compile with c++ and the flags -Wall -Wextra -Werror »
- « Don't forget this project has to follow the C++98 standard. Thus, C++11 (and later) functions or containers are NOT expected. »
- Ne pas noter l'exercice si : « A function is implemented in a header file (except for template functions). » ou « A Makefile compiles without the required flags and/or another compiler than c++. »
- Flag « Forbidden Function » si : « Use of a "C" function (*alloc, *printf, free). », « Use of a function not allowed in the exercise guidelines. », « Use of "using namespace <ns_name>" or the "friend" keyword. », « Use of an external library, or features from versions other than C++98. »
- Guidelines : fuites vérifiées avec « leaks, valgrind, or e_fence ». Flags : Ok, Outstanding project, Empty work, Incomplete work, **Invalid compilation**, Cheat, Crash, Concerning situation, Leaks, Forbidden function, Can't support / explain code.

**Ce que chaque fiche ajoute au sujet** (étiqueté [fiche] : le sujet ne le dit pas, ou pas comme ça) :

| Module | Contrôles de la fiche | Écart avec le PDF |
|---|---|---|
| 00 | Phonebook : attributs de `Contact` privés avec accesseurs ; « Beginners tend to to make everything public. That's what you need to check here. » ; boucle de lecture « done in a C++ way (std::cin) » ; SEARCH : « This part is about using "iomanips" in C++ » ; gestion d'erreurs non spécifiée, « A segfault is not! » ; ex02 comparé au log, « except for timestamps or destructor order ». | L'en-tête de la transcription dit « Scale for project CPP Module 03 » : erreur de la copie publique [fiche]. |
| 01 | ex00 : `randomChump` « Ideally » sur la pile, « The student must justify their choices. » ; ex01 : `new[]` explicite, « all the zombies should be deleted at the same time » ; ex03 : HumanA « Ideally, it should be implemented as a reference », HumanB « must have a pointer to a Weapon since the field is not set at creation time, and the weapon can be NULL » ; ex04 : tester fichier absent, permissions, fichier vide, « If you can find an error that isn't handled, and isn't completely esoteric, no points for this exercise. », « not by reading the string character by character » ; ex05 : « The only thing that is not allowed is using a ugly if/elseif/else » ; ex06 : « must be implemented using a switch statement with a default case ». | La fiche **dit la solution attendue** de ex03 et ex06 (référence/pointeur, `switch` avec `default`) : les pages ne la répètent pas (§5.B.2). |
| 02 | Accesseurs, les quatre fonctions de la forme canonique « présents et fonctionnels » ; « Si vous effectuez une division par 0, il est acceptable que le programme crash. » | Conforme au PDF. |
| 03 | ex01 : « It does not redeclare the attributes. The attributes of the ClapTrap class are now protected instead of private. » ; ordre des messages de construction et destruction ; ex03 : « It uses virtual inheritance to avoid the pitfalls of diamond inheritance. » | Les titres des exercices diffèrent (« Annnnnnd... ACTION! », « Assembly Line Work », « Ok, This Is Getting Weird ») : fiche d'une version antérieure [fiche ; déduit]. La fiche nomme la technique de ex03 (héritage virtuel) que le PDF appelle « a trick ». |
| 04 | « If any non-interface class is not in orthodox canonical class form, do not grade this exercise. » ; « Ask the student about constructor and destructor orders. » ; « makeSound() should be virtual! Verify it in the code. » ; copie profonde testée par `Dog basic; { Dog tmp = basic; }` ; « The destructors in Animal must be virtual. Ask an explanation of what will happen without the virtual keyword over Animal destructor. Test it. » ; « no empty copy assignment operators » ; ex02 : « Animal test; //should give you a compile error about the class being abstract » ; ex03 : « virtual ~AMateria() is present. » | Non datée. |
| 05 | Exceptions « catchable as std::exception & e » ; ex02 : deux techniques valides pour `execute` (pure et vérifiée dans chaque sous-classe, ou vérifiée dans la base puis action dans la dérivée) ; ex03 : « should use some kind of array of pointers to member functions to handle the creation of Forms. If it's using an unclean method, like if/elseif/elseif/else branchings […] please count this as wrong. » | La fiche parle de `Form::execute` et `executeForm(Form const & form)` ; le PDF v11.1 renomme la base `AForm` : fiche antérieure au renommage. Non datée. |
| 06 | ex00 : « This exercise is about using the static_cast. », « Accept the use of implicit casts for promotion casts only. » ; ex01 : « The reinterpret_cast<> should be used twice » ; ex02 : « This exercise is about using the dynamic_cast. », `identify(Base*)` teste `NULL`, `identify(Base&)` « should use a try and catch block », « the header <typeinfo> must not appear anywhere. » ; classe « with a private constructor, and static methods ». | Le PDF demande de **choisir** le cast et de le défendre ; la fiche donne le cast attendu par exercice. Les pages expliquent le domaine de chaque cast, pas la correspondance avec les exercices (§5.B.2). |
| 07 | ex00 et ex01 testés avec des fichiers `ex00.cpp`, `ex01.cpp` joints à la fiche (que l'étudiant ne voit pas) ; ex02 : « If the inner allocation of the actual array does not come from a use of new[], don't grade this exercise. » ; types simples et complexes ; `operator[]` en lecture seule sur une instance `const`. | Les fichiers joints ne sont pas dans la copie publique [§5.A.1]. |
| 08 | ex00 : « It HAS to use STL algorithms. If it does not (like manual search using iterators for example), count it as wrong. » ; ex01 : « Finding the shortest span can't be done only by subtracting the two lowest numbers » ; ex02 : « There is a MutantStack class that inherits from std::stack ». | Le PDF dit « implemented in terms of a std::stack » et « whenever they are appropriate » ; la fiche impose l'héritage et l'usage des algorithmes. Non datée. |
| 09 | Chaque exercice : « The person being evaluated must explain why they chose to use this container and not another? If not, the evaluation stops here. » ; ex00 : fichier vide ou erroné, le programme ne s'arrête pas avant la fin du fichier, « nearest lower date » ; ex01 : trois expressions de test (résultats 42, 42, 15), conteneur différent de ex00 ; ex02 : « A brief explanation is expected. In case of doubt, the evaluation stops here. », 5 à 10 entiers d'abord, puis `` `shuf -i 1-1000 -n 3000 \| tr "\n" " "` `` (Linux) ou `` `jot -r 3000 1 1000 \| tr '\n' ' '` `` (OSX) ; « explain the difference in time used for each container selected ». | Le PDF montre `shuf -i 1-100000 -n 3000`, puis « For OSX USER: » `` `jot -r 3000 1 100000 \| tr '\n' ' '` `` ; la fiche, `1-1000` pour les deux. Le `jot -r` du PDF tire lui aussi **avec** remise : de 2949 à 2965 valeurs différentes sur 3000 lors de six essais, soit 35 à 51 doublons (macOS 26.3.1) [testé ; `jot` absent du banc, sans verif]. Sous Linux, `shuf -i 1-1000 -n 3000` ne rend que **1000** lignes, toutes différentes (tirage sans remise) ; `shuf -i 1-100000 -n 3000` rend 3000 valeurs différentes [testé]. `jot -r 3000 1 1000` tire **avec** remise : 3000 lignes, dont 959 valeurs différentes lors de l'essai (macOS 26.3.1 ; le nombre varie à chaque tirage) ; 3000 nombres entre 1 et 1000 contiennent forcément des doublons [testé ; déduit]. Le PDF : « The management of errors related to duplicates is left to your discretion. » : un programme qui refuse les doublons échoue aux commandes OSX du PDF et de la fiche, pas aux commandes Linux [déduit ; §5.B.6]. |

### 2.2 Testers publics

Pas de tester de référence comparable à Tripouille ou Francinette pour les modules C++ : les exercices sont des classes que le correcteur teste avec ses propres `main` (et, pour CPP07, avec des fichiers joints à la fiche) [fiche ; déduit]. Je n'en ai lu aucun ; la carte ne s'appuie sur aucun [à vérifier si l'auteur en connaît un qui fait référence].

### 2.3 Pièges transverses : confirmés ou infirmés

Toutes les lignes « [testé] » viennent de `verif.sh` (Annexe A), amd64, `c++ -Wall -Wextra -Werror -std=c++98` sauf mention. Les programmes sont des jouets.

| Cas | Comportement observé | Pourquoi c'est un piège |
|---|---|---|
| C++11 sans `-std=c++98` | `auto n = 42;`, `int *p = nullptr;`, `std::to_string(42)` : **compilent** avec `c++ -Wall -Wextra -Werror` (g++ 11 par défaut en C++17) | Le sujet exige seulement que le code compile « if you add the flag -std=c++98 ». Sans ce flag dans son Makefile, l'étudiant ne voit pas qu'il écrit du C++11 ; le correcteur qui l'ajoute, si. |
| C++11 avec `-std=c++98` | `'auto' changes meaning in C++11; please remove it [-Werror=c++11-compat]` ; `identifier 'nullptr' is a keyword in C++11` puis `'nullptr' was not declared in this scope` ; `'to_string' is not a member of 'std'; did you mean 'wstring'?`. clang++ : `'auto' type specifier is a C++11 extension`, `use of undeclared identifier 'nullptr'`, `no member named 'to_string' in namespace 'std'` | Mettre `-std=c++98` dans son Makefile dès le module 00 [déduit]. En C++98, `auto` existe mais veut dire autre chose (classe de stockage). |
| `<cstdint>` en C++98 | `#error This file requires compiler and library support for the ISO C++ 2011 standard` ; `<stdint.h>` compile, `sizeof(uintptr_t) = 8` | `uintptr_t` (CPP06 ex01) vient d'un en-tête C en C++98 [cppreference : titre de la page « Standard library header <cstdint> (C++11) »]. |
| Méthode `const` qui modifie | `increment of member 'Thermometre::_lectures' in read-only object` | `const` après les parenthèses promet de ne pas modifier l'objet ; le compilateur le vérifie. |
| Membre `const` affecté dans le corps du constructeur | `uninitialized const member in 'const int'` puis `assignment of read-only member 'Badge::_numero'` | Un membre `const` ou référence ne s'initialise **que** dans la liste d'initialisation. |
| Membre référence absent de la liste | `uninitialized reference member in 'int&'` | Même règle ; une référence doit désigner quelque chose dès sa naissance. |
| Membre `static` déclaré, jamais défini | Édition de liens : `undefined reference to 'Ticket::_emis'` (deux fois) ; défini une fois dans le `.cpp` : `emis : 3` | En C++98, un membre `static` non `const` entier se **définit** hors de la classe, dans un seul `.cpp` [cppreference « static members »]. |
| Fonction libre définie dans un `.hpp` inclus par deux `.cpp` | `multiple definition of 'triple(int)'` | Interdit par le sujet (« means 0 ») et, ici, refusé par l'éditeur de liens. Une fonction membre définie dans le corps de la classe est implicitement `inline` et passe à l'édition de liens, mais reste interdite par le sujet [déduit ; sujet]. |
| En-tête sans include guard inclus deux fois | `redefinition of 'class Lampe'` | « avoid the problem of double inclusion by adding include guards. Otherwise, your grade will be 0. » |
| Classe abstraite instanciée | `cannot declare variable 'v' to be of abstract type 'Vehicule'`, `note: because the following virtual functions are pure within 'Vehicule'`, `'virtual int Vehicule::roues() const'` | C'est le test même de la fiche CPP04 ex02 (« should give you a compile error about the class being abstract »). |
| Destructeur non virtuel, base sans autre fonction virtuelle | `delete` d'un `Train` par un `Vehicule *` : seul `~Vehicule` s'affiche ; valgrind : `40 bytes in 1 blocks are definitely lost` (le `new int[10]` du `Train`) ; **aucun avertissement** à la compilation | Le destructeur de la dérivée n'est pas appelé : comportement indéfini selon le standard, fuite en pratique [isocpp FAQ « When should my destructor be virtual? »]. La fiche CPP04 : « Ask an explanation of what will happen without the virtual keyword over Animal destructor. Test it. » |
| Destructeur non virtuel, base **déjà** polymorphe | `deleting object of polymorphic class type 'Vehicule' which has non-virtual destructor might cause undefined behavior [-Werror=delete-non-virtual-dtor]` | `-Wdelete-non-virtual-dtor` : « Warn when delete is used to destroy an instance of a class that has virtual functions and non-virtual destructor. […] This warning is enabled by -Wall. » : g++ ne prévient que si la base a d'autres fonctions virtuelles. Le compilateur ne sauve pas toujours [man GCC 11.4, C++ Dialect Options ; testé]. |
| Destructeur virtuel | `~Train` puis `~Vehicule` ; `All heap blocks were freed -- no leaks are possible` | Ordre inverse de la construction (concept 5). |
| `delete` sur un `new std::string[3]` | **Erreur de compilation** avec `-Werror` : `'void operator delete(void*)' called on pointer '<unknown>' with nonzero offset 8 [-Werror=free-nonheap-object]` ; sans `-Werror`, valgrind `Invalid free() / delete / delete[] / realloc()` et `104 bytes in 1 blocks are definitely lost` ; sans valgrind, `munmap_chunk(): invalid pointer`, Aborted, **exit 134** | Pour un type à destructeur, `new[]` range le nombre d'éléments juste avant le tableau (les 8 octets de décalage) [déduit de l'avertissement ; ABI Itanium]. |
| `delete` sur un `new int[3]` | **Compile** sans rien dire ; valgrind `Mismatched free() / delete / delete []` ; sans valgrind, rien de visible (exit 0) | Même faute, aucun symptôme : seul valgrind la montre. CPP01 ex01 et CPP07 ex02 utilisent `new[]`. |
| Copie par défaut d'une classe qui possède un pointeur | `meme bloc` puis `free(): double free detected in tcache 2`, Aborted, **exit 134** ; valgrind `Invalid free()` | Copie superficielle : les deux objets libèrent le même bloc. C'est la « deep copy » de CPP04 ex01 et ex03 et CPP07 ex02, montrée ici sur un `Carnet`. |
| `operator=` qui libère avant de copier, appliqué à soi-même | Affiche des octets au hasard (différents en amd64 et arm64), exit 0 ; valgrind `Invalid read of size 1`, `ERROR SUMMARY: 10 errors from 4 contexts` | Auto-affectation : on lit ce qu'on vient de libérer [isocpp FAQ « Why should I worry about "self assignment"? »]. Comportement indéfini : ne citer que le rapport de valgrind. |
| Slicing | `par valeur : 0`, `par reference : 2`, `copie : 0` | Un `Velo` passé **par valeur** à une fonction qui attend un `Vehicule` (ou copié dans un `Vehicule`) perd sa partie `Velo` : la version de base de la fonction virtuelle est appelée. Raison de passer par référence ou pointeur, et de ne pas faire un tableau d'objets de base. |
| Héritage en diamant sans `virtual` | `Appareil()` affiché **deux fois** ; `m.serie = 1;` : `request for member 'serie' is ambiguous` ; `sizeof = 8` | Deux sous-objets de base. |
| Héritage en diamant avec `virtual` | `Appareil()` **une** fois ; `m.serie` compile ; `sizeof = 24` | Un seul sous-objet de base partagé, au prix d'un pointeur caché par chemin [déduit ; tailles propres à l'ABI Itanium x86_64/aarch64]. |
| Ordre de construction et destruction | `Vehicule()`, `Moteur()`, `Camion()` puis `~Camion`, `~Moteur`, `~Vehicule`, sur la pile (à la fin du bloc) comme sur le tas (au `delete`) | Base, membres, corps ; destruction dans l'ordre inverse [cppreference « Destructors »]. Question de la fiche CPP03 et CPP04. |
| Constructeur qui lance une exception | `Moteur()`, `Fusee() lance`, `~Moteur`, `rattrapee : allumage` ; **pas** de `~Fusee` | L'objet n'a jamais fini d'exister : son destructeur n'est pas appelé, ceux de ses membres déjà construits le sont [cppreference « Exceptions »]. |
| Exception entre `new` et `delete` | valgrind `definitely lost: 400 bytes in 1 blocks` ; même travail avec un objet local qui possède la mémoire : `~Tampon` affiché pendant la remontée, `All heap blocks were freed` | Une exception saute les instructions suivantes ; seuls les destructeurs des objets locaux sont appelés (déroulement de la pile). |
| Exception non rattrapée | `terminate called after throwing an instance of 'std::runtime_error'`, `  what():  personne ne me rattrape`, Aborted, **exit 134** | `std::terminate` puis `abort` (SIGABRT, 128 + 6). Un `main` de test doit rattraper. |
| `what()` redéfinie sans `throw()` en C++98 | `looser exception specification on overriding virtual function 'virtual const char* Panne::what() const'` ; avec `throw()` : `panne` | En C++98, `std::exception::what()` est déclarée `throw()` ; la redéfinition doit promettre autant [cppreference `exception::what` : « (until C++11) »]. Piège de CPP05 dès qu'on hérite de `std::exception`. |
| `dynamic_cast` qui échoue | Sur un `Vehicule *` qui pointe un `Velo` : `Velo*  : ok`, `Train* : NULL`, `Train& : exception std::bad_cast` | Pointeur : `NULL` ; référence : exception `std::bad_cast` [cppreference `dynamic_cast`]. |
| `dynamic_cast` vers le bas sur une classe non polymorphe | `cannot 'dynamic_cast' 'o' (of type 'struct Outil*') to type 'struct Marteau*' (source type is not polymorphic)` | Il faut au moins une fonction virtuelle. |
| `static_cast` entre pointeurs sans rapport | `invalid 'static_cast' from type 'double*' to type 'float*'` ; `static_cast<int>(3.99) = 3`, `static_cast<char>(65) = A`, `const_cast` rend la même adresse | Chaque cast a son domaine (concept 8). |
| Template défini dans un `.cpp` | Édition de liens : `undefined reference to 'int doubler<int>(int)'` ; défini dans le `.hpp` : `42` | Le compilateur ne fabrique `doubler<int>` que là où il voit la définition [isocpp FAQ « Why can't I separate the definition of my templates class from its declaration and put it inside a .cpp file? »]. D'où « Templates must be defined in the header files » (CPP07) et les `.tpp` inclus par le `.hpp` (CPP08). |
| `new int` contre `new int()` | `new int() : 0` ; `new int` puis lecture : compile avec `-Werror`, valgrind `Conditional jump or move depends on uninitialised value(s)` | L'astuce du sujet CPP07 ex02 : les parenthèses demandent une initialisation par valeur (0 pour un `int`). |
| Itérateur gardé après `push_back` | `capacite avant : 1`, `capacite apres : 2`, valgrind `Invalid read of size 4`, la valeur lue paraît juste (`*it = 1`) | Après réallocation, « all iterators (including the end() iterator) and all references to the elements are invalidated » [cppreference `vector::push_back`]. Le programme « marche » : seul valgrind montre la faute. |
| Croissance d'un `std::vector` | capacité 1, 2, 4, 8, 16, 32 aux tailles 1, 2, 3, 5, 9, 17 ; `std::list` : un itérateur reste valable après 1000 `push_back` (`*it = 7`) | Doublement propre à libstdc++, pas au standard [déduit]. Chaque conteneur a ses règles d'invalidation. |
| `std::stack` et itérateurs | `'class std::stack<int>' has no member named 'begin'` | Ce que dit le sujet CPP08 ex02. |
| `std::map` | Insertion `poire`, `abricot`, `mangue`, `abricot` → parcours `abricot 9`, `mangue 2`, `poire 3`, `taille 3` | Clés uniques et triées : réaffecter une clé remplace la valeur. |
| Nombre de comparaisons pour trier | n = 21 : borne ⌈log₂ n!⌉ = 66, F(21) = 66, `std::sort` 162, `std::stable_sort` 68 ; n = 3000 : borne 30 332, F = 30 546, `std::sort` 39 171, `stable_sort` 33 092 (entrée fixe) | F(n) = Σ ⌈log₂(3k/4)⌉ est le nombre de comparaisons de Ford-Johnson dans le pire cas [Knuth 5.3.1 ; Wikipedia] : le programme **calcule la formule**, il n'implémente pas l'algorithme. Ce que vise Ford-Johnson, c'est le **nombre de comparaisons**, pas la vitesse (concept 10). Comptes de `std::sort` propres à libstdc++ et à l'entrée choisie. |
| `std::getline` après la fin de l'entrée | `< /dev/null` : `eof=1 fail=1` aux 5 tours, chaîne vide ; deux lignes puis fin : `[un]`, `[deux]`, puis `eof=1 fail=1` | Une boucle qui ne teste pas le flux ne s'arrête jamais sur Ctrl-D. La fiche CPP00 : « A segfault is not! ». |
| `std::setw` | `\|     court\|` ; `\|bien trop long\|` (pas coupé) ; `setw` ne vaut que pour l'écriture suivante (`\|     court\|court\|`) | `setw` est une largeur **minimale** [cppreference `setw`]. Couper reste à faire. |
| `std::ifstream` construit avec une `std::string` | `no matching function for call to 'std::basic_ifstream<char>::basic_ifstream(std::string&)'` ; avec `.c_str()` : `ouvert`, ou `echec d'ouverture` pour un fichier absent | Le constructeur qui prend une `std::string` est du C++11 [cppreference `basic_ifstream` : le constructeur `const std::string& filename` est marqué « (since C++11) »]. |
| Pointeur sur fonction membre | `allumee`, `eteinte` avec `(r.*action)()` | Syntaxe propre au C++ : il faut un objet pour appeler (CPP01 ex05). |
| Précision par défaut de `std::cout` | `3.140625f` → `3.14062` ; `98765.4321f` → `98765.4` ; `0.0625f` → `0.0625` ; `7.0f` → `7` | 6 chiffres significatifs, pas de zéros inutiles [cppreference `ios_base::precision`]. Utile pour comparer ses sorties à celles du sujet CPP02. |

### 2.4 Questions de soutenance transverses

- **Ce que la fiche demande explicitement** [fiche] : ordre des constructeurs et destructeurs (CPP03, CPP04) ; ce qui se passe sans destructeur virtuel, « Test it » (CPP04) ; copie profonde testée par une copie dans un bloc (CPP04) ; erreur de compilation sur une classe abstraite (CPP04) ; choix du cast (CPP06) ; pourquoi ce conteneur et pas un autre (CPP09, « If not, the evaluation stops here ») ; « A brief explanation » de Ford-Johnson (CPP09) ; différence de temps entre les deux conteneurs (CPP09) ; justification pile ou tas (CPP01).
- **Ce que la fiche seule demande, le sujet non** [fiche] : forme canonique obligatoire même pour des classes où le sujet ne la rappelle pas (« If any non-interface class is not in orthodox canonical class form, do not grade this exercise », CPP04, CPP05, CPP08, CPP09) ; « no empty copy assignment operators » (CPP04) ; usage des algorithmes de la STL contre une recherche manuelle (CPP08 ex00) ; héritage de `std::stack` (CPP08 ex02) ; tableau de pointeurs sur fonctions membres (CPP05 ex03).
- **Ce que la carte ajoute** (questions qu'un correcteur peut poser, à préparer) [déduit] : pourquoi `delete[]` et pas `delete` ; que se passe-t-il si on s'affecte à soi-même ; pourquoi passer par référence ; pourquoi le template est dans le `.hpp` ; que devient un itérateur après insertion ; que se passe-t-il si une exception sort de `main` ; quelle complexité pour Ford-Johnson (réponse attendue : le nombre de comparaisons, proche de la borne ⌈log₂ n!⌉ ; le temps n'est pas son point fort, concept 10).

---

## 3. Ressources

### 3.1 Gardées

| # | Ressource | URL | Ce qu'on y apprend | Pourquoi on la garde |
|---|---|---|---|---|
| R1 | Sujets CPP00 à CPP09 (versions en 1.0) | PDF de l'intra (fournis par l'auteur, non publics) | Règles et exigences exactes | Source primaire. |
| R2 | Feuilles de correction (copie wormav, 2023) | <https://github.com/wormav/42_eval/tree/main/Cursus> (dossiers `CPP00` à `CPP09`) | Contrôles de soutenance, flags | Seule copie publique trouvée ; antérieure aux versions de l'intra (écarts en 2.1). |
| R3 | cppreference, pages C++ du langage | <https://en.cppreference.com/w/cpp/language/rule_of_three>, `.../language/initializer_list`, `.../language/abstract_class`, `.../language/derived_class`, `.../language/copy_elision`, `.../language/function_template` | Règle de trois (= forme canonique), liste d'initialisation, classes abstraites, héritage, élision de copie, templates | Référence exhaustive ; chaque page marque ce qui est « since C++11 » : l'étudiant apprend à reconnaître ce qui lui est interdit. |
| R4 | cppreference, les casts | <https://en.cppreference.com/w/cpp/language/static_cast>, `dynamic_cast`, `reinterpret_cast`, `const_cast` | Ce que chaque cast peut faire, ses échecs | CPP06. Décrit les règles, pas les exercices. |
| R5 | cppreference, conteneurs et itérateurs | <https://en.cppreference.com/w/cpp/container>, `.../container/vector/push_back`, `.../container/stack` | Tableau des conteneurs, complexités, invalidation des itérateurs | CPP08 et CPP09 ; la page `container` contient un tableau d'invalidation par opération. Voir la réserve sur `stack` (§5.B.4). |
| R6 | cppreference, exceptions et flux | <https://en.cppreference.com/w/cpp/error/exception/what>, `.../error/terminate`, `.../io/manip/setw` | `what()` et `throw()` en C++98, `terminate`, `setw` | CPP00, CPP05. |
| R7 | isocpp FAQ (C++ Super-FAQ) | <https://isocpp.org/wiki/faq/ctors>, `.../assignment-operators`, `.../virtual-functions`, `.../multiple-inheritance`, `.../templates`, `.../exceptions`, `.../const-correctness`, `.../references`, `.../freestore-mgmt`, `.../pointers-to-members`, `.../operator-overloading` | Questions-réponses : auto-affectation, destructeur virtuel, diamant, templates dans les en-têtes, `new[]`/`delete[]`, références contre pointeurs | Écrit pour expliquer le pourquoi ; exemples sur des classes `Fred`/`Wilma` sans rapport avec 42. |
| R8 | Bjarne Stroustrup, FAQ | <https://www.stroustrup.com/bs_faq2.html> | Style et technique : destructeurs virtuels, `delete` contre `delete[]`, exceptions | L'auteur du langage, cité par l'introduction des sujets. |
| R9 | Manuel GCC 11.4 | <https://gcc.gnu.org/onlinedocs/gcc-11.4.0/gcc/C_002b_002b-Dialect-Options.html> (`-Wdelete-non-virtual-dtor`, `-fno-elide-constructors`), `.../Warning-Options.html` (`-Wshadow`) | `-std=`, `-Wshadow`, `-Wdelete-non-virtual-dtor`, `-fno-elide-constructors` | Même version que le banc. CPP03 ex03 cite `-Wshadow`. |
| R10 | Manuel Valgrind, Memcheck | <https://valgrind.org/docs/manual/mc-manual.html> | « Mismatched free() / delete / delete [] », « Invalid read », catégories de fuites | Lire un rapport ; même référence que la carte gnl (R11). |
| R11 | Knuth, *The Art of Computer Programming*, vol. 3, §5.3.1 « Merge insertion » | Livre (cité par le sujet CPP09, « Page 184 ») | L'algorithme, sa borne de comparaisons | Source citée par le sujet ; pas en ligne. |
| R12 | Wikipedia, « Merge-insertion sort » | <https://en.wikipedia.org/wiki/Merge-insertion_sort> | Histoire (Ford et Johnson, 1959), formule C(n) = Σ ⌈log₂(3i/4)⌉ ≈ n log₂ n − 1,415 n, valeurs 0, 1, 3, 5, 7, 10, 13, 16, 19, 22… | **Réserve** : décrit l'algorithme en prose, étape par étape (pas de code). Les pages ne la citent que pour la formule et la notion de « nombre de comparaisons » (§5.B.5). |
| R13 | Sujet CPP02, articles cités | Liens du PDF (non publics) et <https://www.cs.cmu.edu/~rbd/papers/cmj-float-to-int.html> [à vérifier : c'est celui que donne le PDF ? Le PDF dit « this article from Berkeley »] | Nombres à virgule fixe | Le sujet y renvoie ; à relire avant d'en citer un passage. |
| R14 | cplusplus.com, `<iomanip>` et `std::string` | <https://cplusplus.com/reference/iomanip/>, <https://cplusplus.com/reference/string/string/> | Manipulateurs, membres de `std::string` | Cités par le sujet CPP00 ; marquent aussi le C++11. |
| R15 | Cartes d'Horizon | `docs/ressources/get_next_line-carte.md` (valgrind, `static`) | Lecture d'un rapport valgrind, `static` en C | Les pages renvoient au lieu de répéter. |

### 3.2 Écartées

| Ressource | URL | Raison |
|---|---|---|
| Dépôts GitHub d'étudiants « CPP_Modules », « cpp-piscine-42 » | (nombreux) | Corrigés. |
| Articles « CPP09 PmergeMe explained », « Ford-Johnson in C++ » (Medium, blogs, dev.to) | — | Donnent une implémentation ; écartés sans être listés un par un. |
| Pages de cppreference sur les fonctionnalités C++11 (`std::unique_ptr`, `auto`, `nullptr`, `override`) | — | Hors C++98 ; à montrer seulement comme ce qui est interdit. |
| Section « Member objects » de `std::stack` sur cppreference | <https://en.cppreference.com/w/cpp/container/stack> | Donne la clé de CPP08 ex02. La page reste citée pour le reste (R5), sans renvoyer à cette section (§5.B.4). |
| Copie rphlr/42-Evals de la fiche CPP04 | <https://rphlr.github.io/42-Evals/Rank04/CPP_Modules/CPP04/html/index.html> | N'a rien renvoyé ce jour [à vérifier]. |

---

## 4. Concepts

Découpage en **10 pages transverses**. L'ordre suit l'ordre des modules : chaque page sert dans plusieurs modules, la colonne « Modules » le dit. Chaque page répond à au moins un piège de 2.3.

Les expériences se font dans le banc ou sur un poste Linux 42. Sauf mention, chaque résultat attendu est **[testé]** en amd64 (et arm64 identique), avec `c++ -Wall -Wextra -Werror -std=c++98`. Les classes des expériences sont des jouets (`Vehicule`, `Carnet`, `Trace`…) ; aucune ne ressemble à une classe d'exercice.

**Atelier interactif** : le type `atelier` des pages n'accepte aujourd'hui que `pipes | pipeline` (errata libft §5.14). Les idées ci-dessous sont des pistes ; à défaut, des étapes « prédis puis teste » suffisent.

| # | Slug | Titre | Modules | Pourquoi une page |
|---|---|---|---|---|
| 1 | `vue-ensemble` | Vue d'ensemble des modules C++ | tous | Règles communes (C++98, interdits à 0 et -42, en-têtes, forme canonique), ce qui remplace le C (flux, `std::string`, `new`), fiche, facultatifs. |
| 2 | `classes-et-encapsulation` | Classes : encapsulation, `const`, `static`, listes d'initialisation | 00 à 09 (surtout 00, 01, 02) | `private`/`public`, méthodes `const`, membres `static`, membres `const` et références, pointeurs sur fonctions membres. |
| 3 | `memoire-references-pointeurs` | Mémoire : pile, tas, `new`/`delete`, références et pointeurs | 01, 04, 07 | Durée de vie, `new[]`/`delete[]`, `new int()`, référence contre pointeur, propriété. |
| 4 | `forme-canonique-et-operateurs` | Forme canonique orthodoxe et surcharge d'opérateurs | 02 à 09 (surtout 02, 04, 07) | Les quatre fonctions, copie profonde, auto-affectation, élision, `++` préfixe et suffixe, `<<`, virgule fixe à la main. |
| 5 | `heritage` | Héritage : construction, `protected`, diamant | 03, 04 | Ordre de construction, redéfinition, masquage (`-Wshadow`), héritage multiple et virtuel. |
| 6 | `polymorphisme` | Polymorphisme : `virtual`, destructeur virtuel, classes abstraites et interfaces | 04, 05, 06 | Liaison dynamique, slicing, destructeur virtuel, `= 0`, interfaces. |
| 7 | `exceptions` | Exceptions : lancer, rattraper, ne rien perdre | 05, 07, 08, 09 | `throw`/`try`/`catch`, `std::exception` et `what() throw()`, déroulement, fuites, constructeur qui lance, `terminate`. |
| 8 | `casts` | Les quatre casts du C++ | 06 | `static_cast`, `dynamic_cast`, `reinterpret_cast`, `const_cast` : domaine et échecs ; `uintptr_t` en C++98. |
| 9 | `templates` | Templates de fonction et de classe | 07, 08 | Instanciation, définition dans l'en-tête, `.tpp`, contraintes sur le type, `const`. |
| 10 | `stl` | La STL : conteneurs, itérateurs, algorithmes | 08, 09 | Familles de conteneurs, adaptateurs, invalidation, `<algorithm>`, choix d'un conteneur par exercice, nombre de comparaisons de Ford-Johnson. |

---

### Concept 1 : Vue d'ensemble des modules C++

**Modules** : tous.

**À comprendre**
1. Dix modules, notés séparément, un dossier `exNN` et un Makefile par exercice ; le code doit compiler avec `c++ -Wall -Wextra -Werror` **et** rester du C++98 (« should still compile if you add the flag -std=c++98 ») [sujet].
2. Sans `-std=c++98`, g++ 11 compile en C++17 : `auto`, `nullptr`, `std::to_string` passent sans un mot ; avec, ils sont refusés [testé]. Conseil : mettre `-std=c++98` dans ses Makefile dès le module 00 [déduit].
3. Interdits et sanctions : `*printf`, `*alloc`, `free` → 0 ; `using namespace`, `friend` → **-42** ; conteneurs et `<algorithm>` avant le module 08 → **-42** ; toute bibliothèque externe, C++11, Boost [sujet]. La fiche ajoute le flag « Forbidden Function » pour une fonction non autorisée par l'exercice [fiche].
4. Une implémentation de fonction dans un en-tête (sauf template) → 0 à l'exercice ; chaque en-tête doit être autonome et protégé par un include guard → sinon 0 [sujet]. L'éditeur de liens refuse une fonction libre définie dans un en-tête inclus deux fois (`multiple definition`), le compilateur refuse un en-tête sans garde inclus deux fois (`redefinition of 'class Lampe'`) [testé].
5. Forme canonique orthodoxe obligatoire de CPP02 à CPP09, sauf mention (classes d'exception de CPP05, classes de CPP06 ex02) [sujet] ; la fiche ne note pas un exercice dont une classe non-interface ne la respecte pas (CPP04, 05, 08, 09) [fiche].
6. Ce qui remplace le C : `std::cout`/`std::cin`/`std::getline` au lieu de `printf`/`read`, `std::string` au lieu de `char *`, `new`/`delete` au lieu de `malloc`/`free`, `std::ifstream` au lieu de `open` (CPP01 ex04 : « Using C file manipulation functions is forbidden and will be considered cheating ») [sujet].
7. Pièges des flux en C++98 : `std::ifstream f(nom)` avec une `std::string` ne compile pas (`.c_str()`) ; après la fin de l'entrée, `std::getline` échoue à chaque appel (`eof=1 fail=1`) ; `std::setw` ne coupe pas [testé].
8. Pas de Norme, pas de README ; modification possible en soutenance [sujet]. Exercices facultatifs pour valider : 00 ex02, 01 ex06, 02 ex03, 03 ex03, 04 ex03 [sujet].

**Soutenance** : flags et C++98 vérifiés dès les prérequis, fonction dans un en-tête = exercice non noté, flag « Forbidden Function » pour `*printf`, `*alloc`, `free`, `using namespace`, `friend` [fiche]. Questions possibles : « recompile avec `-std=c++98` », « pourquoi pas de `printf` ? », « que fait ton programme sur Ctrl-D ? » (fiche CPP00 : « A segfault is not! ») [fiche ; déduit].

**Références** : `man g++` (`-std=`), cppreference « C++98 » et les mentions « (since C++11) » de chaque page (R3), manuel GCC « C++ Dialect Options » (R9).

**Expériences**
1. `c98.cpp` (`-DCAS=1|2|3`) sans `-std=c++98` : trois fois « compile » ; avec : les trois erreurs de 2.3. [testé]
2. `c++ -dM -E -x c++ /dev/null | grep __cplusplus` : `201703L` ; avec `-std=c++98` : `199711L`. [testé]
3. `entete/` (`a.cpp`, `main.cpp`, `outil.hpp`) : `multiple definition of 'triple(int)'` ; `garde/` : `redefinition of 'class Lampe'`. [testé]
4. `fichier.cpp -DSTRING` : `no matching function for call to 'std::basic_ifstream<char>::basic_ifstream(std::string&)'` ; sans : `fichier.cpp : ouvert`, `absent.txt : echec d'ouverture`. [testé]
5. `eof.cpp < /dev/null` : cinq tours `eof=1 fail=1` ; `printf 'un\ndeux\n' | ./a.out` : `[un]`, `[deux]`, puis échecs. [testé]
6. `setw.cpp` : `|     court|`, `|bien trop long|`, `|     court|court|`. [testé]

**Atelier interactif** : pas utile ; une checklist par module (flags, interdits, en-têtes, forme canonique à partir de 02, facultatifs, contrôles de la fiche) suffit.

**Quiz**
1. *`using namespace std;` dans un `.cpp` du module 00 : quelle note ?* **-42**.
2. *Un `std::vector` au module 05 ?* **Interdit** (-42) : la STL n'est permise qu'en 08 et 09.
3. *`c++ -Wall -Wextra -Werror` accepte `nullptr` : le code est-il conforme ?* **Non** : il doit compiler avec `-std=c++98` ajouté, qui le refuse.
4. *Une fonction membre courte définie dans le corps de la classe, dans le `.hpp` ?* **0 à l'exercice** (« Any function implementation put in a header file (except for function templates) »).

**Défi modification en soutenance** : « Ajoute `-std=c++98` à ton Makefile et recompile tout le module » ou « fais que ton programme interactif quitte proprement sur Ctrl-D ».

**Ressources** : R1, R2, R3, R9, R14.

---

### Concept 2 : Classes : encapsulation, `const`, `static`, listes d'initialisation

**Modules** : 00 (première classe, `static`, `const`), 01 (membres référence, pointeurs sur fonctions membres), 02 (membre `static const`, attributs `const`), puis tous.

**À comprendre**
1. Une classe regroupe des données et les fonctions qui les manipulent ; `private` cache, `public` expose. Le sujet : « anything that will always be used inside a class is private, and that anything that can be used outside a class is public » ; la fiche CPP00 : « Beginners tend to to make everything public. That's what you need to check here. » [sujet ; fiche].
2. Une méthode `const` (`int lire() const;`) promet de ne pas modifier l'objet : le compilateur refuse qu'elle le fasse (`increment of member … in read-only object`) [testé]. Seules les méthodes `const` sont appelables sur un objet `const` ou par une référence `const` [cppreference ; isocpp « const-correctness »].
3. La **liste d'initialisation** (`: _numero(n), _compteur(c)`) initialise les membres **avant** le corps du constructeur. C'est la seule façon d'initialiser un membre `const` ou une référence (`uninitialized const member`, `uninitialized reference member`) [testé].
4. Un membre `static` appartient à la classe, pas à chaque objet : un compteur partagé (`emis : 3` pour trois objets créés). Il se déclare dans la classe et se **définit une fois** dans un `.cpp`, sinon `undefined reference to 'Ticket::_emis'` [testé]. Une fonction membre `static` n'a pas de `this` et s'appelle par `Classe::fonction()`.
5. Un pointeur sur fonction membre (`void (Radio::*action)()`) désigne une méthode, et s'appelle **sur un objet** : `(r.*action)()` [testé ; isocpp « pointers-to-members »]. CPP01 ex05 l'exige [sujet].
6. Lien avec la carte gnl : `static` dans une classe n'est pas `static` dans une fonction C, mais les deux ont une durée de vie de tout le programme [déduit].

**Soutenance** : attributs privés et accesseurs (« Beginners tend to to make everything public », CPP00) ; pointeurs sur fonctions membres sans « ugly if/elseif/else » (CPP01 ex05, CPP05 ex03) [fiche]. Questions possibles : « pourquoi cette méthode est-elle `const` ? », « pourquoi ce membre est-il dans la liste d'initialisation ? », « à quoi sert ce `static` ? » [déduit].

**Références** : cppreference « Classes », « static members », « Constructors and member initializer lists » (R3) ; isocpp FAQ « const-correctness », « ctors » (R7).

**Expériences**
1. `constmeth.cpp` : `increment of member 'Thermometre::_lectures' in read-only object`. Retirer `const` de `lire` : compile. [testé, première partie]
2. `membres.cpp -DCAS=1` puis `-DCAS=2` : les deux erreurs ; sans `CAS` : compile, exit 0. [testé]
3. `statique.cpp` : `emis : 3` ; `-DOUBLI` : `undefined reference to 'Ticket::_emis'`. Prédire : le `Ticket c` créé dans un bloc puis détruit compte-t-il ? (Oui, 3.) [testé]
4. `ptrmembre.cpp` : `allumee`, `eteinte`. [testé]

**Atelier interactif** : « Qui voit quoi ». Une classe avec des membres `private`, `public`, `static`, `const` ; l'étudiant écrit des lignes dans `main` ou dans une méthode `const`, l'atelier dit si ça compile et pourquoi. À défaut, les expériences 1 à 3 en étapes.

**Quiz**
1. *Peut-on appeler une méthode non `const` sur un objet `const` ?* **Non**.
2. *Où initialiser un membre `int const _id;` ?* **Dans la liste d'initialisation**.
3. *Trois objets créés, un détruit : que vaut un compteur `static` incrémenté par le constructeur seulement ?* **3**.
4. *Faut-il un objet pour appeler une fonction par un pointeur sur fonction membre ?* **Oui**.

**Défi modification en soutenance** : « Ajoute un compteur des instances encore vivantes de ta classe et affiche-le à la fin du programme » ou « rends `const` toutes les méthodes qui peuvent l'être, et recompile ».

**Ressources** : R3, R7, R14.

---

### Concept 3 : Mémoire : pile, tas, `new`/`delete`, références et pointeurs

**Modules** : 01 (pile ou tas, `new[]`, références), 04 (propriété des objets, copie profonde), 07 (`new[]` obligatoire, `new int()`).

**À comprendre**
1. Un objet local vit sur la **pile** : son destructeur est appelé automatiquement à la fin du bloc. Un objet créé par `new` vit sur le **tas** jusqu'au `delete` [cppreference « new expression » ; testé : `ordre.cpp`].
2. Quand choisir ? Le tas quand l'objet doit survivre à la fonction qui le crée, ou quand sa taille n'est connue qu'à l'exécution ; la pile sinon [déduit]. La fiche CPP01 : « The student must justify their choices. » [fiche].
3. `new T[n]` va avec `delete[]` ; `new T` avec `delete`. Se tromper : pour un `int`, **aucun** symptôme sauf sous valgrind (`Mismatched free() / delete / delete []`) ; pour un `std::string`, g++ refuse avec `-Werror` (`free-nonheap-object`), sinon crash (exit 134) [testé].
4. `new int` laisse la valeur indéterminée ; `new int()` l'initialise à 0 (l'astuce que donne le sujet CPP07 ex02) [testé ; sujet].
5. Une **référence** est un autre nom pour un objet existant : elle doit être initialisée, ne peut pas être « nulle », ne change jamais d'objet. Un **pointeur** peut être `NULL`, changer de cible, et se tester [isocpp FAQ « references »]. Le sujet CPP01 ex02 : « this is simply another syntax for something you already do: address manipulation » [sujet].
6. Membre référence ou pointeur : la référence convient si l'objet désigné existe pendant toute la vie du possesseur et ne change pas ; le pointeur s'il peut manquer ou arriver plus tard [isocpp ; déduit]. (La fiche CPP01 ex03 donne le choix attendu ; la page pose la question sans y répondre pour l'exercice, §5.B.2.)
7. **Propriété** : qui fait le `delete` ? Une classe qui reçoit un pointeur doit savoir si elle en devient propriétaire. CPP04 ex03 : « The unequip() member function must NOT delete the Materia! » [sujet]. Deux propriétaires = double `delete` (concept 4).

**Soutenance** : justifier pile ou tas (CPP01 ex00), `new[]` et libération groupée (CPP01 ex01), `new[]` obligatoire (CPP07 ex02), fuites vérifiées avec valgrind ou `leaks` [fiche]. Questions possibles : « pourquoi `delete[]` ici ? », « qui libère cet objet ? », « pourquoi une référence et pas un pointeur ? » [déduit].

**Références** : cppreference « new expression », « delete expression » ; isocpp FAQ « freestore-mgmt », « references » (R7) ; manuel Valgrind (R10).

**Expériences**
1. `ordre.cpp` : sur la pile, les destructeurs s'affichent après `-- fin du bloc` ; sur le tas, au `delete`. [testé]
2. `deltab_int.cpp` : compile ; valgrind `Mismatched free() / delete / delete []`. `deltab.cpp` (std::string) : erreur de compilation `-Werror=free-nonheap-object` ; sans `-Werror`, `munmap_chunk(): invalid pointer`, exit 134. `-DBON` : `All heap blocks were freed`. [testé]
3. `newint.cpp` : `new int() : 0` ; `-DSANS_PARENTHESES` sous valgrind : `Conditional jump or move depends on uninitialised value(s)`. [testé]
4. `locale.cpp` (une fonction qui rend l'adresse d'une variable locale) : `address of local variable 'x' returned [-Werror=return-local-addr]`. Que vaudrait le pointeur après le retour ? (Rien d'utilisable : la variable n'existe plus.) [testé]

**Atelier interactif** : « Deux étagères », repris de gnl : la pile qui se vide à chaque fin de bloc, le tas qui garde tout jusqu'au `delete` ; l'étudiant crée des objets, sort des blocs, appelle `delete` ou `delete[]`, et voit les destructeurs, les fuites et les erreurs. À défaut, les expériences 1 et 2.

**Quiz**
1. *`int *t = new int[10];` : comment libérer ?* **`delete[] t;`**.
2. *`delete` sur un `new int[3]` : le compilateur prévient-il ?* **Non** (testé avec `-Wall -Wextra -Werror`) ; valgrind, oui.
3. *Une référence peut-elle être réassignée vers un autre objet ?* **Non**.
4. *Que vaut `*p` après `int *p = new int();` ?* **0**.

**Défi modification en soutenance** : « Ton objet créé sur le tas : fais-le vivre sur la pile, et dis ce qui change pour sa destruction » ou « remplace un membre pointeur par une référence (ou l'inverse) et explique ce que tu dois changer dans le constructeur ».

**Ressources** : R3, R7, R8, R10.

---

### Concept 4 : Forme canonique orthodoxe et surcharge d'opérateurs

**Modules** : 02 (règle posée, opérateurs, virgule fixe), 04 (copie profonde), 05 à 09 (règle partout), 07 (copie de tableau).

**À comprendre**
1. La forme canonique orthodoxe = quatre fonctions : constructeur par défaut, constructeur par copie, opérateur d'affectation par copie, destructeur [sujet CPP02]. C'est la « règle de trois » du C++98, plus le constructeur par défaut [cppreference `rule_of_three`].
2. **Qui est appelé quand** : `Trace b(a);` et `Trace c = a;` → constructeur par **copie** ; `c = b;` → **affectation** (l'objet existe déjà) [testé]. `Trace d = fabrique();` n'affiche que `defaut` : la copie est **élidée** par g++ ; avec `-fno-elide-constructors`, on voit `copie` deux fois [testé ; cppreference `copy_elision`]. La remarque « This line may be missing depending on your implementation » de la sortie de CPP02 ex00 ne vient pas de l'élision : la cause dépend de la façon d'écrire le constructeur par copie [sujet ; corrigé à la relecture du 2026-11-08].
3. Si on n'écrit rien, le compilateur fournit une copie **membre à membre** : un pointeur est copié, pas ce qu'il désigne. Deux objets, un bloc, deux `delete` : `free(): double free detected in tcache 2`, exit 134 [testé]. D'où la **copie profonde** exigée par CPP04 ex01, ex03 et CPP07 ex02 (« modifying either the original array or its copy after copying musn't affect the other array ») [sujet].
4. L'opérateur d'affectation reçoit un objet qui **a déjà** des ressources : il doit les libérer, et survivre à `x = x;`. Un `operator=` qui libère avant de copier lit de la mémoire libérée sur l'auto-affectation (valgrind `Invalid read`) [testé ; isocpp « self assignment »]. Il rend `*this` par référence pour permettre `a = b = c` [isocpp ; cppreference].
5. Surcharger un opérateur = écrire une fonction `operator+`, `operator<`… Pré-incrémentation `T &operator++()` (rend l'objet modifié), post-incrémentation `T operator++(int)` (paramètre muet, rend **l'ancienne** valeur) : `++m` affiche `11 min`, `m++` affiche `11 min` puis `m` vaut `12 min` [testé].
6. `operator<<` pour `std::ostream` est une fonction **non membre** (l'objet de gauche est le flux) qui rend le flux ; sans `friend` (interdit), elle passe par des accesseurs publics [sujet ; déduit].
7. **Virgule fixe, à la main** (CPP02, sans la classe) : avec 8 bits fractionnaires, on stocke l'entier `round(x × 2⁸)`. Pour 3,14 : 3,14 × 256 = 803,84, arrondi **804** ; relu, 804 / 256 = **3,140625** ; l'écart vient de l'arrondi ; le pas est 1/256 = 0,00390625 [testé : calcul `awk`]. `std::cout` affiche 3,140625 en `3.14062` (6 chiffres significatifs) [testé]. Les pages s'arrêtent là : pas de conversion écrite en C++, pas de classe (§5.B.1). L'étudiant refait le calcul pour les valeurs de son sujet et compare.

**Soutenance** : les quatre fonctions « présents et fonctionnels » (CPP02) ; forme canonique exigée de toute classe non-interface, « no empty copy assignment operators », copie profonde testée par `{ T tmp = original; }` (CPP04) [fiche]. Questions possibles : « que se passe-t-il si tu t'affectes à toi-même ? », « pourquoi telle ligne de constructeur par copie n'apparaît-elle pas ? » (élision) [déduit].

**Références** : cppreference `rule_of_three`, `copy_elision`, « operator overloading » (R3) ; isocpp FAQ « assignment-operators », « operator-overloading » (R7).

**Expériences**
1. `canon.cpp` : prédire chaque ligne, puis comparer à `defaut`, `copie`, `copie`, `affectation`, `defaut`, quatre `destructeur`. [testé]
2. Le même avec `-fno-elide-constructors` : `defaut`, `copie`, `destructeur`, `copie`, `destructeur` pour `fabrique()`. [testé]
3. `copie.cpp` : `meme bloc`, `free(): double free detected in tcache 2`, exit 134 ; valgrind `Invalid free()`. [testé]
4. `autoaff.cpp` sous valgrind : `Invalid read of size 1`. Ne pas regarder les octets affichés : ils changent d'une machine à l'autre. [testé]
5. `incr.cpp` : `11 min`, `11 min`, `12 min`. [testé]
6. `precision.cpp` : `3.14062`, `98765.4`, `0.0625`, `7` ; puis le calcul de la virgule fixe pour 3,14 avec `awk` ou à la main. [testé]

**Atelier interactif** : « Qui est appelé ? ». Des lignes de `main` à classer (copie, affectation, défaut, destructeur, élidé) ; l'atelier montre la trace réelle. À défaut, l'expérience 1 en « prédis puis teste ».

**Quiz**
1. *`T b = a;` appelle-t-il l'opérateur d'affectation ?* **Non** : le constructeur par copie.
2. *Une classe qui possède un `new[]`, sans constructeur par copie écrit : que se passe-t-il à la destruction d'une copie ?* **Double libération**.
3. *Que rend `x++` sur une classe bien écrite ?* **La valeur d'avant**.
4. *Avec 8 bits fractionnaires, quel est le plus petit pas représentable ?* **1/256 = 0,00390625**.

**Défi modification en soutenance** : « Ajoute un attribut qui pointe vers un tableau du tas à une de tes classes canoniques, et fais que la copie reste profonde » ou « fais afficher un message par chacune des quatre fonctions de la forme canonique ».

**Ressources** : R3, R7, R13.

---

### Concept 5 : Héritage : construction, `protected`, diamant

**Modules** : 03 (tout le module), 04 (base de la hiérarchie), 05 (base abstraite), 06 (classes dérivées vides).

**À comprendre**
1. `class Camion : public Vehicule` : un `Camion` **est un** `Vehicule` ; il hérite des membres, n'accède qu'aux `public` et `protected` de la base [cppreference `derived_class`].
2. **Ordre** : construction de la base, puis des membres, puis du corps ; destruction dans l'ordre exactement inverse (`Vehicule()`, `Moteur()`, `Camion()` / `~Camion`, `~Moteur`, `~Vehicule`) [testé]. La question du sujet CPP03 (« Destruction occurs in reverse order. Why? ») et de la fiche CPP04 (« Ask the student about constructor and destructor orders ») [sujet ; fiche].
3. Le constructeur de la dérivée choisit le constructeur de la base dans **sa** liste d'initialisation ; sinon, c'est celui par défaut [cppreference].
4. `protected` : visible des dérivées, caché du reste. La fiche CPP03 attend que les attributs de la base deviennent `protected` plutôt que d'être redéclarés [fiche].
5. Redéfinir une fonction dans la dérivée **masque** celle de la base ; un attribut de même nom aussi. `-Wshadow` (cité par le sujet CPP03) prévient quand un nom en cache un autre [sujet ; manuel GCC].
6. **Diamant** : si deux bases héritent de la même classe, la dérivée en contient **deux** copies (`Appareil()` deux fois, `request for member 'serie' is ambiguous`). Avec l'héritage `virtual`, une seule (`Appareil()` une fois), construite par la classe la plus dérivée [testé ; isocpp « multiple-inheritance »]. C'est le « trick » de CPP03 ex03 ; la page montre le mécanisme sur `Appareil`/`Scanner`/`Imprimante`/`Multifonction`, pas l'exercice (§5.B.3).

**Soutenance** : ordre des messages de construction et destruction démontré (CPP03, CPP04 : « Ask the student about constructor and destructor orders »), attributs `protected` non redéclarés, héritage virtuel pour le diamant (CPP03) [fiche]. Questions possibles : « pourquoi la destruction est-elle dans l'ordre inverse ? » (le sujet la pose), « combien de fois la base est-elle construite ? » [sujet ; déduit].

**Références** : cppreference `derived_class`, « Destructors » (R3) ; isocpp FAQ « multiple-inheritance » (« dreaded diamond ») (R7) ; manuel GCC `-Wshadow` (R9).

**Expériences**
1. `ordre.cpp` : prédire les six lignes de chaque moitié. [testé]
2. `diamant.cpp` : `Appareil()` deux fois, `sizeof = 8` ; `-DAMBIGU` : `request for member 'serie' is ambiguous`. [testé]
3. `diamant.cpp -DVIRT` : `Appareil()` une fois, `sizeof = 24` ; `-DVIRT -DAMBIGU` compile. Pourquoi la taille augmente-t-elle ? (pointeurs cachés vers la base partagée ; valeurs propres à l'ABI). [testé]

**Atelier interactif** : « L'arbre ». Une hiérarchie qu'on assemble (base, dérivées, `virtual` ou non) ; l'atelier affiche l'ordre des constructeurs et le nombre de sous-objets de base. À défaut, les expériences 2 et 3.

**Quiz**
1. *Qui est construit en premier : la base ou la dérivée ?* **La base**.
2. *Et détruit en premier ?* **La dérivée**.
3. *Sans `virtual`, combien de sous-objets `Appareil` dans un `Multifonction` ?* **Deux**.
4. *Un membre `protected` de la base est-il accessible depuis `main` ?* **Non**.

**Défi modification en soutenance** : « Ajoute une classe entre la base et une dérivée, et montre l'ordre des messages » ou « compile avec `-Wshadow` et corrige ce qu'il signale ».

**Ressources** : R3, R7, R9.

---

### Concept 6 : Polymorphisme : `virtual`, destructeur virtuel, classes abstraites et interfaces

**Modules** : 04 (tout le module), 05 (base abstraite), 06 (`dynamic_cast` exige une base polymorphe).

**À comprendre**
1. Une fonction `virtual` est choisie **à l'exécution**, selon le type réel de l'objet désigné par un pointeur ou une référence de base ; sans `virtual`, selon le type du pointeur [cppreference « virtual function specifier »]. C'est toute la différence que le sujet CPP04 ex00 fait voir avec ses classes « Wrong » [sujet].
2. Le polymorphisme passe par **pointeur ou référence**. Par valeur, l'objet est copié dans un objet de base et perd sa partie dérivée : **slicing** (`par valeur : 0`, `par reference : 2`, `copie : 0`) [testé]. Un tableau d'objets de base subit le même sort ; un tableau de pointeurs, non [déduit].
3. **Destructeur virtuel** : `delete` d'une dérivée par un pointeur de base n'appelle le destructeur de la dérivée que si celui de la base est `virtual`. Sinon : `~Vehicule` seul, 40 octets perdus [testé]. Règle de l'isocpp FAQ : « make your destructor virtual if your class has any virtual functions » [man].
4. g++ ne prévient que si la base est **déjà** polymorphe (`-Werror=delete-non-virtual-dtor`) ; une base sans aucune fonction virtuelle fuit sans avertissement [testé].
5. Une fonction **virtuelle pure** (`= 0`) rend la classe **abstraite** : on ne peut pas l'instancier (`cannot declare variable 'v' to be of abstract type 'Vehicule'`), seulement ses dérivées qui définissent toutes les fonctions pures [testé].
6. Une **interface**, en C++98, est une classe qui n'a que des fonctions virtuelles pures et un destructeur virtuel (le sujet : « pure abstract classes are commonly called interfaces ») [sujet].
7. `clone()` (CPP04 ex03) est un **constructeur virtuel** : une fonction virtuelle qui rend une copie de l'objet réel, puisqu'un constructeur ne peut pas être virtuel [isocpp FAQ « virtual-functions », « What is a “virtual constructor”? » : « You can get the effect of a virtual constructor by a virtual clone() member function »].

**Soutenance** : « makeSound() should be virtual! Verify it in the code. », « Ask an explanation of what will happen without the virtual keyword over Animal destructor. Test it. », erreur de compilation sur la classe abstraite (CPP04) [fiche]. Questions possibles : « que change `virtual` ? », « pourquoi pointeur ou référence et pas une valeur ? » [déduit].

**Références** : cppreference « virtual », `abstract_class` (R3) ; isocpp FAQ « virtual-functions » (R7) ; Stroustrup FAQ (destructeurs virtuels) (R8).

**Expériences**
1. `slicing.cpp` : prédire les trois lignes. [testé]
2. `dtor.cpp` (sans option) : `~Vehicule` seul ; valgrind `40 bytes in 1 blocks are definitely lost`. [testé]
3. `dtor.cpp -DPOLY` : erreur `delete-non-virtual-dtor`. `-DPOLY -DVIRTUEL` : `~Train`, `~Vehicule`, `All heap blocks were freed`. [testé]
4. `abstraite.cpp` : l'erreur et les deux `note`. [testé]

**Atelier interactif** : « L'aiguillage ». Un pointeur de base, trois objets réels possibles, un interrupteur `virtual` sur la fonction et un sur le destructeur ; l'atelier montre quelle version est appelée et ce que `delete` détruit. À défaut, les expériences 1 à 3.

**Quiz**
1. *Une fonction non virtuelle appelée par un pointeur de base qui désigne une dérivée : quelle version ?* **Celle de la base**.
2. *Pourquoi le destructeur de la base doit-il être virtuel ?* Pour que `delete` par un pointeur de base appelle aussi celui de la dérivée.
3. *Peut-on écrire `Vehicule v;` si `Vehicule` a une fonction `= 0` ?* **Non**.
4. *Une fonction prend un `Vehicule` par valeur et on lui passe un `Velo` : quelle version de `roues()` ?* **Celle de `Vehicule`** (slicing).

**Défi modification en soutenance** : « Retire `virtual` du destructeur de ta classe de base, lance valgrind, explique ce que tu vois, puis remets-le » (c'est presque mot pour mot la fiche CPP04).

**Ressources** : R3, R7, R8, R10.

---

### Concept 7 : Exceptions : lancer, rattraper, ne rien perdre

**Modules** : 05 (tout le module), 07 (`operator[]` hors limites), 08 (conteneur plein, recherche sans résultat), 09 (erreurs d'entrée).

**À comprendre**
1. `throw` lance un objet ; la pile se **déroule** jusqu'au premier `catch` dont le type correspond ; les destructeurs des objets locaux traversés sont appelés [cppreference « throw », « try-block »].
2. Rattraper **par référence** (`catch (std::exception const &e)`) : pas de copie, pas de slicing, la bonne version de `what()` [isocpp FAQ « exceptions »]. Le sujet CPP05 exige que ses exceptions se rattrapent par `catch (std::exception & e)` [sujet].
3. Hériter de `std::exception` et redéfinir `what()` : en C++98, `what()` est déclarée `throw()` ; l'oublier dans la redéfinition est une erreur (`looser exception specification on overriding virtual function`) [testé ; cppreference].
4. Une exception **saute** le code qui suit : un `delete` placé après un `throw` n'est jamais exécuté (400 octets perdus). Confier la mémoire à un objet local dont le destructeur libère : le déroulement l'appelle (`~Tampon`, aucun bloc perdu) [testé].
5. Un constructeur qui lance : l'objet n'existe pas, son destructeur **n'est pas** appelé ; ceux des membres déjà construits, si [testé]. Libérer dans le destructeur ce qui a été alloué avant un `throw` du constructeur ne marche donc pas [déduit].
6. Une exception que personne ne rattrape : `terminate called after throwing an instance of 'std::runtime_error'`, `what():  …`, **exit 134** (abort) [testé ; cppreference `terminate`].
7. Classes d'exception imbriquées (`Classe::Probleme`) : une classe déclarée dans une autre, pour l'espace de noms ; elles n'ont pas à être en forme canonique (sujet CPP05) [sujet].
8. Quand lancer, quand rendre une valeur d'erreur ? CPP08 ex00 laisse le choix (« you can either throw an exception or return an error value of your choice. If you need some inspiration, analyze how standard containers behave. ») [sujet].

**Soutenance** : exceptions rattrapables par `std::exception &` (CPP05), `std::exception` lancée hors limites (CPP07 ex02) [fiche]. Questions possibles : « que se passe-t-il si personne ne rattrape ? », « pourquoi rattraper par référence ? », « ce qui a été alloué avant le `throw` est-il libéré ? » [déduit].

**Références** : cppreference « Exceptions », `exception::what`, `terminate` (R6) ; isocpp FAQ « exceptions » (R7).

**Expériences**
1. `terminate.cpp` : deux lignes sur stderr, `exit 134`. [testé]
2. `what.cpp` : `panne` ; `-DSANS_THROW` : l'erreur. [testé]
3. `excfuite.cpp` sous valgrind : `rattrapee : panne`, `definitely lost: 400 bytes in 1 blocks` ; `-DRAII` : `~Tampon` avant `rattrapee : panne`, `All heap blocks were freed`. Pourquoi `~Tampon` s'affiche-t-il **avant** le message du `catch` ? [testé]
4. `ctorexc.cpp` : `Moteur()`, `Fusee() lance`, `~Moteur`, `rattrapee : allumage`. [testé]

**Atelier interactif** : « La remontée ». Une pile d'appels avec des objets locaux ; un bouton `throw` à un étage ; l'atelier détruit les objets étage par étage jusqu'au `catch`, ou jusqu'à `terminate`. À défaut, les expériences 3 et 4.

**Quiz**
1. *Une exception sort de `main` : code de sortie ?* **134** (abort).
2. *Pourquoi rattraper par référence ?* Pas de copie, pas de slicing.
3. *Le destructeur d'un objet dont le constructeur a lancé est-il appelé ?* **Non**.
4. *En C++98, que faut-il ajouter à `char const *what() const` dans une classe dérivée de `std::exception` ?* **`throw()`**.

**Défi modification en soutenance** : « Ajoute une nouvelle exception à une de tes classes, lance-la dans un cas précis et rattrape-la dans `main` par `std::exception &` » ou « fais afficher le message de toute exception non prévue au lieu de laisser le programme s'arrêter ».

**Ressources** : R6, R7, R8.

---

### Concept 8 : Les quatre casts du C++

**Modules** : 06 (tout le module ; « For each exercise, type conversion must be handled using a specific type of casting. Your choice will be reviewed during the defense. »).

**À comprendre**
1. Le cast C `(int)x` fait tout et ne dit pas quoi ; le C++ le découpe en quatre, chacun avec un domaine que le compilateur vérifie [cppreference ; isocpp].
2. **`static_cast`** : conversions connues à la compilation entre types liés (numériques, pointeur de base vers dérivée **sans vérification**, `void *`) : `static_cast<int>(3.99) = 3`, `static_cast<char>(65) = A` ; refuse deux pointeurs sans rapport (`invalid 'static_cast' from type 'double*' to type 'float*'`) [testé].
3. **`dynamic_cast`** : conversion vers une dérivée **vérifiée à l'exécution** ; exige une classe polymorphe (`source type is not polymorphic`) ; échec : `NULL` pour un pointeur, exception `std::bad_cast` pour une référence (`Train* : NULL`, `Train& : exception std::bad_cast`) [testé].
4. **`reinterpret_cast`** : réinterprète les bits (pointeur vers entier assez grand, et retour), sans aucune vérification ; le résultat n'a de sens que si on refait le chemin inverse [cppreference `reinterpret_cast`].
5. **`const_cast`** : ajoute ou retire `const` ; même adresse (`const_cast : meme adresse ? 1`). Modifier un objet **réellement** `const` par ce biais est indéfini [testé ; cppreference].
6. `uintptr_t` : entier non signé assez grand pour un pointeur, dans `<stdint.h>` en C++98 (`<cstdint>` est C++11 : `#error`) [testé].
7. Le sujet CPP06 interdit `<typeinfo>` dans ex02 [sujet] ; `std::bad_cast` y est déclarée [cppreference]. Comment rattraper l'échec sans l'inclure est une question que l'étudiant doit résoudre lui-même : la page ne la tranche pas (§5.B.2).
8. Choisir son cast se **défend** en soutenance [sujet]. La page explique le domaine de chacun ; elle ne dit pas lequel va avec quel exercice (la fiche le dit, §2.1 ; §5.B.2).

**Soutenance** : « Your choice will be reviewed during the defense » [sujet] ; la fiche vérifie un cast précis par exercice (voir 2.1, non repris dans la page, §5.B.2) [fiche]. Questions possibles : « pourquoi ce cast et pas un autre ? », « que se passe-t-il si le `dynamic_cast` échoue ? » [déduit].

**Références** : cppreference `static_cast`, `dynamic_cast`, `reinterpret_cast`, `const_cast` (R4) ; isocpp FAQ.

**Expériences**
1. `casts.cpp` : trois lignes ; `-DERREUR` : l'erreur de `static_cast`. Remplacer par `reinterpret_cast` : que dit le compilateur ? [première partie testée ; la variante est à faire par l'étudiant]
2. `dyncast.cpp` : `Velo*  : ok`, `Train* : NULL`, `Train& : exception std::bad_cast`. [testé]
3. `dyncast_nonpoly.cpp` : `source type is not polymorphic`. Ajouter un destructeur virtuel à `Outil` : compile, exit 0. [testé]
4. `cstdint.cpp` : `sizeof(uintptr_t) = 8` ; `-DCPP11` : `#error`. [testé]

**Atelier interactif** : « Le bon outil ». Une conversion décrite (double vers int, pointeur de base vers dérivée incertaine, pointeur vers entier, retirer `const`) et quatre casts ; l'atelier dit lequel compile, lequel vérifie, lequel est dangereux. Sans lien avec les exercices.

**Quiz**
1. *Quel cast vérifie le type réel à l'exécution ?* **`dynamic_cast`**.
2. *Un `dynamic_cast` de référence échoue : que se passe-t-il ?* **Exception `std::bad_cast`**.
3. *`static_cast<float *>(&un_double)` compile-t-il ?* **Non**.
4. *En C++98, quel en-tête pour `uintptr_t` ?* **`<stdint.h>`**.

**Défi modification en soutenance** : « Remplace un cast par un autre et explique pourquoi le compilateur accepte ou refuse » ou « ajoute une nouvelle classe à une hiérarchie et vérifie qu'un `dynamic_cast` la reconnaît ».

**Ressources** : R4, R7.

---

### Concept 9 : Templates de fonction et de classe

**Modules** : 07 (tout le module), 08 (templates sur un type de conteneur, `.tpp`).

**À comprendre**
1. Un template n'est pas une fonction : c'est un **patron** que le compilateur instancie pour chaque type utilisé (`doubler<int>`) [isocpp FAQ « templates »].
2. Il faut donc que la **définition** soit visible là où on l'utilise : définie dans un `.cpp`, elle donne `undefined reference to 'int doubler<int>(int)'` à l'édition de liens ; dans le `.hpp`, `42` [testé]. Sujet CPP07 : « Templates must be defined in the header files » ; CPP08 : implémentation possible dans un `.tpp` inclus par l'en-tête [sujet]. Exemptés de la règle « pas de fonction dans un en-tête » [sujet].
3. Le type paramètre doit savoir faire ce que le template lui demande (`<`, copie, `<<`…) ; sinon l'erreur apparaît à l'instanciation, souvent longue [déduit ; cppreference `function_template`]. Le sujet CPP07 ex00 : « must support all the comparison operators » [sujet].
4. Déduction des arguments : `doubler(21)` déduit `T = int` ; deux arguments de types différents pour un même `T` ne se déduisent pas [cppreference].
5. `const` et templates : un même template peut recevoir un `T` qui est `const` ou non ; CPP07 ex01 le signale (« Think carefully about how to support both const and non-const elements ») [sujet]. La page pose la question, pas la réponse pour l'exercice.
6. Template de classe : chaque fonction membre est elle aussi un template ; `Classe<int>` et `Classe<std::string>` sont deux types sans rapport [cppreference].
7. Les noms `swap`, `min`, `max` existent déjà dans `std` ; le `main` du sujet CPP07 appelle `::swap` pour désigner l'espace global [sujet ; déduit].

**Soutenance** : fonctionne avec des types simples et complexes, testé avec les fichiers joints de la fiche (CPP07) ; templates dans les en-têtes ou les `.tpp` [fiche ; sujet]. Questions possibles : « pourquoi ton template est-il dans le `.hpp` ? », « que doit savoir faire le type `T` ? » [déduit].

**Références** : isocpp FAQ « templates » (R7) ; cppreference `function_template`, « class template » (R3).

**Expériences**
1. `tpl/` : `c++ … doubler.cpp main.cpp` : `undefined reference to 'int doubler<int>(int)'` ; avec `-DDANS_HPP` : `42`. [testé]
2. Appeler `doubler` avec une `std::string` : prédire, puis lancer (`abab` pour `"ab"`) [testé] ; puis avec un type sans `+` : lire l'erreur [à faire par l'étudiant ; non lancé].
3. `newint.cpp` (concept 3) : l'astuce `new int()` du sujet CPP07 ex02. [testé]

**Atelier interactif** : « L'usine à fonctions ». Un template et des appels avec différents types ; l'atelier montre quelles instances le compilateur fabrique, et où l'erreur apparaît si le type ne convient pas. À défaut, l'expérience 1.

**Quiz**
1. *Template défini dans un `.cpp` et utilisé dans un autre : quelle erreur ?* **Édition de liens** (`undefined reference`).
2. *Une fonction template dans un `.hpp` : interdit comme les autres fonctions ?* **Non**, exception du sujet.
3. *`Boite<int>` et `Boite<char>` : même type ?* **Non**.
4. *À quoi sert un `.tpp` ?* À séparer l'implémentation d'un template, incluse par le `.hpp`.

**Défi modification en soutenance** : « Fais marcher ton template avec un type que tu définis toi-même (une petite classe), et dis ce qu'elle doit fournir ».

**Ressources** : R3, R7.

---

### Concept 10 : La STL : conteneurs, itérateurs, algorithmes

**Modules** : 08 (STL imposée « whenever they are appropriate »), 09 (un conteneur par exercice, Ford-Johnson).

**À comprendre**
1. **Conteneurs du C++98** : séquentiels (`vector`, `deque`, `list`), associatifs ordonnés (`set`, `multiset`, `map`, `multimap`), adaptateurs (`stack`, `queue`, `priority_queue`) qui enveloppent un autre conteneur. Pas de `unordered_*` ni d'`array` (C++11) [cppreference `container`].
2. Chacun a ses coûts : accès par indice en temps constant pour `vector`/`deque`, insertion au milieu en temps constant pour `list` (avec un itérateur), recherche en O(log n) pour `map`/`set`, clés **triées** et **uniques** pour `map` (`abricot 9` remplace `abricot 1`) [cppreference ; testé].
3. Un **itérateur** désigne un élément ; `begin()`/`end()` délimitent une plage, `end()` est **après** le dernier. Les algorithmes de `<algorithm>` (`find`, `sort`, `count`, `min_element`…) travaillent sur des plages, pas sur des conteneurs [cppreference].
4. **Invalidation** : après un `push_back` qui réalloue, les itérateurs et références d'un `vector` ne valent plus rien (valgrind `Invalid read of size 4`, alors que la valeur affichée paraît juste) ; ceux d'une `list` restent valables (`*it = 7` après 1000 `push_back`) [testé ; cppreference]. La croissance 1, 2, 4, 8… est celle de libstdc++ [testé ; déduit].
5. Les adaptateurs n'ont pas d'itérateurs (`'class std::stack<int>' has no member named 'begin'`) [testé]. Le sujet CPP08 ex02 en part [sujet].
6. **Module 09** : un conteneur ne sert qu'une fois dans tout le module, ex02 en exige deux [sujet] ; la fiche fait expliquer chaque choix et arrête l'évaluation sinon [fiche]. Points ouverts (§5.A.4) : `std::stack` utilise une `std::deque` par défaut ; un adaptateur « utilise »-t-il le conteneur qu'il enveloppe ? Et `std::string` compte-t-elle ? La page les signale sans trancher.
7. **Ford-Johnson** (fusion-insertion, Knuth 5.3.1) vise le **nombre de comparaisons**, pas le temps : dans le pire cas, F(n) = Σ ⌈log₂(3k/4)⌉, très proche de la borne théorique ⌈log₂ n!⌉ (n = 21 : 66 et 66 ; n = 3000 : 30 546 et 30 332), alors que `std::sort` de libstdc++ en fait 162 et 39 171 sur la même entrée [testé : `comparaisons.cpp` calcule la formule et compte les comparaisons de `std::sort` ; Wikipedia]. Le temps affiché (exigé par le sujet) dépend surtout des conteneurs et des copies ; le correcteur demande d'expliquer la différence entre les deux conteneurs [fiche]. Rien de l'algorithme lui-même n'est décrit dans les pages (§5.B.5).

**Soutenance** : algorithmes de la STL plutôt qu'une boucle manuelle (CPP08 ex00) ; « explain why they chose to use this container and not another », sinon arrêt (CPP09) ; « A brief explanation » de Ford-Johnson ; différence de temps entre les deux conteneurs (CPP09) [fiche]. Questions possibles : « que devient cet itérateur après insertion ? », « que minimise Ford-Johnson ? » [déduit].

**Références** : cppreference `container` (tableau d'invalidation), `vector/push_back`, `stack` (sauf « Member objects », §5.B.4), `<algorithm>` (R5) ; Knuth (R11) ; Wikipedia, pour la formule seulement (R12).

**Expériences**
1. `iterinval.cpp` sous valgrind : `capacite avant : 1`, `capacite apres : 2`, `Invalid read of size 4`, `*it = 1`. Pourquoi la valeur est-elle juste alors que la lecture est fautive ? [testé]
2. `capacite.cpp` : capacités 1, 2, 4, 8, 16, 32 ; `list … *it = 7`. [testé]
3. `stack.cpp` : l'erreur `begin`. [testé]
4. `map.cpp` : quatre lignes, clés triées. [testé]
5. `comparaisons.cpp` : la table n, borne, F(n), `sort`, `stable_sort`. Question : pour n = 5, combien de comparaisons faut-il **au moins** dans le pire cas ? (7.) [testé]
6. `shuf -i 1-1000 -n 3000 | wc -l` → `1000` ; `shuf -i 1-100000 -n 3000 | sort -u | wc -l` → `3000`. Que donne la commande de la fiche à ton programme ? [testé]

**Atelier interactif** : « Les étagères de la STL ». Les conteneurs côte à côte ; on insère, on supprime, on garde un itérateur, et l'atelier dit s'il reste valable et ce que coûte l'opération. Un second panneau compte les comparaisons faites par un tri sur une petite entrée (sans montrer d'algorithme d'exercice). À défaut, les expériences 1, 2 et 5.

**Quiz**
1. *Un itérateur de `vector` gardé avant un `push_back` qui réalloue : utilisable ?* **Non**.
2. *Un itérateur de `list` après un `push_back` ?* **Oui**.
3. *`std::stack` a-t-il `begin()` ?* **Non**.
4. *Que minimise Ford-Johnson ?* **Le nombre de comparaisons**.

**Défi modification en soutenance** : « Remplace le conteneur d'un de tes exercices du module 08 par un autre et dis ce qui change (code, coût, itérateurs) » ou « affiche le nombre de comparaisons faites par ton tri pour l'entrée donnée par le correcteur ».

**Ressources** : R5, R11, R12.

---

## 5. Incertitudes et décisions

### 5.A Incertitudes factuelles

1. **Feuilles de correction actuelles** : copies publiques de 2023 (CPP04, 05, 08 non datées), toutes antérieures aux versions de l'intra ; écarts nommés en 2.1 (titres CPP03, `Form`/`AForm` CPP05, `shuf` CPP09, en-tête « CPP Module 03 » de la copie CPP00). Transcriptions recoupées avec les captures sur un seul point. Les fichiers joints de CPP07 (`ex00.cpp`, `ex01.cpp`) et de CPP09 (`input.csv`) ne sont pas dans la copie publique. **À vérifier sur l'intra.**
2. **Le sujet CPP04 se contredit** : ses interfaces imposées contiennent `virtual ~ICharacter() {}` et `virtual ~IMateriaSource() {}`, des destructeurs **définis dans la classe**, donc dans un en-tête ; la règle commune dit « Any function implementation put in a header file (except for function templates) means 0 ». La fiche CPP04 demande des interfaces « exactly like required in the subject ». Lecture prudente : l'exemple du sujet fait exception pour ces deux lignes [déduit]. À trancher par l'auteur avant d'en parler dans une page.
3. **« create and fill an array of Animal objects »** (CPP04 ex01) : le texte dit « objects », le `main` d'exemple manipule des pointeurs et le slicing (2.3) rend un tableau d'objets de base inutile pour ce qu'il demande [sujet ; testé ; déduit]. La page polymorphisme montre le slicing sans parler de l'exercice.
4. **Conteneurs du module 09** : un adaptateur (`std::stack`, dont le conteneur par défaut est `std::deque` [cppreference]) « utilise »-t-il le conteneur qu'il enveloppe, au sens de « Once a container is used you cannot use it for the rest of the module » ? `std::string` est-elle un conteneur au sens du sujet ? Le sujet CPP08 appelle `std::stack` un des « STL Containers ». Pas de réponse dans le sujet ni la fiche [à vérifier auprès de l'auteur ou de la pédagogie].
5. **Banc** : gcc 11.4 et clang 14 d'Ubuntu 22.04 ; le compilateur et la version du cluster ne sont pas connus (même hypothèse que les cartes C). Les messages d'erreur cités sont ceux de g++ 11.4 ; clang les formule autrement (2.3 en donne trois). Les durées viennent d'un Mac à puce Apple chargé normalement, amd64 émulé.
6. **Pas de passe macOS** pour les programmes (seul `jot -r 3000 1 1000` a été lancé sur l'hôte : 3000 lignes, 959 valeurs différentes) ; la taille d'un `std::string` ou les comptes de `std::sort` diffèrent avec la libc++ d'Apple [à vérifier si une page les cite].
7. *(résolu le 2026-11-08)* `-Wreturn-local-addr` lancé au banc (`locale.cpp`) ; titre de la question isocpp sur le « virtual constructor » relu.
8. **Article de virgule fixe du sujet CPP02** : le PDF cite « this article from Berkeley » et trois pages sans URL visible dans le texte extrait ; l'URL de R13 est une supposition [à vérifier dans le PDF].
9. **Comportements indéfinis montrés** (`autoaff.cpp`, `iterinval.cpp`, `deltab*.cpp`, `copie.cpp`, `newint.cpp -DSANS_PARENTHESES`) : seules les lignes de valgrind et les messages de la glibc (`double free detected in tcache 2`, `munmap_chunk(): invalid pointer`, exit 134) sont stables d'une architecture à l'autre ; les octets affichés par `autoaff.cpp` diffèrent entre amd64 et arm64 [testé]. Les messages de la glibc dépendent de sa version (2.35 au banc).
10. **`badcast_sans_typeinfo.cpp`** : un programme qui rattrape l'échec d'un `dynamic_cast` de référence par `std::exception` sans inclure `<typeinfo>` a été lancé (`rattrapee comme std::exception : std::bad_cast`) [testé], puis **retiré de l'annexe** : c'est exactement la difficulté de CPP06 ex02 (§5.B.2).

### 5.B Décisions (proposées le 2026-11-08, à valider par l'auteur)

1. **Règle anti-corrigé** : aucune classe d'exercice écrite, ni son interface complète (`Contact`, `PhoneBook`, `Zombie`, `Weapon`, `HumanA`/`HumanB`, `Harl`, `Fixed`, `Point`, `ClapTrap`/`ScavTrap`/`FragTrap`/`DiamondTrap`, `Animal`/`Dog`/`Cat`/`WrongAnimal`/`Brain`, `AMateria`/`Ice`/`Cure`/`Character`/`MateriaSource`, `Bureaucrat`, `Form`/`AForm` et ses dérivées, `Intern`, `ScalarConverter`, `Serializer`, `Data`, `Base`/`A`/`B`/`C`, `Array`, `Span`, `MutantStack`, `BitcoinExchange`, `RPN`, `PmergeMe`) ; aucune fonction demandée ; aucune implémentation de Ford-Johnson, de conversion de scalaires, de calcul RPN, de recherche de date ni de virgule fixe en C++. Les notions se montrent sur des jouets neutres d'une dizaine de lignes (pas d'`Animal`, pas de `Point`, pas de `Base`/`A`/`B`/`C`, pas de tableau à indices vérifiés, pas de pile). La virgule fixe se calcule à la main sur 3,14, valeur absente des sorties du sujet CPP02. Les sorties d'exemple des sujets ne sont pas recopiées dans les pages. Bout à bout, les dix pages ne redonnent aucun exercice : à relire dans ce sens avant la PR.
2. **Ce que la fiche révèle** (choix du cast par exercice en CPP06, référence/pointeur en CPP01 ex03, `switch` avec `default` en CPP01 ex06, tableau de pointeurs sur fonctions membres en CPP05 ex03, héritage de `std::stack` en CPP08 ex02, `try`/`catch` et absence de `<typeinfo>` en CPP06 ex02) : **dans la carte** (étiqueté [fiche]), **pas dans les pages**. Les pages expliquent le mécanisme (domaine de chaque cast, référence contre pointeur, pointeur sur fonction membre, `dynamic_cast` qui rend `NULL` ou lance) et laissent l'étudiant faire le lien. Points à valider : (a) le `dynamic_cast` de référence qui lance `std::bad_cast` est demandé par le brief et par le module, mais il est à un pas de `identify(Base&)` ; je le garde, sans montrer comment se passer de `<typeinfo>`. (b) Le concept 3 (point 6) énonce la règle générale référence contre pointeur de l'isocpp FAQ (durée de vie, absence possible), qui est aussi ce qu'attend la fiche pour CPP01 ex03 : enseignement légitime, mais à accepter ou couper.
3. **Héritage virtuel** : expliqué (concept 5) sur `Appareil`/`Multifonction`, parce que c'est la notion du module 03 et que l'isocpp FAQ la traite ; le lien avec CPP03 ex03 n'est pas fait dans la page.
4. **`std::stack` et son membre protégé** : la section « Member objects » de cppreference (le conteneur sous-jacent) donne la clé de CPP08 ex02 ; les pages renvoient à la page `stack` pour le reste, sans pointer cette section ni la nommer.
5. **Ford-Johnson** : les pages donnent la formule du nombre de comparaisons, la borne ⌈log₂ n!⌉, le contraste avec `std::sort`, et renvoient à Knuth (cité par le sujet). Wikipedia est gardée pour la formule ; sa description pas à pas n'est pas recopiée. Aucune étape de l'algorithme (paires, suite de Jacobsthal, insertion binaire) n'est expliquée dans une page [à valider : faut-il au moins nommer la suite de Jacobsthal, que tout le monde cite ?].
6. **Doublons à CPP09 ex02** : la page STL signale que la commande Linux de la fiche ne produit pas de doublons et que celle pour OSX en produit, et que le sujet laisse le choix ; elle ne recommande rien.
7. **`-std=c++98`** : conseillé dans le Makefile dès le module 00 (concept 1), présenté comme un conseil, pas comme une règle du sujet.
8. **Flux (`iostream`, `getline`, `setw`, `ifstream`)** : pas de page à part ; ils vont dans la Vue d'ensemble (« ce qui remplace le C »), faute de onzième page. À revoir si l'auteur préfère une page « Flux et `std::string` » à la place de la Vue d'ensemble chargée.
9. **Slugs** : sans préfixe de module ; clé du projet `cpp`, titre « Modules C++ » ; les slugs intra `cpp-module-00` à `cpp-module-09` deviennent des alias (spec du 2026-10-25, « Modules »).

### 5.C Errata et rulings de la rédaction (2026-11-12)

Ce que les dix pages ont changé ou tranché par rapport à cette carte, d'après les relectures des tâches 2 à 11.

**Errata de la carte**

1. **Concept 4, point 2** (remarque « This line may be missing depending on your implementation » de CPP02 ex00) : la carte l'attribuait à l'élision de copie. Faux : la ligne marquée suit `Copy constructor called` (copie depuis un objet nommé, jamais élidée) et dépend de la façon d'écrire le constructeur par copie. **Corrigé** dans la carte (commit `2af2d5b`) ; la page ne relie pas cette remarque à l'élision.
2. **§2.1, ligne du module 09, et §5.B.6** : la carte ne comparait que le `shuf` du sujet et le `jot` de la fiche. Le sujet montre aussi « For OSX USER: » `jot -r 3000 1 100000`, qui tire avec remise (35 à 51 doublons sur six essais, macOS 26.3.1). **Corrigé** en §2.1 ; la page `stl` cite les deux commandes du sujet, étiquette la sortie du banc « sujet, Linux » et dit que `jot` n'est pas au banc (aucune `verif` pour lui). §5.A.6 ne cite encore que `jot -r 3000 1 1000` : les deux `jot` ont été lancés sur l'hôte.
3. **Concept 2, membre `static const` entier** : la valeur donnée dans la classe ne dispense de la définition hors classe que tant qu'on n'en prend ni l'adresse ni une référence (`std::min(T::_max, 3)` : `undefined reference`, testé au banc). La page `classes-et-encapsulation` le dit ; la carte ne le disait pas.
4. **Concept 5, point 6** : « construite par la classe la plus dérivée » est **retiré** de la page `heritage` (la phrase répond à la question des valeurs d'une branche du diamant, CPP03 ex03). La page dit seulement que la base virtuelle est construite une seule fois, avant les autres bases.
5. **§2.3, testers** : la page `vue-ensemble` écrit « Aucun tester public de référence n'est connu », et non qu'il n'en existe pas (la carte l'a [déduit]).

**Écarts tranchés à la rédaction (anti-corrigé, §5.B.1 et §5.B.2)**

6. **Virgule fixe** (concept 4, point 7 ; §5.B.1) : 5,25 sur 4 bits au lieu de 3,14 sur 8 bits (8 = le nombre de bits de CPP02) ; ni le pas 1/16 formulé comme l'ε de CPP02 ex02, ni la conversion inverse, ni « refais le calcul avec le sien ».
7. **Jouets** : `Signet` à la place de `Minutes` (opérateurs) ; `Trace` affiche ses signatures, pas « defaut / copie / affectation / destructeur » ; `_max = 10`, pas 8.
8. **Concept 3, point 6** (référence contre pointeur, §5.B.2 b) : seules les propriétés générales, appliquées aux paramètres ; la règle « attribut référence si l'objet existe toute la vie du possesseur » et le défi « remplace un membre pointeur par une référence » ne sont pas repris. `new int[5]()` (initialisation de CPP07 ex02) retiré ; la phrase sur les parenthèses de `new T()` restreinte au constructeur par défaut écrit.
9. **Concept 5** : l'essai « attribut homonyme dans la dérivée » et `-Wshadow` sur un attribut homonyme (structure de CPP03 ex03) retirés ; le diamant reste une question, sans dire quelle branche fixe les valeurs.
10. **Concept 7** : la phrase « une classe imbriquée n'a accès à aucun attribut de l'englobante » était fausse (g++ applique la règle C++11 en C++98, DR 45) : retirée, la page dit seulement que l'exception imbriquée n'a pas d'objet englobant. `std::auto_ptr` existe en C++98 : la page ne dit plus « aucun pointeur intelligent ». Lien cppreference `language/exceptions` (hors §3) remplacé par la FAQ isocpp `exceptions` (R7).
11. **Concept 8** : `static_cast<char>(65)` retiré (trop proche de l'affichage d'un `char` de CPP06 ex00) ; `uintptr_t` montré par sa seule taille et ses en-têtes, sans `reinterpret_cast` vers un entier ni « et l'inverse » (recette de CPP06 ex01) ; le renvoi de `casts` vers la page `exceptions` ne portait plus que sur `terminate` et le code 134, puis a été retiré (24) : la question « où, et comment, cette exception sera-t-elle rattrapée ? » est retirée (§5.A.10) ; le défi ne présume pas du cast choisi en ex02.
12. **Concept 9** : lien cppreference `class_template` (nommé au concept 9 mais absent de R3) retiré ; `::swap` (point 7) non évoqué ; la citation « must support all the comparison operators » n'est plus rattachée à « son premier exercice ».
13. **Concept 10 et §5.B.4 à §5.B.6** : adaptateurs montrés par la seule erreur `begin` ; conteneur par défaut (`std::deque`, `std::vector`) nommé dans l'encadré §5.A.4 seulement ; lien `stack` sans ancre. Wikipedia (R12) n'est liée **nulle part**, ni dans `stl` ni dans les outils : elle décrit l'algorithme pas à pas ; Knuth est cité « Merge Insertion, Page 184 », comme le sujet. La remarque « un programme qui refuse les doublons échoue au test OSX » n'est pas reprise : constat sans recommandation.
14. **Fiche** : « no empty copy assignment operators » (CPP04) non cité ; la troncature de `setw` (CPP00 ex01) non évoquée.
15. **Outils du projet** (`index.ts`) : six liens de §3.1 (cppreference `container` et `rule_of_three`, isocpp `ctors`, FAQ Stroustrup, GCC 11.4 « C++ Dialect Options », Valgrind Memcheck). Écartés des outils : la page `stack` (§5.B.4), Wikipedia (R12) et la copie wormav des fiches (R2), qui révèle des attentes par exercice (§5.B.2) ; `vue-ensemble` garde le lien wormav, là où elle présente les feuilles de correction et leurs dates.

**Rulings du plan et de l'exécution**

16. Un projet `cpp` pour dix modules ; flux dans la Vue d'ensemble (§5.B.8) ; banc libft réutilisé sans Dockerfile nouveau.
17. Alias : `sansPrefixeIntra` accepte `/^cpp-module-0\d$/` (et non `\d{2}`, comme l'écrivait le plan) : `cpp-module-10` est refusé, un module futur n'aurait pas de lien.
18. `dynamic_cast` de référence qui lance `std::bad_cast` : montré non rattrapé (code 134), sans `<typeinfo>` ni CPP06 ex02 (§5.A.10, §5.B.2 a).
19. Jacobsthal non nommé (§5.B.5) ; doublons de CPP09 : constat sans recommandation (§5.B.6).
20. Destructeurs `{}` des interfaces de CPP04 (§5.A.2) : signalés dans un encadré de `vue-ensemble`, sans trancher, avec renvoi à la feuille de correction de l'intra ; la fonction membre définie dans le corps de la classe y est présentée comme « 0 si l'on applique la règle à la lettre ».
21. `exceptions`, prédiction `reference` : `-DVALEUR` (rattrapage par valeur) compile d'abord avec `-Werror` (refus de `-Wcatch-value`), puis **sans `-Werror`**, annoncé comme démonstration d'erreur, pour montrer le slicing.

**Retiré à la relecture finale (2026-11-13)**

22. Retiré à la relecture finale : `casts`, `Vehicule` réduit à un destructeur virtuel et `Velo` vide (`Base`/`A` de CPP06 ex02). `Vehicule` déclare maintenant une fonction virtuelle `roues`, redéfinie dans `Velo` et jamais appelée ; `-DSANS_VIRTUEL` retire les deux fonctions virtuelles. La phrase « Le destructeur virtuel suffit » est retirée. Sorties inchangées au banc.
23. Retiré à la relecture finale : `casts`, le domaine de `reinterpret_cast` « un pointeur vers un entier assez grand pour le contenir » (devenu « entre types de pointeurs, et vers ou depuis des entiers, voir cppreference ») et « dont la taille suit celle d'un pointeur » pour `uintptr_t` (la page dit seulement que `<stdint.h>` n'est pas du C++98). Reste, couvert par le 11 : `taille.cpp` affiche `sizeof(void *)`, et l'explication dit que `uintptr_t` a la taille d'un pointeur au banc.
24. Retiré à la relecture finale : `casts`, prédiction `reference`, le renvoi à la page `exceptions` pour le code 134 ; le code est expliqué sur place (`terminate`, `abort`, `SIGABRT` 6, 128 + 6). Remplace la fin du 11 : `casts` ne renvoie plus à `exceptions` dans le texte ; `prerequis` et `precedent` pointent toujours vers elle.
25. Retiré à la relecture finale : `classes-et-encapsulation`, `plus_grand(int const &, int const &)` (le `max` de CPP07 ex00 pour des `int`), remplacé par `triple(int const &)` ; l'`undefined reference` tient toujours (sortie `triple : 30`).
26. Retiré à la relecture finale : `vue-ensemble`, `setw(10)` entre deux `|` sur des chaînes, et la phrase sur la chaîne plus longue que la largeur (colonnes de CPP00 ex01) ; la démonstration passe à `setw(6)` sur `42`, entre `[` et `]`, sans « largeur minimale ».
27. Retiré à la relecture finale : `polymorphisme`, le nom de l'entrée « virtual constructor » et le lien vers la page `virtual-functions` de la FAQ isocpp ; la question de la copie par un pointeur de base abstraite reste.
28. Retiré à la relecture finale : `heritage`, deux des trois questions du diamant (attribut homonyme, fonction redéfinie dans les deux branches) ; reste celle du constructeur de la base commune. Retiré aussi « Comment la rendre à nouveau accessible » (masquage).
29. Retiré à la relecture finale : `templates`, la signature complète de `operator<` dans l'essai ; la page demande quelle fonction membre ajouter à `Note`, et avec quel qualificatif.
30. Retiré à la relecture finale : `exceptions`, « pour un de ses exercices » dans la citation du sujet CPP08.
31. Retiré à la relecture finale : `memoire-references-pointeurs`, la première personne des paramètres (« je peux le modifier », « je le lis sans le copier »).
32. Retiré à la relecture finale : `index.ts`, `const N`, inutilisé.

**À faire valider par l'auteur (dans la PR)**

- Les rulings du plan (16 à 21) et les décisions §5.B, proposées le 2026-11-08 et appliquées telles quelles.
- L'encadré CPP04 de `vue-ensemble` (§5.A.2) : à reprendre si l'auteur tranche la contradiction du sujet.
- La citation de la fiche CPP00 dans `classes-et-encapsulation` (« Beginners tend to to make everything public… ») : prise dans la carte (§2.1, copie wormav), non relue à la source.
- Jacobsthal non nommé dans `stl` (§5.B.5) : faut-il au moins nommer la suite ?
- La question ouverte §5.A.4 (adaptateur et conteneur enveloppé, `std::string` comme conteneur) : l'encadré de `stl` la laisse ouverte et renvoie au campus.
- Le `-DVALEUR` compilé sans `-Werror` dans `exceptions` (21).
- Ruling du contrôleur (24) : la page `casts` ne pointe plus vers la page `exceptions` ni vers le `catch` de `std::exception` ; le code 134 y est expliqué sur place, la page `exceptions` ne change pas. `prerequis` et `precedent` de `casts` restent `exceptions`.

---

## Annexe A : programmes du banc

Ils montrent une notion sur un jouet. Aucun ne reprend une classe ou une fonction d'exercice. Les fichiers sont dans le dossier de travail de la session (`banc/`) ; les pages les recopieront dans leurs commandes.

Lancement :
- `docker run --rm --init --platform linux/amd64 -v "$PWD":/w -w /w horizon-docs-verif-libft:22.04-amd64 bash ./verif.sh` (référence) ;
- `docker run --rm --init -v "$PWD":/w -w /w horizon-libft-verif:22.04 bash ./verif.sh` (arm64, comparaison) ;
- `./temps.sh` : chaque vérification comme une page la lancerait (`bash --posix -c`, un `docker run` par commande), avec sa durée.

Options : `c++ -Wall -Wextra -Werror -std=c++98` (`CXX`) ; `-g` et `valgrind --leak-check=full --show-leak-kinds=all` (`VG`) quand la mémoire est en jeu ; variantes par `-D` (`CAS`, `VIRTUEL`, `POLY`, `BON`, `ERREUR`, `CPP11`, `DANS_HPP`, `RAII`, `SANS_THROW`, `OUBLI`, `STRING`, `VIRT`, `AMBIGU`, `SANS_PARENTHESES`). Seul `comparaisons.cpp` utilise une variable globale (un compteur d'outil de mesure, pas une solution).

### `verif.sh`

```sh
#!/bin/bash
# Lancé dans le conteneur, depuis /w. CXX = la ligne du sujet.
set -u
CXX="c++ -Wall -Wextra -Werror -std=c++98"
VG="valgrind --leak-check=full --show-leak-kinds=all"
t() { echo; echo "### $*"; }
t versions; c++ --version | head -1; valgrind --version; uname -m
t "c98 sans -std (defaut de g++ 11)"; for c in 1 2 3; do c++ -Wall -Wextra -Werror -DCAS=$c c98.cpp -o /tmp/a && echo "CAS=$c compile"; done
t "c98 avec -std=c++98"; for c in 1 2 3; do echo "-- CAS=$c"; $CXX -DCAS=$c c98.cpp -o /tmp/a 2>&1 | grep -E 'error' | head -3; done
t "c98 clang++ -std=c++98"; for c in 1 2 3; do echo "-- CAS=$c"; clang++ -Wall -Wextra -Werror -std=c++98 -DCAS=$c c98.cpp -o /tmp/a 2>&1 | grep -E 'error' | head -3; done
t constmeth; $CXX constmeth.cpp -o /tmp/a 2>&1 | grep -E 'error'; echo "exit ${PIPESTATUS[0]}"
t abstraite; $CXX abstraite.cpp -o /tmp/a 2>&1 | grep -E 'error|note' | head -4
t "dtor non virtuel, base sans autre virtuelle"; $CXX -g dtor.cpp -o /tmp/a && /tmp/a && $VG /tmp/a 2>&1 | grep -E 'definitely lost|in use at exit|ERROR SUMMARY'
t "dtor non virtuel, base polymorphe (-DPOLY)"; $CXX -DPOLY dtor.cpp -o /tmp/a 2>&1 | grep -E 'error' ; c++ -Wall -Wextra -std=c++98 -DPOLY dtor.cpp -o /tmp/a 2>&1 | grep -c warning
t "dtor virtuel"; $CXX -g -DVIRTUEL -DPOLY dtor.cpp -o /tmp/a && /tmp/a && $VG /tmp/a 2>&1 | grep -E 'definitely lost|in use at exit|All heap|ERROR SUMMARY'
t "deltab compile ?"; $CXX -g deltab.cpp -o /tmp/a 2>&1 | grep -E 'error|warning' | head -2; echo "exit ${PIPESTATUS[0]}"
t "deltab sous valgrind"; c++ -g -std=c++98 deltab.cpp -o /tmp/a && $VG /tmp/a 2>&1 | grep -E 'Mismatched|Invalid|ERROR SUMMARY|definitely' | head -5; /tmp/a; echo "exit sans valgrind: $?"
t "deltab_int"; $CXX -g deltab_int.cpp -o /tmp/a && echo compile && $VG /tmp/a 2>&1 | grep -E 'Mismatched|ERROR SUMMARY'
t "deltab -DBON"; $CXX -g -DBON deltab.cpp -o /tmp/a && $VG /tmp/a 2>&1 | grep -E 'All heap|ERROR SUMMARY'
t slicing; $CXX slicing.cpp -o /tmp/a && /tmp/a
t copie; $CXX -g copie.cpp -o /tmp/a && { /tmp/a; echo "exit $?"; }; $VG /tmp/a 2>&1 | grep -E 'Invalid free|ERROR SUMMARY|meme bloc'
t autoaff; $CXX -g autoaff.cpp -o /tmp/a && { /tmp/a | od -c | head -2; echo "exit ${PIPESTATUS[0]}"; }; $VG /tmp/a 2>&1 | grep -E 'Invalid read|ERROR SUMMARY' | head -3
t dyncast; $CXX dyncast.cpp -o /tmp/a && /tmp/a
t dyncast_nonpoly; $CXX dyncast_nonpoly.cpp -o /tmp/a 2>&1 | grep error
t casts; $CXX casts.cpp -o /tmp/a && /tmp/a; $CXX -DERREUR casts.cpp -o /tmp/a 2>&1 | grep error
t cstdint; $CXX cstdint.cpp -o /tmp/a && /tmp/a; $CXX -DCPP11 cstdint.cpp -o /tmp/a 2>&1 | grep -E 'error' | head -2
t "template defini dans le .cpp"; (cd tpl && $CXX doubler.cpp main.cpp -o /tmp/a 2>&1 | grep -E 'undefined|error' | head -3)
t "template defini dans le .hpp"; (cd tpl && $CXX -DDANS_HPP doubler.cpp main.cpp -o /tmp/a && /tmp/a)
t iterinval; $CXX -g iterinval.cpp -o /tmp/a && $VG /tmp/a 2>&1 | grep -E 'capacite|Invalid read|\*it|ERROR SUMMARY'
t capacite; $CXX capacite.cpp -o /tmp/a && /tmp/a
t terminate; $CXX terminate.cpp -o /tmp/a && { /tmp/a; echo "exit $?"; }
t "excfuite sans RAII"; $CXX -g excfuite.cpp -o /tmp/a && $VG /tmp/a 2>&1 | grep -E 'rattrapee|definitely lost:|ERROR SUMMARY'
t "excfuite RAII"; $CXX -g -DRAII excfuite.cpp -o /tmp/a && $VG /tmp/a 2>&1 | grep -E 'rattrapee|~Tampon|All heap|definitely lost:|ERROR SUMMARY'
t ctorexc; $CXX ctorexc.cpp -o /tmp/a && /tmp/a
t "what avec throw()"; $CXX what.cpp -o /tmp/a && /tmp/a
t "what sans throw()"; $CXX -DSANS_THROW what.cpp -o /tmp/a 2>&1 | grep -E 'error' | head -2
t comparaisons; $CXX comparaisons.cpp -o /tmp/a && /tmp/a
t "membres CAS=1"; $CXX -DCAS=1 membres.cpp -o /tmp/a 2>&1 | grep -E 'error' | head -3
t "membres CAS=2"; $CXX -DCAS=2 membres.cpp -o /tmp/a 2>&1 | grep -E 'error' | head -3
t "membres OK"; $CXX membres.cpp -o /tmp/a && /tmp/a; echo "exit $?"
t statique; $CXX statique.cpp -o /tmp/a && /tmp/a; $CXX -DOUBLI statique.cpp -o /tmp/a 2>&1 | grep -E 'undefined' | head -2
t canon; $CXX canon.cpp -o /tmp/a && /tmp/a
t "canon -fno-elide-constructors"; $CXX -fno-elide-constructors canon.cpp -o /tmp/a && /tmp/a | sed -n '/fabrique/,/fin/p'
t incr; $CXX incr.cpp -o /tmp/a && /tmp/a
t precision; $CXX precision.cpp -o /tmp/a && /tmp/a
t "virgule fixe a la main"; awk 'BEGIN{ x=3.14*256; printf "3.14 * 256 = %.4f\n", x; printf "arrondi : %d\n", int(x+0.5); printf "804 / 256 = %.6f\n", 804/256; printf "803 / 256 = %.6f\n", 803/256; printf "1 / 256 = %.8f\n", 1/256 }'
t ptrmembre; $CXX ptrmembre.cpp -o /tmp/a && /tmp/a
t "fichier std::string"; $CXX -DSTRING fichier.cpp -o /tmp/a 2>&1 | grep -E 'error' | head -2
t "fichier c_str"; $CXX fichier.cpp -o /tmp/a && { /tmp/a fichier.cpp; /tmp/a absent.txt; }
t "eof /dev/null"; $CXX eof.cpp -o /tmp/a && /tmp/a < /dev/null
t "eof deux lignes"; printf 'un\ndeux\n' | /tmp/a
t "diamant non virtuel"; $CXX diamant.cpp -o /tmp/a && /tmp/a; $CXX -DAMBIGU diamant.cpp -o /tmp/a 2>&1 | grep -E 'error' | head -2
t "diamant virtuel"; $CXX -DVIRT diamant.cpp -o /tmp/a && /tmp/a; $CXX -DVIRT -DAMBIGU diamant.cpp -o /tmp/a && echo "AMBIGU+VIRT compile"
t ordre; $CXX ordre.cpp -o /tmp/a && /tmp/a
t newint; $CXX -g newint.cpp -o /tmp/a && /tmp/a; $CXX -g -DSANS_PARENTHESES newint.cpp -o /tmp/a 2>&1 | grep -E 'error|warning' | head -2; c++ -g -std=c++98 -DSANS_PARENTHESES newint.cpp -o /tmp/a && $VG /tmp/a 2>&1 | grep -E 'Conditional|ERROR SUMMARY'
t setw; $CXX setw.cpp -o /tmp/a && /tmp/a
t stack; $CXX stack.cpp -o /tmp/a 2>&1 | grep error | head -1
t map; $CXX map.cpp -o /tmp/a && /tmp/a
t "fonction dans un en-tete"; (cd entete && $CXX a.cpp main.cpp -o /tmp/a 2>&1 | grep -E 'multiple|error' | head -2)
t "en-tete sans garde inclus deux fois"; (cd garde && $CXX main.cpp -o /tmp/a 2>&1 | grep -E 'error' | head -2)
t "shuf de la fiche"; shuf -i 1-1000 -n 3000 | wc -l; shuf -i 1-1000 -n 3000 | sort -u | wc -l; shuf -i 1-100000 -n 3000 | sort -u | wc -l
t "adresse d'une locale"; $CXX locale.cpp -o /tmp/a 2>&1 | grep -E 'error' | head -1
t "dynamic_cast apres ajout d'un destructeur virtuel"; sed 's/struct Outil {};/struct Outil { virtual ~Outil() {} };/' dyncast_nonpoly.cpp > /tmp/p.cpp && $CXX /tmp/p.cpp -o /tmp/a && /tmp/a; echo "exit $?"
t "doubler sur std::string"; printf '#include <iostream>\n#include <string>\n#include "doubler.hpp"\nint main() { std::cout << doubler(std::string("ab")) << std::endl; return 0; }\n' > /tmp/s.cpp && $CXX -DDANS_HPP -Itpl /tmp/s.cpp -o /tmp/a && /tmp/a
```

### `temps.sh`

```sh
#!/bin/bash
# Chaque commande comme une page la lancerait : un docker run, bash --posix -c.
I=horizon-docs-verif-libft:22.04-amd64
r() { local d=$(date +%s.%N); docker run --rm --init --platform linux/amd64 -v "$PWD":/w -w /w $I bash --posix -c "$1" > /tmp/out.$$ 2>&1; local s=$?; local f=$(date +%s.%N); printf '%5.1f s  exit %s  %s\n' $(echo "$f - $d" | bc) $s "$2"; }
CXX="c++ -Wall -Wextra -Werror -std=c++98"
r "$CXX -g dtor.cpp -o /tmp/a && valgrind --leak-check=full /tmp/a" "dtor + valgrind"
r "$CXX -g deltab_int.cpp -o /tmp/a && valgrind /tmp/a" "deltab_int + valgrind"
r "$CXX -g iterinval.cpp -o /tmp/a && valgrind /tmp/a" "iterinval + valgrind"
r "$CXX comparaisons.cpp -o /tmp/a && /tmp/a" "comparaisons"
r "$CXX -g autoaff.cpp -o /tmp/a && valgrind /tmp/a" "autoaff + valgrind"
r "$CXX terminate.cpp -o /tmp/a && /tmp/a; echo exit \$?" "terminate"
r "cd tpl && $CXX doubler.cpp main.cpp -o /tmp/a" "template .cpp"
r "$CXX map.cpp -o /tmp/a && /tmp/a" "map (STL, compile lourd)"
```

### `c98.cpp`

```cpp
// Trois mots de C++11 : -std=c++98 les refuse. c++ -DCAS=1|2|3
#include <string>
int main()
{
#if CAS == 1
	auto n = 42;
	return n - 42;
#elif CAS == 2
	int *p = nullptr;
	return p != 0;
#else
	std::string s = std::to_string(42);
	return s.size() != 2;
#endif
}
```

### `constmeth.cpp`

```cpp
// Une méthode const promet de ne pas modifier l'objet.
class Thermometre
{
	int _lectures;
public:
	Thermometre() : _lectures(0) {}
	int lire() const { _lectures++; return 20; }
};
int main() { Thermometre t; return t.lire() - 20; }
```

### `membres.cpp`

```cpp
// Membre const, membre référence : seulement par la liste d'initialisation.
// -DCAS=1 : membre const affecté dans le corps ; -DCAS=2 : référence oubliée.
class Badge
{
	int const _numero;
	int &_compteur;
public:
#if CAS == 1
	Badge(int n, int &c) : _compteur(c) { _numero = n; }
#elif CAS == 2
	Badge(int n, int &c) : _numero(n) { (void)c; }
#else
	Badge(int n, int &c) : _numero(n), _compteur(c) {}
#endif
	int numero() const { return _numero + _compteur; }
};
int main() { int c = 0; Badge b(7, c); return b.numero() - 7; }
```

### `statique.cpp`

```cpp
// Un membre static est partagé par toutes les instances ; il faut le définir une fois.
#include <iostream>
class Ticket
{
	static int _emis;
public:
	Ticket() { _emis++; }
	static int emis() { return _emis; }
};
#ifndef OUBLI
int Ticket::_emis = 0;
#endif
int main()
{
	Ticket a, b;
	{ Ticket c; }
	std::cout << "emis : " << Ticket::emis() << std::endl;
	return 0;
}
```

### `ptrmembre.cpp`

```cpp
// Un pointeur vers une fonction membre : il faut un objet pour l'appeler.
#include <iostream>
class Radio
{
public:
	void allumer() { std::cout << "allumee" << std::endl; }
	void eteindre() { std::cout << "eteinte" << std::endl; }
};
int main()
{
	void (Radio::*action)() = &Radio::allumer;
	Radio r;
	(r.*action)();
	action = &Radio::eteindre;
	(r.*action)();
	return 0;
}
```

### `entete/outil.hpp`

```cpp
#ifndef OUTIL_HPP
# define OUTIL_HPP
int triple(int x) { return 3 * x; }
#endif
```

### `entete/a.cpp`

```cpp
#include "outil.hpp"
int a() { return triple(1); }
```

### `entete/main.cpp`

```cpp
#include "outil.hpp"
int a();
int main() { return triple(a()) - 9; }
```

### `garde/lampe.hpp`

```cpp
class Lampe
{
	int _watts;
};
```

### `garde/main.cpp`

```cpp
#include "lampe.hpp"
#include "lampe.hpp"
int main() { return 0; }
```

### `fichier.cpp`

```cpp
// En C++98, le constructeur de std::ifstream prend un char const *. -DSTRING pour lui donner une std::string.
#include <fstream>
#include <iostream>
#include <string>
int main(int argc, char **argv)
{
	std::string nom = (argc > 1) ? argv[1] : "absent.txt";
#ifdef STRING
	std::ifstream f(nom);
#else
	std::ifstream f(nom.c_str());
#endif
	std::cout << nom << " : " << (f.is_open() ? "ouvert" : "echec d'ouverture") << std::endl;
	return 0;
}
```

### `eof.cpp`

```cpp
// Après la fin de l'entrée (Ctrl-D, fichier vide), std::getline échoue à chaque appel.
// Une boucle qui ne teste pas le flux tourne sans fin : on s'arrête à 5 tours.
#include <iostream>
#include <string>
int main()
{
	std::string s;
	for (int tour = 1; tour <= 5; tour++)
	{
		std::getline(std::cin, s);
		std::cout << "tour " << tour << " : [" << s << "] eof=" << std::cin.eof() << " fail=" << std::cin.fail() << std::endl;
	}
	return 0;
}
```

### `setw.cpp`

```cpp
// std::setw fixe une largeur MINIMALE : il ne coupe pas.
#include <iostream>
#include <iomanip>
int main()
{
	std::cout << "|" << std::setw(10) << std::right << "court" << "|" << std::endl;
	std::cout << "|" << std::setw(10) << std::right << "bien trop long" << "|" << std::endl;
	std::cout << "|" << std::setw(10) << "court" << "|" << "court" << "|" << std::endl;
	return 0;
}
```

### `ordre.cpp`

```cpp
// Ordre de construction et de destruction : base, membres, corps ; puis l'inverse.
#include <iostream>
struct Moteur { Moteur() { std::cout << "Moteur()" << std::endl; } ~Moteur() { std::cout << "~Moteur" << std::endl; } };
struct Vehicule { Vehicule() { std::cout << "Vehicule()" << std::endl; } ~Vehicule() { std::cout << "~Vehicule" << std::endl; } };
struct Camion : Vehicule
{
	Moteur m;
	Camion() { std::cout << "Camion()" << std::endl; }
	~Camion() { std::cout << "~Camion" << std::endl; }
};
int main()
{
	{ std::cout << "-- pile" << std::endl; Camion c; std::cout << "-- fin du bloc" << std::endl; }
	std::cout << "-- tas" << std::endl;
	Camion *p = new Camion;
	delete p;
	return 0;
}
```

### `deltab.cpp`

```cpp
// new[] doit aller avec delete[]. -DBON pour la bonne paire.
#include <string>
int main()
{
	std::string *t = new std::string[3];
#ifdef BON
	delete[] t;
#else
	delete t;
#endif
	return 0;
}
```

### `deltab_int.cpp`

```cpp
// Même erreur avec des int : le compilateur ne dit rien, valgrind si.
int main()
{
	int *t = new int[3];
	t[0] = 1;
	delete t;
	return 0;
}
```

### `newint.cpp`

```cpp
// new int : valeur indéterminée ; new int() : initialisé à 0.
#include <iostream>
int main()
{
	int *a = new int();
	std::cout << "new int() : " << *a << std::endl;
#ifdef SANS_PARENTHESES
	int *b = new int;
	if (*b == 0) std::cout << "zero" << std::endl;
	delete b;
#endif
	delete a;
	return 0;
}
```

### `locale.cpp`

```cpp
// Rendre l'adresse d'une variable locale.
int *mauvais() { int x = 42; return &x; }
int main() { return mauvais() != 0; }
```

### `canon.cpp`

```cpp
// Qui est appelé ? Constructeur par défaut, par copie, opérateur d'affectation, destructeur.
#include <iostream>
class Trace
{
public:
	Trace() { std::cout << "defaut" << std::endl; }
	Trace(Trace const &) { std::cout << "copie" << std::endl; }
	Trace &operator=(Trace const &) { std::cout << "affectation" << std::endl; return *this; }
	~Trace() { std::cout << "destructeur" << std::endl; }
};
Trace fabrique() { return Trace(); }
int main()
{
	std::cout << "-- Trace a;" << std::endl;    Trace a;
	std::cout << "-- Trace b(a);" << std::endl; Trace b(a);
	std::cout << "-- Trace c = a;" << std::endl; Trace c = a;
	std::cout << "-- c = b;" << std::endl;       c = b;
	std::cout << "-- Trace d = fabrique();" << std::endl; Trace d = fabrique();
	std::cout << "-- fin" << std::endl;
	return 0;
}
```

### `copie.cpp`

```cpp
// Copie par défaut d'une classe qui possède un pointeur : deux objets, un seul bloc.
#include <iostream>
class Carnet
{
	int *_pages;
public:
	Carnet() : _pages(new int[4]) {}
	~Carnet() { delete[] _pages; }
	int *pages() const { return _pages; }
};
int main()
{
	Carnet a;
	{
		Carnet b(a);
		std::cout << (a.pages() == b.pages() ? "meme bloc" : "blocs differents") << std::endl;
	}
	return 0;
}
```

### `autoaff.cpp`

```cpp
// operator= naïf : libère d'abord, copie ensuite. Et si on s'affecte à soi-même ?
#include <iostream>
#include <cstring>
class Etiquette
{
	char *_txt;
public:
	Etiquette(char const *s) : _txt(new char[std::strlen(s) + 1]) { std::strcpy(_txt, s); }
	~Etiquette() { delete[] _txt; }
	Etiquette &operator=(Etiquette const &o)
	{
		delete[] _txt;
		_txt = new char[std::strlen(o._txt) + 1];
		std::strcpy(_txt, o._txt);
		return *this;
	}
	char const *txt() const { return _txt; }
};
int main()
{
	Etiquette e("bonjour");
	Etiquette &meme = e;
	e = meme;
	std::cout << e.txt() << std::endl;
	return 0;
}
```

### `incr.cpp`

```cpp
// ++x et x++ sur une classe : deux signatures, deux valeurs rendues.
#include <iostream>
class Minutes
{
	int _m;
public:
	Minutes(int m) : _m(m) {}
	Minutes &operator++() { _m++; return *this; }
	Minutes operator++(int) { Minutes avant(*this); _m++; return avant; }
	int valeur() const { return _m; }
};
std::ostream &operator<<(std::ostream &o, Minutes const &m) { return o << m.valeur() << " min"; }
int main()
{
	Minutes m(10);
	std::cout << ++m << std::endl;
	std::cout << m++ << std::endl;
	std::cout << m << std::endl;
	return 0;
}
```

### `precision.cpp`

```cpp
// Combien de chiffres std::cout affiche-t-il pour un float ? (précision par défaut : 6)
#include <iostream>
int main()
{
	std::cout << 3.140625f << std::endl;
	std::cout << 98765.4321f << std::endl;
	std::cout << 0.0625f << std::endl;
	std::cout << 7.0f << std::endl;
	return 0;
}
```

### `diamant.cpp`

```cpp
// Deux chemins vers la même base. -DVIRT : héritage virtuel.
#include <iostream>
#ifdef VIRT
# define V virtual
#else
# define V
#endif
struct Appareil { int serie; Appareil() : serie(0) { std::cout << "Appareil()" << std::endl; } };
struct Scanner : V Appareil { Scanner() { std::cout << "Scanner()" << std::endl; } };
struct Imprimante : V Appareil { Imprimante() { std::cout << "Imprimante()" << std::endl; } };
struct Multifonction : Scanner, Imprimante { Multifonction() { std::cout << "Multifonction()" << std::endl; } };
int main()
{
	Multifonction m;
#ifdef AMBIGU
	m.serie = 1;
#endif
	std::cout << "sizeof = " << sizeof(m) << std::endl;
	return 0;
}
```

### `slicing.cpp`

```cpp
// Passer un objet dérivé PAR VALEUR coupe la partie dérivée.
#include <iostream>
struct Vehicule { virtual ~Vehicule() {} virtual int roues() const { return 0; } };
struct Velo : Vehicule { int roues() const { return 2; } };
void par_valeur(Vehicule v) { std::cout << "par valeur : " << v.roues() << std::endl; }
void par_ref(Vehicule const &v) { std::cout << "par reference : " << v.roues() << std::endl; }
int main()
{
	Velo b;
	par_valeur(b);
	par_ref(b);
	Vehicule copie = b;
	std::cout << "copie : " << copie.roues() << std::endl;
	return 0;
}
```

### `dtor.cpp`

```cpp
// delete d'un objet dérivé par un pointeur de base. -DVIRTUEL : destructeur virtuel.
// -DPOLY : la base a aussi une autre fonction virtuelle.
#include <iostream>
struct Vehicule
{
#ifdef POLY
	virtual int roues() const { return 0; }
#endif
#ifdef VIRTUEL
	virtual
#endif
	~Vehicule() { std::cout << "~Vehicule" << std::endl; }
};
struct Train : Vehicule
{
	int *wagons;
	Train() : wagons(new int[10]) {}
	~Train() { delete[] wagons; std::cout << "~Train" << std::endl; }
};
int main() { Vehicule *v = new Train; delete v; return 0; }
```

### `abstraite.cpp`

```cpp
// Une fonction virtuelle pure rend la classe abstraite.
class Vehicule
{
public:
	virtual ~Vehicule() {}
	virtual int roues() const = 0;
};
int main() { Vehicule v; return 0; }
```

### `excfuite.cpp`

```cpp
// Une exception saute le delete. -DRAII : la mémoire appartient à un objet local.
#include <iostream>
#include <stdexcept>
struct Tampon
{
	int *p;
	Tampon() : p(new int[100]) {}
	~Tampon() { delete[] p; std::cout << "~Tampon" << std::endl; }
};
void travail()
{
#ifdef RAII
	Tampon t;
#else
	int *p = new int[100];
#endif
	throw std::runtime_error("panne");
#ifndef RAII
	delete[] p;
#endif
}
int main()
{
	try { travail(); }
	catch (std::exception const &e) { std::cout << "rattrapee : " << e.what() << std::endl; }
	return 0;
}
```

### `ctorexc.cpp`

```cpp
// Un constructeur qui lance : l'objet n'a jamais existé, son destructeur n'est pas appelé.
#include <iostream>
#include <stdexcept>
struct Moteur
{
	Moteur() { std::cout << "Moteur()" << std::endl; }
	~Moteur() { std::cout << "~Moteur" << std::endl; }
};
struct Fusee
{
	Moteur m;
	Fusee() { std::cout << "Fusee() lance" << std::endl; throw std::runtime_error("allumage"); }
	~Fusee() { std::cout << "~Fusee" << std::endl; }
};
int main()
{
	try { Fusee f; }
	catch (std::exception const &e) { std::cout << "rattrapee : " << e.what() << std::endl; }
	return 0;
}
```

### `what.cpp`

```cpp
// En C++98, what() de std::exception est déclarée throw(). -DSANS_THROW pour l'oublier.
#include <iostream>
#include <exception>
class Panne : public std::exception
{
public:
#ifdef SANS_THROW
	char const *what() const { return "panne"; }
#else
	char const *what() const throw() { return "panne"; }
#endif
};
int main()
{
	try { throw Panne(); }
	catch (std::exception const &e) { std::cout << e.what() << std::endl; }
	return 0;
}
```

### `terminate.cpp`

```cpp
// Une exception que personne ne rattrape.
#include <stdexcept>
int main() { throw std::runtime_error("personne ne me rattrape"); }
```

### `casts.cpp`

```cpp
// static_cast entre types liés ; il refuse deux pointeurs sans rapport. -DERREUR pour le voir.
#include <iostream>
int main()
{
	double d = 3.99;
	int i = static_cast<int>(d);
	std::cout << "static_cast<int>(3.99) = " << i << std::endl;
	std::cout << "static_cast<char>(65) = " << static_cast<char>(65) << std::endl;
	int const c = 7;
	int const *pc = &c;
	int *p = const_cast<int *>(pc);
	std::cout << "const_cast : meme adresse ? " << (static_cast<void const *>(p) == static_cast<void const *>(pc)) << std::endl;
#ifdef ERREUR
	float *f = static_cast<float *>(&d);
	(void)f;
#endif
	return 0;
}
```

### `dyncast.cpp`

```cpp
// dynamic_cast : pointeur -> NULL si raté, référence -> exception std::bad_cast.
#include <iostream>
#include <typeinfo>
struct Vehicule { virtual ~Vehicule() {} };
struct Velo : Vehicule {};
struct Train : Vehicule {};
int main()
{
	Vehicule *v = new Velo;
	std::cout << "Velo*  : " << (dynamic_cast<Velo *>(v) ? "ok" : "NULL") << std::endl;
	std::cout << "Train* : " << (dynamic_cast<Train *>(v) ? "ok" : "NULL") << std::endl;
	try
	{
		Train &t = dynamic_cast<Train &>(*v);
		(void)t;
		std::cout << "Train& : ok" << std::endl;
	}
	catch (std::bad_cast const &e)
	{
		std::cout << "Train& : exception " << e.what() << std::endl;
	}
	delete v;
	return 0;
}
```

### `dyncast_nonpoly.cpp`

```cpp
// dynamic_cast vers le bas exige une classe polymorphe (au moins une fonction virtuelle).
struct Outil {};
struct Marteau : Outil {};
int main() { Outil *o = new Marteau; Marteau *m = dynamic_cast<Marteau *>(o); delete o; return m == 0; }
```

### `cstdint.cpp`

```cpp
// En C++98, <cstdint> n'existe pas ; <stdint.h> (en-tête C) oui.
#ifdef CPP11
# include <cstdint>
#else
# include <stdint.h>
#endif
#include <iostream>
int main() { std::cout << "sizeof(uintptr_t) = " << sizeof(uintptr_t) << std::endl; return 0; }
```

### `tpl/doubler.hpp`

```cpp
#ifndef DOUBLER_HPP
# define DOUBLER_HPP
template <typename T>
T doubler(T x);
# ifdef DANS_HPP
template <typename T>
T doubler(T x) { return x + x; }
# endif
#endif
```

### `tpl/doubler.cpp`

```cpp
#include "doubler.hpp"
#ifndef DANS_HPP
template <typename T>
T doubler(T x) { return x + x; }
#endif
```

### `tpl/main.cpp`

```cpp
#include <iostream>
#include "doubler.hpp"
int main() { std::cout << doubler(21) << std::endl; return 0; }
```

### `iterinval.cpp`

```cpp
// Un itérateur pris avant push_back ne vaut plus rien si le vector a réalloué.
#include <iostream>
#include <vector>
int main()
{
	std::vector<int> v;
	v.push_back(1);
	std::vector<int>::iterator it = v.begin();
	std::cout << "capacite avant : " << v.capacity() << std::endl;
	v.push_back(2);
	std::cout << "capacite apres : " << v.capacity() << std::endl;
	std::cout << "*it = " << *it << std::endl;
	return 0;
}
```

### `capacite.cpp`

```cpp
// Quand un vector réalloue-t-il ? (dépend de l'implémentation : ici libstdc++)
#include <iostream>
#include <vector>
#include <list>
int main()
{
	std::vector<int> v;
	std::size_t cap = 0;
	for (int i = 0; i < 20; i++)
	{
		v.push_back(i);
		if (v.capacity() != cap)
		{
			cap = v.capacity();
			std::cout << "taille " << v.size() << " -> capacite " << cap << std::endl;
		}
	}
	std::list<int> l(1, 7);
	std::list<int>::iterator it = l.begin();
	for (int i = 0; i < 1000; i++)
		l.push_back(i);
	std::cout << "list, apres 1000 push_back : *it = " << *it << std::endl;
	return 0;
}
```

### `stack.cpp`

```cpp
// std::stack n'a pas d'itérateurs.
#include <stack>
int main() { std::stack<int> s; s.push(1); return *s.begin(); }
```

### `map.cpp`

```cpp
// Une std::map garde ses clés triées, quel que soit l'ordre d'insertion.
#include <iostream>
#include <map>
#include <string>
int main()
{
	std::map<std::string, int> m;
	m["poire"] = 3; m["abricot"] = 1; m["mangue"] = 2; m["abricot"] = 9;
	for (std::map<std::string, int>::const_iterator it = m.begin(); it != m.end(); ++it)
		std::cout << it->first << " " << it->second << std::endl;
	std::cout << "taille " << m.size() << std::endl;
	return 0;
}
```

### `comparaisons.cpp`

```cpp
// Combien de comparaisons pour trier n éléments ? Borne : ceil(log2(n!)).
// F(n) : formule du nombre de comparaisons de Ford-Johnson dans le pire cas (Knuth, 5.3.1).
// On compte aussi ce que font std::sort et std::stable_sort sur une entrée fixe.
#include <iostream>
#include <vector>
#include <algorithm>
#include <cmath>
static long g_n;
static bool moins(int a, int b) { g_n++; return a < b; }
static int plafond_log2(double x) { int k = 0; while (std::pow(2.0, k) < x) k++; return k; }
int main()
{
	int const tailles[] = {5, 10, 21, 100, 3000};
	for (int t = 0; t < 5; t++)
	{
		int n = tailles[t];
		double lf = 0; long f = 0;
		for (int k = 2; k <= n; k++) lf += std::log(k) / std::log(2.0);
		for (int k = 1; k <= n; k++) f += plafond_log2(3.0 * k / 4.0);
		std::vector<int> v;
		for (int k = 0; k < n; k++) v.push_back((k * 7919) % n);
		std::vector<int> w(v);
		g_n = 0; std::sort(v.begin(), v.end(), moins); long cs = g_n;
		g_n = 0; std::stable_sort(w.begin(), w.end(), moins); long cst = g_n;
		std::cout << "n=" << n << " borne=" << static_cast<long>(std::ceil(lf - 1e-9))
			<< " F(n)=" << f << " sort=" << cs << " stable_sort=" << cst << std::endl;
	}
	return 0;
}
```

Calcul de la virgule fixe (concept 4), dans `verif.sh` : `awk` sur 3,14 × 256, l'arrondi, 804 / 256, 803 / 256 et 1 / 256. Commande de la fiche CPP09 : `shuf -i 1-1000 -n 3000 | wc -l` → 1000 ; `| sort -u | wc -l` → 1000 ; `shuf -i 1-100000 -n 3000 | sort -u | wc -l` → 3000.
