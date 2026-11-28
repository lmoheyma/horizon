// Règles des titres RNCP de 42, recopiées à la main des pages officielles de l'intra
// (docs/ressources/rncp-officiel.md). Slugs : catalogue du cursus 21 (tests/fixtures/api42/cursus-projets.json,
// identique au catalogue en ligne le 2026-10-24). À relire et redater quand l'intra change.

export const REGLES_DU = '2026-10-24'

export type OptionId = 'rncp6-web' | 'rncp6-app' | 'rncp7-sys' | 'rncp7-data'
export type BlocRncp = { id: string; nom: string; xpMin: number; projetsMin: number; projets: string[] } // slugs intra
export type OptionRncp = {
  id: OptionId
  titre: 'RNCP 6' | 'RNCP 7'
  nom: string
  equivalent: 'licence' | 'master'
  level: number
  evenements: number
  blocs: BlocRncp[]
}

// Listes répétées par la page officielle d'un bloc à l'autre.
const WEB = [
  'piscine-symfony', 'piscine-django', 'piscine-ror', '42cursus-camagru', '42cursus-matcha', '42cursus-hypertube',
  '42cursus-red-tetris', '42cursus-darkly', '42cursus-h42n42', 'tokenizer', 'tokenizeart', '42cursus-music-room',
]
const KFS = [
  '42cursus-kfs-1', '42cursus-kfs-2', '42cursus-kfs-3', '42cursus-kfs-4', '42cursus-kfs-5',
  '42cursus-kfs-6', '42cursus-kfs-7', '42cursus-kfs-8', '42cursus-kfs-9', '42cursus-kfs-x',
]
const UNIX = [
  'libasm', '42cursus-zappy', '42cursus-ft_linux', '42cursus-little-penguin-1', '42cursus-taskmaster', '42cursus-strace',
  '42cursus-malloc', '42cursus-matt-daemon', 'nm', '42cursus-lem-ipc',
]
const SECURITE = [
  'ft_malcolm', '42cursus-ft_ssl_md5', '42cursus-darkly', '42cursus-snow-crash', '42cursus-rainfall', '42cursus-override',
  '42cursus-boot2root', '42cursus-ft_shield', '42cursus-woody-woodpacker', '42cursus-famine', '42cursus-pestilence',
]

export const OPTIONS: readonly OptionRncp[] = [
  {
    id: 'rncp6-web', titre: 'RNCP 6', nom: 'Web et mobile', equivalent: 'licence', level: 17, evenements: 10,
    blocs: [
      { id: 'web', nom: 'Web', xpMin: 15000, projetsMin: 2, projets: WEB },
      {
        id: 'mobile', nom: 'Mobile', xpMin: 10000, projetsMin: 2,
        projets: ['42cursus-ft_hangouts', '42cursus-swifty-companion', '42cursus-swifty-proteins', '42cursus-music-room', 'mobile'],
      },
    ],
  },
  {
    id: 'rncp6-app', titre: 'RNCP 6', nom: 'Développement applicatif', equivalent: 'licence', level: 17, evenements: 10,
    blocs: [
      {
        id: 'poo', nom: 'Object Oriented Programming', xpMin: 10000, projetsMin: 2,
        projets: [
          '42cursus-bomberman', '42cursus-nibbler', 'piscine-symfony', 'piscine-django', 'piscine-ror', 'mobile', 'piscine-object',
          '42cursus-camagru', '42cursus-matcha', '42cursus-hypertube', '42cursus-red-tetris', '42cursus-darkly', '42cursus-h42n42',
          '42cursus-ft_hangouts', '42cursus-swifty-companion', '42cursus-swifty-proteins', '42cursus-avaj-launcher',
          '42cursus-swingy', '42cursus-fix-me', 'libftpp', 'abstract_data', 'retroemu',
        ],
      },
      {
        id: 'fonctionnel', nom: 'Functional programming', xpMin: 10000, projetsMin: 2,
        projets: ['42cursus-piscine-ocaml', '42cursus-ft_turing', '42cursus-ft_ality', '42cursus-h42n42'],
      },
      {
        id: 'imperatif', nom: 'Imperative programming', xpMin: 10000, projetsMin: 2,
        projets: [...UNIX, '42cursus-kfs-1', '42cursus-kfs-2', ...SECURITE, '42cursus-ft_script', '42cursus-ft_select'],
      },
    ],
  },
  {
    id: 'rncp7-sys', titre: 'RNCP 7', nom: 'Systèmes et réseaux', equivalent: 'master', level: 21, evenements: 15,
    blocs: [
      {
        id: 'unix', nom: 'Unix/Kernel', xpMin: 30000, projetsMin: 2,
        projets: [
          ...UNIX, ...KFS, '42cursus-ft_script', '42cursus-ft_select', '42cursus-filesystem', '42cursus-userspace_digressions',
          '42cursus-drivers-and-interrupts', '42cursus-process-and-memory', 'retroemu',
        ],
      },
      {
        id: 'sysadmin', nom: 'System administration', xpMin: 50000, projetsMin: 3,
        projets: [
          '42cursus-cloud-1', 'bgp-at-doors-of-autonomous-systems-is-simple', 'inception-of-things', '42cursus-taskmaster',
          '42cursus-ft_ping', '42cursus-ft_traceroute', '42cursus-ft_nmap', 'activediscovery', 'automaticdirectory',
          'administrativedirectory', 'accessibledirectory', 'inception-of-context', 'inception-of-wisdom', 'ft_lgtm',
        ],
      },
      {
        id: 'securite', nom: 'Security', xpMin: 50000, projetsMin: 3,
        projets: [...SECURITE, 'cybersecurity', 'unleashthebox', 'activeconnect', 'microforensx', 'activetechtales', 'tinky-winkey'],
      },
    ],
  },
  {
    id: 'rncp7-data', titre: 'RNCP 7', nom: 'Data et bases de données', equivalent: 'master', level: 21, evenements: 15,
    blocs: [
      { id: 'web-db', nom: 'Web - Database', xpMin: 50000, projetsMin: 2, projets: WEB },
      {
        id: 'ia', nom: 'Artificial Intelligence', xpMin: 70000, projetsMin: 3,
        // « Piscine Machine Learning » absente : voir A_VERIFIER.
        projets: [
          'python-for-data-science', '42cursus-ft_linear_regression', '42cursus-dslr', '42cursus-multilayer-perceptron',
          '42cursus-gomoku', '42cursus-total-perspective-vortex', '42cursus-expert-system', '42cursus-krpsim', 'matrix',
          'ready-set-boole', 'leaffliction', 'learn2slither',
        ],
      },
    ],
  },
]

