import { describe, expect, it } from 'vitest'
import { niveauDepuisXp, TABLE_XP, xpDepuisNiveau } from '../../src/server/domaine/niveau.js'

describe('niveauDepuisXp', () => {
  it('rend les seuils exacts', () => {
    expect(niveauDepuisXp(0)).toBe(0)
    expect(niveauDepuisXp(462)).toBe(1)
    expect(niveauDepuisXp(2688)).toBe(2)
  })

  it('interpole lineairement entre deux seuils', () => {
    expect(niveauDepuisXp(1575)).toBeCloseTo(1.5, 2)
  })

  it('une XP negative donne 0', () => {
    expect(niveauDepuisXp(-10)).toBe(0)
  })

  it('extrapole au-dela du dernier seuil avec la pente du dernier intervalle', () => {
    const n = TABLE_XP.length - 1
    expect(niveauDepuisXp(TABLE_XP[n]!)).toBe(n)
    expect(niveauDepuisXp(TABLE_XP[n]! + 100_000)).toBeGreaterThan(n)
  })

  it('est monotone', () => {
    let prec = -1
    for (let xp = 0; xp <= 600_000; xp += 997) {
      const n = niveauDepuisXp(xp)
      expect(n).toBeGreaterThanOrEqual(prec)
      prec = n
    }
  })

  it('xpDepuisNiveau est l inverse', () => {
    for (const xp of [0, 462, 1575, 12_345, 99_999, 456_767, 600_000]) {
      // le level est arrondi a 0,01 : au pire 0,005 level soit ~290 XP sur le dernier intervalle
      expect(Math.abs(xpDepuisNiveau(niveauDepuisXp(xp)) - xp)).toBeLessThanOrEqual(300)
    }
  })
})
