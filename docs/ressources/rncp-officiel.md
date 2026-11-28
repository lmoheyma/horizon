# Titres RNCP de 42 : exigences officielles

Source : pages « Titre RNCP 6 » et « Titre RNCP 7 » de l'intra, copiées par l'auteur le 2026-10-24. Outil officiel de vérification cité par ces pages : https://gcc.42.fr

## Conditions communes aux deux titres
- Compléter le tronc commun.
- Avoir validé deux projets de groupe après le tronc commun.
- Level : 17 (RNCP 6), 21 (RNCP 7).
- Événements pédagogiques depuis le début du cursus, hors events de type extern et association : 10 (RNCP 6), 15 (RNCP 7).
- Au moins 2 expériences professionnelles à temps plein (Work Experience I & II, Startup Experience, éventuellement alternance / apprentissage en équivalent temporel ; pas de part-time).
- Valider un projet de la catégorie « Suite » (prédécesseur entre parenthèses) : 42sh (minishell), BADASS (NetPractice), DoomNukem (cub3d), Inception Of Things (inception), HumanGL (scop), kfs-2 (kfs-1), Override (rainfall), Pestilence (famine), RT (miniRT), Total perspective vortex (dslr).
- Un alumni peut valider de nouveaux projets : le level et l'XP théoriques incluant ces projets sont alors utilisés.
- Piscines (Php Symfony, Python Django, Ruby On Rails, Mobile, Object, OCaml, Cybersecurity, Machine Learning, Python for Data Science) : valider le dernier sous-projet pour qu'elle compte comme un projet ; valider tous les sous-projets pour avoir toute l'XP.

## RNCP 6 (titres RNCP 36135, renouvelé en RNCP 39783) — équivalent licence

### Option 1 : Développement web et mobile
- **Web** — min 15000 XP et min 2 projets : Piscine Php Symfony, Piscine Python Django, Piscine Ruby On Rails, Camagru, Matcha, Hypertube, Red Tetris, Darkly, h42n42, Tokenizer, TokenizeArt, Music-room.
- **Mobile** — min 10000 XP et min 2 projets : ft_hangouts, Swifty_companion, Swifty_proteins, Music room, Piscine Mobile.

### Option 2 : Développement applicatif
- **Object Oriented Programming** — min 10000 XP et min 2 projets : Bomberman, Nibbler, Piscine Php Symfony, Piscine Python Django, Piscine Ruby On Rails, Piscine Mobile, Piscine Object, Camagru, Matcha, Hypertube, Red Tetris, Darkly, H42n42, ft_hangouts, Swifty_companion, Swifty_proteins, Avaj launcher, Swingy, fix-me, libftpp, abstract_data, RetroEmu.
- **Functional programming** — min 10000 XP et min 2 projets : Piscine OCaml, ft_turing, ft_ality, h42n42.
- **Imperative programming** — min 10000 XP et min 2 projets : libasm, zappy, ft_linux, little penguin, taskmaster, strace, malloc, Matt Daemon, nm, lem_ipc, kfs-1, kfs-2, ft_malcolm, ft_ssl_md5, Darkly, Snowcrash, Rainfall, Override, Boot2root, Ft_Shield, Woody Woodpacker, Famine, Pestilence, ft_script, ft_select.

## RNCP 7 (titres RNCP 36137, renouvelé en RNCP 39774) — équivalent master

### Option 1 : Système d'information et réseaux
- **Unix/Kernel** — min 30000 XP et min 2 projets : libasm, zappy, ft_linux, little penguin, taskmaster, strace, malloc, Matt Daemon, nm, lem_ipc, KFS 1-10 (pas tous obligatoires), ft_script, ft_select, filesystem, userspace_digressions, drivers-and-interrupts, process-and-memory, RetroEmu.
- **System administration** — min 50000 XP et 3 projets : cloud-1, BADASS, Inception Of Things, taskmaster, ft_ping, ft_traceroute, ft_nmap, Active Discovery, Automatic Directory, Administrative Directory, Accessible Directory, Inception of Context, Inception of Wisdom, ft_lgtm.
- **Security** — min 50000 XP et 3 projets : ft_malcolm, ft_ssl_md5, Darkly, Snowcrash, Rainfall, Override, boot2root, ft_shield, Woody Woodpacker, Famine, Pestilence, Piscine Cybersecurity, UnleashTheBox, Active Connect, MicroForensX, ActiveTechTales, tinky-winkey.

### Option 2 : Architecture des bases de données et data
- **Web - Database** — min 50000 XP et min 2 projets : Piscine PHP Symfony, Piscine python Django, Piscine Ruby on Rails, Camagru, Matcha, Hypertube, Red Tetris, Darkly, h42n42, Tokenizer, TokenizeArt, Music-room.
- **Artificial Intelligence** — min 70000 XP et min 3 projets : Piscine Machine Learning, Piscine Python for Data Science, Linear regression, DSLR, Multi layer perceptron, Gomoku, Total perspective vortex, Expert system, Krpsim, Matrix, Ready set boole, Leaffliction, Learn2Slither.

## Ce que montre gcc.42.fr (consulté avec le compte de l'auteur le 2026-10-24)
- Chaque condition est une règle indépendante, évaluée sur des **tags de projet** : « avoir validé au moins 3 projets avec le tag System Administration », « au moins 50000 XP dans les projets avec le tag System Administration », etc.
- **Un projet compte dans chaque bloc dont il porte le tag.** Constaté : Inception-of-Things est compté à la fois pour « Validate 1 Suite Project » et dans « System Administration » (31813 XP).
- Les conditions communes sont des règles nommées : « Validate 1 Suite Project », « Validate 2 Work Projects » (Work Experience I et II), « Validate 2 Group Project » (projets avec un tag ; chez l'auteur : dslr, gomoku), « Has validated 15 events » (types d'événements listés : piscine, meet_up, conference et 11 autres), « Must be at least level 21 » (cursus 21).
- Reste à savoir : la liste exacte des tags par projet et des types d'événements retenus. gcc ne les affiche pas en entier ; l'API 42 expose peut-être les tags de projet (à vérifier).
