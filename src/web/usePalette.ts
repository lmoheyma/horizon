import { createContext, use } from 'react'

// Ouvre la palette depuis n'importe quel ecran (bouton de la barre haute) ; sans fournisseur, ne fait rien.
export const OuvrirPalette = createContext<() => void>(() => {})
export const useOuvrirPalette = () => use(OuvrirPalette)
