import { z } from 'zod'

// Le cursus 42 (tronc commun) : la seule source de cet identifiant cote serveur.
export const CURSUS_42 = 21

const schema = z.object({
  FT_UID: z.string().min(1),
  FT_SECRET: z.string().min(1),
  SESSION_KEY: z
    .string()
    .regex(/^[A-Za-z0-9_-]+$/)
    .transform((s) => Buffer.from(s, 'base64url'))
    .refine((b) => b.length === 32, '32 octets attendus en base64url'),
  PUBLIC_BASE_URL: z
    .url()
    .refine((u) => /^https?:\/\//.test(u), 'URL absolue http(s) attendue')
    .transform((u) => u.replace(/\/+$/, '')),
  FT_API_BASE: z
    .url()
    .default('https://api.intra.42.fr')
    .transform((u) => u.replace(/\/+$/, '')),
  CACHE_TTL_SECONDS: z.coerce.number().int().min(1).max(60).default(60),
  PORT: z.coerce.number().int().min(1).max(65535).default(8100),
  HOST: z.string().min(1).default('127.0.0.1'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
})

export type Config = {
  ftUid: string
  ftSecret: string
  sessionKey: Buffer
  publicBaseUrl: string
  redirectUri: string
  ftApiBase: string
  cacheTtlSeconds: number
  port: number
  host: string
  logLevel: 'debug' | 'info' | 'warn' | 'error'
  userAgent: string
  cursus42Id: typeof CURSUS_42
  campusId: 1
}

export function lireConfig(env: Record<string, string | undefined>): Config {
  const optionnelles = ['FT_API_BASE', 'CACHE_TTL_SECONDS', 'PORT', 'HOST', 'LOG_LEVEL']
  const propre = { ...env }
  for (const k of optionnelles) if (propre[k]?.trim() === '') delete propre[k]
  const r = schema.safeParse(propre)
  if (!r.success) {
    const details = r.error.issues.map((i) => `${i.path.join('.') || '?'}: ${i.message}`).join('; ')
    throw new Error(`Configuration invalide : ${details}`)
  }
  const e = r.data
  return {
    ftUid: e.FT_UID,
    ftSecret: e.FT_SECRET,
    sessionKey: e.SESSION_KEY,
    publicBaseUrl: e.PUBLIC_BASE_URL,
    redirectUri: `${e.PUBLIC_BASE_URL}/auth/callback`,
    ftApiBase: e.FT_API_BASE,
    cacheTtlSeconds: e.CACHE_TTL_SECONDS,
    port: e.PORT,
    host: e.HOST,
    logLevel: e.LOG_LEVEL,
    userAgent: 'horizon/2.0 (+https://github.com/lmoheyma)',
    cursus42Id: CURSUS_42,
    campusId: 1,
  }
}
