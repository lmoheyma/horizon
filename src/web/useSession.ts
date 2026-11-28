import { use } from 'react'
import { SessionContexte, type Session } from './session'

export function useSession(): Session {
  const s = use(SessionContexte)
  if (!s) throw new Error('SessionProvider manquant')
  return s
}
