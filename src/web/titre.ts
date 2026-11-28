import { useEffect } from 'react'

// Titre de l'onglet du navigateur : « <titre> · Horizon », ou « Horizon » seul pour un titre vide.
export function useTitre(titre: string) {
  useEffect(() => {
    document.title = titre ? `${titre} · Horizon` : 'Horizon'
  }, [titre])
}
