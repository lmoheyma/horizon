// Entrees du cache propres a un visiteur. Donnee personnelle : effacee a l'expiration du TTL
// (60 s), comme l'annonce la page de confidentialite, et jamais servie perimee.
import type { Me } from './api42/modeles.js'
import type { TtlCache } from './cache.js'
import type { Config } from './config.js'
import { hashLogin } from './observabilite.js'

export const PURGE_PERSONNELLE = { purgeOnExpiry: true } as const

/** Cle du profil /v2/me en cache : la meme pour /api/me, le login et les ecrans. */
export const cleMe = (config: Pick<Config, 'sessionKey'>, login: string) => `me:${hashLogin(login, config.sessionKey)}`

/** Profil du visiteur en cache, lu via `fabrique` a defaut. */
export const lireProfil = (cache: TtlCache, cle: string, fabrique: () => Promise<Me>) => cache.getOrSet(cle, fabrique, PURGE_PERSONNELLE)

/** Ensemencement apres le login, pour que /api/me ne relise pas /v2/me. */
export const semerProfil = (cache: TtlCache, config: Pick<Config, 'sessionKey'>, me: Me) =>
  cache.set(cleMe(config, me.login), me, PURGE_PERSONNELLE)
