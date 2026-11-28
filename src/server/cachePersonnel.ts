// Entrees du cache propres a un visiteur.
import type { Config } from './config.js'
import { hashLogin } from './observabilite.js'

/** Cle du profil /v2/me en cache : la meme pour /api/me, le login et les ecrans. */
export const cleMe = (config: Pick<Config, 'sessionKey'>, login: string) => `me:${hashLogin(login, config.sessionKey)}`
