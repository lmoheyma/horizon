import { chmodSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
// Access token du visiteur (2 h, rien ne tourne). Ne le journalise jamais.
export function jetonVisiteur(env: Record<string, string | undefined> = process.env): string {
  const token = env.FT_VISITOR_ACCESS_TOKEN
  if (!token) throw new Error('FT_VISITOR_ACCESS_TOKEN manquant dans .env (voir scripts/token-visiteur.md).')
  return token
}

// Remplace la ligne `nom=` (ou `# nom=` commentee) du fichier, sinon l'ajoute ; le reste est inchange. Mode 600.
export function ecrireVariableEnv(fichier: string, nom: string, valeur: string): void {
  const lignes = existsSync(fichier) ? readFileSync(fichier, 'utf8').split('\n') : []
  const ligne = `${nom}=${valeur}`
  const i = lignes.findIndex((l) => l.startsWith(`${nom}=`))
  const c = i >= 0 ? i : lignes.findIndex((l) => l.startsWith(`# ${nom}=`))
  if (c >= 0) lignes[c] = ligne
  else if (lignes.length && lignes[lignes.length - 1] === '') lignes.splice(lignes.length - 1, 0, ligne)
  else lignes.push(ligne)
  writeFileSync(fichier, lignes.join('\n'), { mode: 0o600 })
  chmodSync(fichier, 0o600)
}
