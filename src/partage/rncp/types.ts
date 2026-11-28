export type ProjetCatalogue = { slug: string; nom: string; xp: number; jours: number | null; seul: boolean | null; equipeMax: number | null; sujet: string | null }
export type Etudiant = { level: number; grade: string | null; evenementsPedago: number; valides: Record<string, number>; enCours: string[] } // valides : projets validés uniquement (validated? === true), slug → note finale
export type Plan = Record<string, 80 | 100 | 125>