// Ordre de la page officielle : 42sh, BADASS, DoomNukem, Inception Of Things, HumanGL, kfs-2, Override, Pestilence, RT,
// Total perspective vortex.
export const SUITE: readonly string[] = [
  '42cursus-42sh', 'bgp-at-doors-of-autonomous-systems-is-simple', '42cursus-doom-nukem', 'inception-of-things',
  '42cursus-humangl', '42cursus-kfs-2', '42cursus-override', '42cursus-pestilence', '42cursus-rt',
  '42cursus-total-perspective-vortex',
]

// Sous-projets dans l'ordre des id du catalogue ; « dernier » = celui qui fait compter la piscine comme un projet.
export const PISCINES: Readonly<Record<string, { sousProjets: string[]; dernier: string }>> = {
  'piscine-symfony': {
    sousProjets: ['symfony-0-initiation', 'symfony-0-starting', 'symfony-0-oob', 'symfony-1-composer', 'symfony-1-base-symfony', 'symfony-2-sql', 'symfony-3-sessions', 'symfony-3-advanced', 'symfony-3-final'],
    dernier: 'symfony-3-final',
  },
  'piscine-django': {
    sousProjets: ['django-0-initiation', 'django-0-starting', 'django-0-oob', 'django-1-lib', 'django-1-base-django', 'django-2-sql', 'django-3-sessions', 'django-3-advanced', 'django-3-final'],
    dernier: 'django-3-final',
  },
  'piscine-ror': {
    sousProjets: ['ror-0-initiation', 'ror-0-starting', 'ror-0-oob', 'ror-1-gems', 'ror-1-base-rails', 'ror-2-sql', 'ror-3-sessions', 'ror-3-advanced', 'ror-3-final'],
    dernier: 'ror-3-final',
  },
  mobile: {
    sousProjets: ['mobile-0-basic-of-the-mobile-application', 'mobile-1-structure-and-logic', 'mobile-2-api-and-data', 'mobile-3-design', 'mobile-4-auth-and-database', 'mobile-5-manage-data-and-display'],
    dernier: 'mobile-5-manage-data-and-display',
  },
  'piscine-object': {
    sousProjets: ['piscine-object-module-00-encapsulation', 'piscine-object-module-01-relationship', 'piscine-object-module-02-uml', 'piscine-object-module-03-solid', 'piscine-object-module-04-design-pattern', 'piscine-object-module-05-practical-work'],
    dernier: 'piscine-object-module-05-practical-work',
  },
  // Sous-projets OCaml sans session à Paris au 2026-10-24.
  '42cursus-piscine-ocaml': {
    sousProjets: ['ocaml-basic-syntax-and-semantics-0', 'ocaml-recursion-and-higher-order-functions-0', 'ocaml-pattern-matching-and-data-types-0', 'ocaml-ocaml-s-modules-language-1', 'ocaml-imperative-features-1', 'ocaml-functor-1', 'ocaml-object-oriented-programming-1', 'ocaml-object-oriented-programming-2', 'ocaml-monoids-and-monads-3'],
    dernier: 'ocaml-monoids-and-monads-3',
  },
  // Sans « final » : Vaccine a l'id le plus haut (voir A_VERIFIER). Iron Dome, optionnel (difficulty 0), est exclu.
  cybersecurity: {
    sousProjets: ['cybersecurity-arachnida-web', 'cybersecurity-ft_otp-otp', 'cybersecurity-ft_onion-web', 'cybersecurity-reverse-me-rev', 'cybersecurity-stockholm-malware', 'cybersecurity-inquisitor-network', 'cybersecurity-vaccine-web'],
    dernier: 'cybersecurity-vaccine-web',
  },
  'python-for-data-science': {
    sousProjets: ['python-0-starting', 'python-1-array', 'python-2-datatable', 'python-3-oop', 'python-4-dod'],
    dernier: 'python-4-dod',
  },
}

