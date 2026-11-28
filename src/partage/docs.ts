// Contrat des pages Docs, partage entre le serveur (contenu) et le front (rendu).
// Ordre du cursus : c'est l'ordre affiche dans Comprendre.
export const PROJETS_DOCS = ['libft', 'ft_printf', 'get_next_line', 'born2beroot', 'push_swap', 'pipex', 'minitalk', 'so_long', 'fdf', 'fract-ol', 'philosophers', 'minishell', 'netpractice', 'minirt', 'cub3d', 'cpp', 'inception', 'webserv', 'ft_irc'] as const
// Les slugs de l'intra sont prefixes (« 42cursus-minishell »), le registre et les routes /comprendre non.
// Les dix modules C++ (« cpp-module-03 ») forment un seul projet, `cpp`.
export const sansPrefixeIntra = (slug: string): string => slug.replace(/^42cursus-/, '').replace(/^cpp-module-0\d$/, 'cpp')

export type ProjetDocs = (typeof PROJETS_DOCS)[number]

export type Commande = { terminal: string; commande: string } // terminal : libelle de la barre ('bash', 'terminal 1'...)
export type Verif = { commande: string; attendu: string } // attendu : regex (source) testee sur stdout+stderr de `bash --posix -c commande`
export type Prediction = Commande & {
  id: string
  placeholder: string
  sortie: string | null // sortie typique affichee apres « J'ai teste »
  surligner: string[] // sous-chaines de `sortie` mises en ember
  explication: string // texte inline (voir Texte)
  verif: Verif | null // null = verifie a la main (interactif), justifier dans `noteVerif`
  noteVerif?: string
}
export type Etape = { titre: string; texte: string; commande?: Commande; prediction?: Prediction }
export type Bloc =
  | { type: 'titre'; id: string; texte: string } // h2 ancre, liste dans « Sur cette page »
  | { type: 'texte'; texte: string }
  | { type: 'encadre'; ton: 'note' | 'astuce' | 'attention'; texte: string }
  | ({ type: 'commande' } & Commande)
  | ({ type: 'prediction' } & Prediction)
  | { type: 'etapes'; etapes: Etape[] }
  | { type: 'atelier'; atelier: 'pipes' | 'pipeline' }
export type Question = { question: string; options: string[]; bonne: number; explication: string; revoir: string | null } // revoir : id d'un bloc titre de `comprendre`
export type LienPage = { slug: string; titre: string }
export type EntreeIndex = LienPage & { disponible: boolean }
export type DocsProjet = { projet: ProjetDocs; titre: string; concepts: EntreeIndex[]; outils: { titre: string; url: string }[] }
export type ProjetListe = { projet: ProjetDocs; titre: string; concepts: EntreeIndex[] } // concepts : de quoi afficher la progression sans une requete par projet
export type DocsPage = {
  projet: ProjetDocs
  slug: string
  titre: string
  intro: string
  duree: string // « 15 min avec les tests »
  prerequis: LienPage | null
  mans: string[] // « man 2 pipe »
  comprendre: Bloc[]
  essaie: Bloc[]
  verifie: Question[]
  defi: string // « modification en soutenance », texte inline
  precedent: LienPage | null
  suivant: LienPage | null
}
