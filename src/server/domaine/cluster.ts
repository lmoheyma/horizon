// Composition de la vue Cluster (presences actives par zone et pairs sur un projet). Module pur.
import type { PairCluster, PresenceCluster } from '../../partage/ecrans.js'
import type { CampusLocation, ProjetPair } from '../api42/modeles.js'

const STATUTS_EN_COURS = new Set(['in_progress', 'waiting_for_correction', 'searching_a_group', 'creating_group'])

const collateur = new Intl.Collator('fr', { numeric: true, sensitivity: 'base' })

/**
 * Zone/cluster a partir du nom de poste (ex. « f2r4s6 » -> « f2 », « c1r10s3 » -> « c1 »,
 * « paul-f4r1s2 » -> « f4 »). S'adapte automatiquement a tous les campus 42.
 */
export function zoneDePoste(hote: string): string {
  const propre = hote.trim().toLowerCase()
  const m = /(?:^|-)([a-z]+\d+)r\d+/i.exec(propre)
  if (m) return m[1]!
  const prefixe = /^([a-z]+\d+)/i.exec(propre)
  return prefixe ? prefixe[1]! : 'autre'
}

/** Deduplique par userId (garde la session la plus recente), ecarte les postes hors cluster (« autre »), groupe par zone et trie par poste. */
export function composerCluster(locations: CampusLocation[]): { enLigne: PresenceCluster[]; zones: { nom: string; compte: number }[] } {
  const parUser = new Map<number, CampusLocation>()
  for (const l of locations) {
    if (zoneDePoste(l.hote) === 'autre') continue
    const prec = parUser.get(l.userId)
    if (!prec || l.debut.getTime() > prec.debut.getTime()) parUser.set(l.userId, l)
  }
  const enLigne: PresenceCluster[] = [...parUser.values()]
    .map((l) => ({
      userId: l.userId,
      login: l.login,
      imageUrl: l.imageUrl,
      poste: l.hote,
      zone: zoneDePoste(l.hote),
      debut: l.debut.toISOString(),
    }))
    .sort((a, b) => collateur.compare(a.poste, b.poste) || collateur.compare(a.login, b.login))

  const comptes = new Map<string, number>()
  for (const p of enLigne) comptes.set(p.zone, (comptes.get(p.zone) ?? 0) + 1)
  const zones = [...comptes.entries()]
    .map(([nom, compte]) => ({ nom, compte }))
    .sort((a, b) => collateur.compare(a.nom, b.nom))

  return { enLigne, zones }
}

/**
 * Recoupe les etudiants presents au cluster avec leurs statuts sur un projet :
 * garde ceux en cours (pour travailler ensemble) et ceux qui ont valide (pour demander conseil),
 * hors le visiteur lui-meme. En cours d'abord, puis valides par note decroissante.
 */
export function composerPairs(enLigne: PresenceCluster[], bruts: ProjetPair[], monUserId: number): PairCluster[] {
  const parUser = new Map<number, { etat: 'en_cours' | 'valide'; note: number | null }>()
  for (const p of bruts) {
    if (p.userId === monUserId) continue
    if (p.valide === true) {
      const prec = parUser.get(p.userId)
      if (!prec || prec.etat !== 'valide' || (p.noteFinale ?? 0) > (prec.note ?? 0)) {
        parUser.set(p.userId, { etat: 'valide', note: p.noteFinale })
      }
    } else if (STATUTS_EN_COURS.has(p.statut)) {
      if (!parUser.has(p.userId)) parUser.set(p.userId, { etat: 'en_cours', note: null })
    }
  }
  const res: PairCluster[] = []
  for (const presence of enLigne) {
    const info = parUser.get(presence.userId)
    if (info) res.push({ ...presence, etat: info.etat, note: info.note })
  }
  return res.sort((a, b) => {
    if (a.etat !== b.etat) return a.etat === 'en_cours' ? -1 : 1
    if (a.etat === 'valide' && b.etat === 'valide') {
      const diff = (b.note ?? 0) - (a.note ?? 0)
      if (diff !== 0) return diff
    }
    return collateur.compare(a.poste, b.poste) || collateur.compare(a.login, b.login)
  })
}
