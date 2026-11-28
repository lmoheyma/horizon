// Limiteur pour l'API 42 : 2 req/s et 1200 req/h, par application (pas par token).
// Pas d'en-tete de reset : la fenetre horaire est estimee, puis recalee sur
// x-hourly-ratelimit-remaining. Ne jamais coder 1200 en dur : la limite est relevee
// sans preavis (role Official App). L'etat vit dans le process : un seul worker.
import { QuotaExhausted } from './api42/erreurs.js'

const HOUR = 3600
// Errer tard coute quelques requetes retardees ; errer tot risque une interdiction.
const WINDOW_ROLL_MARGIN = 60
// Ecart entre emissions = 1,1 / perSecond (0,55 s a 2/s) : absorbe l'irregularite
// du reseau, sinon 42 compte deux requetes a 0,5 s dans la meme seconde.
const MARGE_ESPACEMENT = 1.1

export interface OptionsLimiteur {
  perSecond?: number
  perHour?: number
  now?: () => number // secondes, monotone
  sleep?: (s: number) => Promise<void>
}

export class RateLimiter {
  hourlyLimit: number
  private readonly now: () => number
  private readonly sleep: (s: number) => Promise<void>
  private readonly intervalle: number
  private prochaine: number
  private hourlyUsed = 0
  private windowStart: number
  private observedRemaining: number | null = null
  private verrou: Promise<unknown> = Promise.resolve()

  constructor({
    perSecond = 2,
    perHour = 1200,
    now = () => performance.now() / 1000,
    sleep = (s) => new Promise((r) => setTimeout(r, s * 1000)),
  }: OptionsLimiteur = {}) {
    this.hourlyLimit = perHour
    this.now = now
    this.sleep = sleep
    this.intervalle = MARGE_ESPACEMENT / perSecond
    this.prochaine = now()
    this.windowStart = now()
  }

  private rouler(): void {
    if (this.now() - this.windowStart >= HOUR + WINDOW_ROLL_MARGIN) {
      this.windowStart = this.now()
      this.hourlyUsed = 0
      this.observedRemaining = null
    }
  }

  get hourlyRemaining(): number {
    this.rouler()
    return Math.max(0, this.observedRemaining ?? this.hourlyLimit - this.hourlyUsed)
  }

  remainingRatio(): number {
    if (this.hourlyLimit <= 0) return 0
    return Math.max(0, Math.min(1, this.hourlyRemaining / this.hourlyLimit))
  }

  // Le remaining ne monte jamais dans une fenetre (reponses desordonnees),
  // sauf si la limite change : la valeur accompagnante fait alors foi.
  observe(headers: Headers | Record<string, string>): void {
    const bas = new Map<string, string>()
    const paires = headers instanceof Headers ? [...headers.entries()] : Object.entries(headers)
    for (const [k, v] of paires) bas.set(k.toLowerCase(), v)

    const limit = entier(bas.get('x-hourly-ratelimit-limit'))
    const ancienne = this.hourlyLimit
    if (limit !== null && limit > 0) this.hourlyLimit = limit

    const remaining = entier(bas.get('x-hourly-ratelimit-remaining'))
    if (remaining === null) return
    const limiteChangee = limit !== null && limit !== ancienne
    if (limiteChangee || this.observedRemaining === null || remaining < this.observedRemaining) {
      this.observedRemaining = remaining
    }
  }

  // 42 repond 429 sans en-tete de quota : l'appelant doit le signaler pour que
  // le prochain acquire() leve tout de suite.
  noteQuotaExceeded(): void {
    this.observedRemaining = 0
  }

  // Serialise les appelants (mutex par promesses chainees).
  acquire(): Promise<void> {
    const tour = this.verrou.then(() => this.emettre())
    this.verrou = tour.catch(() => undefined)
    return tour
  }

  private async emettre(): Promise<void> {
    if (this.hourlyRemaining <= 0) {
      throw new QuotaExhausted("quota horaire de l'application epuise ; servir du cache perime ou degrader")
    }
    const attente = this.prochaine - this.now()
    if (attente > 0) await this.sleep(attente)
    // Depuis l'instant reel d'emission : pas de credit apres un silence.
    this.prochaine = Math.max(this.now(), this.prochaine) + this.intervalle
    this.hourlyUsed += 1
    if (this.observedRemaining !== null) this.observedRemaining -= 1
  }
}

function entier(v: string | undefined): number | null {
  if (v === undefined || !/^\s*[+-]?\d+\s*$/.test(v)) return null
  return Number.parseInt(v, 10)
}
