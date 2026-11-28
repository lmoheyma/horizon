// Formes JSON des reponses de l'API, partagees par le serveur et le front.
// Types seulement, aucun import : les dates voyagent en chaines ISO.

import type { DocsProjet } from './docs.js'
import type { Etudiant, ProjetCatalogue } from './rncp/types.js'

export type Blackhole = { date: string; joursRestants: number; debut: string | null }

export type Me = {
  login: string
  imageUrl: string | null
  level: number | null
  blackhole: Blackhole | null
  luIlYA: number
}

// Valeur perimee servie faute d'amont : age en secondes de la plus vieille lecture degradee.
export type Fraicheur = { perime: { age: number } | null; luIlYA: number }

export type Entree = {
  genre: 'je_corrige' | 'on_me_corrige'
  debut: string
  fin: string | null
  titre: string
  sousTitre: string
  lienIntra: string
}

export type AlerteBlackhole = { genre: 'blackhole'; joursRestants: number; titre: string }

export type LigneProjet = {
  projetId: number
  nom: string
  slug: string
  xp: number // difficulte ; 0 quand le catalogue ne la donne pas
  equipe: 'seul' | 'equipe' | null
  statut: 'en_cours' | 'en_correction' | 'inscriptible' | 'retry' | 'ensuite'
  detail: string
  repousseHorizon: boolean
  debloque: string[] // noms des enfants directs
}

export type ProjetAccueil = LigneProjet & { debut: string | null; examen: boolean; docs: DocsProjet | null }

export type Accueil = Fraicheur & {
  blackhole: (Blackhole & { passe: boolean }) | null
  correction: Entree | null // correction du jour (je_corrige / on_me_corrige), sinon null
  enCours: ProjetAccueil[] // en_cours et en_correction, du plus récent au plus ancien (debut null en dernier)
  sansCursus: boolean
  rncp: Projets['rncp']
}

export type Projets = Fraicheur & {
  enCours: LigneProjet[]
  inscriptibles: LigneProjet[]
  ensuite: LigneProjet[]
  rncp: { etudiant: Etudiant; catalogue: ProjetCatalogue[]; reglesDu: string }
}

export type Progression = Fraicheur & {
  niveau: number
  xp: number
  heuresCinqSemaines: number
  heuresSemaineEnCours: number
  serieJours: number
  record: number
  parJour: { jour: string; heures: number }[]
  sansCursus: boolean
  nbValides: number
  validesRecents: { nom: string; date: string; note: number | null }[]
  heuresParSemaine: number[]
  celebration: string | null
  courbe: { date: string; niveau: number }[]
}

export type PresenceCluster = {
  userId: number
  login: string
  imageUrl: string | null
  poste: string
  zone: string
  debut: string
}

export type PairCluster = PresenceCluster & {
  etat: 'en_cours' | 'valide'
  note: number | null
}

export type Cluster = Fraicheur & {
  campusId: number
  enLigne: PresenceCluster[]
  zones: { nom: string; compte: number }[]
  projetsEnCours: { projetId: number; slug: string; nom: string }[]
}

export type PairsProjet = Fraicheur & {
  projetId: number
  pairs: PairCluster[]
}