// slug → slugs qui l'ouvrent (un seul suffit). Le catalogue ne relie pas les projets : table écrite à la main,
// limitée aux liens sûrs. Les doublons du catalogue (cub3d / 42cursus-cub3d…) sont listés tous les deux.
const kfsChaine = Object.fromEntries(KFS.slice(1).map((k, i) => [k, [KFS[i]!]]))
export const PREDECESSEURS: Readonly<Record<string, string[]>> = {
  // Page officielle, liste Suite.
  '42cursus-42sh': ['42cursus-minishell', 'minishell-d972f7c4-dbec-4811-b575-c967db09f1f1'],
  'bgp-at-doors-of-autonomous-systems-is-simple': ['netpractice'],
  '42cursus-doom-nukem': ['cub3d', '42cursus-cub3d'],
  'inception-of-things': ['inception'],
  '42cursus-humangl': ['42cursus-scop'],
  '42cursus-override': ['42cursus-rainfall'],
  '42cursus-pestilence': ['42cursus-famine'],
  '42cursus-rt': ['minirt', '42cursus-minirt'],
  '42cursus-total-perspective-vortex': ['42cursus-dslr'],
  // kfs-1 → kfs-2 (page officielle) … kfs-9 → kfs-x.
  ...kfsChaine,
  // Chaîne connue de 42.
  '42cursus-rainfall': ['42cursus-snow-crash'],
}

// Tronc commun du cursus 21 : versions classique (libft … ft_transcendence), 42next et 42adv, doublons du catalogue compris.
export const TRONC_COMMUN: readonly string[] = [
  // Nouveau cursus (42next, 42adv, modules Python) : à confirmer par l'auteur.
  '42cursus-agent-smith', '42cursus-call-me-maybe', '42cursus-rag-against-the-machine', 'agent-smith', 'call-me-maybe',
  'rag-against-the-machine', 'a-maze-ing', 'codexion', 'fly-in', 'pac-man', 'the-answer-protocol', 'tree_nity',
  '42next-born2beroot', '42next-push_swap',
  'python-module-00', 'python-module-01', 'python-module-02', 'python-module-03', 'python-module-04', 'python-module-05',
  'python-module-05-bis', 'python-module-06', 'python-module-06-bis', 'python-module-07', 'python-module-08',
  'python-module-09', 'python-module-10',
  '42next-exam-rank-02', '42next-exam-rank-03', '42next-exam-rank-04', '42next-exam-rank-05', '42next-exam-rank-06',
  '42adv-fdf', '42adv-fract-ol', '42adv-so_long', '42adv-pipex', '42adv-minitalk', 'old-irc',
  // Version classique.
  '42cursus-libft', '42cursus-ft_printf', '42cursus-get_next_line', 'born2beroot', '42cursus-push_swap', 'pipex', 'minitalk',
  'so_long', '42cursus-fdf', '42cursus-fract-ol', '42cursus-philosophers', 'old-philosophers', '42cursus-minishell',
  'minishell-d972f7c4-dbec-4811-b575-c967db09f1f1', 'netpractice', 'cub3d', '42cursus-cub3d', 'minirt', '42cursus-minirt',
  'cpp-module-00', 'cpp-module-01', 'cpp-module-02', 'cpp-module-03', 'cpp-module-04', 'cpp-module-05', 'cpp-module-06',
  'cpp-module-07', 'cpp-module-08', 'cpp-module-09', 'inception', 'webserv', 'ft_irc', 'ft_transcendence',
  'exam-rank-02', 'exam-rank-03', 'exam-rank-04', 'exam-rank-05', 'exam-rank-06',
]

export const EXPERIENCES_PRO: readonly string[] = ['work-experience-i', 'work-experience-ii', 'startup-experience']

// Noms de la page officielle sans slug sûr, pour la relecture de l'auteur.
export const A_VERIFIER: readonly string[] = [
  // Aucun projet « Machine Learning » au catalogue du cursus 21 ; le plus proche, piscine-deep-learning
  // (deep-learning-0…4), n'a pas de session à Paris. Non compté dans le bloc Artificial Intelligence.
  'Piscine Machine Learning',
  // Deux entrées au catalogue : python-for-data-science (python-0-starting…python-4-dod), retenue car le nom
  // correspond, et piscine-data-science (data-science-0…4), non comptée.
  'Piscine Python for Data Science',
  // Pas de sous-projet « final » : cybersecurity-vaccine-web retenu comme dernier (id le plus haut).
  'Piscine Cybersecurity : dernier sous-projet',
]
