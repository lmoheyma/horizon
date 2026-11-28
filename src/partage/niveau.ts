// Table XP -> level du cursus 42 (source : table de l'intra reproduite par la
// communaute 42). XP cumulee au debut de chaque level entier.
// Ecart mesure le 2026-10-22 : 0,15 (xp=468603, calcule=21.21, reel=21.06). Le visiteur est au-dela du
// dernier seuil (level 21) : le niveau y est extrapole avec la pente du dernier intervalle, d'ou l'ecart.
// Les seuils sont ceux de la table communautaire (ecart mesure sur un seul compte, au-dela du level 21) ; au-dela de 21 le simulateur reste une estimation.
export const TABLE_XP: readonly number[] = [
  0, 462, 2688, 5885, 11777, 29217, 46255, 63559, 74340, 85483, 95000, 105630, 124446, 145782, 169932, 197316, 228354,
  263508, 303366, 348516, 399510, 456767,
]

const arrondi2 = (n: number) => Math.round(n * 100) / 100
const dernier = TABLE_XP.length - 1

// Index de l'intervalle [i, i+1] qui porte l'XP ; au-dela du dernier seuil on
// reste sur le dernier intervalle (extrapolation a la meme pente).
function intervalleXp(xp: number): number {
  let i = 0
  while (i < dernier - 1 && TABLE_XP[i + 1]! <= xp) i++
  return i
}

export function niveauDepuisXp(xp: number): number {
  if (xp <= 0) return 0
  const i = intervalleXp(xp)
  return arrondi2(i + (xp - TABLE_XP[i]!) / (TABLE_XP[i + 1]! - TABLE_XP[i]!))
}

// Inverse exact (non arrondi) de niveauDepuisXp.
export function xpDepuisNiveau(niveau: number): number {
  if (niveau <= 0) return 0
  const i = Math.min(Math.floor(niveau), dernier - 1)
  return TABLE_XP[i]! + (niveau - i) * (TABLE_XP[i + 1]! - TABLE_XP[i]!)
}
