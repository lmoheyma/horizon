import { createContext, type ReactNode } from 'react'
import type { Me } from '../partage/ecrans'

// La session de l'etudiant connecte ; `recharger` relit /api/me (ramene a Connexion sur 401).
export type Session = { me: Me; recharger: () => void }

export const SessionContexte = createContext<Session | null>(null)

export function SessionProvider({ valeur, children }: { valeur: Session; children: ReactNode }) {
  return <SessionContexte value={valeur}>{children}</SessionContexte>
}
