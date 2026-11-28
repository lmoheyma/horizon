// Chemin le plus court vers une option RNCP : les projets à faire pour remplir tous les blocs (et la Suite si elle
// manque), en le moins de jours. Pur : partagé entre le serveur et le front.
import { evaluer } from './evaluer.js'
import { PREDECESSEURS, SUITE, type OptionRncp } from './regles.js'
import type { Etudiant, Plan, ProjetCatalogue } from './types.js'

// enCours : projets du chemin déjà commencés (0 jour dans la recherche, à signaler à l'affichage).
export type Chemin = { ok: true; projets: string[]; jours: number; enCours: string[] } | { ok: false; blocImpossible: string }

const JOURS_INCONNUS = 14
// Coût minimisé : jours × 1000 + nombre de projets (un chemin a moins de 1000 projets), puis slugs triés.
const PAR_JOUR = 1000

// Recherche exacte par séparation et évaluation (branch and bound).
// - Besoins : XP et nombre de projets de chaque bloc, plus la Suite si elle manque (un « bloc » d'un projet sans XP).
// - Un candidat verrouillé entraîne son prédécesseur le moins long, récursivement. Les candidats d'une même chaîne
//   (Snow Crash → Rainfall → Override, kfs-1 → … → kfs-x) forment une composante : on en prend un chemin ou rien.
// - Borne : pour chaque besoin non rempli, le minimum exact de jours pour le remplir avec les composantes pas encore
//   décidées (programmation dynamique précalculée par suffixe), le coût d'une option ne comptant que pour un besoin ;
//   la somme minore donc le coût restant. On coupe si coût + borne > meilleur (jamais à égalité, pour les départages).
// - Dominance : un projet isolé qui apporte au moins autant qu'un autre, pour moins cher (ou autant et de slug plus
//   petit), écarte l'autre quand lui-même est écarté.
export function cheminLePlusCourt(option: OptionRncp, e: Etudiant, catalogue: ProjetCatalogue[]): Chemin {
  const parSlug = new Map(catalogue.map((p) => [p.slug, p]))
  // Un projet en cours ne coûte plus rien à commencer : 0 jour, mais il compte toujours comme un projet.
  const enCours = new Set(e.enCours)
  const jours = (s: string) => (enCours.has(s) ? 0 : (parSlug.get(s)!.jours ?? JOURS_INCONNUS))
  const suiteManque = (plan: Plan) => evaluer(option, e, plan, catalogue).conditions.find((c) => c.id === 'suite')!.etat !== 'remplie'
  const base = evaluer(option, e, {}, catalogue)
  const avecSuite = suiteManque({})
  const nb = option.blocs.length
  const ng = nb + (avecSuite ? 1 : 0)
  const besoinXp = [...base.blocs.map((b) => Math.max(0, b.xpMin - b.xp)), 0].slice(0, ng)
  const besoinN = [...base.blocs.map((b) => Math.max(0, b.projetsMin - b.projets.length)), 1].slice(0, ng)

  // Prédécesseurs à ajouter (racine d'abord), [] si ouvert, null si aucun prédécesseur n'est au catalogue.
  const memo = new Map<string, string[] | null>()
  const chaine = (s: string): string[] | null => {
    if (memo.has(s)) return memo.get(s)!
    const preds = PREDECESSEURS[s]
    let res: string[] | null = []
    if (preds && !preds.some((q) => e.valides[q] !== undefined)) {
      res = null
      let cout = Infinity
      for (const q of [...preds].sort()) {
        const c = parSlug.has(q) ? chaine(q) : null
        if (c === null) continue
        const l = [...c, q]
        const t = l.reduce((a, x) => a + jours(x), 0)
        if (t < cout) [res, cout] = [l, t]
      }
    }
    memo.set(s, res)
    return res
  }

  // Apport de chaque slug par besoin, mesuré par evaluer (additif : un bloc somme l'XP et compte les projets slug par
  // slug ; la Suite compte 1 pour un projet qui la remplit).
  type Apport = { xp: number[]; n: number[] }
  const apports = new Map<string, Apport>()
  const apport = (s: string): Apport => {
    let a = apports.get(s)
    if (!a) {
      const ev = evaluer(option, e, { [s]: 100 }, catalogue)
      const suite = SUITE.includes(s) && !suiteManque({ [s]: 100 }) ? 1 : 0
      a = {
        xp: [...ev.blocs.map((b, i) => b.xp - base.blocs[i]!.xp), 0].slice(0, ng),
        n: [...ev.blocs.map((b, i) => b.projets.length - base.blocs[i]!.projets.length), suite].slice(0, ng),
      }
      apports.set(s, a)
    }
    return a
  }

  const cites = [...new Set([...option.blocs.flatMap((b) => b.projets), ...(avecSuite ? SUITE : [])])].sort()
  const candidats = cites.filter((s) => {
    if (!parSlug.has(s) || e.valides[s] !== undefined || chaine(s) === null) return false
    const a = apport(s)
    return a.xp.some((x, g) => x > 0 || a.n[g]! > 0)
  })

  // Infaisable : même tous les candidats ne remplissent pas un bloc (ou la Suite).
  const tout = planDe([...new Set(candidats.flatMap((s) => [...chaine(s)!, s]))])
  const impossible = evaluer(option, e, tout, catalogue).blocs.find((b) => !b.rempli)
  if (impossible) return { ok: false, blocImpossible: impossible.id }
  if (avecSuite && suiteManque(tout)) return { ok: false, blocImpossible: 'suite' }

  // Composantes : candidats d'une même chaîne (même racine) ; options = chemin complet de chacun. Les chaînes de
  // PREDECESSEURS sont linéaires (un projet n'en ouvre qu'un) : un chemin plus long contient les plus courts.
  type Opt = { slugs: string[]; jours: number; poids: number; xp: number[]; n: number[]; premier: number }
  const parRacine = new Map<string, string[][]>()
  for (const s of candidats) {
    const chemin = [...chaine(s)!, s]
    parRacine.set(chemin[0]!, [...(parRacine.get(chemin[0]!) ?? []), chemin])
  }
  const opt = (slugs: string[]): Opt => {
    const as = slugs.map(apport)
    const xp = Array.from({ length: ng }, (_, g) => as.reduce((t, a) => t + a.xp[g]!, 0))
    const n = Array.from({ length: ng }, (_, g) => as.reduce((t, a) => t + a.n[g]!, 0))
    const j = slugs.reduce((t, s) => t + jours(s), 0)
    return { slugs, jours: j, poids: j * PAR_JOUR + slugs.length, xp, n, premier: xp.findIndex((x, g) => x > 0 || n[g]! > 0) }
  }
  // Ordre de branchement : les plus rentables d'abord (n'influe que sur le temps, pas sur le résultat).
  const valeur = (o: Opt) => o.xp.reduce((t, x, g) => t + (besoinXp[g] ? x / besoinXp[g]! : 0) + (besoinN[g] ? o.n[g]! / besoinN[g]! : 0), 0)
  const ratio = (o: Opt) => o.jours / Math.max(valeur(o), 1e-9)
  const nom = (os: Opt[]) => os[0]!.slugs.at(-1)!
  const composantes = [...parRacine.values()]
    .map((chemins) => chemins.map(opt).sort((a, b) => ratio(a) - ratio(b) || a.slugs.length - b.slugs.length))
    .sort((a, b) => ratio(a[0]!) - ratio(b[0]!) || (nom(a) < nom(b) ? -1 : 1))
  const k = composantes.length

  // H[i][g][m][c] : XP max du besoin g avec les composantes i…, au plus c jours comptés pour g, au moins m projets
  // (m plafonné au besoin) ; -1 si inatteignable. Une option ne compte ses jours que pour son premier besoin servi.
  const C = composantes.reduce((t, os) => t + Math.max(...os.map((o) => o.jours)), 0)
  const H: Int32Array[][][] = Array.from({ length: k + 1 }, () => [])
  for (let g = 0; g < ng; g++) {
    const M = besoinN[g]!
    const cumul = (F: Int32Array[]) =>
      F.map((_, m) => {
        const h = new Int32Array(C + 1)
        for (let c = 0; c <= C; c++) {
          let v = c > 0 ? h[c - 1]! : -1
          for (let mm = m; mm <= M; mm++) v = Math.max(v, F[mm]![c]!)
          h[c] = v
        }
        return h
      })
    let F = Array.from({ length: M + 1 }, () => new Int32Array(C + 1).fill(-1))
    F[0]![0] = 0
    H[k]![g] = cumul(F)
    for (let i = k - 1; i >= 0; i--) {
      const G = F.map((f) => f.slice())
      for (const o of composantes[i]!) {
        if (!(o.xp[g]! > 0 || o.n[g]! > 0)) continue
        const cout = o.premier === g ? o.jours : 0
        for (let m = 0; m <= M; m++) {
          const mm = Math.min(M, m + o.n[g]!)
          for (let c = 0; c + cout <= C; c++) {
            const v = F[m]![c]!
            if (v >= 0 && v + o.xp[g]! > G[mm]![c + cout]!) G[mm]![c + cout] = v + o.xp[g]!
          }
        }
      }
      F = G
      H[i]![g] = cumul(F)
    }
  }
  // Jours minimaux pour un reste (x, m) du besoin g avec les composantes i… (H croît avec c : dichotomie).
  const minJours = (i: number, g: number, x: number, m: number): number => {
    const h = H[i]![g]![Math.min(besoinN[g]!, Math.max(0, m))]!
    x = Math.max(0, x)
    if (h[C]! < x) return Infinity
    let [lo, hi] = [0, C]
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (h[mid]! >= x) hi = mid
      else lo = mid + 1
    }
    return lo
  }

  const isole = (os: Opt[]) => os.length === 1 && os[0]!.slugs.length === 1
  const domine = (x: Opt, y: Opt) =>
    (x.poids < y.poids || (x.poids === y.poids && x.slugs[0]! < y.slugs[0]!)) &&
    x.xp.every((v, g) => v >= y.xp[g]!) && x.n.every((v, g) => v >= y.n[g]!)
  const domines = composantes.map((x, i) =>
    isole(x) ? composantes.flatMap((y, j) => (j !== i && isole(y) && domine(x[0]!, y[0]!) ? [j] : [])) : [])

  const ecarte = new Int32Array(k)
  const xp = Array<number>(ng).fill(0)
  const n = Array<number>(ng).fill(0)
  const pris: string[] = []
  let cout = 0
  let meilleur: { cout: number; projets: string[]; cle: string } | null = null
  const rempli = () => xp.every((x, g) => x >= besoinXp[g]!) && n.every((x, g) => x >= besoinN[g]!)
  const utile = (o: Opt) => o.xp.some((x, g) => (x > 0 && xp[g]! < besoinXp[g]!) || (o.n[g]! > 0 && n[g]! < besoinN[g]!))
  // Jours minimaux × 1000, plus le nombre minimal de projets : un slug compte au plus 1 projet par besoin, donc il en
  // reste au moins le plus grand manque (et 1 si un besoin n'est pas rempli).
  const borne = (i: number) => {
    let t = 0
    let projets = 0
    for (let g = 0; g < ng; g++) {
      if (xp[g]! >= besoinXp[g]! && n[g]! >= besoinN[g]!) continue
      t += minJours(i, g, besoinXp[g]! - xp[g]!, besoinN[g]! - n[g]!)
      projets = Math.max(projets, 1, besoinN[g]! - n[g]!)
    }
    return t * PAR_JOUR + projets
  }
  const ajouter = (o: Opt, signe: 1 | -1) => {
    for (let g = 0; g < ng; g++) [xp[g], n[g]] = [xp[g]! + signe * o.xp[g]!, n[g]! + signe * o.n[g]!]
    cout += signe * o.poids
    if (signe > 0) pris.push(...o.slugs)
    else pris.length -= o.slugs.length
  }

  const chercher = (i: number): void => {
    if (rempli()) {
      const projets = [...pris].sort()
      const cle = projets.join(' ')
      if (!meilleur || cout < meilleur.cout || (cout === meilleur.cout && cle < meilleur.cle)) meilleur = { cout, projets, cle }
      return
    }
    if (i === k) return
    const lb = borne(i)
    if (lb === Infinity || (meilleur && cout + lb > meilleur.cout)) return
    if (!ecarte[i]) {
      for (const o of composantes[i]!) {
        if (!utile(o)) continue
        ajouter(o, 1)
        chercher(i + 1)
        ajouter(o, -1)
      }
    }
    for (const j of domines[i]!) ecarte[j]!++
    chercher(i + 1)
    for (const j of domines[i]!) ecarte[j]!--
  }
  chercher(0)

  // Toujours trouvé : l'ensemble de tous les candidats remplit les besoins.
  const { projets } = meilleur!
  // Ordre affiché : projets de plusieurs blocs d'abord, puis par bloc ; un prédécesseur toujours avant ce qu'il ouvre.
  const blocs = (s: string) => option.blocs.flatMap((b, i) => (b.projets.includes(s) ? [i] : []))
  const tri = (s: string) => [blocs(s).length > 1 ? 0 : 1, blocs(s)[0] ?? nb] as const
  const trie = [...projets].sort((a, b) => tri(a)[0] - tri(b)[0] || tri(a)[1] - tri(b)[1] || (a < b ? -1 : 1))
  const liste: string[] = []
  for (const s of trie) for (const q of [...(chaine(s) ?? []), s]) if (projets.includes(q) && !liste.includes(q)) liste.push(q)
  return { ok: true, projets: liste, jours: projets.reduce((t, s) => t + jours(s), 0), enCours: liste.filter((s) => enCours.has(s)) }
}

export function joursPourOption(option: OptionRncp, e: Etudiant, catalogue: ProjetCatalogue[]): number | null {
  const c = cheminLePlusCourt(option, e, catalogue)
  return c.ok ? c.jours : null
}

function planDe(slugs: string[]): Plan {
  return Object.fromEntries(slugs.map((s) => [s, 100]))
}
