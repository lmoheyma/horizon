// localStorage peut lever (mode prive, donnees bloquees) : on ne lit et n'ecrit qu'ici.

// undefined : lecture impossible. null : rien d'enregistre.
export function lireBrut(clef: string): string | null | undefined {
  try {
    return localStorage.getItem(clef)
  } catch {
    return undefined
  }
}

// Une ecriture ne passe que si la lecture marche : sinon on pourrait ecraser des donnees illisibles.
export function ecrireBrut(clef: string, valeur: string): void {
  if (lireBrut(clef) === undefined) return
  try {
    localStorage.setItem(clef, valeur)
  } catch {
    // stockage indisponible : la valeur reste simplement non sauvegardee
  }
}
