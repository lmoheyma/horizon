// Agenda (corrections) et « alerte du jour ». Module pur : l'instant
// courant est toujours un parametre, jamais Date.now().
import type { Projet, ScaleTeam } from '../api42/modeles.js'

export type Entree = {
  genre: 'je_corrige' | 'on_me_corrige'
  debut: Date
  fin: Date | null
  titre: string
  sousTitre: string
  lienIntra: string
}

export type AlerteBlackhole = { genre: 'blackhole'; joursRestants: number; titre: string }

const HEURE = 3_600_000
const JOUR = 24 * HEURE

function deScaleTeam(s: ScaleTeam, catalogue: Projet[]): Entree {
  const nom = catalogue.find((p) => p.id === s.projetId)?.nom ?? 'un projet'
  const masque = !s.jeCorrige && s.correcteurLogin === null
  return {
    genre: s.jeCorrige ? 'je_corrige' : 'on_me_corrige',
    debut: s.debut,
    fin: null,
    titre: `${s.jeCorrige ? 'Tu corriges' : 'On te corrige'} ${nom}`,
    sousTitre: masque ? 'correcteur encore masqué' : s.corrigesLogins.join(' · '),
    lienIntra: 'https://profile.intra.42.fr/slots',
  }
}

/** Entrees dont le debut tombe dans [maintenant - 1 h, maintenant + 14 j], triees par debut. */
export function composerAgenda(scaleTeams: ScaleTeam[], catalogue: Projet[], maintenant: Date): Entree[] {
  const min = maintenant.getTime() - HEURE
  const max = maintenant.getTime() + 14 * JOUR
  return scaleTeams.map((s) => deScaleTeam(s, catalogue))
    .filter((e) => e.debut.getTime() >= min && e.debut.getTime() <= max)
    .sort((a, b) => a.debut.getTime() - b.debut.getTime())
}

function titreBlackhole(n: number): string {
  if (n <= 0) return "Ton horizon est aujourd'hui"
  // Espace insecable entre le nombre et l'unite : le front affiche ce titre tel quel.
  return n === 1 ? 'Ton horizon est demain' : `Ton horizon est dans ${n}\u00A0jours`
}

/**
 * Priorite : correction < 24 h > blackhole <= 7 j.
 * Suppose `entrees` triees par `debut` (sortie de `composerAgenda`). Un blackhole passe n'est pas une alerte.
 */
export function alerteDuJour(entrees: Entree[], blackhole: { joursRestants: number } | null, maintenant: Date): Entree | AlerteBlackhole | null {
  const min = maintenant.getTime() - HEURE // une correction en cours reste d'actualite
  const max = maintenant.getTime() + JOUR
  const urgente = entrees.find((e) => e.debut.getTime() >= min && e.debut.getTime() <= max)
  if (urgente) return urgente
  if (blackhole && blackhole.joursRestants >= 0 && blackhole.joursRestants <= 7) {
    return { genre: 'blackhole', joursRestants: blackhole.joursRestants, titre: titreBlackhole(blackhole.joursRestants) }
  }
  return null
}
