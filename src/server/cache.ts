// Cache memoire a TTL court avec coalescing single-flight. Vit dans le process,
// jamais ecrit sur disque ni expose ; TTL plafonne par la configuration.
// Conservation locale au sens de l'Art. 3.1 des CGU de l'API 42 : arbitrage
// assume, mitige au minimum realisable.
//
// Le coalescing protege le quota : N requetes concurrentes sur la meme cle
// declenchent un seul appel amont. Un echec rejette le leader ET tous les
// attendants avec la meme erreur, et n'est jamais mis en cache.
//
// Par defaut, une entree perimee cesse d'etre SERVIE (getOrSet) mais reste
// lisible via getStale() jusqu'a eviction sous pression (maxEntries) : ce n'est
// PAS une borne de residence en memoire, seulement de fraicheur. C'est voulu :
// on degrade sur ces valeurs perimees plutot que de mentir au visiteur. Une cle
// stockee avec { purgeOnExpiry: true } sort de cette regle : elle disparait
// reellement a expiration (voir purger), pour les donnees dont aucune
// declaration publique n'annonce une survie au-dela du TTL.
//
// L'etat vit dans le process : un seul worker.

interface Entree {
  valeur: unknown
  storedAt: number
}

export interface OptionsCache {
  ttl: number // secondes
  now?: () => number // secondes, monotone
  maxEntries?: number
}

export class TtlCache {
  private readonly ttl: number
  private readonly now: () => number
  private readonly maxEntries: number
  private readonly entrees = new Map<string, Entree>()
  private readonly envol = new Map<string, Promise<unknown>>()
  // Cles a effacer a expiration plutot que seulement ne plus les servir.
  private readonly aPurger = new Set<string>()
  private hits = 0
  private misses = 0
  private coalesced = 0

  constructor({ ttl, now = () => performance.now() / 1000, maxEntries = 512 }: OptionsCache) {
    this.ttl = ttl
    this.now = now
    this.maxEntries = maxEntries
  }

  getOrSet<T>(cle: string, fabrique: () => Promise<T>, opts: { purgeOnExpiry?: boolean } = {}): Promise<T> {
    this.purger()
    const entree = this.entrees.get(cle)
    if (entree && this.now() - entree.storedAt < this.ttl) {
      this.hits++
      return Promise.resolve(entree.valeur as T)
    }

    const enVol = this.envol.get(cle)
    if (enVol) {
      // Un appel amont est deja en vol pour cette cle : on l'attend.
      this.coalesced++
      return enVol as Promise<T>
    }

    this.misses++
    // Seul le drapeau purgeOnExpiry du leader compte : un attendant ne reecrit rien.
    // .then/.finally s'executent apres envol.set, meme si fabrique() leve de facon
    // synchrone ; la garde d'identite evite de retirer l'entree d'un autre vol.
    const promesse: Promise<T> = (async () => fabrique())()
      .then((valeur) => {
        this.stocker(cle, valeur, opts.purgeOnExpiry ?? false)
        return valeur
      })
      .finally(() => {
        if (this.envol.get(cle) === promesse) this.envol.delete(cle)
      })
    this.envol.set(cle, promesse)
    return promesse
  }

  // Ensemencement direct (ex. profil deja lu au login) : memes regles de TTL et de purge que getOrSet.
  set(cle: string, valeur: unknown, opts: { purgeOnExpiry?: boolean } = {}): void {
    this.purger()
    this.stocker(cle, valeur, opts.purgeOnExpiry ?? false)
  }

  // Valeur eventuellement perimee, pour la degradation gracieuse.
  getStale<T>(cle: string): T | undefined {
    return this.entrees.get(cle)?.valeur as T | undefined
  }

  staleAge(cle: string): number | undefined {
    const entree = this.entrees.get(cle)
    return entree === undefined ? undefined : this.now() - entree.storedAt
  }

  stats(): { hits: number; misses: number; coalesced: number; entries: number } {
    return { hits: this.hits, misses: this.misses, coalesced: this.coalesced, entries: this.entrees.size }
  }

  private stocker(cle: string, valeur: unknown, purgeOnExpiry: boolean): void {
    this.entrees.set(cle, { valeur, storedAt: this.now() })
    if (purgeOnExpiry) this.aPurger.add(cle)
    else this.aPurger.delete(cle)
    while (this.entrees.size > this.maxEntries) {
      let plusAncienne = ''
      let age = Infinity
      for (const [k, e] of this.entrees) {
        if (e.storedAt < age) [plusAncienne, age] = [k, e.storedAt]
      }
      this.entrees.delete(plusAncienne)
      this.aPurger.delete(plusAncienne)
    }
  }

  // Appele au debut de getOrSet (N'IMPORTE QUELLE cle) et periodiquement par main.ts :
  // une entree purgeOnExpiry disparait meme si elle n'est jamais redemandee et que
  // le cache est inactif. Cout borne par le nombre de cles marquees.
  purger(): void {
    if (this.aPurger.size === 0) return
    const maintenant = this.now()
    for (const cle of [...this.aPurger]) {
      const entree = this.entrees.get(cle)
      if (!entree || maintenant - entree.storedAt >= this.ttl) {
        this.entrees.delete(cle)
        this.aPurger.delete(cle)
      }
    }
  }
}
